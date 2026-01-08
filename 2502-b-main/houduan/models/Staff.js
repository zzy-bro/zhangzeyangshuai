const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
  // 基本信息
  name: {
    type: String,
    required: true,
    trim: true
  },
  employeeId: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  // 联系信息
  phone: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, '请输入有效的邮箱地址']
  },
  // 个人信息
  gender: {
    type: String,
    enum: ['男', '女', '保密'],
    default: '保密'
  },
  avatar: {
    type: String,
    default: ''
  },
  birthday: {
    type: Date
  },
  // 工作信息
  department: {
    type: String,
    trim: true
  },
  position: {
    type: String,
    trim: true
  },
  jobTitle: {
    type: String,
    trim: true
  },
  // 入职信息
  hireDate: {
    type: Date,
    default: Date.now
  },
  workStatus: {
    type: String,
    enum: ['在职', '离职', '休假', '停职'],
    default: '在职'
  },
  // 其他信息
  address: {
    type: String,
    trim: true
  },
  idCard: {
    type: String,
    trim: true
  },
  emergencyContact: {
    name: String,
    phone: String,
    relationship: String
  },
  remarks: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// 添加索引优化查询性能
staffSchema.index({ name: 1 }); // 姓名索引
staffSchema.index({ employeeId: 1 }); // 工号索引
staffSchema.index({ department: 1 }); // 部门索引
staffSchema.index({ workStatus: 1 }); // 工作状态索引
staffSchema.index({ phone: 1 }); // 电话索引
staffSchema.index({ email: 1 }); // 邮箱索引
staffSchema.index({ createdAt: -1 }); // 创建时间索引（用于排序）
staffSchema.index({ name: 'text', employeeId: 'text', phone: 'text', email: 'text' }); // 全文搜索索引

// 生成员工编号的中间件
staffSchema.pre('save', async function(next) {
  if (!this.employeeId && this.isNew) {
    // 生成员工编号：STAFF + 时间戳后8位
    const timestamp = Date.now().toString().slice(-8);
    this.employeeId = `STAFF${timestamp}`;
  }
  next();
});

// 转换为JSON时格式化日期
staffSchema.methods.toJSON = function() {
  const staffObject = this.toObject();
  
  // 格式化日期字段
  if (staffObject.birthday) {
    staffObject.birthday = new Date(staffObject.birthday).toISOString().split('T')[0];
  }
  if (staffObject.hireDate) {
    staffObject.hireDate = new Date(staffObject.hireDate).toISOString().split('T')[0];
  }
  
  return staffObject;
};

// 使用 'yuangong' 集合存储员工数据（对应 MongoDB 中的 yuangong 集合）
module.exports = mongoose.model('Staff', staffSchema, 'yuangong');

