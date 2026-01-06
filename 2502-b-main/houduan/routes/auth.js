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
    console.log('\n========== 注册检查开始 ==========');
    console.log('🔍 尝试注册的用户名:', JSON.stringify(trimmedUsername));
    console.log('🔍 用户名长度:', trimmedUsername.length);
    console.log('🔍 用户名原始值:', username);
    
    // 先查询所有用户，看看数据库中到底有什么
    const allUsers = await User.find({}).select('username _id createdAt').lean();
    console.log('📋 数据库中的所有用户:', JSON.stringify(allUsers, null, 2));
    console.log('📋 用户总数:', allUsers.length);
    
    // 转义特殊字符，防止正则注入
    const escapedUsername = trimmedUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const queryCondition = { username: { $regex: new RegExp(`^${escapedUsername}$`, 'i') } };
    console.log('🔍 查询条件:', JSON.stringify(queryCondition));
    console.log('🔍 正则表达式:', `^${escapedUsername}$`);
    
    const existingUser = await User.findOne(queryCondition);
    
    if (existingUser) {
      console.log('⚠️ 找到匹配的用户:', {
        id: existingUser._id,
        username: existingUser.username,
        usernameLength: existingUser.username?.length,
        createdAt: existingUser.createdAt
      });
      console.log('⚠️ 比较结果:', {
        '尝试注册': trimmedUsername,
        '数据库中的': existingUser.username,
        '是否相同（不区分大小写）': trimmedUsername.toLowerCase() === existingUser.username?.toLowerCase(),
        '是否相同（区分大小写）': trimmedUsername === existingUser.username
      });
      console.log('========== 注册检查结束（用户名已存在）==========\n');
      
      return res.status(400).json({
        success: false,
        message: `用户名 "${existingUser.username}" 已被注册`,
        debug: {
          attempted: trimmedUsername,
          existing: existingUser.username,
          allUsers: allUsers.map(u => ({ username: u.username, id: u._id }))
        }
      });
    }
    
    console.log('✅ 用户名可用，继续注册流程');
    console.log('========== 注册检查结束（用户名可用）==========\n');
    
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
    // 打印详细错误信息，方便调试
    console.error('❌ 注册接口发生错误:', error);
    console.error('❌ 错误 code:', error.code, ' keyValue:', error.keyValue, ' message:', error.message);

    // 处理MongoDB唯一索引错误（例如用户名重复）
    if (error.code === 11000) {
      const duplicatedField = error.keyValue ? Object.keys(error.keyValue)[0] : 'username';
      const duplicatedValue = error.keyValue ? error.keyValue[duplicatedField] : username;

      return res.status(400).json({
        success: false,
        message: '用户名已被注册',
        debug: {
          field: duplicatedField,
          value: duplicatedValue
        }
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
    
    console.log('\n========== 登录请求开始 ==========');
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
    // 用户名去除空格，不区分大小写查询
    const query = {};
    if (username) {
      const trimmedUsername = username.trim();
      // 先尝试精确匹配（更快）
      // 如果精确匹配失败，再使用不区分大小写的正则查询
      console.log('🔍 查询用户名:', trimmedUsername);
      console.log('🔍 先尝试精确匹配...');
      
      // 先尝试精确匹配
      let user = await User.findOne({ username: trimmedUsername }).select('+password');
      
      // 如果精确匹配失败，尝试不区分大小写查询
      if (!user) {
        console.log('🔍 精确匹配失败，尝试不区分大小写查询...');
        const escapedUsername = trimmedUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regexQuery = { username: { $regex: new RegExp(`^${escapedUsername}$`, 'i') } };
        console.log('🔍 正则查询条件:', `^${escapedUsername}$`);
        user = await User.findOne(regexQuery).select('+password');
      }
      
      // 如果还是没找到，直接返回
      if (!user) {
        console.log('❌ 用户不存在（精确匹配和不区分大小写查询都失败）');
        console.log('========== 登录请求结束（用户不存在）==========\n');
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
        console.log('========== 登录请求结束（用户状态异常）==========\n');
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
        console.log('========== 登录请求结束（密码错误）==========\n');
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
      
      console.log('✅ 登录成功，生成token');
      console.log('========== 登录请求结束（成功）==========\n');
      
      // 返回用户信息
      res.json({
        success: true,
        message: '登录成功！',
        token,
        data: {
          id: user._id,
          username: user.username,
          email: user.email,
          status: user.status,
          lastLogin: user.lastLogin,
          // 返回用户资料字段（如果存在）
          avatarUrl: user.avatarUrl,
          nickname: user.nickname,
          gender: user.gender,
          phone: user.phone,
          authStatus: user.authStatus,
          realname: user.realname,
          idCard: user.idCard
        }
      });
      return;
    } else if (email) {
      // 邮箱登录
      const trimmedEmail = email.trim().toLowerCase();
      console.log('🔍 查询邮箱:', trimmedEmail);
      
      const user = await User.findOne({ email: trimmedEmail }).select('+password');
      if (!user) {
        console.log('❌ 用户不存在（邮箱登录）');
        console.log('========== 登录请求结束（用户不存在）==========\n');
        return res.status(401).json({
          success: false,
          message: '用户名或密码不正确'
        });
      }
      
      console.log('✅ 找到用户:', {
        id: user._id,
        username: user.username,
        email: user.email,
        status: user.status,
        hasPassword: !!user.password
      });
      
      // 检查用户状态
      if (user.status !== 'active') {
        console.log('❌ 用户状态异常:', user.status);
        console.log('========== 登录请求结束（用户状态异常）==========\n');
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
        console.log('========== 登录请求结束（密码错误）==========\n');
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
      
      console.log('✅ 登录成功，生成token');
      console.log('========== 登录请求结束（成功）==========\n');
      
      // 返回用户信息
      res.json({
        success: true,
        message: '登录成功！',
        token,
        data: {
          id: user._id,
          username: user.username,
          email: user.email,
          status: user.status,
          lastLogin: user.lastLogin,
          // 返回用户资料字段（如果存在）
          avatarUrl: user.avatarUrl,
          nickname: user.nickname,
          gender: user.gender,
          phone: user.phone,
          authStatus: user.authStatus,
          realname: user.realname,
          idCard: user.idCard
        }
      });
      return;
    }
  } catch (error) {
    console.error('❌ 登录接口发生错误:', error);
    console.error('错误详情:', error.message);
    console.log('========== 登录请求结束（异常）==========\n');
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

// 发送短信验证码路由
router.post('/send-code', async (req, res) => {
  try {
    const { phone, type = 'login' } = req.body;
    
    // 验证手机号格式
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: '手机号不能为空'
      });
    }
    
    // 验证手机号格式（11位数字，1开头）
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({
        success: false,
        message: '请输入正确的手机号'
      });
    }
    
    // ⚠️ 快证API短信发送功能已禁用（阿里云API调用已撤销）
    return res.status(503).json({
      success: false,
      message: '短信验证码功能已禁用（阿里云API调用已撤销）',
      error: 'SMS service disabled'
    });
    
    /* 原快证API短信发送代码已注释
    // 检查快证API短信配置
    const smsEndpoint = process.env.KUAIZHENG_SMS_ENDPOINT || 'https://kzsms.market.alicloudapi.com/api/sms/send';
    const appCode = process.env.KUAIZHENG_SMS_APPCODE;
    const signName = process.env.KUAIZHENG_SMS_SIGN_NAME;
    const templateCode = process.env.KUAIZHENG_SMS_TEMPLATE_CODE;
    
    if (!appCode || !signName || !templateCode) {
      return res.status(503).json({
        success: false,
        message: '短信服务未配置，请联系管理员',
        error: 'Missing SMS configuration',
        hint: '请配置 KUAIZHENG_SMS_APPCODE, KUAIZHENG_SMS_SIGN_NAME, KUAIZHENG_SMS_TEMPLATE_CODE'
      });
    }
    
    // 生成6位随机验证码
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    console.log(`📱 发送验证码到: ${phone.substring(0, 3)}****${phone.substring(7)}`);
    console.log(`📤 使用快证API: ${smsEndpoint}`);
    
    // 使用 axios 或原生 http 模块发送请求
    const axios = require('axios');
    
    try {
      // 快证API请求参数（根据实际API文档调整）
      const requestData = {
        mobile: phone,
        sign: signName,
        template: templateCode,
        code: code
      };
      
      // 尝试不同的参数格式
      const requestDataAlt = {
        phone: phone,
        signName: signName,
        templateCode: templateCode,
        code: code
      };
      
      // 发送请求（使用AppCode认证）
      let result;
      try {
        // 尝试第一种参数格式
        result = await axios.post(smsEndpoint, requestData, {
          headers: {
            'Authorization': `APPCODE ${appCode}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        });
      } catch (firstError) {
        // 如果第一种格式失败，尝试第二种格式
        console.log('⚠️ 第一种参数格式失败，尝试第二种格式...');
        result = await axios.post(smsEndpoint, requestDataAlt, {
          headers: {
            'Authorization': `APPCODE ${appCode}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        });
      }
      
      console.log('📱 短信发送结果:', JSON.stringify(result.data));
      
      // 判断是否发送成功（根据快证API实际返回格式调整）
      const isSuccess = result.status === 200 && (
        result.data?.code === '200' || 
        result.data?.success === true || 
        result.data?.status === 'success' ||
        result.data?.Code === 'OK'
      );
      
      if (isSuccess) {
        // 保存验证码到数据库（5分钟过期）
        const VerificationCode = mongoose.model('VerificationCode');
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5分钟后过期
        
        await VerificationCode.create({
          phone,
          code,
          type,
          expiresAt
        });
        
        // 开发环境返回验证码（方便测试），生产环境不返回
        const response = {
          success: true,
          message: '验证码已发送',
          requestId: result.data?.requestId || result.data?.RequestId
        };
        
        if (process.env.NODE_ENV === 'development') {
          response.code = code; // 仅开发环境返回验证码
        }
        
        return res.json(response);
      } else {
        return res.status(500).json({
          success: false,
          message: result.data?.message || result.data?.Message || '验证码发送失败',
          errorCode: result.data?.code || result.data?.Code,
          response: result.data
        });
      }
    } catch (error) {
      console.error('❌ 短信发送失败:', error);
      console.error('错误详情:', error.response?.data || error.message);
      
      return res.status(500).json({
        success: false,
        message: '验证码发送失败，请稍后重试',
        error: error.message,
        details: error.response?.data || error.response?.statusText
      });
    }
    */
  } catch (error) {
    console.error('❌ 发送验证码接口错误:', error);
    res.status(500).json({
      success: false,
      message: '发送验证码失败',
      error: error.message
    });
  }
});

// 验证码登录路由
router.post('/login-by-code', async (req, res) => {
  try {
    const { phone, code } = req.body;
    
    // 验证输入
    if (!phone || !code) {
      return res.status(400).json({
        success: false,
        message: '手机号和验证码都是必填项'
      });
    }
    
    // 验证手机号格式
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({
        success: false,
        message: '请输入正确的手机号'
      });
    }
    
    // 查找验证码
    const VerificationCode = mongoose.model('VerificationCode');
    const verification = await VerificationCode.findOne({
      phone,
      code,
      used: false,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });
    
    if (!verification) {
      return res.status(400).json({
        success: false,
        message: '验证码错误或已过期'
      });
    }
    
    // 标记验证码为已使用
    verification.used = true;
    await verification.save();
    
    // 查找或创建用户
    let user = await User.findOne({ phone });
    
    if (!user) {
      // 如果用户不存在，自动创建用户
      user = new User({
        username: `user_${phone.substring(7)}`, // 使用手机号后4位作为默认用户名
        phone,
        status: 'active'
      });
      await user.save();
    }
    
    // 检查用户状态
    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: '用户账号已被禁用'
      });
    }
    
    // 更新最后登录时间
    user.lastLogin = Date.now();
    await user.save();
    
    // 生成JWT token
    const token = jwt.sign(
      { userId: user._id },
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
        phone: user.phone,
        status: user.status,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('❌ 验证码登录失败:', error);
    res.status(500).json({
      success: false,
      message: '登录失败',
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

    const { avatarUrl, nickname, gender, phone, realname, idCard, authStatus } = req.body;

    const update = {};
    // 允许空字符串，明确处理所有情况
    if (avatarUrl !== undefined) {
      // 即使是空字符串也要更新（允许清空头像）
      update.avatarUrl = typeof avatarUrl === 'string' ? avatarUrl : String(avatarUrl);
    }
    if (nickname !== undefined) {
      // 即使是空字符串也要更新
      update.nickname = typeof nickname === 'string' ? nickname.trim() : String(nickname).trim();
    }
    if (gender !== undefined) {
      // 性别必须有值，不能为空
      if (gender && typeof gender === 'string') {
        update.gender = gender;
      }
    }
    if (phone !== undefined) {
      // 即使是空字符串也要更新（允许清空手机号）
      update.phone = typeof phone === 'string' ? phone.trim() : String(phone).trim();
    }
    // 支持更新实名认证信息
    if (realname !== undefined) {
      update.realname = typeof realname === 'string' ? realname.trim() : String(realname).trim();
    }
    if (idCard !== undefined) {
      update.idCard = typeof idCard === 'string' ? idCard.trim().toUpperCase() : String(idCard).trim().toUpperCase();
    }
    if (authStatus !== undefined) {
      // 认证状态：'已认证' 或 '未认证'
      if (authStatus === '已认证' || authStatus === '未认证') {
        update.authStatus = authStatus;
      }
    }

    // 记录更新日志
    console.log('📝 更新用户资料:', {
      userId: req.user.id,
      updateFields: Object.keys(update),
      updateData: update
    });

    // 如果没有要更新的字段，直接返回当前用户信息
    if (Object.keys(update).length === 0) {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }
      return res.json({
        success: true,
        message: '无需更新',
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
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: update },
      { new: true, runValidators: false } // 不运行验证器，允许更新任意字段
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    console.log('✅ 用户资料更新成功:', {
      userId: user._id,
      updatedFields: Object.keys(update),
      avatarUrl: user.avatarUrl ? '已设置' : '未设置',
      nickname: user.nickname || '未设置',
      gender: user.gender || '未设置',
      phone: user.phone || '未设置',
      authStatus: user.authStatus || '未设置',
      realname: user.realname ? '已设置' : '未设置',
      idCard: user.idCard ? '已设置' : '未设置'
    });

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