/**
 * Socket.IO 实时通信服务
 */

const { Server } = require('socket.io');
const http = require('http');
const Message = require('./models/Message');
const Consultation = require('./models/Consultation');

// 存储在线用户
const onlineUsers = new Map(); // userId -> socketId
const userSockets = new Map(); // socketId -> userId
// 存储在岗医生
const onDutyDoctors = new Map(); // doctorId -> { doctorInfo, socketId }
// 存储患者信息（从消息中获取）
const patientInfoMap = new Map(); // patientId -> { name, avatar, lastMessage, lastMessageTime, unreadCount }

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
    socket.on('user:online', async (data) => {
      const { userId, userInfo } = data;
      
      if (userId) {
        onlineUsers.set(userId, socket.id);
        userSockets.set(socket.id, userId);
        
        console.log(`👤 用户上线: ${userId} (${userInfo?.name || '未知'})`);
        console.log(`📋 当前在线用户列表:`, Array.from(onlineUsers.keys()));
        console.log(`🔗 Socket 映射:`, Array.from(onlineUsers.entries()));
        
        // 如果是患者（不是医生），更新患者信息并保存到数据库
        if (!userId.startsWith('doctor_')) {
          let patientInfo = patientInfoMap.get(userId) || {};
          const updatedPatientInfo = {
            id: userId,
            name: userInfo?.name || patientInfo.name || '患者',
            avatar: userInfo?.avatar || patientInfo.avatar || '👤',
            gender: userInfo?.gender || patientInfo.gender,
            age: userInfo?.age || patientInfo.age,
            lastMessage: patientInfo.lastMessage || '',
            lastMessageTime: patientInfo.lastMessageTime || Date.now(),
            unreadCount: patientInfo.unreadCount || 0,
            isOnline: true
          };
          
          patientInfoMap.set(userId, updatedPatientInfo);
          
          // 不在这里创建咨询记录，只在患者发送消息时才创建
          // 这样可以避免从"我的咨询"进入时创建新的咨询记录
          // 只更新患者信息到内存中，不操作数据库
          console.log('ℹ️ 患者上线，更新患者信息到内存（不创建新咨询记录）');
          
          // 检查是否已有咨询记录（只检查，不创建）
          // 只通知已有咨询记录的患者，避免在医生端创建新的患者项
          try {
            // 查找所有在岗医生，检查是否已有咨询记录
            if (onDutyDoctors.size > 0) {
              const consultationChecks = [];
              
              for (const [doctorId, doctorData] of onDutyDoctors.entries()) {
                // 只查找现有记录，不创建新的（支持按姓名匹配，同姓名使用同一个咨询记录）
                const checkPromise = (async () => {
                  // 首先尝试根据patientId查找
                  let existingConsultation = await Consultation.findOne({
                    patientId: userId,
                    doctorId: doctorId,
                    status: { $ne: 'closed' }
                  });
                  
                  // 如果根据patientId没找到，且提供了患者姓名，尝试根据姓名匹配
                  if (!existingConsultation && updatedPatientInfo.name) {
                    existingConsultation = await Consultation.findOne({
                      'patientInfo.name': updatedPatientInfo.name,
                      doctorId: doctorId,
                      status: { $ne: 'closed' }
                    });
                    
                    if (existingConsultation) {
                      console.log(`🔍 根据姓名找到同名患者的咨询记录: ${updatedPatientInfo.name}，将合并到现有记录`);
                    }
                  }
                  
                  if (existingConsultation) {
                    console.log(`✅ 患者 ${userId} (${updatedPatientInfo.name || '未知'}) 已有咨询记录，医生: ${doctorId}`);
                    // 更新患者信息（如果提供了新信息）
                    if (updatedPatientInfo.name || updatedPatientInfo.gender || updatedPatientInfo.age) {
                      existingConsultation.patientInfo = {
                        ...existingConsultation.patientInfo,
                        name: updatedPatientInfo.name || existingConsultation.patientInfo.name,
                        gender: updatedPatientInfo.gender || existingConsultation.patientInfo.gender,
                        age: updatedPatientInfo.age || existingConsultation.patientInfo.age,
                        avatar: updatedPatientInfo.avatar || existingConsultation.patientInfo.avatar,
                        id: userId
                      };
                      await existingConsultation.save();
                    }
                    
                    // 只有已有咨询记录的患者才通知医生（避免创建新的患者列表项）
                    const doctorSocketId = doctorData.socketId;
                    if (doctorSocketId) {
                      io.to(doctorSocketId).emit('patient:online', {
                        patientId: userId,
                        patientInfo: updatedPatientInfo,
                        consultationId: existingConsultation._id.toString()
                      });
                      console.log(`📢 通知医生 ${doctorId} 患者 ${userId} (${updatedPatientInfo.name || '未知'}) 上线（已有咨询记录）`);
                    }
                  } else {
                    console.log(`ℹ️ 患者 ${userId} (${updatedPatientInfo.name || '未知'}) 与医生 ${doctorId} 暂无咨询记录，不通知医生（避免创建新患者项）`);
                  }
                })();
                
                consultationChecks.push(checkPromise);
              }
              
              // 等待所有检查完成
              await Promise.all(consultationChecks);
            }
          } catch (dbError) {
            console.error('❌ 检查咨询记录失败:', dbError);
          }
        }
        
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

    // 发送消息（标准点对点聊天）
    socket.on('message:send', async (data) => {
      try {
        const { fromUserId, toUserId, content, type = 'text', extra, createdBy } = data;

        // 验证必要参数
        if (!fromUserId || !toUserId || !content) {
          socket.emit('message:error', {
            error: '缺少必要参数: fromUserId, toUserId, content'
          });
          return;
        }

        // 生成消息ID和时间戳
        const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const timestamp = Date.now();
        
        // 构建标准消息对象
        const message = {
          id: messageId,
          messageId: messageId,
          fromUserId,
          toUserId,
          content,
          type,
          extra: extra || {},
          timestamp: timestamp,
          status: 'sent'
        };

        console.log(`📨 消息发送: ${fromUserId} -> ${toUserId}`, {
          content: content.substring(0, 50) + (content.length > 50 ? '...' : ''),
          type,
          messageId
        });

        // 查找接收者的Socket ID（直接点对点）
        let targetSocketId = onlineUsers.get(toUserId);
        
        // 如果找不到接收者，且toUserId是医生ID（以'doctor_'开头或是在岗医生），尝试查找在岗医生
        if (!targetSocketId && (toUserId.startsWith('doctor_') || onDutyDoctors.has(toUserId))) {
          console.log(`🔍 未找到用户 ${toUserId}，尝试查找在岗医生...`);
          
          // 如果toUserId是'doctor_001'这样的默认值，查找第一个在岗医生
          if (toUserId === 'doctor_001' || toUserId.startsWith('doctor_')) {
            // 查找所有在岗医生，选择第一个
            const onDutyDoctorIds = Array.from(onDutyDoctors.keys());
            if (onDutyDoctorIds.length > 0) {
              const firstOnDutyDoctorId = onDutyDoctorIds[0];
              targetSocketId = onlineUsers.get(firstOnDutyDoctorId);
              if (targetSocketId) {
                console.log(`✅ 找到在岗医生 ${firstOnDutyDoctorId}，将消息发送给该医生`);
                // 更新消息的toUserId为实际医生ID
                message.toUserId = firstOnDutyDoctorId;
              }
            }
          } else {
            // 如果toUserId不是默认值，尝试直接查找在岗医生
            if (onDutyDoctors.has(toUserId)) {
              const doctorData = onDutyDoctors.get(toUserId);
              targetSocketId = doctorData?.socketId;
              if (targetSocketId) {
                console.log(`✅ 找到在岗医生 ${toUserId} 的Socket ID`);
              }
            }
          }
        }
        
        if (!targetSocketId) {
          console.log(`⚠️ 用户 ${toUserId} 不在线，消息将保存到数据库（离线消息）`);
        }
        
        // 保存消息到数据库（无论接收者是否在线）
        try {
          const conversationId = Message.generateConversationId(fromUserId, toUserId);
          const messageDoc = new Message({
            messageId: message.id,
            fromUserId: message.fromUserId,
            toUserId: message.toUserId,
            content: message.content,
            type: message.type,
            extra: message.extra,
            status: targetSocketId ? 'sent' : 'pending', // 如果接收者不在线，标记为待发送
            conversationId: conversationId
          });
          
          await messageDoc.save();
          console.log(`💾 消息已保存到数据库: ${message.id} (状态: ${targetSocketId ? 'sent' : 'pending'})`);
        } catch (dbError) {
          console.error('❌ 保存消息到数据库失败:', dbError);
          socket.emit('message:error', {
            error: '保存消息失败: ' + dbError.message
          });
          return;
        }
        
        // 如果接收者在线，实时发送消息
        if (targetSocketId) {
          io.to(targetSocketId).emit('message:receive', message);
          console.log(`✅ 消息已实时送达: ${toUserId} (Socket ID: ${targetSocketId})`);
          
          // 更新消息状态为已送达
          try {
            await Message.updateOne(
              { messageId: message.id },
              { $set: { status: 'delivered' } }
            );
          } catch (updateError) {
            console.error('❌ 更新消息状态失败:', updateError);
          }
        } else {
          // 接收者离线，消息已保存，等待用户上线后拉取
          console.log(`ℹ️ 接收者 ${toUserId} 离线，消息已保存，等待上线后拉取`);
        }
        
        // 发送成功确认给发送者
        socket.emit('message:sent', {
          messageId: message.id,
          timestamp: message.timestamp,
          status: targetSocketId ? 'delivered' : 'pending'
        });
          
        // 更新咨询记录（标准聊天系统：患者和医生之间的对话）
        // 确定患者ID和医生ID
        let patientId = null;
        let doctorId = null;
        
        if (fromUserId && !fromUserId.startsWith('doctor_') && toUserId && toUserId.startsWith('doctor_')) {
          // 患者发送给医生
          patientId = fromUserId;
          doctorId = toUserId;
        } else if (fromUserId && fromUserId.startsWith('doctor_') && toUserId && !toUserId.startsWith('doctor_')) {
          // 医生回复给患者
          patientId = toUserId;
          doctorId = fromUserId;
        }
        
        // 如果有有效的患者ID和医生ID，更新咨询记录
        if (patientId && doctorId) {
          try {
            // 获取患者信息
            const currentPatientInfo = patientInfoMap.get(patientId) || {};
            const patientInfo = {
              name: currentPatientInfo.name || '患者',
              gender: currentPatientInfo.gender,
              age: currentPatientInfo.age,
              avatar: currentPatientInfo.avatar || '👤',
              id: patientId
            };
            
            // 查找或创建咨询记录（支持按姓名匹配，同姓名使用同一个咨询记录）
            // createdBy是前台账号ID（当前登录用户的ID），用于查询该前台账号替所有患者进行的问诊
            const consultation = await Consultation.findOrCreate(
              patientId,
              doctorId,
              patientInfo,
              createdBy // 传递前台账号ID
            );
            
            // 添加消息到咨询记录（传入已找到的consultation对象，避免重复查找）
            await Consultation.addMessage(
              patientId,
              doctorId,
              message.id,
              content,
              type,
              consultation, // 传入已找到的consultation对象
              patientInfo, // 传入患者信息（以防需要重新查找）
              createdBy // 传递前台账号ID
            );
            
            // 如果消息包含患者信息卡片，更新症状描述、图片和患者信息
            if (type === 'patient-card' && message.extra && message.extra.patientCardData) {
              const cardData = message.extra.patientCardData;
              
              // 更新患者信息
              if (cardData.patientInfo) {
                consultation.patientInfo = {
                  ...consultation.patientInfo,
                  ...cardData.patientInfo
                };
                // 同时更新内存中的患者信息
                if (fromUserId === patientId) {
                  const currentPatientInfo = patientInfoMap.get(patientId) || {};
                  const updatedPatientInfo = {
                    ...currentPatientInfo,
                    name: cardData.patientInfo.name || currentPatientInfo.name,
                    gender: cardData.patientInfo.gender || currentPatientInfo.gender,
                    age: cardData.patientInfo.age || currentPatientInfo.age
                  };
                  patientInfoMap.set(patientId, updatedPatientInfo);
                }
              }
              
              // 更新症状描述
              consultation.symptomDescription = cardData.symptomDescription || consultation.symptomDescription;
              
              // 更新图片
              if (cardData.images && cardData.images.length > 0) {
                consultation.symptomImages = cardData.images.map(img => ({
                  path: img.url,
                  thumb: img.thumb || img.url,
                  type: img.type || 'image'
                }));
                consultation.imageCount = consultation.symptomImages.length;
              }
              
              await consultation.save();
            }
            
            // 如果是患者发送的消息，更新患者列表（通知医生）
            if (fromUserId === patientId) {
              const patientInfo = patientInfoMap.get(patientId) || {};
              const updatedPatientInfo = {
                id: patientId,
                name: patientInfo.name || '患者',
                avatar: patientInfo.avatar || '👤',
                lastMessage: type === 'text' ? content.substring(0, 50) : (type === 'image' ? '[图片]' : '[消息]'),
                lastMessageTime: message.timestamp,
                unreadCount: (patientInfo.unreadCount || 0) + 1,
                isOnline: !!onlineUsers.get(patientId)
              };
              
              patientInfoMap.set(patientId, updatedPatientInfo);
              
              // 通知医生更新患者列表
              const doctorSocketId = onlineUsers.get(doctorId);
              if (doctorSocketId) {
                io.to(doctorSocketId).emit('patient:list:update', {
                  patientId: patientId,
                  patientInfo: updatedPatientInfo
                });
              }
            }
            
            console.log(`💾 咨询记录已更新: ${patientId} <-> ${doctorId}`);
          } catch (dbError) {
            console.error('❌ 保存咨询记录失败:', dbError);
          }
        }

      } catch (error) {
        console.error('❌ 处理消息失败:', error);
        socket.emit('message:error', {
          error: error.message || '发送消息失败'
        });
      }
    });

    // 已读回执
    socket.on('message:read', async (data) => {
      const { messageIds, fromUserId, toUserId } = data;
      
      if (messageIds && Array.isArray(messageIds)) {
        console.log(`✅ 消息已读: ${toUserId} 已读来自 ${fromUserId} 的 ${messageIds.length} 条消息`);
        
        // 更新数据库中的消息状态
        try {
          await Message.markAsRead(messageIds, toUserId);
          console.log(`💾 消息已读状态已更新到数据库`);
        } catch (dbError) {
          console.error('❌ 更新消息已读状态失败:', dbError);
        }
        
        // 通知发送者消息已读
        const senderSocketId = onlineUsers.get(fromUserId);
        if (senderSocketId) {
          io.to(senderSocketId).emit('message:read:ack', {
            messageIds,
            readBy: toUserId,
            readAt: Date.now()
          });
        }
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

    // ==================== 语音/视频通话信令处理 ====================
    
    // 存储通话状态：callId -> { callerId, calleeId, type: 'audio'|'video', status }
    const activeCalls = new Map();
    
    // 发起通话
    socket.on('call:initiate', (data) => {
      const { toUserId, callType = 'video' } = data; // callType: 'audio' | 'video'
      const fromUserId = userSockets.get(socket.id);
      
      if (!fromUserId || !toUserId) {
        socket.emit('call:error', { error: '缺少用户ID' });
        return;
      }
      
      const targetSocketId = onlineUsers.get(toUserId);
      if (!targetSocketId) {
        socket.emit('call:error', { error: '对方不在线' });
        return;
      }
      
      const callId = `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // 保存通话信息
      activeCalls.set(callId, {
        callerId: fromUserId,
        calleeId: toUserId,
        type: callType,
        status: 'ringing',
        callId: callId,
        startTime: Date.now()
      });
      
      console.log(`📞 发起通话: ${fromUserId} -> ${toUserId} (${callType})`);
      
      // 通知被叫方
      io.to(targetSocketId).emit('call:incoming', {
        callId,
        fromUserId,
        callType,
        callerInfo: data.callerInfo || {}
      });
      
      // 通知主叫方
      socket.emit('call:initiated', {
        callId,
        toUserId,
        callType
      });
    });
    
    // 接听通话
    socket.on('call:accept', (data) => {
      const { callId } = data;
      const userId = userSockets.get(socket.id);
      
      const call = activeCalls.get(callId);
      if (!call) {
        socket.emit('call:error', { error: '通话不存在' });
        return;
      }
      
      if (call.calleeId !== userId && call.callerId !== userId) {
        socket.emit('call:error', { error: '无权接听此通话' });
        return;
      }
      
      call.status = 'accepted';
      activeCalls.set(callId, call);
      
      const callerSocketId = onlineUsers.get(call.callerId);
      const calleeSocketId = onlineUsers.get(call.calleeId);
      
      console.log(`✅ 通话已接听: ${callId}`);
      
      // 通知双方通话已接听
      if (callerSocketId) {
        io.to(callerSocketId).emit('call:accepted', { callId, userId });
      }
      if (calleeSocketId) {
        io.to(calleeSocketId).emit('call:accepted', { callId, userId });
      }
    });
    
    // 拒绝通话
    socket.on('call:reject', (data) => {
      const { callId } = data;
      const userId = userSockets.get(socket.id);
      
      const call = activeCalls.get(callId);
      if (!call) {
        return;
      }
      
      const callerSocketId = onlineUsers.get(call.callerId);
      
      console.log(`❌ 通话被拒绝: ${callId}`);
      
      // 通知主叫方
      if (callerSocketId) {
        io.to(callerSocketId).emit('call:rejected', { callId, userId });
      }
      
      // 清理通话记录
      activeCalls.delete(callId);
    });
    
    // 挂断通话
    socket.on('call:end', (data) => {
      const { callId } = data;
      const userId = userSockets.get(socket.id);
      
      const call = activeCalls.get(callId);
      if (!call) {
        return;
      }
      
      const callerSocketId = onlineUsers.get(call.callerId);
      const calleeSocketId = onlineUsers.get(call.calleeId);
      
      console.log(`📴 通话已挂断: ${callId}`);
      
      // 通知双方
      if (callerSocketId) {
        io.to(callerSocketId).emit('call:ended', { callId, userId });
      }
      if (calleeSocketId) {
        io.to(calleeSocketId).emit('call:ended', { callId, userId });
      }
      
      // 清理通话记录
      activeCalls.delete(callId);
    });
    
    // WebRTC 信令：发送 offer
    socket.on('call:offer', (data) => {
      const { callId, offer, toUserId } = data;
      const targetSocketId = onlineUsers.get(toUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:offer', { callId, offer });
      }
    });
    
    // WebRTC 信令：发送 answer
    socket.on('call:answer', (data) => {
      const { callId, answer, toUserId } = data;
      const targetSocketId = onlineUsers.get(toUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:answer', { callId, answer });
      }
    });
    
    // WebRTC 信令：交换 ICE 候选
    socket.on('call:ice-candidate', (data) => {
      const { callId, candidate, toUserId } = data;
      const targetSocketId = onlineUsers.get(toUserId);
      
      if (targetSocketId) {
        io.to(targetSocketId).emit('call:ice-candidate', { callId, candidate });
      }
    });
    
    // ==================== 通话信令处理结束 ====================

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

/**
 * 获取患者列表（供医生端使用）
 */
function getPatientList() {
  return Array.from(patientInfoMap.values());
}

module.exports = {
  initSocketIO,
  getOnlineUsers,
  isUserOnline,
  getOnDutyDoctors,
  isDoctorOnDuty,
  getPatientList
};

