# 阿里云Dypnsapi短信验证码配置说明

## 错误原因

错误信息显示阿里云SDK无法找到访问凭据。需要配置阿里云的AccessKey ID和AccessKey Secret。

## 配置步骤

### 步骤1：获取阿里云AccessKey

1. 登录 [阿里云控制台](https://ram.console.aliyun.com/manage/ak)
2. 进入 **"访问控制 (RAM)"** → **"身份管理"** → **"用户"**
3. 找到或创建一个RAM用户（建议创建子账号，不要使用主账号的AccessKey）
4. 点击 **"创建AccessKey"**
5. 记录下 **AccessKey ID** 和 **AccessKey Secret**（Secret只显示一次，请妥善保存）

### 步骤2：授予短信服务权限

确保该RAM用户具有以下权限：
- `AliyunDypnsapiFullAccess`（数字手机号认证服务管理权限）
- 或者 `AliyunDypnsapiReadOnlyAccess`（只读权限，如果只需要发送验证码）

**授权步骤：**
1. 在RAM用户详情页，点击 **"添加权限"**
2. 搜索 `Dypnsapi` 或 `数字手机号认证`
3. 选择相应的权限策略并授权

### 步骤3：配置环境变量

在 `houduan` 目录下创建或编辑 `.env` 文件：

```env
# 阿里云AccessKey配置（必需）
ALIBABA_CLOUD_ACCESS_KEY_ID=your-access-key-id
ALIBABA_CLOUD_ACCESS_KEY_SECRET=your-access-key-secret

# 或者使用以下别名（也可以使用）
# ALIYUN_ACCESS_KEY_ID=your-access-key-id
# ALIYUN_ACCESS_KEY_SECRET=your-access-key-secret

# 短信签名和模板（可选，有默认值）
ALIYUN_SMS_SIGN_NAME=速通互联验证码
ALIYUN_SMS_TEMPLATE_CODE=100001
```

### 步骤4：替换实际值

将以下值替换为您的实际值：
- `your-access-key-id`：替换为您获取的AccessKey ID
- `your-access-key-secret`：替换为您获取的AccessKey Secret

**示例：**
```env
ALIBABA_CLOUD_ACCESS_KEY_ID=LTAI5txxxxxxxxxxxxxxxxxx
ALIBABA_CLOUD_ACCESS_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 步骤5：重启后端服务

配置完成后，重启后端服务：

```bash
# 停止当前服务（Ctrl+C）
# 然后重新启动
npm run dev
```

## 验证配置

启动服务后，尝试发送验证码，如果看到以下日志说明配置成功：

```
📱 发送验证码到: 138****1234
✅ Dypnsapi验证码短信发送成功
```

如果仍然报错，检查：
1. AccessKey ID 和 Secret 是否正确
2. RAM用户是否具有Dypnsapi权限
3. 环境变量是否正确加载（检查`.env`文件是否在正确位置）

## 安全提示

⚠️ **重要安全建议：**
1. **不要将AccessKey提交到代码仓库**
   - 确保 `.env` 文件在 `.gitignore` 中
   - 不要将AccessKey硬编码到代码中

2. **使用RAM子账号**
   - 不要使用主账号的AccessKey
   - 创建专门的RAM用户用于短信服务
   - 只授予必要的权限（最小权限原则）

3. **定期轮换AccessKey**
   - 建议每90天轮换一次AccessKey
   - 旧的AccessKey应该及时禁用或删除

## 其他配置方式（可选）

除了环境变量，还可以使用以下方式配置凭据：

### 方式1：阿里云CLI配置文件
创建文件：`C:\Users\你的用户名\.aliyun\config.json`
```json
{
  "current": "default",
  "profiles": [
    {
      "name": "default",
      "mode": "AK",
      "access_key_id": "your-access-key-id",
      "access_key_secret": "your-access-key-secret"
    }
  ]
}
```

### 方式2：阿里云凭据文件
创建文件：`C:\Users\你的用户名\.alibabacloud\credentials`
```ini
[default]
type = access_key
access_key_id = your-access-key-id
access_key_secret = your-access-key-secret
```

**推荐使用环境变量方式**，最简单且易于管理。

