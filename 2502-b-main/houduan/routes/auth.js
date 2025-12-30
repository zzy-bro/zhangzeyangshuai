const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// 导入模型
const User = mongoose.model('User');

// 注册路由
router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // 验证输入
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: '用户名和密码都是必填项'
      });
    }
    
    // 验证用户名长度
    if (username.length < 3 || username.length > 30) {
      return res.status(400).json({
        success: false,
        message: '用户名长度必须在3-30个字符之间'
      });
    }
    
    // 验证密码长度
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: '密码长度至少6位'
      });
    }
    
    // 检查用户是否已存在（去除空格，不区分大小写）
    const trimmedUsername = username.trim();
    const existingUser = await User.findOne({ 
      username: { $regex: new RegExp(`^${trimmedUsername}$`, 'i') }
    });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: `用户名 "${existingUser.username}" 已被注册`
      });
    }
    
    // 创建新用户（去除用户名空格）
    const newUser = new User({
      username: trimmedUsername,
      password,
      status: 'active'
    });
    
    await newUser.save();
    
    // 生成JWT token
    const token = jwt.sign(
      { userId: newUser._id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
    
    res.status(201).json({
      success: true,
      message: '注册成功！',
      token,
      data: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        status: newUser.status,
        createdAt: newUser.createdAt
      }
    });
  } catch (error) {
    // 处理MongoDB唯一索引错误
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: '用户名已被注册'
      });
    }
    
    res.status(500).json({
      success: false,
      message: '注册失败',
      error: error.message
    });
  }
});

// 登录路由
router.post('/login', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    // 验证输入
    if (!password) {
      return res.status(400).json({
        success: false,
        message: '密码是必填项'
      });
    }
    
    // 用户名或邮箱至少需要一个
    if (!username && !email) {
      return res.status(400).json({
        success: false,
        message: '请输入用户名或邮箱'
      });
    }
    
    // 构建查询条件：支持用户名或邮箱登录
    const query = {};
    if (username) {
      query.username = username;
    } else if (email) {
      query.email = email;
    }
    
    // 查找用户
    const user = await User.findOne(query).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '用户名或密码不正确'
      });
    }
    
    // 检查用户状态
    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: '用户账号已被禁用'
      });
    }
    
    // 验证密码
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: '用户名或密码不正确'
      });
    }
    
    // 更新最后登录时间
    user.lastLogin = Date.now();
    await user.save();
    
    // 生成JWT token
    const token = jwt.sign(
      {
        userId: user._id
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
    
    res.json({
      success: true,
      message: '登录成功！',
      token,
      data: {
        id: user._id,
        username: user.username,
        email: user.email,
        status: user.status,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '登录失败',
      error: error.message
    });
  }
});

const { authenticate } = require('../middleware/auth');

// 获取当前用户信息
router.get('/me', authenticate, async (req, res) => {
  try {
    // 这个路由应该在认证中间件之后使用
    // 所以我们假设req.user已经被设置
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: '未授权访问'
      });
    }
    
    // 获取用户详情
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: '未授权访问'
      });
    }
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }
    
    res.json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        // 个人资料字段
        avatarUrl: user.avatarUrl,
        nickname: user.nickname,
        gender: user.gender,
        phone: user.phone,
        authStatus: user.authStatus,
        realname: user.realname,
        idCard: user.idCard
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取用户信息失败',
      error: error.message
    });
  }
});

// 更新当前用户的个人资料（账号设置）
router.put('/me', authenticate, async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: '未授权访问'
      });
    }

    const { avatarUrl, nickname, gender, phone } = req.body;

    const update = {};
    if (typeof avatarUrl === 'string') update.avatarUrl = avatarUrl;
    if (typeof nickname === 'string') update.nickname = nickname.trim();
    if (typeof gender === 'string') update.gender = gender;
    if (typeof phone === 'string') update.phone = phone.trim();

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: update },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      message: '资料已更新',
      data: {
        id: user._id,
        username: user.username,
        email: user.email,
        status: user.status,
        avatarUrl: user.avatarUrl,
        nickname: user.nickname,
        gender: user.gender,
        phone: user.phone,
        authStatus: user.authStatus,
        realname: user.realname,
        idCard: user.idCard
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '更新用户资料失败',
      error: error.message
    });
  }
});

module.exports = router;