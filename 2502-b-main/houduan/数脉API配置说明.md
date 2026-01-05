# 数脉API配置说明

## 配置信息

根据您提供的数脉API服务信息，请在 `.env` 文件中添加以下配置：

```env
# 数脉API配置（优先使用）
SHUMAI_APP_KEY=204962164
SHUMAI_APP_SECRET=MCENYh1eSlxhBBjEHxrdNah8L5FZsJ34
SHUMAI_APP_CODE=38bec48e3f0e41968766e6edcfe9c504
SHUMAI_OCR_ENDPOINT=https://api.shumai.com/api/ocr/idcard

# 阿里云OCR配置（备用，如果数脉API不可用）
# ALIYUN_OCR_ENDPOINT=https://ocr-api.cn-hangzhou.aliyuncs.com/api/predict/ocr_personalcard
# ALIYUN_OCR_APPCODE=your-aliyun-appcode
```

## 配置说明

1. **SHUMAI_APP_KEY**: 数脉API的AppKey（204962164）
2. **SHUMAI_APP_SECRET**: 数脉API的AppSecret（MCENYh1eSlxhBBjEHxrdNah8L5FZsJ34）
3. **SHUMAI_APP_CODE**: 数脉API的AppCode（38bec48e3f0e41968766e6edcfe9c504）
4. **SHUMAI_OCR_ENDPOINT**: 数脉API的接口地址（如果与默认值不同，请修改）

## 使用说明

系统会优先使用数脉API进行身份证识别。如果数脉API配置不完整或调用失败，会自动回退到阿里云OCR（如果已配置）。

## 验证逻辑

系统现在会严格验证识别结果：
1. 必须同时识别到姓名和身份证号
2. 身份证号必须是18位有效格式
3. 姓名必须是2-10个中文字符
4. 必须至少识别到一个其他身份证字段（地址、出生日期、性别、民族等）

只有满足以上所有条件的图片才会被识别为身份证，其他图片会被拒绝。

