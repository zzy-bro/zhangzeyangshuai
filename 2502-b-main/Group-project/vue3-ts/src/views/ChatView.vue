<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  connectSocket,
  disconnectSocket,
  sendMessage,
  onMessage,
  offMessage,
  setCurrentUserId,
  isSocketConnected,
  getSocketInstance
} from '@/utils/socket'
import { useAuthStore } from '@/stores/auth'

interface PatientCardData {
  patientInfo: {
    name: string
    gender: string
    age: number
  }
  symptomDescription: string
  images: Array<{
    url: string
    type: string
    thumb?: string
  }>
}

interface Message {
  id: string
  content: string
  sender: 'user' | 'doctor'
  senderName: string
  avatar?: string
  timestamp: number
  type: 'text' | 'image' | 'file' | 'patient-card'
  imageUrl?: string
  patientCardData?: PatientCardData
}

const route = useRoute()
const messages = ref<Message[]>([])
const inputText = ref('')
const chatContainer = ref<HTMLElement | null>(null)
const isConnected = ref(false)

// 图片预览相关
const showImagePreview = ref(false)
const previewImageUrl = ref('')
const previewImageList = ref<string[]>([])
const previewCurrentIndex = ref(0)

// 患者列表相关
interface Patient {
  id: string
  name: string
  avatar?: string
  isOnline?: boolean
  lastMessage?: string
  lastMessageTime?: number
  unreadCount?: number
}

const patientList = ref<Patient[]>([])
const selectedPatientId = ref<string>('')
const searchKeyword = ref('')
// 医生在岗状态
const isOnDuty = ref(false)

// 获取登录信息
const authStore = useAuthStore()

// 医生信息（从登录信息获取）
const doctorInfo = computed(() => {
  const user = authStore.userInfo
  if (user) {
    return {
      name: user.username || user.name || '医生',
      avatar: user.avatar || '👨‍⚕️',
      id: user.id || user._id || user.userId || 'doctor_001',
      email: user.email,
      role: user.role
    }
  }
  // 如果没有登录信息，使用默认值
  return {
    name: '医生',
    avatar: '👨‍⚕️',
    id: 'doctor_001'
  }
})

// 患者信息（从路由参数或选中的患者获取）
const patientInfo = ref({
  name: (route.query.patientName as string) || '患者',
  avatar: '👤',
  id: (route.query.patientId as string) || 'patient_001' // 患者ID，如果没有路由参数则使用默认值
})

// 初始化 Socket.IO 连接
onMounted(async () => {
  // 先初始化患者列表
  initPatientList()
  // 然后初始化Socket连接
  await initSocketService()
})

onUnmounted(() => {
  // 如果还在岗，自动下岗
  if (isOnDuty.value) {
    toggleDuty(false)
  }
  offMessage()
  disconnectSocket()
})

/**
 * 初始化 Socket.IO 服务
 */
async function initSocketService() {
  try {
    const doctor = doctorInfo.value
    console.log('🔄 开始初始化 Socket.IO 服务...')
    console.log('👨‍⚕️ 医生ID:', doctor.id)
    console.log('👨‍⚕️ 医生信息:', doctor)
    console.log('👤 患者ID:', patientInfo.value.id)
    
    // 设置当前用户ID（必须在连接前设置）
    setCurrentUserId(doctor.id)
    
    // 连接 Socket.IO，传递真实的医生信息
    await connectSocket(doctor.id, {
      name: doctor.name,
      avatar: doctor.avatar,
      email: doctor.email,
      role: doctor.role,
      userId: doctor.id
    })
    
    isConnected.value = true
    console.log('✅ Socket.IO 连接成功')
    
    // 监听接收消息
    onMessage(handleReceiveMessage)
    
    // 监听上岗/下岗状态确认
    const socketInstance = getSocketInstance()
    if (socketInstance) {
      socketInstance.on('doctor:duty:success', (data: any) => {
        console.log('✅ 上岗状态更新成功:', data)
        isOnDuty.value = data.onDuty
        alert(data.onDuty ? '已上岗' : '已下岗')
      })
      
      socketInstance.on('doctor:duty:error', (error: any) => {
        console.error('❌ 上岗状态更新失败:', error)
        alert('操作失败: ' + (error.error || '未知错误'))
        // 恢复状态
        isOnDuty.value = !isOnDuty.value
      })
    }
    
    scrollToBottom()
  } catch (error: any) {
    console.error('❌ Socket.IO 初始化失败:', error)
    isConnected.value = false
    alert('连接失败: ' + (error.message || '未知错误') + '\n\n请检查后端服务是否启动')
  }
}

/**
 * 处理接收到的消息（医生端接收患者消息）
 */
function handleReceiveMessage(message: any) {
  console.log('📨 医生端收到消息:', {
    fromUserId: message.fromUserId,
    toUserId: message.toUserId,
    expectedFromUserId: patientInfo.value.id,
    expectedToUserId: doctorInfo.id,
    content: message.content,
    type: message.type,
    extra: message.extra,
    fullMessage: message
  })
  
  // 医生端接收所有发送给当前医生的消息（fromUserId 是患者ID）
  // 先不严格检查 toUserId，确保能收到消息
  if (message.toUserId === doctorInfo.id || message.fromUserId === patientInfo.value.id) {
    console.log('✅ 消息匹配成功，添加到聊天列表')
    
    // 如果是患者信息卡片类型，解析数据
    let patientCardData: PatientCardData | undefined = undefined
    if (message.type === 'patient-card') {
      try {
        patientCardData = message.extra?.patientCardData || JSON.parse(message.content)
      } catch (e) {
        console.error('解析患者信息卡片失败:', e)
      }
    }
    
    const chatMessage: Message = {
      id: message.id || Date.now().toString(),
      content: message.content || '',
      sender: 'user', // 患者发送的消息
      senderName: patientInfo.value.name,
      avatar: patientInfo.value.avatar,
      timestamp: message.timestamp || Date.now(),
      type: message.type || 'text',
      // 如果是图片消息，保存图片URL
      imageUrl: message.type === 'image' ? (message.content || message.extra?.imageUrl) : undefined,
      // 如果是患者信息卡片，保存完整数据
      patientCardData: patientCardData
    }
    
    addMessage(chatMessage)
    scrollToBottom()
  } else {
    console.warn('⚠️ 消息不匹配，已忽略:', {
      fromUserIdMatch: message.fromUserId === patientInfo.value.id,
      toUserIdMatch: message.toUserId === doctorInfo.id,
      message
    })
  }
}

/**
 * 添加消息
 */
function addMessage(message: Omit<Message, 'id' | 'timestamp'> | Message) {
  const newMessage: Message = {
    ...message,
    id: (message as Message).id || Date.now().toString() + Math.random().toString(36).substr(2, 9),
    timestamp: (message as Message).timestamp || Date.now()
  }
  messages.value.push(newMessage)
  nextTick(() => {
    scrollToBottom()
  })
}

/**
 * 发送消息（医生端发送给患者）
 */
async function sendChatMessage() {
  if (!inputText.value.trim()) {
    return
  }

  if (!isSocketConnected()) {
    alert('未连接，请稍候...')
    return
  }

  try {
    const content = inputText.value.trim()
    const messageToSend = content
    
    // 先添加到本地消息列表（乐观更新）
    const doctor = doctorInfo.value
    const doctorMessage: Message = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      content: messageToSend,
      sender: 'doctor',
      senderName: doctor.name,
      avatar: doctor.avatar,
      timestamp: Date.now(),
      type: 'text'
    }
    addMessage(doctorMessage)
    
    // 清空输入框
    inputText.value = ''
    
    // 通过 Socket.IO 发送消息给患者
    console.log('📤 医生端发送消息:', {
      fromUserId: doctor.id,
      toUserId: patientInfo.value.id,
      content: messageToSend
    })
    
    const result = await sendMessage(patientInfo.value.id, messageToSend, 'text')
    
    // 更新消息ID为服务器返回的ID（如果有）
    if (result && result.messageId) {
      const lastMessage = messages.value[messages.value.length - 1]
      if (lastMessage && lastMessage.sender === 'doctor' && lastMessage.content === messageToSend) {
        lastMessage.id = result.messageId
        lastMessage.timestamp = result.timestamp || lastMessage.timestamp
      }
    }
    
    console.log('✅ 消息发送成功（医生 -> 患者）')
  } catch (error: any) {
    console.error('发送消息失败:', error)
    // 移除刚才添加的消息
    if (messages.value.length > 0 && messages.value[messages.value.length - 1].sender === 'doctor') {
      messages.value.pop()
    }
    alert(error.message || '发送失败，请重试')
  }
}

// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (chatContainer.value) {
      chatContainer.value.scrollTop = chatContainer.value.scrollHeight
    }
  })
}

// 格式化时间
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

// 回车发送
const handleKeyPress = (e: KeyboardEvent) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    sendChatMessage()
  }
}

// 预览图片
const previewImage = (imageUrl: string, allImages?: string[]) => {
  if (!imageUrl) {
    console.warn('⚠️ 图片URL为空，无法预览')
    return
  }
  
  console.log('🖼️ 预览图片:', imageUrl, '图片列表:', allImages?.length || 0)
  
  previewImageUrl.value = imageUrl
  
  // 如果有图片列表，使用列表；否则只显示当前图片
  if (allImages && allImages.length > 0) {
    previewImageList.value = allImages
    previewCurrentIndex.value = allImages.indexOf(imageUrl)
    if (previewCurrentIndex.value === -1) {
      previewCurrentIndex.value = 0
      previewImageList.value = [imageUrl]
    }
  } else {
    previewImageList.value = [imageUrl]
    previewCurrentIndex.value = 0
  }
  
  showImagePreview.value = true
  console.log('✅ 图片预览模态框已打开')
}

// 关闭图片预览
const closeImagePreview = () => {
  showImagePreview.value = false
  previewImageUrl.value = ''
  previewImageList.value = []
  previewCurrentIndex.value = 0
}

// 切换上一张图片
const prevImage = () => {
  if (previewCurrentIndex.value > 0) {
    previewCurrentIndex.value--
    previewImageUrl.value = previewImageList.value[previewCurrentIndex.value]
  }
}

// 切换下一张图片
const nextImage = () => {
  if (previewCurrentIndex.value < previewImageList.value.length - 1) {
    previewCurrentIndex.value++
    previewImageUrl.value = previewImageList.value[previewCurrentIndex.value]
  }
}

// 键盘事件处理（ESC关闭，左右箭头切换）
const handleKeyDown = (e: KeyboardEvent) => {
  if (!showImagePreview.value) return
  
  if (e.key === 'Escape') {
    closeImagePreview()
  } else if (e.key === 'ArrowLeft') {
    prevImage()
  } else if (e.key === 'ArrowRight') {
    nextImage()
  }
}

// 监听键盘事件
onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})

// 处理图片加载错误
const handleImageError = (e: Event, imgData?: any) => {
  const img = e.target as HTMLImageElement
  console.error('图片加载失败:', {
    src: img.src.substring(0, 100),
    imgData: imgData
  })
  
  // 如果是base64图片，尝试直接设置
  if (imgData && (imgData.url || imgData.thumb)) {
    const imageUrl = imgData.url || imgData.thumb
    if (imageUrl.startsWith('data:')) {
      img.src = imageUrl
      return
    }
  }
  
  img.style.display = 'none'
  // 显示占位符
  const placeholder = img.parentElement?.querySelector('.image-placeholder')
  if (placeholder) {
    (placeholder as HTMLElement).style.display = 'block'
    ;(placeholder as HTMLElement).textContent = '图片加载失败'
  }
}

// 处理图片加载成功
const handleImageLoad = (e: Event) => {
  const img = e.target as HTMLImageElement
  console.log('图片加载成功:', img.src)
}

// 获取所有图片消息的URL列表（用于预览时切换）
const getAllImageUrls = (): string[] => {
  return messages.value
    .filter(msg => msg.type === 'image')
    .map(msg => msg.imageUrl || msg.content)
    .filter(url => url && url.trim() !== '')
}

// 获取头像颜色（根据患者ID生成固定颜色）
function getAvatarColor(patientId: string): string {
  const colors = [
    '#9C27B0', // 紫色
    '#2196F3', // 蓝色
    '#4CAF50', // 绿色
    '#FF9800', // 橙色
    '#F44336', // 红色
    '#00BCD4', // 青色
    '#E91E63', // 粉色
    '#795548'  // 棕色
  ]
  // 根据ID的hash值选择颜色
  let hash = 0
  for (let i = 0; i < patientId.length; i++) {
    hash = patientId.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

/**
 * 初始化患者列表（模拟数据，实际应该从API获取）
 */
function initPatientList() {
  // 模拟患者列表数据
  patientList.value = [
    { id: 'patient_001', name: '王先生', avatar: '👤', isOnline: true, lastMessage: '您好，我想咨询一下', lastMessageTime: Date.now() - 1000 * 60 * 5 },
    { id: 'patient_002', name: '李女士', avatar: '👤', isOnline: true, lastMessage: '谢谢医生', lastMessageTime: Date.now() - 1000 * 60 * 10 },
    { id: 'patient_003', name: '张先生', avatar: '👤', isOnline: false, lastMessage: '好的，我明白了', lastMessageTime: Date.now() - 1000 * 60 * 30 },
  ]
  
  // 如果有路由参数，选中对应的患者
  const routePatientId = route.query.patientId as string
  if (routePatientId) {
    selectedPatientId.value = routePatientId
    const patient = patientList.value.find(p => p.id === routePatientId)
    if (patient) {
      patientInfo.value = {
        name: patient.name,
        avatar: patient.avatar || '👤',
        id: patient.id
      }
    }
  } else if (patientList.value.length > 0) {
    // 默认选中第一个患者
    selectedPatientId.value = patientList.value[0].id
    const firstPatient = patientList.value[0]
    patientInfo.value = {
      name: firstPatient.name,
      avatar: firstPatient.avatar || '👤',
      id: firstPatient.id
    }
  }
}

/**
 * 选择患者
 */
function selectPatient(patient: Patient) {
  selectedPatientId.value = patient.id
  patientInfo.value = {
    name: patient.name,
    avatar: patient.avatar || '👤',
    id: patient.id
  }
  
  // 清空当前消息列表
  messages.value = []
  
  // 重新初始化Socket连接（切换患者）
  initSocketService()
}

/**
 * 获取患者名称首字母（用于头像）
 */
function getPatientInitial(name: string): string {
  if (!name) return '?'
  // 提取中文或英文首字母
  const firstChar = name.charAt(0)
  if (/[\u4e00-\u9fa5]/.test(firstChar)) {
    return firstChar
  } else if (/[a-zA-Z]/.test(firstChar)) {
    return firstChar.toUpperCase()
  }
  return '?'
}

/**
 * 格式化时间
 */
function formatLastMessageTime(timestamp?: number): string {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}

/**
 * 过滤患者列表
 */
const filteredPatientList = computed(() => {
  if (!searchKeyword.value.trim()) {
    return patientList.value
  }
  const keyword = searchKeyword.value.toLowerCase()
  return patientList.value.filter(patient => 
    patient.name.toLowerCase().includes(keyword) ||
    patient.id.toLowerCase().includes(keyword)
  )
})

/**
 * 切换上岗/下岗状态
 */
async function toggleDuty(onDuty: boolean) {
  try {
    const doctor = doctorInfo.value
    const socketInstance = getSocketInstance()
    
    if (!socketInstance || !isConnected.value) {
      alert('未连接，请先连接Socket.IO')
      return
    }
    
    // 发送上岗/下岗事件
    socketInstance.emit('doctor:duty', {
      doctorId: doctor.id,
      onDuty: onDuty,
      doctorInfo: {
        name: doctor.name,
        avatar: doctor.avatar,
        email: doctor.email,
        role: doctor.role
      }
    })
    
    // 注意：实际状态由服务器确认后更新（通过doctor:duty:success事件）
    // 这里先乐观更新
    isOnDuty.value = onDuty
    
    console.log(`📤 发送${onDuty ? '上岗' : '下岗'}请求:`, doctor.id)
  } catch (error: any) {
    console.error('切换上岗状态失败:', error)
    alert('操作失败: ' + (error.message || '未知错误'))
  }
}

</script>

<template>
  <div class="page-container">
    <header class="page-header">
      <h1 class="page-title">在线咨询</h1>
      <p class="page-subtitle">与医生实时沟通，获取专业医疗建议</p>
    </header>

    <div class="chat-layout">
      <!-- 左侧患者列表 -->
      <div class="patient-list-panel">
        <div class="patient-list-header">
          <h3 class="patient-list-title">用户列表</h3>
          <div class="duty-controls">
            <button 
              v-if="!isOnDuty"
              class="duty-btn duty-on"
              @click.stop="toggleDuty(true)"
            >
              上岗
            </button>
            <button 
              v-else
              class="duty-btn duty-off"
              @click.stop="toggleDuty(false)"
            >
              下岗
            </button>
          </div>
        </div>
        <div class="patient-list-search">
          <input
            v-model="searchKeyword"
            type="text"
            placeholder="搜索用户..."
            class="search-input"
          />
        </div>
        <div class="patient-list-content">
          <div
            v-for="patient in filteredPatientList"
            :key="patient.id"
            class="patient-item"
            :class="{ active: selectedPatientId === patient.id }"
            @click="selectPatient(patient)"
          >
            <div class="patient-status" :class="{ online: patient.isOnline }"></div>
            <div class="patient-avatar-circle" :style="{ backgroundColor: getAvatarColor(patient.id) }">
              {{ getPatientInitial(patient.name) }}
            </div>
            <div class="patient-info">
              <div class="patient-name-row">
                <span class="patient-name-text">{{ patient.name }}</span>
              </div>
              <div v-if="patient.lastMessage" class="patient-last-message">
                {{ patient.lastMessage }}
              </div>
            </div>
            <div v-if="patient.unreadCount && patient.unreadCount > 0" class="patient-unread">
              {{ patient.unreadCount > 99 ? '99+' : patient.unreadCount }}
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧聊天区域 -->
      <div class="chat-wrapper">
        <!-- 聊天状态栏 -->
        <div class="chat-status-bar">
          <div class="status-indicator" :class="{ connected: isConnected }"></div>
          <span class="status-text">
            {{ isConnected ? '在线' : '连接中...' }}
          </span>
          <span class="doctor-name">{{ doctorInfo.name }}</span>
          <span class="patient-name">与 {{ patientInfo.name }} 的对话</span>
        </div>

      <!-- 聊天消息区域 -->
      <div ref="chatContainer" class="chat-messages">
        <div
          v-for="message in messages"
          :key="message.id"
          class="message-wrapper"
          :class="message.sender === 'user' ? 'user-wrapper' : 'doctor-wrapper'"
        >
          <!-- 患者头像（左侧） -->
          <div v-if="message.sender === 'user'" class="user-avatar">👤</div>
          
          <!-- 消息卡片 -->
          <div class="message-card" :class="message.sender === 'user' ? 'user-message' : 'doctor-message'">
            <!-- 患者信息卡片 -->
            <template v-if="message.type === 'patient-card' && message.patientCardData">
              <div class="patient-card">
                <div class="patient-header">
                  <div class="patient-avatar">👤</div>
                  <span class="patient-info">
                    {{ message.patientCardData.patientInfo.name }} 
                    {{ message.patientCardData.patientInfo.gender }} | 
                    {{ message.patientCardData.patientInfo.age }}岁
                  </span>
                </div>
                <div class="symptom-section" v-if="message.patientCardData.symptomDescription">
                  <div class="symptom-label">症状描述:</div>
                  <div class="symptom-text">{{ message.patientCardData.symptomDescription }}</div>
                </div>
                <div class="symptom-images" v-if="message.patientCardData.images && message.patientCardData.images.length > 0">
                  <div
                    v-for="(img, index) in message.patientCardData.images"
                    :key="index"
                    class="image-item"
                    @click="previewImage(img.url || img.thumb, message.patientCardData.images.map(i => i.url || i.thumb))"
                  >
                    <img 
                      :src="img.thumb || img.url" 
                      :alt="`图片 ${index + 1}`" 
                      class="symptom-img"
                      @error="(e) => handleImageError(e, img)"
                      @load="handleImageLoad"
                    />
                    <div v-if="img.type === 'video'" class="video-badge">视频</div>
                    <div v-if="!img.thumb && !img.url" class="image-placeholder">图片加载中...</div>
                  </div>
                </div>
              </div>
            </template>
            
            <!-- 普通消息（文本或图片） -->
            <template v-else>
              <!-- 文本内容 -->
              <div v-if="message.type === 'text' || !message.type" class="message-text">
                {{ message.content }}
              </div>
              <!-- 图片内容 -->
              <div v-if="message.type === 'image'" class="message-image-wrapper">
                <img 
                  :src="message.imageUrl || message.content" 
                  alt="图片"
                  class="message-image"
                  @click="previewImage(message.imageUrl || message.content, getAllImageUrls())"
                  @error="(e) => {
                    console.error('图片加载失败:', message.imageUrl || message.content);
                    (e.target as HTMLImageElement).style.display = 'none';
                  }"
                />
              </div>
            </template>
          </div>
          
          <!-- 医生头像（右侧） -->
          <div v-if="message.sender === 'doctor'" class="doctor-avatar">👨‍⚕️</div>
        </div>
      </div>

        <!-- 输入区域 -->
        <div class="chat-input-area">
        <div class="input-wrapper">
          <textarea
            v-model="inputText"
            class="chat-input"
            placeholder="输入消息..."
            rows="1"
            @keydown="handleKeyPress"
            @input="(e) => {
              const target = e.target as HTMLTextAreaElement
              target.style.height = 'auto'
              target.style.height = target.scrollHeight + 'px'
            }"
          ></textarea>
          <button
            class="send-button"
            :disabled="!inputText.trim() || !isConnected"
            @click="sendChatMessage"
          >
            发送
          </button>
        </div>
          <div class="input-tips">
            <span>按 Enter 发送，Shift + Enter 换行</span>
          </div>
        </div>

        <!-- 图片预览模态框 -->
        <div v-if="showImagePreview" class="image-preview-modal" @click="closeImagePreview">
        <div class="image-preview-content" @click.stop>
          <div class="image-preview-header">
            <span class="image-preview-title">
              图片预览 ({{ previewCurrentIndex + 1 }}/{{ previewImageList.length }})
            </span>
            <button class="image-preview-close" @click="closeImagePreview">×</button>
          </div>
          <div class="image-preview-body">
            <button 
              v-if="previewImageList.length > 1 && previewCurrentIndex > 0"
              class="image-preview-nav image-preview-prev"
              @click.stop="prevImage"
            >
              ‹
            </button>
            <img 
              :src="previewImageUrl" 
              alt="预览图片"
              class="image-preview-img"
              @error="() => {
                console.error('图片加载失败:', previewImageUrl)
                alert('图片加载失败')
              }"
            />
            <button 
              v-if="previewImageList.length > 1 && previewCurrentIndex < previewImageList.length - 1"
              class="image-preview-nav image-preview-next"
              @click.stop="nextImage"
            >
              ›
            </button>
          </div>
          <div class="image-preview-footer" v-if="previewImageList.length > 1">
            <div class="image-preview-dots">
              <span
                v-for="(img, index) in previewImageList"
                :key="index"
                class="image-preview-dot"
                :class="{ active: index === previewCurrentIndex }"
                @click.stop="previewCurrentIndex = index; previewImageUrl = img"
              ></span>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #f5f7f4;
  padding: 24px;
  display: flex;
  flex-direction: column;
}

/* 聊天布局 */
.chat-layout {
  display: flex;
  gap: 24px;
  flex: 1;
  min-height: 0;
}

/* 左侧患者列表面板 */
.patient-list-panel {
  width: 320px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.patient-list-header {
  padding: 20px;
  border-bottom: 1px solid #e9ecef;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.duty-controls {
  display: flex;
  align-items: center;
}

.duty-btn {
  padding: 6px 16px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.duty-btn.duty-on {
  background-color: #4CAF50;
  color: #fff;
}

.duty-btn.duty-on:hover {
  background-color: #45a049;
}

.duty-btn.duty-off {
  background-color: #f44336;
  color: #fff;
}

.duty-btn.duty-off:hover {
  background-color: #da190b;
}

.patient-list-title {
  font-size: 18px;
  font-weight: 600;
  color: #2d2f31;
  margin: 0;
}

.patient-list-search {
  padding: 16px 20px;
  border-bottom: 1px solid #e9ecef;
}

.search-input {
  width: 100%;
  padding: 10px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: #007aff;
}

.patient-list-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.patient-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  cursor: pointer;
  transition: background-color 0.2s;
  position: relative;
}

.patient-item:hover {
  background-color: #f8f9fa;
}

.patient-item.active {
  background-color: #e3f2fd;
}

.patient-status {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: #c0c4cc;
  flex-shrink: 0;
}

.patient-status.online {
  background-color: #4CAF50;
}

.patient-avatar-circle {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  flex-shrink: 0;
}

.patient-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.patient-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.patient-name-text {
  font-size: 15px;
  font-weight: 500;
  color: #2d2f31;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.patient-last-message {
  font-size: 13px;
  color: #6e736c;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.patient-unread {
  background-color: #f44336;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 12px;
  min-width: 20px;
  text-align: center;
  flex-shrink: 0;
}

.page-header {
  margin-bottom: 24px;
}

.page-title {
  font-size: 28px;
  font-weight: 600;
  color: #2d2f31;
  margin: 0 0 8px 0;
}

.page-subtitle {
  font-size: 14px;
  color: #6e736c;
  margin: 0;
}

.chat-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  min-height: 600px;
  max-height: calc(100vh - 200px);
}

.chat-status-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #dc3545;
  animation: pulse 2s infinite;
}

.status-indicator.connected {
  background: #28a745;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.status-text {
  font-size: 12px;
  color: #6e736c;
}

.doctor-name {
  font-size: 14px;
  font-weight: 500;
  color: #2d2f31;
}

.patient-name {
  margin-left: auto;
  font-size: 12px;
  color: #6e736c;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background-color: #f6f7fb;
}

.message-wrapper {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 20px;
  width: 100%;
  animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 患者消息（左侧） */
.user-wrapper {
  justify-content: flex-start;
  align-self: flex-start;
}

.user-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background-color: #e8f4eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}

/* 医生消息（右侧） */
.doctor-wrapper {
  justify-content: flex-end;
  flex-direction: row-reverse;
  align-self: flex-end;
  margin-left: auto;
  width: fit-content;
  max-width: 85%;
}

.doctor-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background-color: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}

/* 消息卡片 */
.message-card {
  max-width: 70%;
  border-radius: 20px;
  padding: 15px 20px;
  word-wrap: break-word;
  white-space: pre-wrap;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
  background-color: #fff;
}

/* 患者消息卡片（左侧，灰色背景） */
.user-message {
  background-color: #f0f0f0 !important;
  color: #333;
  border-bottom-left-radius: 4px;
}

/* 医生消息卡片（右侧，蓝色背景） */
.doctor-message {
  background-color: #007aff !important;
  color: #fff;
  border-bottom-right-radius: 4px;
}

/* 文本消息 */
.message-text {
  font-size: 14px;
  line-height: 1.5;
  color: inherit;
}

.user-message .message-text {
  color: #333 !important;
}

.doctor-message .message-text {
  color: #fff !important;
}

/* 图片消息 */
.message-image-wrapper {
  margin: -4px;
}

.message-image {
  max-width: 300px;
  max-height: 300px;
  border-radius: 12px;
  cursor: pointer;
  object-fit: cover;
  display: block;
  width: 100%;
  height: auto;
  transition: opacity 0.2s, transform 0.2s;
  user-select: none;
  -webkit-user-select: none;
}

.message-image:hover {
  opacity: 0.9;
  transform: scale(1.02);
}

.message-image:active {
  opacity: 0.8;
}

.patient-card {
  background: transparent;
  border-radius: 0;
  padding: 0;
  
  .patient-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
    
    .patient-avatar {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: #f0f0f0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      flex-shrink: 0;
    }
    
    .patient-info {
      font-size: 14px;
      color: #333;
      font-weight: 500;
    }
  }
  
  .symptom-section {
    margin-bottom: 16px;
    
    .symptom-label {
      font-size: 14px;
      color: #333;
      font-weight: 600;
      margin-bottom: 8px;
      display: block;
    }
    
    .symptom-text {
      font-size: 14px;
      color: #666;
      line-height: 1.6;
      word-wrap: break-word;
      display: block;
    }
  }
  
  .symptom-images {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    
    .image-item {
      width: 80px;
      height: 80px;
      border-radius: 8px;
      overflow: hidden;
      background: #f0f0f0;
      position: relative;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
      
      &:hover {
        transform: scale(1.05);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      }
      
      .symptom-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      
      .video-badge {
        position: absolute;
        left: 4px;
        top: 4px;
        background: rgba(0, 0, 0, 0.7);
        color: #fff;
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 4px;
        z-index: 1;
      }
      
      .image-placeholder {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        color: #999;
        font-size: 12px;
        text-align: center;
      }
    }
  }
}

.message-user {
  /* 患者消息显示在左侧（正常方向） */
}

.chat-input-area {
  border-top: 1px solid #e9ecef;
  padding: 16px;
  background: #f8f9fa;
}

.input-wrapper {
  display: flex;
  gap: 12px;
  align-items: flex-end;
}

.chat-input {
  flex: 1;
  padding: 10px 14px;
  border: 1px solid #dee2e6;
  border-radius: 8px;
  font-size: 14px;
  font-family: inherit;
  resize: none;
  max-height: 120px;
  overflow-y: auto;
  background: #ffffff;
  transition: border-color 0.2s;
}

.chat-input:focus {
  outline: none;
  border-color: #46c266;
}

.send-button {
  padding: 10px 24px;
  background: #46c266;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
  white-space: nowrap;
}

.send-button:hover:not(:disabled) {
  background: #3da855;
}

.send-button:disabled {
  background: #cccccc;
  cursor: not-allowed;
}

.input-tips {
  margin-top: 8px;
  font-size: 12px;
  color: #6e736c;
  text-align: center;
}

/* 滚动条样式 */
.chat-messages::-webkit-scrollbar {
  width: 6px;
}

.chat-messages::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.chat-messages::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.chat-messages::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* 暗色模式 */
:global(.dark) .page-container {
  background: #1a1f2e;
}

:global(.dark) .chat-wrapper {
  background: #16202d;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

:global(.dark) .chat-status-bar {
  background: #1e2a3a;
}

/* 图片预览模态框样式 */
.image-preview-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  animation: fadeIn 0.2s ease-in;
}

.image-preview-content {
  position: relative;
  width: 90%;
  max-width: 1200px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  background: #000;
  border-radius: 8px;
  overflow: hidden;
}

.image-preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: rgba(0, 0, 0, 0.8);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

/* 图片预览模态框样式 */
.image-preview-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  animation: fadeIn 0.2s ease-in;
}

.image-preview-content {
  position: relative;
  width: 90%;
  max-width: 1200px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  background: #000;
  border-radius: 8px;
  overflow: hidden;
}

.image-preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: rgba(0, 0, 0, 0.8);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.image-preview-title {
  color: #fff;
  font-size: 16px;
  font-weight: 500;
}

.image-preview-close {
  width: 32px;
  height: 32px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 24px;
  line-height: 1;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
}

.image-preview-close:hover {
  background: rgba(255, 255, 255, 0.2);
}

.image-preview-body {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  max-height: calc(90vh - 120px);
  overflow: hidden;
}

.image-preview-img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  display: block;
}

.image-preview-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 48px;
  height: 48px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 32px;
  line-height: 1;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  z-index: 10;
}

.image-preview-nav:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: translateY(-50%) scale(1.1);
}

.image-preview-prev {
  left: 20px;
}

.image-preview-next {
  right: 20px;
}

.image-preview-footer {
  padding: 16px 20px;
  background: rgba(0, 0, 0, 0.8);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.image-preview-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.image-preview-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  cursor: pointer;
  transition: all 0.2s;
}

.image-preview-dot.active {
  background: #fff;
  width: 24px;
  border-radius: 4px;
}

.image-preview-dot:hover {
  background: rgba(255, 255, 255, 0.5);
}

/* 暗色模式下的图片预览 */
:global(.dark) .image-preview-modal {
  background-color: rgba(0, 0, 0, 0.95);
}

:global(.dark) .status-text,
:global(.dark) .doctor-name {
  color: #e0e6ed;
}

:global(.dark) .message-bubble {
  background: #1e2a3a;
  color: #e0e6ed;
}

:global(.dark) .message-user .message-bubble {
  background: #46c266;
  color: #ffffff;
}

:global(.dark) .message-doctor .message-bubble {
  background: #2a3544;
  color: #e0e6ed;
}

:global(.dark) .chat-input-area {
  background: #1e2a3a;
  border-top-color: #2a3544;
}

:global(.dark) .chat-input {
  background: #16202d;
  border-color: #2a3544;
  color: #e0e6ed;
}

:global(.dark) .input-tips {
  color: #9eb3c7;
}

@media (max-width: 768px) {
  .page-container {
    padding: 16px;
  }

  .message-content {
    max-width: 85%;
  }

  .chat-wrapper {
    max-height: calc(100vh - 150px);
  }
}
</style>
