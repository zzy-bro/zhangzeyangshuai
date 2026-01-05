/**
 * Socket.IO 实时通信服务
 */

const { Server } = require('socket.io');
const http = require('http');

// 存储在线用户
const onlineUsers = new Map(); // userId -> socketId
const userSockets = new Map(); // socketId -> userId
// 存储在岗医生
const onDutyDoctors = new Map(); // doctorId -> { doctorInfo, socketId }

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

    // 医生上岗/下岗
    socket.on('doctor:duty', (data) => {
      const { doctorId, onDuty, doctorInfo } = data;
      
      if (!doctorId) {
        socket.emit('doctor:duty:error', {
          error: '缺少医生ID'
        });
        return;
      }
      
      if (onDuty) {
        // 上岗
        const socketId = onlineUsers.get(doctorId);
        if (socketId) {
          onDutyDoctors.set(doctorId, {
            doctorInfo: doctorInfo || {},
            socketId: socketId,
            onDutyAt: Date.now()
          });
          console.log(`✅ 医生上岗: ${doctorId} (${doctorInfo?.name || '未知'})`);
          console.log(`📋 当前在岗医生:`, Array.from(onDutyDoctors.keys()));
          
          // 通知医生上岗成功
          socket.emit('doctor:duty:success', {
            doctorId,
            onDuty: true
          });
        } else {
          console.warn(`⚠️ 医生 ${doctorId} 不在线，无法上岗`);
          socket.emit('doctor:duty:error', {
            error: '医生不在线，请先连接Socket.IO'
          });
        }
      } else {
        // 下岗
        onDutyDoctors.delete(doctorId);
        console.log(`👋 医生下岗: ${doctorId}`);
        console.log(`📋 当前在岗医生:`, Array.from(onDutyDoctors.keys()));
        
        // 通知医生下岗成功
        socket.emit('doctor:duty:success', {
          doctorId,
          onDuty: false
        });
      }
    });

    // 发送消息
    socket.on('message:send', async (data) => {
      try {
        const { fromUserId, toUserId, content, type = 'text', extra } = data;

        if (!fromUserId || !content) {
          socket.emit('message:error', {
            error: '缺少必要参数: fromUserId, content'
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

        console.log(`📨 消息发送: ${fromUserId} -> ${toUserId || '在岗医生'}`, {
          content: content.substring(0, 50) + (content.length > 50 ? '...' : ''),
          type
        });

        // TODO: 保存消息到数据库
        // await saveMessageToDB(message);

        // 如果toUserId是doctor_001或未指定，且是患者发送的消息，则发送给在岗医生
        let targetSocketId = null;
        let targetUserId = toUserId;
        
        if (!toUserId || toUserId === 'doctor_001' || toUserId.startsWith('doctor_')) {
          // 患者发送给医生，查找在岗医生
          if (onDutyDoctors.size > 0) {
            // 如果有多个在岗医生，使用轮询分配（简单实现：选择第一个）
            const onDutyDoctorIds = Array.from(onDutyDoctors.keys());
            // 可以根据消息数量或其他策略选择医生
            const selectedDoctorId = onDutyDoctorIds[0];
            const onDutyDoctor = onDutyDoctors.get(selectedDoctorId);
            targetSocketId = onDutyDoctor.socketId;
            targetUserId = selectedDoctorId;
            message.toUserId = selectedDoctorId;
            console.log(`🎯 消息分配给在岗医生: ${selectedDoctorId} (${onDutyDoctor.doctorInfo?.name || '未知'})`);
          } else {
            // 没有在岗医生，尝试发送给指定的医生ID
            targetSocketId = onlineUsers.get(toUserId || 'doctor_001');
            if (!targetSocketId) {
              console.log(`⚠️ 没有在岗医生，且用户 ${toUserId || 'doctor_001'} 不在线，消息将保存到数据库`);
              console.log(`📋 当前在线用户:`, Array.from(onlineUsers.keys()));
              console.log(`📋 当前在岗医生:`, Array.from(onDutyDoctors.keys()));
              // TODO: 保存离线消息
            }
          }
        } else {
          // 指定了具体的接收者，直接发送
          targetSocketId = onlineUsers.get(toUserId);
        }
        
        console.log(`🔍 查找接收者 ${targetUserId} 的 Socket ID:`, {
          targetSocketId,
          onlineUsers: Array.from(onlineUsers.entries()),
          onDutyDoctors: Array.from(onDutyDoctors.entries())
        });
        
        if (targetSocketId) {
          io.to(targetSocketId).emit('message:receive', message);
          console.log(`✅ 消息已送达: ${targetUserId} (Socket ID: ${targetSocketId})`);
        } else {
          console.log(`⚠️ 用户 ${targetUserId} 不在线，消息将保存到数据库`);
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
        // 如果是在岗医生，也要从在岗列表中移除
        if (onDutyDoctors.has(userId)) {
          onDutyDoctors.delete(userId);
          console.log(`👋 在岗医生断开连接并自动下岗: ${userId}`);
        }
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

/**
 * 获取在岗医生列表
 */
function getOnDutyDoctors() {
  return Array.from(onDutyDoctors.keys());
}

/**
 * 检查医生是否在岗
 */
function isDoctorOnDuty(doctorId) {
  return onDutyDoctors.has(doctorId);
}

module.exports = {
  initSocketIO,
  getOnlineUsers,
  isUserOnline,
  getOnDutyDoctors,
  isDoctorOnDuty
};

