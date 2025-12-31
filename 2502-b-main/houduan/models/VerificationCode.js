const mongoose = require('mongoose');

const verificationCodeSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    index: true
  },
  code: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['login', 'register', 'reset'],
    default: 'login'
  },
  used: {
    type: Boolean,
    default: false
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expireAfterSeconds: 0 } // 自动删除过期文档
  }
}, {
  timestamps: true
});

// 创建索引：手机号 + 类型 + 未使用
verificationCodeSchema.index({ phone: 1, type: 1, used: 1 });

module.exports = mongoose.model('VerificationCode', verificationCodeSchema);

