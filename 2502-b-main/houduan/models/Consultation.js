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
  },
  // 前台账号ID（创建者ID，用于查询该前台账号替所有患者进行的问诊）
  createdBy: {
    type: String,
    index: true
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

// 创建索引：前台账号ID + 最后消息时间（用于前台账号查看所有替患者进行的问诊）
consultationSchema.index({ createdBy: 1, lastMessageTime: -1 });

// 静态方法：查找或创建咨询记录（支持按姓名匹配，同姓名使用同一个咨询记录）
// 根据患者姓名进行区分：同一个前台账号下，同一个患者姓名使用同一个咨询记录
consultationSchema.statics.findOrCreate = async function(patientId, doctorId, patientInfo = {}, createdBy = null) {
  // 首先尝试根据patientId和createdBy查找（精确匹配）
  let consultation = await this.findOne({
    patientId: patientId,
    doctorId: doctorId,
    createdBy: createdBy, // 同时匹配前台账号ID
    status: { $ne: 'closed' } // 只查找未关闭的咨询
  });
  
  // 如果根据patientId没找到，且提供了患者姓名和前台账号ID，尝试根据姓名+前台账号ID匹配
  // 同一个前台账号下，同一个患者姓名使用同一个咨询记录
  if (!consultation && patientInfo && patientInfo.name && createdBy) {
    consultation = await this.findOne({
      'patientInfo.name': patientInfo.name,
      createdBy: createdBy, // 必须匹配前台账号ID
      doctorId: doctorId,
      status: { $ne: 'closed' }
    });
    
    if (consultation) {
      console.log(`🔍 根据姓名和前台账号ID找到同名患者的咨询记录: ${patientInfo.name} (前台账号: ${createdBy})，将合并到现有记录`);
      // 更新patientId为当前的patientId（保留原有的patientId列表逻辑，或合并）
      // 这里我们保留原来的patientId，但更新患者信息
    }
  }
  
  // 如果还是没有找到，且提供了患者姓名，尝试仅根据姓名匹配（兼容旧数据，没有createdBy的情况）
  if (!consultation && patientInfo && patientInfo.name) {
    consultation = await this.findOne({
      'patientInfo.name': patientInfo.name,
      doctorId: doctorId,
      status: { $ne: 'closed' }
    });
    
    if (consultation) {
      console.log(`🔍 根据姓名找到同名患者的咨询记录（兼容旧数据）: ${patientInfo.name}，将合并到现有记录`);
    }
  }
  
  if (!consultation) {
    // 创建新记录
    consultation = new this({
      patientId: patientId,
      doctorId: doctorId,
      patientInfo: patientInfo,
      status: 'active',
      createdBy: createdBy // 保存前台账号ID
    });
    await consultation.save();
    console.log(`✅ 创建新的咨询记录: patientId=${patientId}, name=${patientInfo.name || '未知'}, createdBy=${createdBy || '未知'}`);
  } else {
    // 更新患者信息（如果提供了新信息）
    if (patientInfo && Object.keys(patientInfo).length > 0) {
      consultation.patientInfo = {
        ...consultation.patientInfo,
        ...patientInfo
      };
      await consultation.save();
      console.log(`✅ 更新现有咨询记录的患者信息: ${patientInfo.name || '未知'}`);
    }
    // 如果之前没有createdBy，现在有了，则更新
    if (createdBy && !consultation.createdBy) {
      consultation.createdBy = createdBy;
      await consultation.save();
      console.log(`✅ 更新咨询记录的前台账号ID: ${createdBy}`);
    }
  }
  
  return consultation;
};

// 静态方法：更新咨询记录（添加消息）
// consultation参数可选，如果提供则直接使用，否则查找或创建
consultationSchema.statics.addMessage = async function(patientId, doctorId, messageId, messageContent, messageType, consultation = null, patientInfo = null, createdBy = null) {
  // 如果未提供consultation对象，则查找或创建（支持按姓名匹配）
  if (!consultation) {
    consultation = await this.findOrCreate(patientId, doctorId, patientInfo || {}, createdBy);
  } else if (createdBy && !consultation.createdBy) {
    // 如果提供了createdBy但咨询记录中没有，则更新
    consultation.createdBy = createdBy;
    await consultation.save();
  }
  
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


