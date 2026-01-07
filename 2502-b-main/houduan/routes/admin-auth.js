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
        createdAt: newUser.createdAt,
        role: 'doctor' // 注册后台管理系统就是医生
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
    
    console.log('\n========== 管理员登录请求开始 ==========');
    console.log('📥 收到登录请求:', {
      username: username ? `${username.substring(0, 3)}***` : undefined,
      email: email ? `${email.substring(0, 3)}***` : undefined,
      hasPassword: !!password
    });
    
    // 验证输入
    if (!password) {
      console.log('❌ 密码为空');
      return res.status(400).json({
        success: false,
        message: '密码是必填项'
      });
    }
    
    // 用户名或邮箱至少需要一个
    if (!username && !email) {
      console.log('❌ 用户名和邮箱都为空');
      return res.status(400).json({
        success: false,
        message: '请输入用户名或邮箱'
      });
    }
    
    // 构建查询条件：支持用户名或邮箱登录
    // 用户名去除空格，不区分大小写查询（与普通用户登录保持一致）
    const query = {};
    if (username) {
      const trimmedUsername = username.trim();
      console.log('🔍 查询用户名:', trimmedUsername);
      console.log('🔍 先尝试精确匹配...');
      
      // 先尝试精确匹配（在 users-ht 集合中查找）
      let user = await getAdminUser().findOne({ username: trimmedUsername }).select('+password');
      
      // 如果精确匹配失败，尝试不区分大小写查询（在 users-ht 集合中）
      if (!user) {
        console.log('🔍 精确匹配失败，尝试不区分大小写查询（users-ht）...');
        const escapedUsername = trimmedUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regexQuery = { username: { $regex: new RegExp(`^${escapedUsername}$`, 'i') } };
        console.log('🔍 正则查询条件:', `^${escapedUsername}$`);
        user = await getAdminUser().findOne(regexQuery).select('+password');
      }
      
      // 如果在 users-ht 中找不到，尝试在 users 集合中查找（允许普通用户登录管理员后台）
      if (!user) {
        console.log('🔍 users-ht 集合中未找到，尝试在 users 集合中查找...');
        const User = mongoose.model('User');
        
        // 先精确匹配
        user = await User.findOne({ username: trimmedUsername }).select('+password');
        
        // 如果精确匹配失败，尝试不区分大小写
        if (!user) {
          const escapedUsername = trimmedUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const regexQuery = { username: { $regex: new RegExp(`^${escapedUsername}$`, 'i') } };
          user = await User.findOne(regexQuery).select('+password');
        }
        
        if (user) {
          console.log('✅ 在 users 集合中找到用户（普通用户，允许登录管理员后台）');
        }
      }
      
      if (!user) {
        console.log('❌ 用户不存在（users-ht 和 users 集合中都未找到）');
        console.log('========== 管理员登录请求结束（用户不存在）==========\n');
        return res.status(401).json({
          success: false,
          message: '用户名或密码不正确'
        });
      }
      
      // 找到用户，继续后续验证
      console.log('✅ 找到用户:', {
        id: user._id,
        username: user.username,
        status: user.status,
        hasPassword: !!user.password
      });
      
      // 检查用户状态
      if (user.status !== 'active') {
        console.log('❌ 用户状态异常:', user.status);
        console.log('========== 管理员登录请求结束（用户状态异常）==========\n');
        return res.status(401).json({
          success: false,
          message: '用户账号已被禁用'
        });
      }
      
      // 验证密码
      console.log('🔐 开始验证密码...');
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        console.log('❌ 密码验证失败');
        console.log('========== 管理员登录请求结束（密码错误）==========\n');
        return res.status(401).json({
          success: false,
          message: '用户名或密码不正确'
        });
      }
      
      console.log('✅ 密码验证成功');
      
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
      // 登录后台管理系统的用户自动设置为医生角色
      const userPayload = {
        id: user._id,
        username: user.username,
        email: user.email,
        status: user.status,
        lastLogin: user.lastLogin,
        role: 'doctor' // 登录后台管理系统就是医生
      };

      console.log('✅ 管理员登录成功:', {
        username: user.username,
        userId: user._id
      });
      console.log('========== 管理员登录请求结束（成功）==========\n');

      res.json({
        success: true,
        message: '登录成功！',
        token,
        data: userPayload,
        user: userPayload
      });
      return;
    } else if (email) {
      // 邮箱登录
      const trimmedEmail = email.toLowerCase().trim();
      console.log('🔍 查询邮箱:', trimmedEmail);
      
      const user = await getAdminUser().findOne({ email: trimmedEmail }).select('+password');
      
      if (!user) {
        console.log('❌ 用户不存在（邮箱登录）');
        console.log('========== 管理员登录请求结束（用户不存在）==========\n');
        return res.status(401).json({
          success: false,
          message: '用户名或密码不正确'
        });
      }
      
      console.log('✅ 找到用户（邮箱登录）:', {
        id: user._id,
        username: user.username,
        email: user.email,
        status: user.status
      });
      
      // 检查用户状态
      if (user.status !== 'active') {
        console.log('❌ 用户状态异常:', user.status);
        console.log('========== 管理员登录请求结束（用户状态异常）==========\n');
        return res.status(401).json({
          success: false,
          message: '用户账号已被禁用'
        });
      }
      
      // 验证密码
      console.log('🔐 开始验证密码（邮箱登录）...');
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        console.log('❌ 密码验证失败（邮箱登录）');
        console.log('========== 管理员登录请求结束（密码错误）==========\n');
        return res.status(401).json({
          success: false,
          message: '用户名或密码不正确'
        });
      }
      
      console.log('✅ 密码验证成功（邮箱登录）');
      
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
      
      // 返回用户信息
      // 登录后台管理系统的用户自动设置为医生角色
      const userPayload = {
        id: user._id,
        username: user.username,
        email: user.email,
        status: user.status,
        lastLogin: user.lastLogin,
        role: 'doctor' // 登录后台管理系统就是医生
      };

      console.log('✅ 管理员登录成功（邮箱登录）:', {
        username: user.username,
        userId: user._id
      });
      console.log('========== 管理员登录请求结束（成功）==========\n');

      res.json({
        success: true,
        message: '登录成功！',
        token,
        data: userPayload,
        user: userPayload
      });
      return;
    }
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
        lastLogin: user.lastLogin,
        role: 'doctor' // 登录后台管理系统就是医生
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

