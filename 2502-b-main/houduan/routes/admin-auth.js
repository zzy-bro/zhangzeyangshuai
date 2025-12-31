const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// 获取管理员用户模型（延迟获取，确保模型已注册）
const getAdminUser = () => {
  return mongoose.model('AdminUser');
};

// 注册路由（用于 vue3-ts 后台管理）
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
    
    // 转义特殊字符，防止正则注入
    const escapedUsername = trimmedUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const queryCondition = { username: { $regex: new RegExp(`^${escapedUsername}$`, 'i') } };
    
    const existingUser = await getAdminUser().findOne(queryCondition);
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: `用户名 "${existingUser.username}" 已被注册`
      });
    }
    
    // 创建新用户（去除用户名空格）
    const newUser = new (getAdminUser())({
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
    console.error('❌ 管理员注册接口发生错误:', error);

    // 处理MongoDB唯一索引错误（例如用户名重复）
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

// 登录路由（用于 vue3-ts 后台管理）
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
    const user = await getAdminUser().findOne(query).select('+password');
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
    
    // 返回用户信息（兼容 vue3-ts 前端的 auth store）
    const userPayload = {
      id: user._id,
      username: user.username,
      email: user.email,
      status: user.status,
      lastLogin: user.lastLogin
    };

    res.json({
      success: true,
      message: '登录成功！',
      token,
      data: userPayload,
      user: userPayload
    });
  } catch (error) {
    console.error('❌ 管理员登录接口发生错误:', error);
    res.status(500).json({
      success: false,
      message: '登录失败',
      error: error.message
    });
  }
});

const { authenticate } = require('../middleware/auth');

// 获取当前管理员用户信息
router.get('/me', authenticate, async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: '未授权访问'
      });
    }
    
    const user = await getAdminUser().findById(req.user.id);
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
        lastLogin: user.lastLogin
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

module.exports = router;

