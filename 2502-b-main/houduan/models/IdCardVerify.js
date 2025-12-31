/**
 * 身份证实名认证记录模型
 */
const mongoose = require('mongoose');

const idCardVerifySchema = new mongoose.Schema(
  {
    // 关联用户ID（可选，未登录用户不保存）
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    // 姓名（加密存储，实际应用中应加密）
    name: {
      type: String,
      required: true,
    },
    // 身份证号（加密存储，实际应用中应加密）
    idNumber: {
      type: String,
      required: true,
    },
    // 认证状态：verified=已认证通过, failed=认证失败
    status: {
      type: String,
      enum: ['verified', 'failed'],
      required: true,
    },
    // 认证结果详情（来自阿里云返回）
    verifyResult: {
      type: mongoose.Schema.Types.Mixed,
    },
    // 业务码（BizCode等）
    bizCode: {
      type: String,
    },
    // 失败原因
    failReason: {
      type: String,
    },
    // 身份证正面图片ID
    frontImageId: {
      type: String,
    },
    // 身份证反面图片ID
    backImageId: {
      type: String,
    },
    // OCR识别结果
    ocrResult: {
      type: mongoose.Schema.Types.Mixed,
    },
    // 图片验证是否通过
    imageVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// 索引：每个用户只保留最新的认证记录
idCardVerifySchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('IdCardVerify', idCardVerifySchema);

