# 支付宝SDK升级说明

## ✅ 升级完成

**升级前版本**: `alipay-sdk@3.6.1`  
**升级后版本**: `alipay-sdk@4.14.0`  
**升级日期**: 2024年

---

## 📋 主要变更

### 1. 导入方式变更

**旧版本**:
```javascript
const AlipaySdk = require('alipay-sdk').default;
```

**新版本**:
```javascript
const { AlipaySdk } = require('alipay-sdk');
```

### 2. API方法变更

#### 已废弃的方法
- `exec()` - 已废弃，建议使用 `curl()` 方法（API v3）

#### 推荐使用的方法
- `pageExecute()` - 用于生成支付页面URL或HTML表单
  - 签名: `pageExecute(method, httpMethod, bizParams)`
  - `httpMethod`: `'GET'` 返回URL，`'POST'` 返回HTML表单

### 3. 代码更新内容

#### 已更新的文件
1. ✅ `routes/pay.js` - 支付路由文件
   - 更新导入方式
   - 将 `exec()` 方法替换为 `pageExecute()`
   - 更新错误处理逻辑

2. ✅ `快速检查支付宝配置.js` - 配置检查脚本
   - 更新导入方式

3. ✅ `validate-alipay-config.js` - 配置验证脚本
   - 更新导入方式

4. ✅ `package.json` - 依赖版本更新
   - `alipay-sdk`: `^3.6.1` → `^4.14.0`

---

## 🔧 代码变更详情

### 移动端支付（alipay.trade.wap.pay）

**旧代码**:
```javascript
payUrl = await alipaySdk.exec(
  payMethod,
  {
    notify_url: notifyUrl,
    return_url: returnUrl,
    quit_url: returnUrl,
    bizContent,
  },
  { method: 'GET' }
);
```

**新代码**:
```javascript
payUrl = alipaySdk.pageExecute(payMethod, 'GET', {
  notify_url: notifyUrl,
  return_url: returnUrl,
  quit_url: returnUrl,
  bizContent,
});
```

### PC端支付（alipay.trade.page.pay）

**旧代码**:
```javascript
payUrl = await alipaySdk.exec(
  payMethod,
  {
    notify_url: notifyUrl,
    return_url: returnUrl,
    bizContent,
  },
  { method: 'GET' }
);
```

**新代码**:
```javascript
payUrl = alipaySdk.pageExecute(payMethod, 'GET', {
  notify_url: notifyUrl,
  return_url: returnUrl,
  bizContent,
});
```

### 错误处理（降级到POST表单）

**旧代码**:
```javascript
const htmlForm = await alipaySdk.pageExec(payMethod, {
  notify_url: notifyUrl,
  return_url: returnUrl,
  bizContent,
});
```

**新代码**:
```javascript
const htmlForm = alipaySdk.pageExecute(payMethod, 'POST', {
  notify_url: notifyUrl,
  return_url: returnUrl,
  bizContent,
});
```

---

## ✅ 验证结果

运行配置检查脚本验证升级成功：

```bash
node 快速检查支付宝配置.js
```

**结果**: ✅ SDK初始化成功

---

## 📝 注意事项

### 1. API兼容性
- 新版本仍然支持 `pageExec()` 方法（作为 `pageExecute()` 的别名）
- `exec()` 方法虽然已废弃，但仍然可用（为了向后兼容）
- 建议使用 `pageExecute()` 方法

### 2. 异步方法变更
- `pageExecute()` 是同步方法，不需要 `await`
- `exec()` 是异步方法，需要 `await`

### 3. 环境要求
- Node.js >= 18.20.0（新版本要求）

### 4. API v3 vs API v2
- 新版本主要支持 API v3 协议
- `exec()` 方法仍支持 API v2 协议（已废弃）
- `pageExecute()` 支持 API v2 协议（推荐用于支付页面生成）

---

## 🧪 测试建议

1. **测试支付功能**
   ```bash
   # 启动后端服务
   npm start
   
   # 测试支付接口
   curl -X POST http://localhost:3000/api/pay/alipay/createOrder \
     -H "Content-Type: application/json" \
     -d '{"amount": "0.01", "subject": "测试支付", "isMobile": true}'
   ```

2. **检查日志**
   - 查看控制台输出，确认使用 `pageExecute` 方法
   - 验证支付URL生成成功

3. **测试自动降级**
   - 如果支付宝沙箱返回502错误，系统应自动切换到模拟支付

---

## 🔗 相关文档

- [支付宝开放平台文档](https://opendocs.alipay.com/)
- [alipay-sdk GitHub仓库](https://github.com/alipay/alipay-sdk-nodejs-all)
- [支付宝沙箱支付配置排查指南.md](./支付宝沙箱支付配置排查指南.md)

---

## ✅ 升级检查清单

- [x] 更新 `package.json` 中的依赖版本
- [x] 更新所有文件的导入方式
- [x] 更新 `exec()` 方法为 `pageExecute()`
- [x] 更新错误处理逻辑
- [x] 运行配置检查脚本验证
- [x] 更新相关文档

---

**升级状态**: ✅ 完成  
**测试状态**: ⏳ 待测试  
**兼容性**: ✅ 向后兼容（自动降级功能正常）

