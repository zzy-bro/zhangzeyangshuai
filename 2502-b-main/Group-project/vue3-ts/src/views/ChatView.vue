<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import {
  connectSocket,
  disconnectSocket,
  sendMessage,
  onMessage,
  offMessage,
  setCurrentUserId,
  isSocketConnected
} from '@/utils/socket'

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

// 医生信息（实际应该从登录信息获取）
const doctorInfo = {
  name: '张医生',
  avatar: '👨‍⚕️',
  id: 'doctor_001' // 使用固定的医生ID，确保患者端可以匹配
}

// 患者信息（从路由参数获取）
const patientInfo = ref({
  name: (route.query.patientName as string) || '患者',
  avatar: '👤',
  id: (route.query.patientId as string) || 'patient_001' // 患者ID，如果没有路由参数则使用默认值
})

// 初始化 Socket.IO 连接
onMounted(async () => {
  await initSocketService()
})

onUnmounted(() => {
  offMessage()
  disconnectSocket()
})

/**
 * 初始化 Socket.IO 服务
 */
async function initSocketService() {
  try {
    console.log('🔄 开始初始化 Socket.IO 服务...')
    console.log('👨‍⚕️ 医生ID:', doctorInfo.id)
    console.log('👤 患者ID:', patientInfo.value.id)
    
    // 设置当前用户ID（必须在连接前设置）
    setCurrentUserId(doctorInfo.id)
    
    // 连接 Socket.IO
    await connectSocket(doctorInfo.id, {
      name: doctorInfo.name,
      avatar: doctorInfo.avatar
    })
    
    isConnected.value = true
    console.log('✅ Socket.IO 连接成功')
    
    // 监听接收消息
    onMessage(handleReceiveMessage)
    
    // 添加欢迎消息

    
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
    const doctorMessage: Message = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      content: messageToSend,
      sender: 'doctor',
      senderName: doctorInfo.name,
      avatar: doctorInfo.avatar,
      timestamp: Date.now(),
      type: 'text'
    }
    addMessage(doctorMessage)
    
    // 清空输入框
    inputText.value = ''
    
    // 通过 Socket.IO 发送消息给患者
    console.log('📤 医生端发送消息:', {
      fromUserId: doctorInfo.id,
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
const previewImage = (imageUrl: string) => {
  if (!imageUrl) return
  
  // 创建图片预览窗口
  const img = new Image()
  img.src = imageUrl
  img.onload = () => {
    // 在新窗口中打开图片
    window.open(imageUrl, '_blank')
  }
  img.onerror = () => {
    console.error('图片预览失败:', imageUrl)
    alert('图片加载失败，URL: ' + imageUrl.substring(0, 50))
  }
}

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
</script>

<template>
  <div class="page-container">
    <header class="page-header">
      <h1 class="page-title">在线咨询</h1>
      <p class="page-subtitle">与医生实时沟通，获取专业医疗建议</p>
    </header>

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
          class="message-item"
          :class="{ 'message-user': message.sender === 'user', 'message-doctor': message.sender === 'doctor' }"
        >
          <div class="message-avatar">
            {{ message.avatar || '👤' }}
          </div>
          <div class="message-content">
            <div class="message-header">
              <span class="message-sender">{{ message.senderName }}</span>
              <span class="message-time">{{ formatTime(message.timestamp) }}</span>
            </div>
            <div class="message-bubble">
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
                      @click="previewImage(img.url || img.thumb)"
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
              <!-- 文本消息 -->
              <template v-else-if="message.type === 'text' || !message.type">
                {{ message.content }}
              </template>
              <!-- 图片消息 -->
              <template v-else-if="message.type === 'image'">
                <img 
                  :src="message.imageUrl || message.content" 
                  alt="患者上传的图片"
                  class="message-image"
                  @click="previewImage(message.imageUrl || message.content)"
                  @error="(e) => {
                    console.error('图片加载失败:', message.imageUrl || message.content);
                    (e.target as HTMLImageElement).style.display = 'none';
                  }"
                />
              </template>
            </div>
          </div>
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
}

.message-item {
  display: flex;
  gap: 12px;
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

.message-doctor {
  flex-direction: row-reverse;
}

.message-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
  background: #f0f0f0;
}

.message-doctor .message-avatar {
  background: #e3f2fd;
}

.message-user .message-avatar {
  background: #e8f4eb;
}

.message-content {
  flex: 1;
  max-width: 70%;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.message-doctor .message-content {
  align-items: flex-end;
}

.message-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #6e736c;
}

.message-doctor .message-header {
  flex-direction: row-reverse;
}

.message-sender {
  font-weight: 500;
}

.message-time {
  font-size: 11px;
  opacity: 0.7;
}

.message-bubble {
  padding: 10px 14px;
  border-radius: 12px;
  background: #f0f0f0;
  color: #2d2f31;
  line-height: 1.5;
  word-wrap: break-word;
  white-space: pre-wrap;
}

.message-doctor .message-bubble {
  background: #e3f2fd;
  color: #2d2f31;
  border-bottom-right-radius: 4px;
}

.message-user .message-bubble {
  background: #f0f0f0;
  color: #2d2f31;
  border-bottom-left-radius: 4px;
}

.message-image {
  max-width: 300px;
  max-height: 300px;
  border-radius: 8px;
  cursor: pointer;
  object-fit: contain;
  display: block;
  width: 100%;
  height: auto;
}

.message-bubble {
  padding: 10px 14px;
  
  &:has(.message-image) {
    padding: 8px;
  }
  
  &:has(.patient-card) {
    padding: 16px;
  }
}

.patient-card {
  background: #fff;
  border-radius: 12px;
  
  .patient-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
    
    .patient-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #f0f0f0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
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
    }
    
    .symptom-text {
      font-size: 14px;
      color: #666;
      line-height: 1.6;
      word-wrap: break-word;
    }
  }
  
  .symptom-images {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    
    .image-item {
      width: 120px;
      height: 120px;
      border-radius: 8px;
      overflow: hidden;
      background: #f0f0f0;
      position: relative;
      cursor: pointer;
      
      .symptom-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      
      .video-badge {
        position: absolute;
        left: 8px;
        top: 8px;
        background: rgba(0, 0, 0, 0.6);
        color: #fff;
        font-size: 12px;
        padding: 4px 8px;
        border-radius: 4px;
      }
      
      .image-placeholder {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        color: #999;
        font-size: 12px;
        text-align: center;
        display: none;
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
  border-bottom-color: #2a3544;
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
