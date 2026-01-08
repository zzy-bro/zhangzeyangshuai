'use strict';
// This file is auto-generated, don't edit it
// 依赖的模块可通过下载工程中的模块依赖文件或右上角的获取 SDK 依赖信息查看
var express = require('express');
var router = express.Router();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Dypnsapi20170525 = require('@alicloud/dypnsapi20170525');
const OpenApi = require('@alicloud/openapi-client');
const Util = require('@alicloud/tea-util');
const Credential = require('@alicloud/credentials');
const { getOutId, consumeOutId } = require('../smsStore');

// 导入模型
const AdminUser = mongoose.model('AdminUser');

function createClient() {
  // 优先从环境变量读取AccessKey（如果配置了）
  const accessKeyId = process.env.ALIBABA_CLOUD_ACCESS_KEY_ID || process.env.ALIYUN_ACCESS_KEY_ID;
  const accessKeySecret = process.env.ALIBABA_CLOUD_ACCESS_KEY_SECRET || process.env.ALIYUN_ACCESS_KEY_SECRET;
  
  let credential;
  let config;
  
  if (accessKeyId && accessKeySecret) {
    // 如果配置了AccessKey，直接使用
    credential = new Credential.default({
      type: 'access_key',
      accessKeyId: accessKeyId,
      accessKeySecret: accessKeySecret,
    });
    config = new OpenApi.Config({
      credential: credential,
    });
  } else {
    // 否则使用默认凭据链（从环境变量、配置文件等自动获取）
    credential = new Credential.default();
    config = new OpenApi.Config({
      credential: credential,
    });
  }
  
  config.endpoint = `dypnsapi.aliyuncs.com`;
  return new Dypnsapi20170525.default(config);
}

router.post('/', async function(req, res) {
  const phoneNumber = req.body && (req.body.phoneNumber || req.body.phone);
  const verifyCode = req.body && (req.body.verifyCode || req.body.code);
  const schemeName = (req.body && req.body.schemeName) || '测试方案';
  const countryCode = (req.body && req.body.countryCode) || '86';
  const outIdFromBody = req.body && req.body.outId;

  console.log('\n========== 验证码登录请求开始 ==========');
  console.log('📥 收到验证码登录请求:', {
    phone: phoneNumber ? `${String(phoneNumber).substring(0, 3)}****${String(phoneNumber).substring(7)}` : undefined,
    hasCode: !!verifyCode
  });

  if (!phoneNumber || !verifyCode) {
    return res.status(400).json({
      success: false,
      message: '手机号和验证码都是必填项',
    });
  }

  // 验证手机号格式
  const phoneRegex = /^1[3-9]\d{9}$/;
  if (!phoneRegex.test(String(phoneNumber))) {
    return res.status(400).json({
      success: false,
      message: '请输入正确的手机号',
    });
  }

  const cachedOutId = getOutId(String(phoneNumber));
  const outId = outIdFromBody || cachedOutId;
  if (!outId) {
    return res.status(400).json({
      success: false,
      message: '验证码已过期，请重新获取',
    });
  }

  try {
    const client = createClient();
    const checkReq = new Dypnsapi20170525.CheckSmsVerifyCodeRequest({
      phoneNumber: String(phoneNumber),
      verifyCode: String(verifyCode),
      outId: String(outId),
      schemeName: String(schemeName),
      countryCode: String(countryCode),
    });
    const runtime = new Util.RuntimeOptions({});
    const resp = await client.checkSmsVerifyCodeWithOptions(checkReq, runtime);

    const body = resp && resp.body;
    const aliyunCode = body && (body.code || body.Code);
    const aliyunMsg = body && (body.message || body.Message);
    const success = body && (body.success || body.Success);
    const model = body && (body.model || body.Model);
    const verifyResult = model && (model.verifyResult || model.VerifyResult);

    if (String(aliyunCode).toUpperCase() !== 'OK' || success !== true || String(verifyResult).toUpperCase() !== 'PASS') {
      console.log('❌ Dypnsapi验证码验证失败');
      console.log('========== 验证码登录请求结束（验证失败）==========\n');
      return res.status(400).json({
        success: false,
        message: aliyunMsg || '验证码错误或已过期',
        error: {
          aliyunCode: aliyunCode,
          aliyunMsg: aliyunMsg,
          verifyResult: verifyResult,
        },
      });
    }

    console.log('✅ Dypnsapi验证码验证成功');

    // 消费outId（标记验证码已使用）
    consumeOutId(String(phoneNumber));

    // 查找或创建管理员用户
    let user = await AdminUser.findOne({ phone: String(phoneNumber) }).select('+password');
    
    // 如果没找到，尝试用手机号作为用户名查找
    if (!user) {
      user = await AdminUser.findOne({ username: String(phoneNumber) }).select('+password');
    }

    if (!user) {
      // 如果用户不存在，自动创建用户
      console.log('📝 用户不存在，自动创建新用户');
      const randomPassword = Math.random().toString(36).slice(-12) + 'A1!'; // 生成随机密码
      
      user = new AdminUser({
        username: String(phoneNumber), // 使用手机号作为用户名
        phone: String(phoneNumber),
        password: randomPassword, // 随机密码，用户后续可以通过手机号登录
        status: 'active'
      });
      
      await user.save();
      // 重新查询以获取完整用户信息
      user = await AdminUser.findById(user._id).select('+password');
      console.log('✅ 新用户创建成功');
    }

    // 更新最后登录时间
    user.lastLogin = new Date();
    await user.save();

    // 生成JWT token
    const token = jwt.sign(
      {
        userId: user._id,
        username: user.username
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // 返回用户信息（匹配前端期望的格式）
    const userPayload = {
      id: user._id,
      username: user.username,
      phone: user.phone,
      email: user.email,
      status: user.status,
      lastLogin: user.lastLogin
    };

    console.log('✅ 验证码登录成功:', {
      username: user.username,
      userId: user._id
    });
    console.log('========== 验证码登录请求结束（成功）==========\n');

    return res.json({
      success: true,
      message: '登录成功！',
      token,
      data: userPayload,
      user: userPayload
    });
  } catch (error) {
    console.error('❌ 验证码登录接口发生错误:', error);
    console.log('========== 验证码登录请求结束（错误）==========\n');
    return res.status(500).json({
      success: false,
      message: error && error.message ? error.message : '登录失败，请稍后重试',
      error: {
        name: error && error.name,
        code: error && error.code,
        recommend: error && error.data && error.data.Recommend,
      },
    });
  }
});

module.exports = router;