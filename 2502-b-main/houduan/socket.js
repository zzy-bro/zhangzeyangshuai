/**
 * Socket.IO 实时通信服务
 */

const { Server } = require('socket.io');
const http = require('http');

// 存储在线用户
const onlineUsers = new Map(); // userId -> socketId
const userSockets = new Map(); // socketId -> userId

/**
 * 初始化 Socket.IO 服务
 * @param {http.Server} server - HTTP 服务器实例
 * @returns {Server} Socket.IO 服务器实例
 */
function initSocketIO(server) {
  const io = new Server(server, {
    cors: {
      origin: '*', // 生产环境应该限制为特定域名
      methods: ['GET', 'POST'],
      credentials: true
    },
    transports: ['websocket', 'polling']
  });

  io.on('connection', (socket) => {
    console.log('✅ 新用户连接:', socket.id);

    // 用户上线
    socket.on('user:online', (data) => {
      const { userId, userInfo } = data;
      
      if (userId) {
        onlineUsers.set(userId, socket.id);
        userSockets.set(socket.id, userId);
        
        console.log(`👤 用户上线: ${userId} (${userInfo?.name || '未知'})`);
        console.log(`📋 当前在线用户列表:`, Array.from(onlineUsers.keys()));
        console.log(`🔗 Socket 映射:`, Array.from(onlineUsers.entries()));
        
        // 通知用户上线成功
        socket.emit('user:online:success', {
          userId,
          onlineUsers: Array.from(onlineUsers.keys())
        });

        // 广播用户上线（可选）
        socket.broadcast.emit('user:online:broadcast', {
          userId,
          userInfo
        });
      } else {
        console.warn('⚠️ 用户上线时缺少 userId');
      }
    });

    // 用户下线
    socket.on('user:offline', () => {
      const userId = userSockets.get(socket.id);
      if (userId) {
        onlineUsers.delete(userId);
        userSockets.delete(socket.id);
        console.log(`👋 用户下线: ${userId}`);
        
        // 广播用户下线
        socket.broadcast.emit('user:offline:broadcast', {
          userId
        });
      }
    });

    // 发送消息
    socket.on('message:send', async (data) => {
      try {
        const { fromUserId, toUserId, content, type = 'text', extra } = data;

        if (!fromUserId || !toUserId || !content) {
          socket.emit('message:error', {
            error: '缺少必要参数: fromUserId, toUserId, content'
          });
          return;
        }

        const message = {
          id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          fromUserId,
          toUserId,
          content,
          type,
          extra: extra || {},
          timestamp: Date.now(),
          status: 'sent'
        };

        console.log(`📨 消息发送: ${fromUserId} -> ${toUserId}`, {
          content: content.substring(0, 50) + (content.length > 50 ? '...' : ''),
          type
        });

        // TODO: 保存消息到数据库
        // await saveMessageToDB(message);

        // 发送给接收者
        const targetSocketId = onlineUsers.get(toUserId);
        console.log(`🔍 查找接收者 ${toUserId} 的 Socket ID:`, {
          targetSocketId,
          onlineUsers: Array.from(onlineUsers.entries())
        });
        
        if (targetSocketId) {
          io.to(targetSocketId).emit('message:receive', message);
          console.log(`✅ 消息已送达: ${toUserId} (Socket ID: ${targetSocketId})`);
        } else {
          console.log(`⚠️ 用户 ${toUserId} 不在线，消息将保存到数据库`);
          console.log(`📋 当前在线用户:`, Array.from(onlineUsers.keys()));
          // TODO: 保存离线消息
        }

        // 确认发送成功
        socket.emit('message:sent', {
          messageId: message.id,
          timestamp: message.timestamp
        });

      } catch (error) {
        console.error('❌ 处理消息失败:', error);
        socket.emit('message:error', {
          error: error.message || '发送消息失败'
        });
      }
    });

    // 已读回执
    socket.on('message:read', (data) => {
      const { messageIds, fromUserId, toUserId } = data;
      
      if (messageIds && Array.isArray(messageIds)) {
        console.log(`✅ 消息已读: ${toUserId} 已读来自 ${fromUserId} 的 ${messageIds.length} 条消息`);
        
        // 通知发送者消息已读
        const senderSocketId = onlineUsers.get(fromUserId);
        if (senderSocketId) {
          io.to(senderSocketId).emit('message:read:ack', {
            messageIds,
            readBy: toUserId,
            readAt: Date.now()
          });
        }

        // TODO: 更新数据库中的消息状态
      }
    });

    // 输入状态（正在输入）
    socket.on('typing:start', (data) => {
      const { fromUserId, toUserId } = data;
      const targetSocketId = onlineUsers.get(toUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('typing:status', {
          fromUserId,
          isTyping: true
        });
      }
    });

    socket.on('typing:stop', (data) => {
      const { fromUserId, toUserId } = data;
      const targetSocketId = onlineUsers.get(toUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('typing:status', {
          fromUserId,
          isTyping: false
        });
      }
    });

    // 断开连接
    socket.on('disconnect', () => {
      const userId = userSockets.get(socket.id);
      if (userId) {
        onlineUsers.delete(userId);
        userSockets.delete(socket.id);
        console.log(`👋 用户断开连接: ${userId}`);
        
        // 广播用户下线
        socket.broadcast.emit('user:offline:broadcast', {
          userId
        });
      } else {
        console.log(`👋 未注册用户断开连接: ${socket.id}`);
      }
    });

    // 错误处理
    socket.on('error', (error) => {
      console.error('❌ Socket 错误:', error);
    });
  });

  console.log('✅ Socket.IO 服务已启动');
  return io;
}

/**
 * 获取在线用户列表
 */
function getOnlineUsers() {
  return Array.from(onlineUsers.keys());
}

/**
 * 检查用户是否在线
 */
function isUserOnline(userId) {
  return onlineUsers.has(userId);
}

module.exports = {
  initSocketIO,
  getOnlineUsers,
  isUserOnline
};

