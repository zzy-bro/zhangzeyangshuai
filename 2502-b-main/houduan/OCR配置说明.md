# 阿里云个人证照识别OCR配置说明

## 获取必要的配置信息

根据您在阿里云控制台的试用服务，您需要获取以下信息：

### 1. 获取AppCode（应用密钥）

**方法一：从云市场查看**
1. 登录阿里云控制台
2. 进入"云市场" → "我的服务"
3. 找到"个人证照识别"服务
4. 点击服务详情
5. 查看服务信息中的 **AppCode** 或 **AppKey/AppSecret**

**方法二：从试用详情查看**
1. 进入"费用与成本" → "我的试用"
2. 找到"个人证照识别"试用
3. 点击"控制台"按钮
4. 查看服务配置信息

### 2. 获取接口地址（Endpoint）

**方法一：查看API文档**
1. 在服务详情页面点击"接口"或"调试"链接
2. 查看API文档，找到身份证识别接口地址
3. 通常格式为：`https://ocr-api.cn-hangzhou.aliyuncs.com/api/predict/ocr_personalcard`

**方法二：查看实例信息**
- 从您的试用列表可以看到实例ID：`ocr_personalcard_public_cn-...`
- 根据实例类型，接口地址通常是：
  - `https://ocr-api.cn-hangzhou.aliyuncs.com/api/predict/ocr_personalcard`
  - 或者根据您服务商提供的具体地址

## 配置环境变量

在 `houduan` 目录下创建或编辑 `.env` 文件，添加以下配置：

```env
# 阿里云个人证照识别OCR配置
ALIYUN_OCR_ENDPOINT=https://ocr-api.cn-hangzhou.aliyuncs.com/api/predict/ocr_personalcard
ALIYUN_OCR_APPCODE=your-appcode-here

# 如果接口需要不同的认证方式，可能需要以下配置
# ALIYUN_OCR_APPKEY=your-appkey
# ALIYUN_OCR_APPSECRET=your-appsecret
```

## 重要提示

1. **接口地址格式**：不同的服务商可能使用不同的接口地址，请以API文档为准
2. **认证方式**：阿里云市场服务通常使用 `APPCODE` 认证，格式为：`Authorization: APPCODE your-appcode`
3. **请求格式**：OCR接口通常接受base64编码的图片数据或图片URL
4. **试用限制**：您当前有200次试用额度，注意控制调用频率

## 验证配置

配置完成后，重启后端服务，系统会在调用OCR接口时：
- 如果配置正确，会调用OCR接口识别身份证
- 如果配置错误或未配置，会跳过OCR步骤，直接使用用户输入的信息进行实名认证

## 测试方法

1. 确保 `.env` 文件配置正确
2. 重启后端服务：`npm start` 或 `npm run dev`
3. 通过前端上传身份证图片进行实名认证
4. 查看后端日志，确认OCR调用情况

