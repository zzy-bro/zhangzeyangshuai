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




