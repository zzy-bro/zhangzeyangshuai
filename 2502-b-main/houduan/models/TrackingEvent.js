const mongoose = require('mongoose');

const TrackingEventSchema = new mongoose.Schema({
  // 事件类型：page_view, click, custom, error, performance
  type: {
    type: String,
    required: true,
    enum: ['page_view', 'click', 'custom', 'error', 'performance']
  },
  // 事件名称
  eventName: {
    type: String,
    required: true
  },
  // 页面名称（用于 page_view）
  pageName: String,
  // 用户ID
  userId: String,
  // 设备信息
  deviceInfo: {
    platform: String,
    system: String,
    version: String,
    screenWidth: Number,
    screenHeight: Number,
    windowWidth: Number,
    windowHeight: Number,
    pixelRatio: Number,
    language: String
  },
  // 额外参数（灵活存储）
  params: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  // 错误信息（用于 error 类型）
  errorMessage: String,
  // 性能值（用于 performance 类型）
  value: Number,
  // IP地址
  ip: String,
  // User-Agent
  userAgent: String,
  // 时间戳
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// 创建索引以提高查询性能
TrackingEventSchema.index({ type: 1, timestamp: -1 });
TrackingEventSchema.index({ eventName: 1, timestamp: -1 });
TrackingEventSchema.index({ userId: 1, timestamp: -1 });
TrackingEventSchema.index({ pageName: 1, timestamp: -1 });

module.exports = mongoose.model('TrackingEvent', TrackingEventSchema);

