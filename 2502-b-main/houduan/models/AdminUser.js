const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// 管理员用户 Schema（用于 vue3-ts 后台管理）
// 与 User Schema 相同，但映射到不同的集合 users-ht
const adminUserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: false,
    unique: true,
    sparse: true, // 允许null值，但如果有值则必须唯一
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, '请输入有效的邮箱地址']
  },
  phone: {
    type: String,
    required: false,
    unique: true,
    sparse: true, // 允许null值，但如果有值则必须唯一
    trim: true,
    match: [/^1[3-9]\d{9}$/, '请输入正确的手机号']
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
    select: false // 默认查询时不返回密码字段
  },
  role: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    required: false
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true
});

// 保存前加密密码
adminUserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// 实例方法：比较密码
adminUserSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

// 实例方法：转换为JSON时排除密码
adminUserSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

// 显式指定使用云 MongoDB 中的 `users-ht` 集合来存储管理员用户信息
// 第三个参数为集合名，确保注册成功后的用户数据都写入到 `users-ht`
module.exports = mongoose.model('AdminUser', adminUserSchema, 'users-ht');

