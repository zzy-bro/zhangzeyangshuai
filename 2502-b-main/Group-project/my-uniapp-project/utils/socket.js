/**
 * Socket.IO 客户端封装（uni-app 版本）
 * 用于患者端移动应用
 */

// Socket.IO 服务器地址
const SOCKET_URL = 'http://localhost:3000'

let socketInstance = null
let isConnected = false
let currentUserId = null
let ioModule = null

/**
 * 加载 socket.io-client 模块（H5 环境）
 */
async function loadSocketIOModule() {
  if (ioModule) {
    return ioModule
  }

  // #ifdef H5
  try {
    // 使用动态 import 加载 socket.io-client
    const socketIOClient = await import('socket.io-client')
    ioModule = socketIOClient.io || socketIOClient.default || socketIOClient
    return ioModule
  } catch (error) {
    console.error('❌ 加载 socket.io-client 失败:', error)
    throw new Error('无法加载 socket.io-client，请确保已安装: npm install socket.io-client')
  }
  // #endif

  // #ifndef H5
  throw new Error('当前环境不支持 Socket.IO，请使用 H5 环境')
  // #endif
}

/**
 * 连接 Socket.IO 服务器
 * @param {string} userId - 用户ID（患者ID）
 * @param {object} userInfo - 用户信息
 */
export async function connectSocket(userId, userInfo = {}) {
  if (socketInstance && isConnected) {
    return socketInstance
  }

  try {
    // #ifdef H5
    // H5 环境使用 socket.io-client
    // 先加载模块
    const io = await loadSocketIOModule()
    
    console.log('🔄 正在连接 Socket.IO 服务器...', SOCKET_URL)

    socketInstance = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      timeout: 20000
    })

    return new Promise((resolve, reject) => {
      // 连接成功
      socketInstance.on('connect', () => {
        console.log('✅ Socket.IO 连接成功:', socketInstance.id)
        isConnected = true
        currentUserId = userId

        // 发送用户上线事件
        socketInstance.emit('user:online', {
          userId,
          userInfo
        })

        resolve(socketInstance)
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
        socketInstance.emit('user:online', {
          userId,
          userInfo
        })
      })

      // 重连失败
      socketInstance.on('reconnect_failed', () => {
        console.error('❌ 重连失败')
        isConnected = false
      })
    })
    // #endif

    // #ifndef H5
    // App 和小程序环境需要使用原生 WebSocket 或第三方插件
    throw new Error('当前环境不支持 Socket.IO，请使用 H5 环境或安装原生插件')
    // #endif

  } catch (error) {
    console.error('❌ 初始化 Socket.IO 失败:', error)
    throw error
  }
}

/**
 * 断开连接
 */
export function disconnectSocket() {
  if (socketInstance) {
    // #ifdef H5
    // 发送用户下线事件
    socketInstance.emit('user:offline')
    
    socketInstance.disconnect()
    // #endif
    
    socketInstance = null
    isConnected = false
    currentUserId = null
    console.log('✅ Socket.IO 已断开连接')
  }
}

/**
 * 发送消息
 * @param {string} toUserId - 接收者用户ID（医生ID）
 * @param {string} content - 消息内容
 * @param {string} type - 消息类型
 * @param {object} extra - 额外数据
 */
export function sendMessage(toUserId, content, type = 'text', extra = {}) {
  return new Promise((resolve, reject) => {
    if (!socketInstance || !isConnected) {
      reject(new Error('Socket.IO 未连接'))
      return
    }

    if (!currentUserId) {
      reject(new Error('用户ID未设置'))
      return
    }

          // #ifdef H5
          console.log('📤 Socket.IO 发送消息:', {
            fromUserId: currentUserId,
            toUserId,
            content: content.substring(0, 50),
            type
          })

          socketInstance.emit('message:send', {
            fromUserId: currentUserId,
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
    // #endif

    // #ifndef H5
    reject(new Error('当前环境不支持发送消息'))
    // #endif
  })
}

/**
 * 监听接收消息
 * @param {function} callback - 消息回调函数
 */
export function onMessage(callback) {
  if (!socketInstance) {
    console.warn('⚠️ Socket.IO 未连接，无法监听消息')
    return
  }

  // #ifdef H5
  socketInstance.on('message:receive', (message) => {
    console.log('📨 收到消息:', message)
    if (typeof callback === 'function') {
      callback(message)
    }
  })
  // #endif
}

/**
 * 移除消息监听
 */
export function offMessage() {
  if (socketInstance) {
    // #ifdef H5
    socketInstance.off('message:receive')
    // #endif
  }
}

/**
 * 监听消息已读回执
 * @param {function} callback - 回调函数
 */
export function onMessageRead(callback) {
  if (!socketInstance) {
    return
  }

  // #ifdef H5
  socketInstance.on('message:read:ack', (data) => {
    console.log('✅ 消息已读:', data)
    if (typeof callback === 'function') {
      callback(data)
    }
  })
  // #endif
}

/**
 * 标记消息为已读
 * @param {array} messageIds - 消息ID数组
 * @param {string} fromUserId - 发送者用户ID
 */
export function markAsRead(messageIds, fromUserId) {
  if (!socketInstance || !isConnected) {
    return
  }

  if (!currentUserId) {
    return
  }

  // #ifdef H5
  socketInstance.emit('message:read', {
    messageIds,
    fromUserId,
    toUserId: currentUserId
  })
  // #endif
}

/**
 * 发送正在输入状态
 * @param {string} toUserId - 接收者用户ID
 */
export function startTyping(toUserId) {
  if (!socketInstance || !isConnected) {
    return
  }

  if (!currentUserId) {
    return
  }

  // #ifdef H5
  socketInstance.emit('typing:start', {
    fromUserId: currentUserId,
    toUserId
  })
  // #endif
}

/**
 * 停止正在输入状态
 * @param {string} toUserId - 接收者用户ID
 */
export function stopTyping(toUserId) {
  if (!socketInstance || !isConnected) {
    return
  }

  if (!currentUserId) {
    return
  }

  // #ifdef H5
  socketInstance.emit('typing:stop', {
    fromUserId: currentUserId,
    toUserId
  })
  // #endif
}

/**
 * 监听正在输入状态
 * @param {function} callback - 回调函数
 */
export function onTypingStatus(callback) {
  if (!socketInstance) {
    return
  }

  // #ifdef H5
  socketInstance.on('typing:status', (data) => {
    if (typeof callback === 'function') {
      callback(data)
    }
  })
  // #endif
}

/**
 * 检查连接状态
 */
export function isSocketConnected() {
  // #ifdef H5
  return isConnected && socketInstance && socketInstance.connected === true
  // #endif

  // #ifndef H5
  return false
  // #endif
}

/**
 * 获取 Socket 实例
 */
export function getSocketInstance() {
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
  isSocketConnected,
  getSocketInstance
}
