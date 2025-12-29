# 阿里云个人证照识别OCR配置完整说明

## 📋 您当前的服务

根据您的阿里云控制台，您已经订购了：
- **服务名称**：个人证照识别
- **试用规格**：200次
- **实例ID**：ocr_personalcard_public_cn-...
- **状态**：运行中

## 🔑 需要配置的属性

### 1. 获取AppCode（应用密钥）

**步骤：**
1. 登录阿里云控制台
2. 进入 **"云市场"** → **"我的服务"**
3. 找到 **"个人证照识别"** 服务
4. 点击服务详情，查看服务信息
5. 找到 **AppCode**（或者AppKey/AppSecret）

**或者从试用页面：**
1. 进入 **"费用与成本"** → **"我的试用"**
2. 找到 **"个人证照识别"** 试用项
3. 点击 **"控制台"** 按钮
4. 查看服务配置中的AppCode

### 2. 获取接口地址（Endpoint）

**方法一：查看API文档（推荐）**
1. 在服务详情页面点击 **"接口"** 或 **"调试"** 链接
2. 查看API文档中的接口地址
3. 通常格式类似：
   - `https://ocr-api.cn-hangzhou.aliyuncs.com/api/predict/ocr_personalcard`
   - `https://ocr-api.market.alicloudapi.com/api/predict/ocr_personalcard`
   - 或者其他服务商提供的地址

**方法二：查看控制台**
1. 点击试用项中的 **"控制台"** 按钮
2. 查看API调用示例或文档
3. 找到接口地址（Endpoint）

## 📝 配置步骤

### 步骤1：创建或编辑 `.env` 文件

在 `houduan` 目录下创建或编辑 `.env` 文件：

```env
# 阿里云实名认证配置（必需）
ALIYUN_IDCARD_ENDPOINT=https://your-idcard-verify-endpoint.com
ALIYUN_IDCARD_APPCODE=your-idcard-appcode

# 阿里云个人证照识别OCR配置（必需，用于身份证图片识别）
ALIYUN_OCR_ENDPOINT=https://ocr-api.cn-hangzhou.aliyuncs.com/api/predict/ocr_personalcard
ALIYUN_OCR_APPCODE=your-ocr-appcode-here

# MongoDB数据库配置（必需）
MONGODB_URI=your-mongodb-connection-string
```

### 步骤2：填入您的实际配置值

**重要：** 将以下值替换为您的实际值：
- `ALIYUN_OCR_ENDPOINT`：替换为您从API文档中获取的接口地址
- `ALIYUN_OCR_APPCODE`：替换为您获取的AppCode

**示例（请替换为您的实际值）：**
```env
ALIYUN_OCR_ENDPOINT=https://ocr-api.cn-hangzhou.aliyuncs.com/api/predict/ocr_personalcard
ALIYUN_OCR_APPCODE=38bec48e3f0e41968766e6edcfe9c504
```

### 步骤3：重启后端服务

配置完成后，重启后端服务使配置生效：

```bash
# 停止当前服务（Ctrl+C）
# 然后重新启动
npm start
# 或使用开发模式
npm run dev
```

## 🔍 验证配置是否成功

### 方法1：查看日志

启动服务后，当有身份证识别请求时，查看后端日志：

**配置成功：**
```
📸 开始OCR识别身份证正面
📤 OCR接口地址: https://...
📥 OCR识别原始结果: {...}
✅ OCR识别成功: { name: 'xxx', idNumber: 'xxx' }
```

**配置失败：**
```
⚠️ 未配置阿里云OCR，跳过OCR识别
```

### 方法2：测试接口

1. 通过前端上传身份证图片
2. 查看后端控制台输出
3. 检查是否有OCR识别日志

## 📚 接口调用说明

### 请求格式

代码会自动尝试两种请求格式：

1. **JSON格式**（优先）：
```json
{
  "image": "base64编码的图片数据"
}
```

2. **Form-urlencoded格式**（备用）：
```
image=base64编码的图片数据
```

### 认证方式

使用 `APPCODE` 认证：
```
Authorization: APPCODE your-appcode
```

### 返回数据格式

代码会自动处理多种返回格式，提取以下字段：
- **姓名**：`name` / `姓名` / `name_result`
- **身份证号**：`idNumber` / `id_number` / `身份证号` / `号码` / `number`
- **地址**：`address` / `地址` / `address_result`
- **出生日期**：`birth` / `出生` / `birth_result` / `birthday`
- **性别**：`gender` / `性别` / `gender_result`
- **民族**：`nationality` / `民族`

## ⚠️ 注意事项

1. **接口地址可能不同**：不同的服务商提供的接口地址格式可能不同，请以API文档为准

2. **请求格式可能不同**：如果代码自动尝试的格式都不对，可能需要根据API文档手动调整代码

3. **返回格式可能不同**：如果识别结果提取失败，请查看日志中的原始返回数据，然后告诉我，我可以帮您调整代码

4. **试用限制**：您当前有200次试用额度，注意控制调用频率

5. **图片要求**：
   - 格式：PNG、JPG、JPEG、BMP、WebP
   - 大小：建议小于5MB
   - 清晰度：确保图片清晰，文字可读

## 🛠️ 如果遇到问题

### 问题1：找不到AppCode

**解决方案：**
- 联系服务商客服
- 查看服务详情页面的所有信息
- 检查是否有"密钥管理"或"API密钥"菜单

### 问题2：接口调用失败

**检查清单：**
- ✅ AppCode是否正确
- ✅ 接口地址是否正确
- ✅ 网络连接是否正常
- ✅ 查看后端日志中的详细错误信息

### 问题3：识别结果提取失败

**解决方案：**
- 查看日志中的"OCR识别原始结果"
- 将原始结果发送给我，我可以帮您调整代码以适配返回格式

## 📞 需要帮助？

如果配置过程中遇到问题，请：
1. 查看后端日志中的详细错误信息
2. 提供错误信息和OCR接口的原始返回数据
3. 我可以帮您调整代码以适配您的具体接口格式

