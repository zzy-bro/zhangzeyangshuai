# 人脸身份证比对API配置说明

## 配置信息

根据图二中的API信息，请在 `houduan/.env` 文件中添加以下配置：

```env
# 人脸身份证比对API配置（使用图二中的AppCode）
FACE_IDCARD_ENDPOINT=https://xxx.market.alicloudapi.com/api/xxx/face_verify
FACE_IDCARD_APPCODE=38bec48e3f0e41968766e6edcfe9c504

# 或者如果未配置FACE_IDCARD_ENDPOINT，系统会使用SHUMAI_APP_CODE作为备用
# SHUMAI_APP_CODE=38bec48e3f0e41968766e6edcfe9c504
```

## 配置说明

1. **FACE_IDCARD_ENDPOINT**: 人脸身份证比对API的接口地址
   - 需要从云市场API文档中获取完整的接口地址
   - 通常格式类似：`https://xxx.market.alicloudapi.com/api/xxx/face_verify`
   - **重要**：请从云市场的"接口"或"调试"页面获取准确的接口地址

2. **FACE_IDCARD_APPCODE**: 人脸身份证比对API的AppCode
   - 从图二中获取：`38bec48e3f0e41968766e6edcfe9c504`
   - 如果未单独配置，系统会自动使用 `SHUMAI_APP_CODE` 作为备用

## 如何获取接口地址

1. 登录阿里云控制台
2. 进入"云市场" → "我的服务"
3. 找到"人脸身份证比对"服务（商品名称中包含"人脸身份证比对"）
4. 点击"接口"或"调试"按钮
5. 查看API文档，找到完整的接口地址（Endpoint）

## 使用说明

配置完成后，在实名认证页面提交认证时：

1. 用户填写姓名和身份证号
2. 上传身份证正反面照片
3. 点击"提交认证"按钮
4. 系统会优先使用人脸身份证比对API进行验证
5. 如果人脸比对API调用失败，会自动回退到原有的验证方式

## API调用流程

1. 前端调用 `/api/idcard/face-verify` 接口
2. 后端使用配置的AppCode和接口地址调用第三方API
3. 传递参数：姓名、身份证号、身份证正面照片（base64编码）
4. 解析API响应，判断比对是否成功
5. 返回认证结果给前端

## 注意事项

1. **接口地址格式**：请确保接口地址包含完整的协议（http://或https://）
2. **AppCode格式**：在请求头中使用 `Authorization: APPCODE {appcode}` 格式
3. **请求格式**：系统会自动尝试JSON和form-urlencoded两种格式
4. **错误处理**：如果人脸比对API调用失败，会自动回退到原有的验证方式
5. **图片格式**：身份证照片需要转换为base64编码后传递

## 测试

配置完成后，可以在实名认证页面测试：

1. 填写正确的姓名和身份证号
2. 上传清晰的身份证正面照片
3. 点击"提交认证"
4. 查看控制台日志，确认API调用是否成功






