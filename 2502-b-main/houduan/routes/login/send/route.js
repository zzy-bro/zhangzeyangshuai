'use strict';
// This file is auto-generated, don't edit it
// 依赖的模块可通过下载工程中的模块依赖文件或右上角的获取 SDK 依赖信息查看
var express = require('express');
var router = express.Router();
const Dypnsapi20170525 = require('@alicloud/dypnsapi20170525');
const OpenApi = require('@alicloud/openapi-client');
const Util = require('@alicloud/tea-util');
const Credential = require('@alicloud/credentials');
const { setOutId } = require('../smsStore');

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

function generateOutId() {
  return `${Date.now()}_${Math.floor(Math.random() * 1000000)}`;
}

router.post('/', async function(req, res) {
  try {
    const phoneNumber = req.body && (req.body.phoneNumber || req.body.phone);
    const signName = (req.body && req.body.signName) || '速通互联验证码';
    const templateCode = (req.body && req.body.templateCode) || '100001';
    const templateParam = (req.body && req.body.templateParam) || '{"code":"##code##","min":"5"}';
    const schemeName = (req.body && req.body.schemeName) || '测试方案';
    const countryCode = (req.body && req.body.countryCode) || '86';

    if (!phoneNumber) {
      return res.status(400).json({
        code: 400,
        msg: 'phoneNumber is required',
      });
    }

    const client = createClient();
    const outId = generateOutId();
    const sendReq = new Dypnsapi20170525.SendSmsVerifyCodeRequest({
      phoneNumber: String(phoneNumber),
      signName: String(signName),
      templateCode: String(templateCode),
      templateParam: String(templateParam),
      schemeName: String(schemeName),
      countryCode: String(countryCode),
      outId: String(outId),
    });
    const runtime = new Util.RuntimeOptions({});
    const resp = await client.sendSmsVerifyCodeWithOptions(sendReq, runtime);

    const body = resp && resp.body;
    const aliyunCode = body && (body.code || body.Code);
    const aliyunMsg = body && (body.message || body.Message);
    const requestId = body && (body.requestId || body.RequestId);
    const model = body && (body.model || body.Model);
    const bizId = model && (model.bizId || model.BizId);
    const returnOutId = model && (model.outId || model.OutId);

    if (String(aliyunCode).toUpperCase() !== 'OK') {
      return res.status(400).json({
        success: false,
        message: aliyunMsg || '验证码发送失败',
        error: {
          aliyunCode: aliyunCode,
          aliyunMsg: aliyunMsg,
          requestId: requestId,
        },
      });
    }

    setOutId(String(phoneNumber), returnOutId || outId);

    // 返回前端期望的格式
    const response = {
      success: true,
      message: '验证码已通过短信发送，请查收',
      expiresIn: 300, // 5分钟（秒）
    };

    // 开发环境返回验证码，方便测试（注意：Dypnsapi不返回验证码，这里仅用于测试）
    if (process.env.NODE_ENV === 'development') {
      console.log(`💡 开发环境提示：Dypnsapi已发送验证码到手机 ${phoneNumber.substring(0, 3)}****${phoneNumber.substring(7)}`);
      console.log(`📱 请在手机上查看验证码（Dypnsapi不会在响应中返回验证码）`);
    }

    return res.json(response);
  } catch (error) {
    console.error('❌ 发送验证码失败:', error);
    return res.status(500).json({
      success: false,
      message: error && error.message ? error.message : '验证码发送失败，请稍后重试',
      error: {
        name: error && error.name,
        code: error && error.code,
        statusCode: error && error.statusCode,
        recommend: error && error.data && error.data.Recommend,
      },
    });
  }
});

module.exports = router;