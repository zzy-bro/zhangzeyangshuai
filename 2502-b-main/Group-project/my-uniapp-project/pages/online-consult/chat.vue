<template>
  <view class="chat-page">
    <!-- 蓝色头部 -->
    <view class="header-blue">
      <view class="header-content">
        <view class="back-btn" @click="goBack">
          <uni-icons type="left" size="20" color="#fff"></uni-icons>
        </view>
        <view class="header-center">
          <text class="header-title">在线咨询中</text>
          <text class="header-subtitle">咨询时间结束前可不限次数向医生提问</text>
        </view>
        <view class="header-time">
          <text class="time-text">剩余咨询时间 24小时</text>
        </view>
      </view>
    </view>

    <!-- 聊天内容区域 -->
    <scroll-view 
      ref="scrollViewRef"
      class="chat-content" 
      scroll-y
      :scroll-top="scrollTop"
      scroll-with-animation
    >
      <!-- 患者信息和症状描述卡片（右侧，自己发送） -->
      <view class="message-wrapper patient-wrapper" v-if="symptomDescription || symptomImages.length > 0">
        <view class="message-card patient-card">
          <view class="patient-header">
            <view class="patient-avatar">👤</view>
            <text class="patient-info">{{ patientInfo.name }} {{ patientInfo.gender }} | {{ patientInfo.age }}岁</text>
          </view>
          <view class="symptom-section" v-if="symptomDescription">
            <text class="symptom-label">症状描述:</text>
            <text class="symptom-text">{{ symptomDescription }}</text>
          </view>
          <view class="symptom-images" v-if="symptomImages.length > 0">
            <view
              v-for="(img, index) in symptomImages"
              :key="index"
              class="image-item"
              @click="previewImage(index)"
            >
              <image :src="img.thumb || img.path || img" mode="aspectFill" class="symptom-img"></image>
              <view v-if="img.type === 'video'" class="video-badge">视频</view>
            </view>
          </view>
        </view>
        <view class="patient-avatar-small">👤</view>
      </view>

      <!-- 聊天消息列表 -->
      <view 
        v-for="(msg, index) in messages" 
        :key="msg.id || index"
        class="message-wrapper"
        :class="msg.isMe ? 'patient-wrapper' : 'doctor-wrapper'"
      >
        <view v-if="!msg.isMe" class="doctor-avatar">👨‍⚕️</view>
        <view class="message-card" :class="msg.isMe ? 'patient-message' : 'doctor-card'">
          <view v-if="msg.type === 'text'" class="message-text">
            {{ msg.content }}
          </view>
          <view v-else-if="msg.type === 'image'" class="message-image">
            <image 
              :src="msg.content" 
              mode="aspectFill" 
              class="chat-image"
              @click="previewChatImage(msg.content)"
            ></image>
          </view>
        </view>
        <view v-if="msg.isMe" class="patient-avatar-small">👤</view>
      </view>

      <!-- 连接状态提示 -->
      <view v-if="!socketConnected" class="connection-status">
        <text>正在连接...</text>
      </view>
    </scroll-view>

    <!-- 底部输入区域 -->
    <view class="input-area">
      <view class="image-btn" @click="chooseImages">
        <text class="image-icon">📷</text>
      </view>
      <input
        v-model="inputText"
        class="chat-input"
        placeholder="输入..."
        placeholder-class="input-placeholder"
      />
      <button class="send-btn" @click="sendChatMessage" :disabled="!socketConnected">发送</button>
    </view>

    <!-- 视频预览弹窗 -->
    <view v-if="showVideoPreview" class="video-preview-modal" @click="closeVideoPreview">
      <view class="video-preview-content" @click.stop>
        <view class="video-preview-header">
          <text class="video-preview-title">视频预览</text>
          <view class="video-close-btn" @click="closeVideoPreview">×</view>
        </view>
        <video
          :src="currentVideoPath"
          class="video-player"
          controls
          :autoplay="false"
          :show-center-play-btn="true"
          :show-play-btn="true"
          :enable-play-gesture="true"
          @error="handleVideoError"
          :poster="currentVideoThumb"
          :enable-progress-gesture="true"
          object-fit="contain"
        >
          <source :src="currentVideoPath" type="video/mp4" />
        </video>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue'
import {
  connectSocket,
  disconnectSocket,
  sendMessage,
  onMessage,
  offMessage,
  isSocketConnected as checkSocketConnected
} from '@/utils/socket.js'
import { saveConsultation } from '@/utils/consultationStorage.js'

interface PatientInfo {
  name: string
  gender: string
  age: number
}

interface ChatMessage {
  id: string
  content: string
  type: 'text' | 'image' | 'video'
  isMe: boolean
  timestamp: number
  avatar?: string
}

const patientInfo = ref<PatientInfo>({
  name: '王先生',
  gender: '男',
  age: 30
})

const symptomDescription = ref('')
const symptomImages = ref<any[]>([])
const inputText = ref('')
const showVideoPreview = ref(false)
const currentVideoPath = ref('')
const currentVideoThumb = ref('')
const messages = ref<ChatMessage[]>([])
const scrollViewRef = ref<any>(null)
const doctorId = ref('doctor_001') // 医生ID，实际应该从路由参数或全局数据获取
const socketConnected = ref(false)
// 存储当前患者ID（用于消息过滤）
let currentPatientId: string | null = null
// 存储当前咨询记录ID
let currentConsultationId: string | null = null

function getCurrentPatientId(): string | null {
  return currentPatientId
}

/**
 * 保存咨询记录到本地存储
 */
function saveCurrentConsultation() {
  try {
    const consultationData = {
      id: currentConsultationId, // 如果存在则更新，否则创建新记录
      patientInfo: {
        name: patientInfo.value.name,
        gender: patientInfo.value.gender,
        age: patientInfo.value.age
      },
      symptomDescription: symptomDescription.value,
      symptomImages: symptomImages.value.map((img: any) => ({
        path: img.path,
        thumb: img.thumb || img.path,
        type: img.type || 'image'
      })),
      messages: messages.value.map(msg => ({
        id: msg.id,
        content: msg.content,
        type: msg.type,
        isMe: msg.isMe,
        timestamp: msg.timestamp
      })),
      doctorId: doctorId.value,
      patientId: currentPatientId
    }
    
    const savedId = saveConsultation(consultationData)
    if (!currentConsultationId) {
      currentConsultationId = savedId
    }
    console.log('✅ 咨询记录已保存:', savedId)
  } catch (error) {
    console.error('❌ 保存咨询记录失败:', error)
  }
}

onMounted(async () => {
  // 从全局数据获取病情描述和文件
  // @ts-ignore
  const app = getApp()
  if (app.globalData && app.globalData.consultData) {
    const consultData = app.globalData.consultData
    // 设置咨询记录ID（如果存在，说明是恢复之前的咨询）
    if (consultData.consultationId) {
      currentConsultationId = consultData.consultationId
    }
    
    // 设置病情描述
    if (consultData.description) {
      symptomDescription.value = consultData.description
    }
    // 设置患者信息
    if (consultData.patient) {
      patientInfo.value = {
        name: consultData.patient.name,
        gender: consultData.patient.gender,
        age: consultData.patient.age
      }
    }
    // 设置图片/视频（保留完整文件对象，包含 type 和 path/thumb）
    if (consultData.files && consultData.files.length > 0) {
      symptomImages.value = consultData.files.map((file: any) => ({
        path: file.path,
        thumb: file.thumb || file.path,
        type: file.type || 'image'
      }))
    }
    
    // 恢复之前的消息（如果是继续之前的咨询）
    if (consultData.messages && consultData.messages.length > 0) {
      messages.value = consultData.messages.map((msg: any) => ({
        id: msg.id,
        content: msg.content,
        type: msg.type || 'text',
        isMe: msg.isMe,
        timestamp: msg.timestamp
      }))
      
      // 滚动到底部显示最新消息
      nextTick(() => {
        scrollToBottom()
      })
    }
  }

  // 初始化 Socket.IO 服务
  await initSocketService()
})

// 监听消息变化，自动保存
watch(messages, () => {
  // 当有消息时自动保存
  if (messages.value.length > 0) {
    saveCurrentConsultation()
  }
}, { deep: true })

onUnmounted(() => {
  // 保存咨询记录
  saveCurrentConsultation()
  // 断开 Socket.IO 连接
  offMessage()
  disconnectSocket()
})

/**
 * 初始化 Socket.IO 服务
 */
async function initSocketService() {
  try {
    uni.showLoading({ title: '连接中...' })
    
    console.log('🔄 开始初始化 Socket.IO 服务...')
    
    // 获取用户ID（实际应该从登录信息获取）
    // 使用固定的患者ID，确保医生端可以匹配
    // 如果有多个患者，应该使用不同的ID（比如从登录信息获取）
    const userId = 'patient_001'
    currentPatientId = userId // 保存当前患者ID
    console.log('👤 患者ID:', userId)
    
    // 连接 Socket.IO
    await connectSocket(userId, {
      name: patientInfo.value.name
    })
    
    socketConnected.value = true
    console.log('✅ Socket.IO 连接成功')
    
    // 监听接收消息
    onMessage(handleReceiveMessage)
    
    // 连接成功后，自动发送咨询信息给医生
    await sendConsultInfoToDoctor()
    
    // 初始化保存咨询记录
    saveCurrentConsultation()
    
    uni.hideLoading()
    uni.showToast({
      title: '连接成功',
      icon: 'success',
      duration: 1500
    })
  } catch (error: any) {
    uni.hideLoading()
    console.error('❌ Socket.IO 初始化失败:', error)
    const errorMsg = error.message || '连接失败，请稍后重试'
    
    // 显示详细错误信息
    uni.showModal({
      title: '连接失败',
      content: errorMsg + '\n\n请检查：\n1. 后端服务是否启动\n2. 网络连接是否正常',
      showCancel: false,
      confirmText: '知道了'
    })
    
    // 更新连接状态
    socketConnected.value = false
  }
}

/**
 * 将图片转换为base64
 */
async function convertImageToBase64(imagePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    // 如果已经是base64，直接返回
    if (imagePath.startsWith('data:')) {
      resolve(imagePath)
      return
    }
    
    // #ifdef H5
    // H5环境：如果是blob URL，转换为base64
    if (imagePath.startsWith('blob:')) {
      fetch(imagePath)
        .then(res => res.blob())
        .then(blob => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = () => reject(new Error('图片转换失败'))
          reader.readAsDataURL(blob)
        })
        .catch(() => reject(new Error('图片加载失败')))
    } else {
      // 普通URL，尝试加载
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0)
          resolve(canvas.toDataURL('image/jpeg', 0.8))
        } else {
          reject(new Error('无法创建canvas'))
        }
      }
      img.onerror = () => reject(new Error('图片加载失败'))
      img.src = imagePath
    }
    // #endif
    
    // #ifndef H5
    // 非H5环境，使用uni.getFileSystemManager读取文件并转换为base64
    uni.getFileSystemManager().readFile({
      filePath: imagePath,
      encoding: 'base64',
      success: (res) => {
        // 根据文件类型添加前缀
        const ext = imagePath.split('.').pop()?.toLowerCase() || 'jpg'
        const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg'
        resolve(`data:${mimeType};base64,${res.data}`)
      },
      fail: () => reject(new Error('读取文件失败'))
    })
    // #endif
  })
}

/**
 * 发送咨询信息给医生（病情描述和图片）
 */
async function sendConsultInfoToDoctor() {
  try {
    // 先发送文本格式的咨询信息（确保基本信息能送达）
    let consultContent = ''
    consultContent += `患者信息：${patientInfo.value.name} ${patientInfo.value.gender} ${patientInfo.value.age}岁\n\n`
    if (symptomDescription.value) {
      consultContent += `症状描述：${symptomDescription.value}\n\n`
    }
    if (symptomImages.value.length > 0) {
      const imageCount = symptomImages.value.filter((img: any) => img.type === 'image').length
      const videoCount = symptomImages.value.filter((img: any) => img.type === 'video').length
      if (imageCount > 0) {
        consultContent += `已上传 ${imageCount} 张图片\n`
      }
      if (videoCount > 0) {
        consultContent += `已上传 ${videoCount} 个视频\n`
      }
    }
    
    // 先发送文本消息（快速，不会超时）
    if (consultContent.trim()) {
      try {
        await sendMessage(doctorId.value, consultContent.trim(), 'text')
        console.log('✅ 文本咨询信息已发送')
      } catch (error: any) {
        console.error('❌ 发送文本咨询信息失败:', error)
        // 文本消息失败不影响后续处理
      }
    }
    
    // 如果有图片，逐个发送（避免一次性发送大文件导致超时）
    if (symptomImages.value.length > 0) {
      console.log(`📸 开始逐个发送 ${symptomImages.value.length} 个媒体文件`)
      
      for (let i = 0; i < symptomImages.value.length; i++) {
        const img = symptomImages.value[i]
        try {
          const imagePath = img.path || img.thumb || img
          console.log(`📤 正在发送第 ${i + 1}/${symptomImages.value.length} 个文件...`)
          
          const base64 = await convertImageToBase64(imagePath)
          
          // 发送单个图片消息（使用30秒超时）
          await sendMessage(doctorId.value, base64, 'image', {
            index: i,
            total: symptomImages.value.length,
            originalType: img.type || 'image'
          })
          
          console.log(`✅ 第 ${i + 1} 个文件发送成功`)
          
          // 每个文件之间稍作延迟，避免服务器压力过大
          if (i < symptomImages.value.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 500))
          }
        } catch (error: any) {
          console.error(`❌ 发送第 ${i + 1} 个文件失败:`, error)
          // 单个文件失败继续发送其他文件
        }
      }
      
      console.log('✅ 所有媒体文件发送完成')
    }
    
    // 可选：如果图片较少（<=3张），也发送完整的患者信息卡片
    if (symptomImages.value.length > 0 && symptomImages.value.length <= 3) {
      try {
        const imagesWithBase64 = await Promise.all(
          symptomImages.value.map(async (img: any) => {
            try {
              const imagePath = img.path || img.thumb || img
              const base64 = await convertImageToBase64(imagePath)
              return {
                url: base64,
                type: img.type || 'image',
                thumb: base64
              }
            } catch (error: any) {
              console.error('转换图片失败:', error)
              return {
                url: img.path || img.thumb || img,
                type: img.type || 'image',
                thumb: img.thumb || img.path || img
              }
            }
          })
        )
        
        const patientCardData = {
          patientInfo: {
            name: patientInfo.value.name,
            gender: patientInfo.value.gender,
            age: patientInfo.value.age
          },
          symptomDescription: symptomDescription.value || '',
          images: imagesWithBase64
        }
        
        // 发送患者信息卡片
        await sendMessage(doctorId.value, JSON.stringify(patientCardData), 'patient-card', {
          patientCardData: patientCardData
        })
        console.log('✅ 患者信息卡片已发送给医生')
      } catch (error: any) {
        console.error('❌ 发送患者信息卡片失败（可选功能）:', error)
        // 卡片发送失败不影响，因为文本和图片已经发送
      }
    }
    
  } catch (error: any) {
    console.error('❌ 发送咨询信息失败:', error)
    // 不抛出错误，避免影响后续流程
  }
}

/**
 * 处理接收到的消息（患者端接收医生消息）
 */
function handleReceiveMessage(message: any) {
  // 患者端接收所有来自医生的消息（fromUserId 是医生ID）
  const patientId = getCurrentPatientId()
  console.log('📨 患者端收到消息:', {
    fromUserId: message.fromUserId,
    toUserId: message.toUserId,
    expectedFromUserId: doctorId.value,
    expectedToUserId: patientId,
    content: message.content,
    fullMessage: message
  })
  
  // 先不严格检查 toUserId，确保能收到消息
  if (message.fromUserId === doctorId.value || message.toUserId === patientId) {
    console.log('✅ 消息匹配成功，添加到聊天列表')
    const chatMessage: ChatMessage = {
      id: message.id || Date.now().toString(),
      content: message.content || '',
      type: message.type || 'text',
      isMe: false, // 患者接收的消息，不是自己发送的
      timestamp: message.timestamp || Date.now(),
      avatar: ''
    }
    
    // 如果是图片消息，确保content包含图片URL或base64
    if (message.type === 'image') {
      chatMessage.content = message.content || message.extra?.imageUrl || ''
    }
    
    messages.value.push(chatMessage)
    
    // 滚动到底部
    nextTick(() => {
      scrollToBottom()
    })
  } else {
    console.warn('⚠️ 消息不匹配，已忽略:', {
      fromUserIdMatch: message.fromUserId === doctorId.value,
      toUserIdMatch: message.toUserId === patientId,
      message
    })
  }
}

/**
 * 滚动到底部
 */
function scrollToBottom() {
  if (scrollViewRef.value) {
    // uni-app scroll-view 滚动到底部
    // #ifdef H5
    const scrollView = scrollViewRef.value.$el || scrollViewRef.value
    if (scrollView) {
      scrollView.scrollTop = scrollView.scrollHeight
    }
    // #endif
    
    // #ifndef H5
    uni.createSelectorQuery()
      .select('.chat-content')
      .boundingClientRect((rect: any) => {
        if (rect) {
          // 滚动到底部
        }
      })
      .exec()
    // #endif
  }
}

const goBack = () => {
  uni.navigateBack()
}

/**
 * 预览聊天中的图片
 */
const previewChatImage = (imageUrl: string) => {
  if (!imageUrl) return
  uni.previewImage({
    urls: [imageUrl],
    current: imageUrl
  })
}

const previewImage = (index: number) => {
  const currentImg = symptomImages.value[index]
  if (currentImg.type === 'video') {
    // 预览视频
    let videoPath = currentImg.path || currentImg.thumb || currentImg
    
    // #ifdef H5
    // H5环境下，blob URL可能在页面跳转后失效
    if (typeof videoPath === 'string' && videoPath.startsWith('blob:')) {
      // 尝试使用blob URL，如果失效会在error事件中处理
      currentVideoPath.value = videoPath
      currentVideoThumb.value = currentImg.thumb || ''
      showVideoPreview.value = true
    } else if (typeof videoPath === 'string' && videoPath) {
      currentVideoPath.value = videoPath
      currentVideoThumb.value = currentImg.thumb || ''
      showVideoPreview.value = true
    } else {
      uni.showToast({
        title: '视频路径无效',
        icon: 'none'
      })
      return
    }
    // #endif
    
    // #ifndef H5
    // 非H5环境，直接使用路径
    if (typeof videoPath === 'string' && videoPath) {
      currentVideoPath.value = videoPath
      currentVideoThumb.value = currentImg.thumb || ''
      showVideoPreview.value = true
    } else {
      uni.showToast({
        title: '视频路径无效',
        icon: 'none'
      })
      return
    }
    // #endif
    return
  }
  // 预览图片
  const imageUrls = symptomImages.value
    .filter((img: any) => img.type !== 'video')
    .map((img: any) => img.path || img.thumb || img)
  const currentIndex = symptomImages.value
    .slice(0, index)
    .filter((img: any) => img.type !== 'video').length
  uni.previewImage({
    current: currentIndex,
    urls: imageUrls
  })
}

const handleVideoError = (e: any) => {
  console.error('视频播放错误:', e)
  // #ifdef H5
  // H5环境下，blob URL可能已失效
  if (currentVideoPath.value.startsWith('blob:')) {
    uni.showModal({
      title: '视频预览失败',
      content: '视频文件在当前页面无法预览，请返回上传页面重新查看',
      showCancel: false,
      confirmText: '知道了'
    })
    closeVideoPreview()
  } else {
    uni.showToast({
      title: '视频无法播放，请检查格式',
      icon: 'none',
      duration: 2000
    })
  }
  // #endif
  
  // #ifndef H5
  uni.showToast({
    title: '视频无法播放，请检查格式',
    icon: 'none',
    duration: 2000
  })
  // #endif
}

const closeVideoPreview = () => {
  showVideoPreview.value = false
  currentVideoPath.value = ''
  currentVideoThumb.value = ''
}

/**
 * 选择图片（支持多图）
 */
function chooseImages() {
  if (!socketConnected.value) {
    uni.showToast({
      title: '未连接，请稍候',
      icon: 'none'
    })
    return
  }

  uni.chooseImage({
    count: 9, // 最多选择9张图片
    sizeType: ['original', 'compressed'], // 可以指定是原图还是压缩图，默认二者都有
    sourceType: ['album', 'camera'], // 可以指定来源是相册还是相机，默认二者都有
    success: async (res) => {
      console.log('📸 选择的图片:', res.tempFilePaths)
      
      // 逐张发送图片
      for (const imagePath of res.tempFilePaths) {
        await sendImageMessage(imagePath)
      }
    },
    fail: (err) => {
      // 用户取消选择时不显示错误
      if (err.errMsg && !err.errMsg.includes('cancel')) {
        console.error('选择图片失败:', err)
        uni.showToast({
          title: '选择图片失败',
          icon: 'none'
        })
      }
    }
  })
}

/**
 * 发送图片消息
 */
async function sendImageMessage(imagePath: string) {
  if (!socketConnected.value) {
    return
  }

  try {
    // 将图片转换为base64
    const base64Image = await convertImageToBase64(imagePath)
    
    // 先显示在界面上（乐观更新）
    const chatMessage: ChatMessage = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      content: base64Image,
      type: 'image',
      isMe: true, // 患者发送的消息
      timestamp: Date.now()
    }
    messages.value.push(chatMessage)
    
    // 滚动到底部
    nextTick(() => {
      scrollToBottom()
    })
    
    // 通过 Socket.IO 发送图片消息给医生
    const patientId = getCurrentPatientId()
    console.log('📤 患者端发送图片消息:', {
      fromUserId: patientId,
      toUserId: doctorId.value,
      imageSize: base64Image.length
    })
    await sendMessage(doctorId.value, base64Image, 'image')
    
    console.log('✅ 图片消息发送成功（患者 -> 医生）')
  } catch (error: any) {
    console.error('发送图片消息失败:', error)
    uni.showToast({
      title: error.message || '发送图片失败',
      icon: 'none'
    })
    // 移除刚才添加的消息
    const lastIndex = messages.value.length - 1
    if (lastIndex >= 0 && messages.value[lastIndex].isMe && messages.value[lastIndex].type === 'image') {
      messages.value.splice(lastIndex, 1)
    }
  }
}

/**
 * 发送消息（患者端发送给医生）
 */
async function sendChatMessage() {
  if (!inputText.value.trim()) {
    uni.showToast({
      title: '请输入消息',
      icon: 'none'
    })
    return
  }

  if (!socketConnected.value) {
    uni.showToast({
      title: '未连接，请稍候',
      icon: 'none'
    })
    return
  }

  try {
    const content = inputText.value.trim()
    
    // 先显示在界面上（乐观更新）
    const chatMessage: ChatMessage = {
      id: Date.now().toString(),
      content: content,
      type: 'text',
      isMe: true, // 患者发送的消息
      timestamp: Date.now()
    }
    messages.value.push(chatMessage)
    
    // 清空输入框
    inputText.value = ''
    
    // 滚动到底部
    nextTick(() => {
      scrollToBottom()
    })
    
    // 通过 Socket.IO 发送消息给医生
    const patientId = getCurrentPatientId()
    console.log('📤 患者端发送消息:', {
      fromUserId: patientId,
      toUserId: doctorId.value,
      content: content
    })
    await sendMessage(doctorId.value, content, 'text')
    
    uni.showToast({
      title: '已发送',
      icon: 'success',
      duration: 1000
    })
    console.log('✅ 消息发送成功（患者 -> 医生）')
  } catch (error: any) {
    console.error('发送消息失败:', error)
    uni.showToast({
      title: error.message || '发送失败',
      icon: 'none'
    })
    // 移除刚才添加的消息
    const lastIndex = messages.value.length - 1
    if (lastIndex >= 0 && messages.value[lastIndex].isMe) {
      messages.value.splice(lastIndex, 1)
    }
  }
}

const scrollTop = ref(0)
</script>

<style lang="scss">
.chat-page {
  min-height: 100vh;
  background-color: #f6f7fb;
  display: flex;
  flex-direction: column;
}

.header-blue {
  background: linear-gradient(135deg, #4A90E2, #5BA3F5);
  padding: 20rpx 30rpx 30rpx;
  
  .header-content {
    display: flex;
    align-items: center;
    gap: 20rpx;
    
    .back-btn {
      width: 60rpx;
      height: 60rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      
      &:active {
        opacity: 0.7;
      }
    }
    
    .header-center {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8rpx;
      
      .header-title {
        font-size: 32rpx;
        font-weight: bold;
        color: #fff;
      }
      
      .header-subtitle {
        font-size: 22rpx;
        color: rgba(255, 255, 255, 0.9);
      }
    }
    
    .header-time {
      .time-text {
        font-size: 24rpx;
        color: rgba(255, 255, 255, 0.95);
        white-space: nowrap;
      }
    }
  }
}

.chat-content {
  flex: 1;
  padding: 30rpx;
  box-sizing: border-box;
  height: calc(100vh - 200rpx);
  display: flex;
  flex-direction: column;
}

.connection-status {
  text-align: center;
  padding: 20rpx;
  color: #999;
  font-size: 24rpx;
}

.patient-message {
  background-color: #007aff !important;
  color: #fff !important;
  
  .message-text {
    color: #fff !important;
  }
}

.doctor-card {
  background-color: #f0f0f0;
  color: #333;
  
  .message-text {
    color: #333;
  }
}

.message-text {
  font-size: 28rpx;
  line-height: 1.5;
  color: #333;
}

.message-image {
  .chat-image {
    max-width: 400rpx;
    max-height: 400rpx;
    border-radius: 12rpx;
  }
}

.message-wrapper {
  display: flex;
  margin-bottom: 24rpx;
  align-items: flex-start;
  gap: 16rpx;
  width: 100%;
  
  &.doctor-wrapper {
    justify-content: flex-start;
    flex-direction: row;
    align-self: flex-start;
  }
  
  &.patient-wrapper {
    justify-content: flex-end !important;
    flex-direction: row-reverse !important;
    margin-left: auto !important;
    margin-right: 0 !important;
    width: fit-content !important;
    max-width: 85% !important;
    align-self: flex-end !important;
  }
}

.message-card {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  
  .doctor-wrapper & {
    max-width: 70%;
  }
  
  .patient-wrapper & {
    max-width: 70%;
    margin-right: 0;
  }
}

.patient-card {
  .patient-header {
    display: flex;
    align-items: center;
    gap: 16rpx;
    margin-bottom: 20rpx;
    
    .patient-avatar {
      width: 60rpx;
      height: 60rpx;
      border-radius: 30rpx;
      background-color: #f0f0f0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32rpx;
    }
    
    .patient-info {
      font-size: 28rpx;
      color: #333;
    }
  }
  
  .symptom-section {
    margin-bottom: 20rpx;
    
    .symptom-label {
      display: block;
      font-size: 28rpx;
      color: #333;
      margin-bottom: 12rpx;
      font-weight: bold;
    }
    
    .symptom-text {
      display: block;
      font-size: 26rpx;
      color: #666;
      line-height: 1.6;
    }
  }
  
  .symptom-images {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
    
    .image-item {
      width: 160rpx;
      height: 160rpx;
      border-radius: 12rpx;
      overflow: hidden;
      background-color: #f0f0f0;
      position: relative;
      
      .symptom-img {
        width: 100%;
        height: 100%;
      }
      
      .video-badge {
        position: absolute;
        left: 8rpx;
        top: 8rpx;
        background: rgba(0, 0, 0, 0.6);
        color: #fff;
        font-size: 20rpx;
        padding: 4rpx 8rpx;
        border-radius: 8rpx;
      }
    }
  }
}

.patient-wrapper {
  display: flex !important;
  flex-direction: row-reverse !important;
  align-items: flex-start !important;
  gap: 16rpx !important;
  margin-bottom: 24rpx !important;
  justify-content: flex-end !important;
  margin-left: auto !important;
  margin-right: 0 !important;
  width: fit-content !important;
  max-width: 85% !important;
  align-self: flex-end !important;
  
  .patient-avatar-small {
    width: 60rpx;
    height: 60rpx;
    border-radius: 30rpx;
    background-color: #e8f4eb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32rpx;
    flex-shrink: 0;
    order: 1;
  }
  
  .message-card {
    order: 2;
    margin-right: 0 !important;
  }
}

.doctor-wrapper {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
  margin-bottom: 24rpx;
  
  .doctor-avatar {
    width: 60rpx;
    height: 60rpx;
    border-radius: 30rpx;
    background-color: #f0f0f0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32rpx;
    flex-shrink: 0;
  }
}

.doctor-card {
  .doctor-text {
    display: flex;
    flex-direction: column;
    gap: 12rpx;
    
    .doctor-greeting {
      font-size: 28rpx;
      color: #333;
      line-height: 1.5;
    }
    
    .doctor-advice {
      font-size: 26rpx;
      color: #666;
      line-height: 1.5;
    }
    
    .doctor-plan {
      font-size: 26rpx;
      color: #666;
      line-height: 1.5;
    }
  }
}

.input-area {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 20rpx 30rpx;
  background-color: #fff;
  border-top: 1rpx solid #e5e5ea;
  box-sizing: border-box;
  
  .image-btn {
    width: 60rpx;
    height: 60rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #f0f0f0;
    border-radius: 30rpx;
    cursor: pointer;
    flex-shrink: 0;
    
    .image-icon {
      font-size: 36rpx;
    }
    
    &:active {
      opacity: 0.7;
      background-color: #e0e0e0;
    }
  }
  
  .chat-input {
    flex: 1;
    height: 72rpx;
    background-color: #f5f5f5;
    border-radius: 36rpx;
    padding: 0 24rpx;
    font-size: 28rpx;
    color: #333;
    
    .input-placeholder {
      color: #999;
    }
  }
  
  .send-btn {
    width: 120rpx;
    height: 72rpx;
    line-height: 72rpx;
    border-radius: 36rpx;
    background-color: #007aff;
    color: #fff;
    font-size: 28rpx;
    padding: 0;
    
    &:disabled {
      background-color: #cccccc;
      opacity: 0.6;
    }
  }
}

.video-preview-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  
  .video-preview-content {
    width: 90%;
    max-width: 750rpx;
    background-color: #000;
    border-radius: 12rpx;
    overflow: hidden;
    position: relative;
    
    .video-preview-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20rpx 30rpx;
      background-color: rgba(0, 0, 0, 0.7);
      
      .video-preview-title {
        font-size: 32rpx;
        color: #fff;
        font-weight: bold;
      }
      
      .video-close-btn {
        width: 60rpx;
        height: 60rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 48rpx;
        color: #fff;
        cursor: pointer;
        
        &:active {
          opacity: 0.7;
        }
      }
    }
    
    .video-player {
      width: 100%;
      height: 500rpx;
      background-color: #000;
    }
  }
}
</style>
