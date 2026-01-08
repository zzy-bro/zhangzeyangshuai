# Spug 短信发送配置说明

## 问题说明

Spug 是一个推送通知服务，默认情况下它只是将消息推送到 Spug 平台，而不是直接发送短信到手机。要真正发送短信到手机，需要在 Spug 平台配置短信通道。

## 解决方案

### 方案1：在 Spug 平台配置短信通道（推荐）

1. **登录 Spug 平台**
   - 访问 Spug 管理后台
   - 找到你的推送通道配置（`qwL1K8enMamW4nO0`）

2. **配置短信通道**
   - 在 Spug 平台中，找到"通知通道"或"推送配置"
   - 添加短信通道（SMS Channel）
   - 配置短信服务商（如阿里云短信、腾讯云短信等）
   - 将短信通道绑定到你的推送 Key（`qwL1K8enMamW4nO0`）

3. **配置参数**
   - 确保在发送消息时，Spug 能够识别手机号并发送短信
   - 可能需要配置短信模板和签名

### 方案2：使用 Spug API 的短信参数

根据 Spug API 文档，可能需要特定的参数格式来触发短信发送。代码已经尝试了多种格式：

1. **格式1**：`{ title, content, phone, type }`
2. **格式2**：`{ title, text, phone, type }`
3. **格式3**：`{ title, content, mobile, type }`
4. **格式4**：`{ title, message, phone, type }`
5. **格式5**：`{ title, content }`（手机号在 title 中）

### 方案3：集成真正的短信服务（如果 Spug 不支持短信）

如果 Spug 平台不支持短信功能，可以集成其他短信服务：

#### 3.1 阿里云短信服务
```javascript
// 需要安装: npm install @alicloud/sms-sdk
const SMSClient = require('@alicloud/sms-sdk');

const smsClient = new SMSClient({
  accessKeyId: process.env.ALIYUN_SMS_ACCESS_KEY_ID,
  secretAccessKey: process.env.ALIYUN_SMS_SECRET_ACCESS_KEY
});

await smsClient.sendSMS({
  PhoneNumbers: phone,
  SignName: '医疗AI助手',
  TemplateCode: 'SMS_123456789',
  TemplateParam: JSON.stringify({ code: code })
});
```

#### 3.2 腾讯云短信服务
```javascript
// 需要安装: npm install qcloudsms
const QcloudSms = require('qcloudsms');

const qcloudsms = QcloudSms(
  process.env.TENCENT_SMS_APPID,
  process.env.TENCENT_SMS_APPKEY
);

await qcloudsms.SmsSingleSender().send(0, '86', phone, 
  `【医疗AI助手】您的验证码是：${code}，有效期5分钟。`, 
  '', ''
);
```

## 当前代码状态

代码已经更新，会尝试多种参数格式发送到 Spug API。如果 Spug API 返回成功（`code: 200`），说明消息已发送，但需要确认：

1. **Spug 平台是否配置了短信通道**
2. **手机号是否正确传递**
3. **消息格式是否符合 Spug 的要求**

## 测试步骤

### 1. 检查后端日志
点击"发送验证码"后，查看后端控制台：
```
📤 尝试格式 1，发送到手机: 18633621750
✅ 格式 1 成功
📤 Spug API 响应: {"code":200,"msg":"请求成功","request_id":"xxx"}
📱 验证码已通过 Spug API 发送到手机: 18633621750
```

### 2. 检查 Spug 平台
- 登录 Spug 管理后台
- 查看推送记录，确认消息是否收到
- 检查是否配置了短信通道

### 3. 检查手机
- 查看手机是否收到短信
- 检查短信拦截/垃圾箱
- 确认手机号是否正确

## 如果仍然无法发送短信

### 选项A：在 Spug 平台配置短信通道
1. 登录 Spug 管理后台
2. 找到推送通道配置
3. 添加短信通道并配置短信服务商
4. 绑定到你的推送 Key

### 选项B：使用其他短信服务
如果 Spug 不支持短信，可以：
1. 集成阿里云短信服务
2. 集成腾讯云短信服务
3. 集成其他短信服务商

### 选项C：临时方案（开发测试）
在开发环境下，验证码会在响应中返回，前端会弹出对话框显示验证码，可以用于测试。

## 联系支持

如果问题仍然存在，请：
1. 查看 Spug 官方文档：https://spug.cc/docs/
2. 联系 Spug 技术支持
3. 或者考虑使用其他短信服务

