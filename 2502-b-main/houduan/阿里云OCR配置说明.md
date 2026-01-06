# 阿里云市场OCR配置说明

## 您使用的OCR服务

根据您提供的截图，您使用的是：
- **服务名称**：`【阿里官方】身份证OCR文字识别`
- **接口地址**：`https://cardnumber.market.alicloudapi.com/rest/160601/ocr/ocr_idcard.json`
- **请求方式**：`POST`
- **返回类型**：`JSON`
- **认证方式**：`APPCODE`
- **AppCode**：`38bec48e3f0e41968766e6edcfe9c504`

## 配置步骤

### 1. 在 `.env` 文件中添加配置

打开 `houduan/.env` 文件，添加以下配置：

```env
# 阿里云市场OCR配置（您当前使用的服务）
ALIYUN_OCR_ENDPOINT=https://cardnumber.market.alicloudapi.com/rest/160601/ocr/ocr_idcard.json
ALIYUN_OCR_APPCODE=38bec48e3f0e41968766e6edcfe9c504
```

### 2. 配置说明

- **ALIYUN_OCR_ENDPOINT**：阿里云市场OCR接口地址
- **ALIYUN_OCR_APPCODE**：您的AppCode（用于认证）

### 3. 重启后端服务

配置完成后，重启后端服务：

```bash
cd houduan
npm start
```

## 验证配置

上传身份证照片后，查看后端日志，应该看到：

```
📸 开始使用阿里云市场OCR识别身份证正面
📤 接口地址: https://cardnumber.market.alicloudapi.com/rest/160601/ocr/ocr_idcard.json
🔐 使用AppCode认证: 38bec48e...
📤 发送OCR识别请求...
📥 阿里云OCR识别结果（完整）: {...}
```

## 注意事项

1. **服务状态**：确保服务状态为"已开通"
2. **剩余用量**：检查剩余用量（当前：70/100）
3. **接口地址**：确保接口地址正确
4. **AppCode**：确保AppCode正确

## 如果仍然识别为空

1. **查看后端日志**：检查 `📥 阿里云OCR识别结果（完整）` 的输出
2. **检查API返回格式**：根据实际返回格式调整字段映射
3. **手动输入**：如果OCR失败，可以手动输入姓名和身份证号，然后使用人脸身份证比对进行验证





