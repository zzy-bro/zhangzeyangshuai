const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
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
  },
  // 账号设置 / 个人资料字段
  avatarUrl: {
    type: String
  },
  nickname: {
    type: String,
    trim: true
  },
  gender: {
    type: String,
    enum: ['男', '女', '保密'],
    default: '保密'
  },
  phone: {
    type: String,
    trim: true
  },
  authStatus: {
    type: String,
    enum: ['未认证', '已认证'],
    default: '未认证'
  },
  realname: {
    type: String,
    trim: true
  },
  idCard: {
    type: String,
    trim: true
  },
  // 第三方登录绑定字段
  weixinOpenId: {
    type: String,
    index: true
  },
  alipayOpenId: {
    type: String,
    index: true
  },
  qqOpenId: {
    type: String,
    index: true
  }
}, {
  timestamps: true
});

// 保存前加密密码
userSchema.pre('save', async function(next) {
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
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

// 实例方法：转换为JSON时排除密码
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

// 显式指定使用云 MongoDB 中的 `users` 集合来存储用户信息
// 第三个参数为集合名，确保注册成功后的用户数据都写入到 `users`
// 注意：之前使用 'users-ht'，但实际用户数据在 'users' 集合中
module.exports = mongoose.model('User', userSchema, 'users');
