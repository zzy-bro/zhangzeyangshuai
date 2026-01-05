const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  messageId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  fromUserId: {
    type: String,
    required: true,
    index: true
  },
  toUserId: {
    type: String,
    required: true,
    index: true
  },
  content: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['text', 'image', 'file', 'patient-card'],
    default: 'text'
  },
  extra: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read', 'failed', 'pending'],
    default: 'sent'
  },
  readAt: {
    type: Date
  },
  // 会话ID（用于分组消息，通常是两个用户ID的组合）
  conversationId: {
    type: String,
    index: true
  }
}, {
  timestamps: true
});

// 创建复合索引：会话ID + 时间戳（用于快速查询会话消息）
messageSchema.index({ conversationId: 1, createdAt: -1 });

// 创建复合索引：接收者 + 状态（用于查询未读消息）
messageSchema.index({ toUserId: 1, status: 1, createdAt: -1 });

// 静态方法：生成会话ID
messageSchema.statics.generateConversationId = function(userId1, userId2) {
  // 按字母顺序排序，确保同一会话的ID一致
  const sorted = [userId1, userId2].sort();
  return `${sorted[0]}_${sorted[1]}`;
};

// 静态方法：获取会话消息
messageSchema.statics.getConversationMessages = async function(userId1, userId2, limit = 50, skip = 0) {
  const conversationId = this.generateConversationId(userId1, userId2);
  return this.find({ conversationId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .lean();
};

// 静态方法：标记消息为已读
messageSchema.statics.markAsRead = async function(messageIds, userId) {
  return this.updateMany(
    {
      _id: { $in: messageIds },
      toUserId: userId,
      status: { $ne: 'read' }
    },
    {
      $set: {
        status: 'read',
        readAt: new Date()
      }
    }
  );
};

// 静态方法：获取未读消息数量
messageSchema.statics.getUnreadCount = async function(userId) {
  return this.countDocuments({
    toUserId: userId,
    status: { $ne: 'read' }
  });
};

module.exports = mongoose.model('Message', messageSchema);


