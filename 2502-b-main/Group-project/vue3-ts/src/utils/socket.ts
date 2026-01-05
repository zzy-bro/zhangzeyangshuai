/**
 * Socket.IO 客户端封装（Vue3 Web 版本）
 * 用于医生端后台管理系统
 */

import { io, Socket } from 'socket.io-client'

// Socket.IO 服务器地址
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000'

let socketInstance: Socket | null = null
let isConnected = false

/**
 * 连接 Socket.IO 服务器
 * @param userId - 用户ID（医生ID）
 * @param userInfo - 用户信息
 */
export function connectSocket(userId: string, userInfo: { name: string; avatar?: string; email?: string; role?: string; gender?: string; age?: number; userId?: string }) {
  return new Promise<Socket>((resolve, reject) => {
    // 如果已经连接且是同一个用户，直接返回
    if (socketInstance && isConnected && socketInstance.connected) {
      console.log('✅ Socket已连接，复用现有连接')
      resolve(socketInstance)
      return
    }
    
    // 如果存在实例但未连接，先断开再重新连接
    if (socketInstance && !isConnected) {
      console.log('🔄 Socket实例存在但未连接，重新连接...')
      socketInstance.disconnect()
      socketInstance = null
    }

    try {
      console.log('🔄 正在连接 Socket.IO 服务器...', SOCKET_URL)

      socketInstance = io(SOCKET_URL, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
        timeout: 20000
      })

      // 连接成功
      socketInstance.on('connect', () => {
        console.log('✅ Socket.IO 连接成功:', socketInstance?.id)
        isConnected = true

        // 发送用户上线事件
        socketInstance?.emit('user:online', {
          userId,
          userInfo
        })

        resolve(socketInstance!)
      })

      // 用户上线成功
      socketInstance.on('user:online:success', (data) => {
        console.log('✅ 用户上线成功:', data)
        console.log('📋 当前在线用户:', data.onlineUsers)
      })

      // 连接错误
      socketInstance.on('connect_error', (error) => {
        console.error('❌ Socket.IO 连接错误:', error)
        isConnected = false
        reject(error)
      })

      // 断开连接
      socketInstance.on('disconnect', (reason) => {
        console.log('⚠️ Socket.IO 断开连接:', reason)
        isConnected = false
      })

      // 重连中
      socketInstance.on('reconnect_attempt', (attemptNumber) => {
        console.log(`🔄 正在重连... (${attemptNumber})`)
      })

      // 重连成功
      socketInstance.on('reconnect', (attemptNumber) => {
        console.log(`✅ 重连成功 (尝试 ${attemptNumber} 次)`)
        isConnected = true

        // 重新发送用户上线事件
        socketInstance?.emit('user:online', {
          userId,
          userInfo
        })
      })

      // 重连失败
      socketInstance.on('reconnect_failed', () => {
        console.error('❌ 重连失败')
        isConnected = false
      })

    } catch (error) {
      console.error('❌ 初始化 Socket.IO 失败:', error)
      reject(error)
    }
  })
}

/**
 * 断开连接
 */
export function disconnectSocket() {
  if (socketInstance) {
    // 发送用户下线事件
    socketInstance.emit('user:offline')
    
    socketInstance.disconnect()
    socketInstance = null
    isConnected = false
    console.log('✅ Socket.IO 已断开连接')
  }
}

/**
 * 发送消息
 * @param toUserId - 接收者用户ID（患者ID）
 * @param content - 消息内容
 * @param type - 消息类型
 * @param extra - 额外数据
 */
export function sendMessage(
  toUserId: string,
  content: string,
  type: string = 'text',
  extra: any = {}
): Promise<{ messageId: string; timestamp: number }> {
  return new Promise((resolve, reject) => {
    if (!socketInstance || !isConnected) {
      reject(new Error('Socket.IO 未连接'))
      return
    }

    const fromUserId = getCurrentUserId()
    if (!fromUserId) {
      reject(new Error('用户ID未设置'))
      return
    }

    console.log('📤 Socket.IO 发送消息:', {
      fromUserId,
      toUserId,
      content: content.substring(0, 50),
      type
    })

    socketInstance.emit('message:send', {
      fromUserId,
      toUserId,
      content,
      type,
      extra
    })

    // 等待发送成功确认
    const timeout = setTimeout(() => {
      reject(new Error('发送消息超时'))
    }, 10000)

    socketInstance.once('message:sent', (data) => {
      clearTimeout(timeout)
      resolve(data)
    })

    socketInstance.once('message:error', (error) => {
      clearTimeout(timeout)
      reject(new Error(error.error || '发送消息失败'))
    })
  })
}

/**
 * 监听接收消息
 * @param callback - 消息回调函数
 */
export function onMessage(callback: (message: any) => void) {
  if (!socketInstance) {
    console.warn('⚠️ Socket.IO 未连接，无法监听消息')
    return
  }

  // 先移除旧的监听器，避免重复注册
  socketInstance.off('message:receive')
  
  socketInstance.on('message:receive', (message) => {
    console.log('📨 收到消息:', message)
    callback(message)
  })
}

/**
 * 移除消息监听
 */
export function offMessage() {
  if (socketInstance) {
    socketInstance.off('message:receive')
  }
}

/**
 * 监听消息已读回执
 * @param callback - 回调函数
 */
export function onMessageRead(callback: (data: any) => void) {
  if (!socketInstance) {
    return
  }

  socketInstance.on('message:read:ack', (data) => {
    console.log('✅ 消息已读:', data)
    callback(data)
  })
}

/**
 * 标记消息为已读
 * @param messageIds - 消息ID数组
 * @param fromUserId - 发送者用户ID
 */
export function markAsRead(messageIds: string[], fromUserId: string) {
  if (!socketInstance || !isConnected) {
    return
  }

  const toUserId = getCurrentUserId()
  if (!toUserId) {
    return
  }

  socketInstance.emit('message:read', {
    messageIds,
    fromUserId,
    toUserId
  })
}

/**
 * 发送正在输入状态
 * @param toUserId - 接收者用户ID
 */
export function startTyping(toUserId: string) {
  if (!socketInstance || !isConnected) {
    return
  }

  const fromUserId = getCurrentUserId()
  if (!fromUserId) {
    return
  }

  socketInstance.emit('typing:start', {
    fromUserId,
    toUserId
  })
}

/**
 * 停止正在输入状态
 * @param toUserId - 接收者用户ID
 */
export function stopTyping(toUserId: string) {
  if (!socketInstance || !isConnected) {
    return
  }

  const fromUserId = getCurrentUserId()
  if (!fromUserId) {
    return
  }

  socketInstance.emit('typing:stop', {
    fromUserId,
    toUserId
  })
}

/**
 * 监听正在输入状态
 * @param callback - 回调函数
 */
export function onTypingStatus(callback: (data: { fromUserId: string; isTyping: boolean }) => void) {
  if (!socketInstance) {
    return
  }

  socketInstance.on('typing:status', (data) => {
    callback(data)
  })
}

/**
 * 获取当前用户ID（从 socket 实例中获取，需要存储）
 */
let currentUserId: string | null = null

export function setCurrentUserId(userId: string) {
  currentUserId = userId
}

function getCurrentUserId(): string | null {
  return currentUserId
}

/**
 * 检查连接状态
 */
export function isSocketConnected(): boolean {
  return isConnected && socketInstance?.connected === true
}

/**
 * 获取 Socket 实例
 */
export function getSocketInstance(): Socket | null {
  return socketInstance
}

export default {
  connectSocket,
  disconnectSocket,
  sendMessage,
  onMessage,
  offMessage,
  onMessageRead,
  markAsRead,
  startTyping,
  stopTyping,
  onTypingStatus,
  setCurrentUserId,
  isSocketConnected,
  getSocketInstance
}

