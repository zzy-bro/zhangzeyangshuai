const mongoose = require('mongoose');

const consultationSchema = new mongoose.Schema({
  // 患者ID
  patientId: {
    type: String,
    required: true,
    index: true
  },
  // 医生ID
  doctorId: {
    type: String,
    required: true,
    index: true
  },
  // 患者信息
  patientInfo: {
    name: {
      type: String,
      required: true
    },
    gender: String,
    age: Number,
    avatar: String,
    id: String
  },
  // 症状描述
  symptomDescription: {
    type: String,
    default: ''
  },
  // 症状图片
  symptomImages: [{
    path: String,
    thumb: String,
    type: {
      type: String,
      enum: ['image', 'video'],
      default: 'image'
    }
  }],
  // 消息列表（引用Message集合，或直接存储）
  messageIds: [{
    type: String,
    ref: 'Message'
  }],
  // 消息数量（冗余字段，便于查询）
  messageCount: {
    type: Number,
    default: 0
  },
  // 图片数量（冗余字段，便于查询）
  imageCount: {
    type: Number,
    default: 0
  },
  // 最后一条消息内容（冗余字段，便于显示）
  lastMessage: {
    type: String,
    default: ''
  },
  // 最后消息时间
  lastMessageTime: {
    type: Date,
    default: Date.now
  },
  // 状态：active=进行中, completed=已完成, closed=已关闭
  status: {
    type: String,
    enum: ['active', 'completed', 'closed'],
    default: 'active'
  }
}, {
  timestamps: true
});

// 创建索引：患者ID + 医生ID（用于查找特定咨询）
consultationSchema.index({ patientId: 1, doctorId: 1 });

// 创建索引：医生ID + 最后消息时间（用于医生查看咨询列表）
consultationSchema.index({ doctorId: 1, lastMessageTime: -1 });

// 创建索引：患者ID + 最后消息时间（用于患者查看咨询列表）
consultationSchema.index({ patientId: 1, lastMessageTime: -1 });

// 静态方法：查找或创建咨询记录
consultationSchema.statics.findOrCreate = async function(patientId, doctorId, patientInfo = {}) {
  // 查找现有记录
  let consultation = await this.findOne({
    patientId: patientId,
    doctorId: doctorId,
    status: { $ne: 'closed' } // 只查找未关闭的咨询
  });
  
  if (!consultation) {
    // 创建新记录
    consultation = new this({
      patientId: patientId,
      doctorId: doctorId,
      patientInfo: patientInfo,
      status: 'active'
    });
    await consultation.save();
  } else {
    // 更新患者信息（如果提供了新信息）
    if (patientInfo && Object.keys(patientInfo).length > 0) {
      consultation.patientInfo = {
        ...consultation.patientInfo,
        ...patientInfo
      };
      await consultation.save();
    }
  }
  
  return consultation;
};

// 静态方法：更新咨询记录（添加消息）
consultationSchema.statics.addMessage = async function(patientId, doctorId, messageId, messageContent, messageType) {
  const consultation = await this.findOrCreate(patientId, doctorId);
  
  // 添加消息ID（如果不存在）
  if (!consultation.messageIds.includes(messageId)) {
    consultation.messageIds.push(messageId);
  }
  
  // 更新消息数量
  consultation.messageCount = consultation.messageIds.length;
  
  // 更新最后一条消息
  if (messageType === 'text') {
    consultation.lastMessage = messageContent.substring(0, 100);
  } else if (messageType === 'image') {
    consultation.lastMessage = '[图片]';
  } else {
    consultation.lastMessage = '[消息]';
  }
  
  // 更新最后消息时间
  consultation.lastMessageTime = new Date();
  
  // 更新状态为进行中
  consultation.status = 'active';
  
  await consultation.save();
  return consultation;
};

// 静态方法：更新图片数量
consultationSchema.statics.updateImageCount = async function(patientId, doctorId, imageCount) {
  const consultation = await this.findOrCreate(patientId, doctorId);
  consultation.imageCount = imageCount;
  consultation.symptomImages = consultation.symptomImages || [];
  await consultation.save();
  return consultation;
};

module.exports = mongoose.model('Consultation', consultationSchema);


