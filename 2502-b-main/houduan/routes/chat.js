const express = require('express');
const router = express.Router();
const Consultation = require('../models/Consultation');
const Message = require('../models/Message');

/**
 * 获取医生的咨询列表
 * GET /api/chat/consultations?doctorId=xxx
 */
router.get('/consultations', async (req, res) => {
  try {
    const { doctorId } = req.query;
    
    if (!doctorId) {
      return res.status(400).json({
        success: false,
        message: '缺少医生ID'
      });
    }
    
    // 查询该医生的所有咨询记录，按最后消息时间排序
    const consultations = await Consultation.find({
      doctorId: doctorId,
      status: { $ne: 'closed' }
    })
    .sort({ lastMessageTime: -1 })
    .limit(100)
    .lean();
    
    res.json({
      success: true,
      data: consultations,
      count: consultations.length
    });
  } catch (error) {
    console.error('获取咨询列表失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '获取咨询列表失败'
    });
  }
});

/**
 * 获取咨询详情（包括消息历史）
 * GET /api/chat/consultation/:consultationId
 */
router.get('/consultation/:consultationId', async (req, res) => {
  try {
    const { consultationId } = req.params;
    
    // 查找咨询记录
    const consultation = await Consultation.findById(consultationId).lean();
    
    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: '咨询记录不存在'
      });
    }
    
    // 获取消息历史
    const conversationId = Message.generateConversationId(
      consultation.patientId,
      consultation.doctorId
    );
    
    const messages = await Message.find({
      conversationId: conversationId
    })
    .sort({ createdAt: 1 })
    .limit(200)
    .lean();
    
    res.json({
      success: true,
      data: {
        consultation: consultation,
        messages: messages
      }
    });
  } catch (error) {
    console.error('获取咨询详情失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '获取咨询详情失败'
    });
  }
});

/**
 * 根据患者ID和医生ID获取咨询记录
 * GET /api/chat/consultation?patientId=xxx&doctorId=xxx
 */
router.get('/consultation', async (req, res) => {
  try {
    const { patientId, doctorId } = req.query;
    
    if (!patientId || !doctorId) {
      return res.status(400).json({
        success: false,
        message: '缺少患者ID或医生ID'
      });
    }
    
    // 查找咨询记录
    const consultation = await Consultation.findOne({
      patientId: patientId,
      doctorId: doctorId,
      status: { $ne: 'closed' }
    }).lean();
    
    if (!consultation) {
      return res.json({
        success: true,
        data: null
      });
    }
    
    // 获取消息历史
    const conversationId = Message.generateConversationId(patientId, doctorId);
    const messages = await Message.find({
      conversationId: conversationId
    })
    .sort({ createdAt: 1 })
    .limit(200)
    .lean();
    
    res.json({
      success: true,
      data: {
        consultation: consultation,
        messages: messages
      }
    });
  } catch (error) {
    console.error('获取咨询记录失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '获取咨询记录失败'
    });
  }
});

/**
 * 获取聊天历史消息
 * GET /api/chat/history
 * Query: { userId, targetId, limit, before }
 */
router.get('/history', async (req, res) => {
  try {
    const { userId, targetId, limit = 50 } = req.query;

    if (!userId || !targetId) {
      return res.status(400).json({
        success: false,
        message: 'userId 和 targetId 为必填项'
      });
    }

    // 从数据库获取历史消息
    const conversationId = Message.generateConversationId(userId, targetId);
    const messages = await Message.find({
      conversationId: conversationId
    })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .lean();
    
    // 反转数组，使最早的消息在前
    messages.reverse();

    res.json({
      success: true,
      messages: messages,
      hasMore: messages.length >= parseInt(limit)
    });
  } catch (error) {
    console.error('获取聊天历史失败:', error);
    res.status(500).json({
      success: false,
      message: '获取聊天历史失败',
      error: error.message
    });
  }
});

/**
 * 标记消息为已读
 * POST /api/chat/read
 * Body: { userId, targetId, messageIds }
 */
router.post('/read', async (req, res) => {
  try {
    const { userId, targetId, messageIds } = req.body;

    if (!userId || !targetId || !messageIds) {
      return res.status(400).json({
        success: false,
        message: 'userId、targetId 和 messageIds 为必填项'
      });
    }

    // 更新数据库中的消息状态为已读
    await Message.markAsRead(messageIds, userId);
    
    res.json({
      success: true,
      message: '消息已标记为已读'
    });
  } catch (error) {
    console.error('标记消息已读失败:', error);
    res.status(500).json({
      success: false,
      message: '标记消息已读失败',
      error: error.message
    });
  }
});

/**
 * 获取患者的咨询列表
 * GET /api/chat/patient-consultations?patientId=xxx
 */
router.get('/patient-consultations', async (req, res) => {
  try {
    const { patientId } = req.query;
    
    if (!patientId) {
      return res.status(400).json({
        success: false,
        message: '缺少患者ID'
      });
    }
    
    // 查询该患者的所有咨询记录，按最后消息时间排序
    const consultations = await Consultation.find({
      patientId: patientId,
      status: { $ne: 'closed' }
    })
    .sort({ lastMessageTime: -1 })
    .limit(100)
    .lean();
    
    // 为每个咨询记录获取实际的消息数量
    const consultationsWithMessages = await Promise.all(
      consultations.map(async (consultation) => {
        const conversationId = Message.generateConversationId(
          consultation.patientId,
          consultation.doctorId
        );
        
        // 获取实际消息数量
        const messageCount = await Message.countDocuments({
          conversationId: conversationId
        });
        
        return {
          ...consultation,
          messageCount: messageCount,
          // 确保消息数组存在（即使为空）
          messages: consultation.messageIds || []
        };
      })
    );
    
    res.json({
      success: true,
      data: consultationsWithMessages,
      count: consultationsWithMessages.length
    });
  } catch (error) {
    console.error('获取患者咨询列表失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '获取患者咨询列表失败'
    });
  }
});

/**
 * 创建或更新咨询记录
 * POST /api/chat/consultation
 * Body: { patientId, doctorId, patientInfo, symptomDescription, symptomImages, createdBy }
 */
router.post('/consultation', async (req, res) => {
  try {
    const { patientId, doctorId, patientInfo, symptomDescription, symptomImages, createdBy } = req.body;
    
    if (!patientId || !doctorId) {
      return res.status(400).json({
        success: false,
        message: '缺少患者ID或医生ID'
      });
    }
    
    // 查找或创建咨询记录
    const consultation = await Consultation.findOrCreate(
      patientId,
      doctorId,
      patientInfo || {},
      createdBy // 传递前台账号ID
    );
    
    // 更新咨询记录的其他信息
    if (symptomDescription !== undefined) {
      consultation.symptomDescription = symptomDescription;
    }
    
    if (symptomImages && Array.isArray(symptomImages)) {
      consultation.symptomImages = symptomImages;
      consultation.imageCount = symptomImages.length;
    }
    
    // 如果提供了createdBy但记录中没有，则更新
    if (createdBy && !consultation.createdBy) {
      consultation.createdBy = createdBy;
    }
    
    await consultation.save();
    
    res.json({
      success: true,
      data: consultation,
      message: '咨询记录已保存'
    });
  } catch (error) {
    console.error('保存咨询记录失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '保存咨询记录失败'
    });
  }
});

/**
 * 获取前台账号的所有咨询列表（该前台账号替所有患者进行的问诊）
 * 根据患者姓名进行区分：同一个前台账号下，同一个患者姓名只显示一条咨询记录
 * GET /api/chat/user-consultations?userId=xxx
 */
router.get('/user-consultations', async (req, res) => {
  try {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: '缺少前台账号ID'
      });
    }
    
    // 查询该前台账号创建的所有咨询记录（替所有患者进行的问诊），按最后消息时间排序
    const consultations = await Consultation.find({
      createdBy: userId,
      status: { $ne: 'closed' }
    })
    .sort({ lastMessageTime: -1 })
    .limit(100)
    .lean();
    
    // 按患者姓名去重：同一个前台账号下，同一个患者姓名只保留一条记录（保留最新的）
    const patientNameMap = new Map();
    
    consultations.forEach(consultation => {
      const patientName = consultation.patientInfo?.name || '未知患者';
      
      // 如果还没有这个患者姓名的记录，直接添加
      if (!patientNameMap.has(patientName)) {
        patientNameMap.set(patientName, consultation);
      } else {
        // 如果已存在，比较最后消息时间，保留最新的
        const existing = patientNameMap.get(patientName);
        const existingTime = existing.lastMessageTime 
          ? new Date(existing.lastMessageTime).getTime() 
          : (existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0);
        const newTime = consultation.lastMessageTime 
          ? new Date(consultation.lastMessageTime).getTime() 
          : (consultation.updatedAt ? new Date(consultation.updatedAt).getTime() : 0);
        
        if (newTime > existingTime) {
          patientNameMap.set(patientName, consultation);
        }
      }
    });
    
    // 转换为数组并按最后消息时间排序（最新的在前面）
    const uniqueConsultations = Array.from(patientNameMap.values())
      .sort((a, b) => {
        const timeA = a.lastMessageTime 
          ? new Date(a.lastMessageTime).getTime() 
          : (a.updatedAt ? new Date(a.updatedAt).getTime() : 0);
        const timeB = b.lastMessageTime 
          ? new Date(b.lastMessageTime).getTime() 
          : (b.updatedAt ? new Date(b.updatedAt).getTime() : 0);
        return timeB - timeA; // 最新的在前面
      });
    
    // 为每个咨询记录获取实际的消息数量
    const consultationsWithMessages = await Promise.all(
      uniqueConsultations.map(async (consultation) => {
        const conversationId = Message.generateConversationId(
          consultation.patientId,
          consultation.doctorId
        );
        
        // 获取实际消息数量
        const messageCount = await Message.countDocuments({
          conversationId: conversationId
        });
        
        return {
          ...consultation,
          messageCount: messageCount,
          // 确保消息数组存在（即使为空）
          messages: consultation.messageIds || []
        };
      })
    );
    
    console.log(`✅ 查询前台账号 ${userId} 的咨询记录: 原始 ${consultations.length} 条，去重后 ${consultationsWithMessages.length} 条（按患者姓名区分）`);
    
    res.json({
      success: true,
      data: consultationsWithMessages,
      count: consultationsWithMessages.length
    });
  } catch (error) {
    console.error('获取前台账号咨询列表失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '获取前台账号咨询列表失败'
    });
  }
});

/**
 * 获取在岗医生列表
 * GET /api/chat/on-duty-doctors
 */
router.get('/on-duty-doctors', (req, res) => {
  try {
    // 从 socket.js 获取在岗医生列表
    const { getOnDutyDoctors } = require('../socket');
    const doctorIds = getOnDutyDoctors();
    
    res.json({
      success: true,
      data: doctorIds,
      count: doctorIds.length
    });
  } catch (error) {
    console.error('获取在岗医生列表失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '获取在岗医生列表失败'
    });
  }
});

module.exports = router;




