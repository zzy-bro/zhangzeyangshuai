const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const axios = require('axios');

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
    
    // 生成6位随机验证码
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    console.log(`📱 发送验证码到: ${phone.substring(0, 3)}****${phone.substring(7)}`);
    console.log(`🔐 生成的验证码: ${code}`);
    
    // 使用 Spug API 发送验证码
    const axios = require('axios');
    const spugApiUrl = process.env.SPUG_API_URL || 'https://push.spug.cc/send/qwL1K8enMamW4nO0';
    
    try {
      // 构建验证码消息内容
      const messageContent = `【医疗AI助手】您的验证码是：${code}，有效期5分钟。请勿泄露给他人。`;
      
      // Spug API 发送短信到手机
      // 根据 Spug 推送日志，需要传递 code 变量给短信模板
      // 格式：{ code: "验证码", phone: "手机号" } 或其他格式
      const spugPayloads = [
        // 格式1: 直接传递 code 变量（Spug 短信模板需要）
        {
          code: code,
          phone: phone
        },
        // 格式2: 带 title 和 content
        {
          title: '验证码通知',
          content: messageContent,
          code: code,
          phone: phone,
          type: type || 'login'
        },
        // 格式3: 使用 text 字段
        {
          title: '验证码通知',
          text: messageContent,
          code: code,
          phone: phone,
          type: type || 'login'
        },
        // 格式4: 使用 mobile 字段
        {
          title: '验证码通知',
          content: messageContent,
          code: code,
          mobile: phone,
          type: type || 'login'
        },
        // 格式5: 使用 message 字段
        {
          title: '验证码通知',
          message: messageContent,
          code: code,
          phone: phone,
          type: type || 'login'
        }
      ];
      
      let spugResponse;
      let lastError;
      
      // 尝试所有格式，直到成功
      for (let i = 0; i < spugPayloads.length; i++) {
        try {
          console.log(`📤 尝试格式 ${i + 1}，发送到手机: ${phone}`);
          spugResponse = await axios.post(spugApiUrl, spugPayloads[i], {
            headers: {
              'Content-Type': 'application/json'
            },
            timeout: 10000
          });
          
          // 如果响应成功，跳出循环
          if (spugResponse.status === 200) {
            console.log(`✅ 格式 ${i + 1} 成功`);
            break;
          }
        } catch (error) {
          lastError = error;
          console.log(`⚠️ 格式 ${i + 1} 失败:`, error.message);
          // 继续尝试下一个格式
          continue;
        }
      }
      
      // 如果所有格式都失败
      if (!spugResponse) {
        throw lastError || new Error('所有参数格式都失败');
      }
      
      console.log('📤 Spug API 响应:', JSON.stringify(spugResponse.data));
      console.log('📱 验证码已通过 Spug API 发送到手机:', phone);
      
      // 判断是否发送成功（根据 Spug API 实际返回格式调整）
      // Spug API 通常返回: { code: 200, msg: "请求成功", request_id: "xxx" }
      const isSuccess = spugResponse.status === 200 && (
        spugResponse.data?.code === 200 || 
        spugResponse.data?.code === '200' ||
        spugResponse.data?.success === true ||
        spugResponse.data?.msg === '请求成功' ||
        spugResponse.data?.message === '请求成功'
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
          requestId: spugResponse.data?.request_id || spugResponse.data?.requestId
        };
        
        if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV !== 'production') {
          response.code = code; // 开发环境返回验证码
        }
        
        return res.json(response);
      } else {
        console.error('❌ Spug API 返回失败:', spugResponse.data);
        return res.status(500).json({
          success: false,
          message: spugResponse.data?.msg || spugResponse.data?.message || '验证码发送失败',
          errorCode: spugResponse.data?.code,
          response: spugResponse.data
        });
      }
    } catch (error) {
      console.error('❌ Spug API 调用失败:', error);
      console.error('错误详情:', error.response?.data || error.message);
      
      // 即使 Spug API 失败，也在开发环境保存验证码（方便测试）
      // 判断是否为开发环境：如果没有设置 NODE_ENV 或设置为 development，都视为开发环境
      const isDevelopment = !process.env.NODE_ENV || process.env.NODE_ENV === 'development';
      
      if (isDevelopment) {
        const VerificationCode = mongoose.model('VerificationCode');
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
        
        try {
          await VerificationCode.create({
            phone,
            code,
            type,
            expiresAt
          });
          
          console.log('⚠️ Spug API 调用失败，但已在开发环境保存验证码到数据库');
          console.log('🔐 验证码:', code);
          
          return res.json({
            success: true,
            message: '验证码已生成（开发环境）',
            code: code, // 开发环境返回验证码
            warning: 'Spug API 调用失败，但验证码已保存到数据库'
          });
        } catch (dbError) {
          console.error('❌ 保存验证码到数据库失败:', dbError);
          return res.status(500).json({
            success: false,
            message: '验证码发送失败：数据库保存失败',
            error: dbError.message
          });
        }
      }
      
      // 生产环境返回错误
      return res.status(500).json({
        success: false,
        message: '验证码发送失败，请稍后重试',
        error: error.message || 'Spug API 调用失败',
        details: error.response?.data || error.response?.statusText || '未知错误'
      });
    }
    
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
      // 生成一个随机密码（用户可以通过手机号登录，也可以后续设置密码）
      const bcrypt = require('bcryptjs');
      const randomPassword = Math.random().toString(36).slice(-12) + Math.random().toString(36).slice(-12); // 生成24位随机密码
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(randomPassword, salt);
      
      // 检查用户名是否已存在，如果存在则添加随机后缀
      let username = `user_${phone.substring(7)}`;
      let existingUser = await User.findOne({ username });
      if (existingUser) {
        username = `user_${phone.substring(7)}_${Date.now().toString().slice(-6)}`;
      }
      
      user = new User({
        username: username,
        phone: phone,
        password: hashedPassword, // 设置随机密码
        status: 'active'
      });
      await user.save();
      console.log(`✅ 通过验证码登录创建新用户: ${username}, 手机号: ${phone}`);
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

/**
 * UR 互联第三方登录回调
 * 支持渠道：微信(weixin)、支付宝(alipay)、QQ(qq)
 */
router.post('/login/callback', async (req, res) => {
  try {
    const { type, code } = req.body;

    const supportedTypes = ['weixin', 'alipay', 'qq'];
    if (!type || !supportedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: '不支持的登录渠道'
      });
    }

    if (!code) {
      return res.status(400).json({
        success: false,
        message: '授权码不能为空'
      });
    }

    const UR_API = 'https://uniqueker.top/connect.php';
    const APPID = process.env.UR_APPID || '3953';
    const APPKEY = process.env.UR_APPKEY || '88878403d3b7430cdd5b7d9e5ab34c23';

    // 调用 UR 互联 callback 接口
    const urRes = await axios.get(UR_API, {
      params: {
        act: 'callback',
        appid: APPID,
        appkey: APPKEY,
        type,
        code
      },
      timeout: 10000
    });

    const urData = urRes.data;

    if (!urData || (urData.code !== 200 && urData.code !== '200')) {
      return res.status(400).json({
        success: false,
        message: urData?.msg || '第三方登录失败，请重试',
        raw: urData
      });
    }

    // 根据实际返回结构提取用户信息
    const info = urData.data || urData;
    const openid = info.openid || info.uid || info.id;

    if (!openid) {
      return res.status(400).json({
        success: false,
        message: '第三方登录返回数据中缺少 openid',
        raw: urData
      });
    }

    const providerFieldMap = {
      weixin: 'weixinOpenId',
      alipay: 'alipayOpenId',
      qq: 'qqOpenId'
    };
    const providerField = providerFieldMap[type];

    // 查找是否已绑定用户
    let user = await User.findOne({ [providerField]: openid });

    if (!user) {
      // 未绑定则自动创建账号
      const randomPassword =
        Math.random().toString(36).slice(-12) +
        Math.random().toString(36).slice(-12);
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(randomPassword, salt);

      // 生成不重复的用户名
      let baseUsername =
        info.nickname ||
        info.name ||
        `${type}_user_${String(openid).slice(-6)}`;
      baseUsername = String(baseUsername).replace(/\s+/g, '');

      let username = baseUsername;
      let exists = await User.findOne({ username });
      if (exists) {
        username = `${baseUsername}_${Date.now().toString().slice(-4)}`;
      }

      user = new User({
        username,
        password: hashedPassword,
        status: 'active',
        [providerField]: openid,
        avatarUrl: info.avatar || info.headimgurl || '',
        nickname: info.nickname || info.name || username
      });

      await user.save();
      console.log(
        `✅ 通过 ${type} 登录创建新用户: ${username}, openid: ${openid}`
      );
    }

    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: '用户账号已被禁用'
      });
    }

    user.lastLogin = Date.now();
    await user.save();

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
        nickname: user.nickname,
        avatarUrl: user.avatarUrl,
        status: user.status,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('❌ UR 第三方登录失败:', error);
    res.status(500).json({
      success: false,
      message: '第三方登录失败，请稍后重试',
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