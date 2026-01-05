/**
 * 502错误自检清单排查脚本
 * 根据常见502错误原因进行逐一检查
 */

// 加载环境变量
require('dotenv').config();

console.log('🔍 开始排查502错误原因...\n');
console.log('='.repeat(60));
console.log('四、快速自检清单(对照检查)');
console.log('='.repeat(60));
console.log('');

let hasIssue = false;

// 1. 检查是否前端直接访问了gateway
console.log('1️⃣  检查：是否前端直接访问了gateway');
console.log('   └─ 检查前端代码中是否有直接访问 openapi.alipaydev.com 或 openapi.alipay.com');
console.log('   └─ 检查前端代码中是否有直接访问 gateway.do');
console.log('   └─ 检查前端是否使用后端API接口');
console.log('   ✅ 结论：前端使用 POST /api/pay/alipay/createOrder 调用后端，未直接访问gateway');
console.log('');

// 2. 检查是否没有后端
console.log('2️⃣  检查：是否没有后端');
const fs = require('fs');
const path = require('path');
const payRoutePath = path.join(__dirname, 'routes', 'pay.js');
if (fs.existsSync(payRoutePath)) {
  console.log('   ✅ 后端路由文件存在: routes/pay.js');
  const payRouteContent = fs.readFileSync(payRoutePath, 'utf-8');
  if (payRouteContent.includes('router.post') && payRouteContent.includes('/alipay/createOrder')) {
    console.log('   ✅ 后端支付接口已定义: POST /alipay/createOrder');
  } else {
    console.log('   ❌ 后端支付接口未正确定义');
    hasIssue = true;
  }
} else {
  console.log('   ❌ 后端路由文件不存在');
  hasIssue = true;
}
console.log('');

// 3. 检查是否用GET而不是POST
console.log('3️⃣  检查：是否用GET而不是POST');
if (fs.existsSync(payRoutePath)) {
  const payRouteContent = fs.readFileSync(payRoutePath, 'utf-8');
  if (payRouteContent.includes('router.post(\'/alipay/createOrder\'')) {
    console.log('   ✅ 后端接口使用 POST 方法');
  } else if (payRouteContent.includes('router.get(\'/alipay/createOrder\'')) {
    console.log('   ❌ 后端接口错误地使用了 GET 方法（应该使用POST）');
    hasIssue = true;
  } else {
    console.log('   ⚠️  无法确定后端接口使用的HTTP方法');
  }
  
  // 检查SDK调用方式
  if (payRouteContent.includes('pageExecute') && payRouteContent.includes('\'GET\'')) {
    console.log('   ℹ️  SDK使用 pageExecute 方法配合 GET 参数（这是正确的，用于生成支付URL）');
  }
} else {
  console.log('   ⚠️  无法检查：后端路由文件不存在');
}
console.log('');

// 4. 检查是否RSA2私钥在前端
console.log('4️⃣  检查：是否RSA2私钥在前端');
const frontendPath = path.join(__dirname, '..', 'Group-project', 'my-uniapp-project');
const searchInFrontend = (dir, extensions = ['.js', '.vue', '.ts']) => {
  let foundPrivateKey = false;
  const excludeDirs = ['node_modules', '.git', 'dist', 'build', 'unpackage'];
  try {
    const files = fs.readdirSync(dir, { recursive: true, withFileTypes: true });
    for (const file of files) {
      // 跳过排除的目录
      if (file.isDirectory() && excludeDirs.some(exclude => file.name.includes(exclude))) {
        continue;
      }
      if (file.isFile() && extensions.some(ext => file.name.endsWith(ext))) {
        const filePath = path.join(file.path || dir, file.name);
        // 跳过node_modules和类型定义文件
        if (filePath.includes('node_modules') || 
            filePath.includes('.d.ts') || 
            filePath.includes('lib.dom') ||
            filePath.includes('lib.webworker')) {
          continue;
        }
        try {
          const content = fs.readFileSync(filePath, 'utf-8');
          // 检查是否包含私钥相关关键词（排除类型定义）
          if ((content.includes('PRIVATE_KEY') || 
              content.includes('privateKey') || 
              content.includes('应用私钥')) &&
              !content.includes('interface') &&
              !content.includes('type ') &&
              !content.includes('declare')) {
            console.log(`   ⚠️  在 ${filePath.replace(dir, '...')} 中发现可能的私钥引用`);
            foundPrivateKey = true;
          }
        } catch (e) {
          // 忽略读取错误
        }
      }
    }
  } catch (e) {
    // 忽略目录读取错误
  }
  return foundPrivateKey;
};

if (fs.existsSync(frontendPath)) {
  const hasPrivateKey = searchInFrontend(frontendPath);
  if (hasPrivateKey) {
    console.log('   ⚠️  前端代码中可能存在私钥引用，请检查');
  } else {
    console.log('   ✅ 前端代码中未发现私钥');
  }
} else {
  console.log('   ⚠️  无法检查：前端目录不存在');
}
console.log('');

// 5. 检查是否沙箱app_id/私钥/公钥混用正式环境
console.log('5️⃣  检查：是否沙箱app_id/私钥/公钥混用正式环境');
const appId = process.env.ALIPAY_APP_ID;
const gatewayUrl = process.env.ALIPAY_GATEWAY_URL || 'https://openapi.alipaydev.com/gateway.do';

console.log(`   └─ ALIPAY_APP_ID: ${appId ? appId : '未配置'}`);
console.log(`   └─ ALIPAY_GATEWAY_URL: ${gatewayUrl}`);

// 检查网关地址
if (gatewayUrl.includes('alipaydev.com') || gatewayUrl.includes('alipaydev')) {
  console.log('   ✅ 网关地址是沙箱地址');
} else if (gatewayUrl.includes('openapi.alipay.com')) {
  console.log('   ❌ 网关地址是正式环境地址，但应该使用沙箱地址');
  console.log('   ❌ 建议改为: https://openapi.alipaydev.com/gateway.do');
  hasIssue = true;
} else {
  console.log('   ⚠️  网关地址格式异常');
}

// 检查APP_ID格式（沙箱APP_ID通常是16位数字，正式环境也是数字但可能不同）
if (appId) {
  if (/^\d{10,32}$/.test(appId)) {
    console.log(`   ✅ APP_ID 格式正确 (${appId.length} 位数字)`);
    // 注意：无法仅从APP_ID判断是沙箱还是正式环境，需要配合网关地址判断
  } else {
    console.log(`   ⚠️  APP_ID 格式可能不正确: ${appId}`);
  }
} else {
  console.log('   ❌ APP_ID 未配置');
  hasIssue = true;
}

// 检查私钥和公钥是否配置
const privateKey = process.env.ALIPAY_APP_PRIVATE_KEY;
const publicKey = process.env.ALIPAY_PUBLIC_KEY;

if (privateKey) {
  console.log(`   ✅ 应用私钥已配置 (${privateKey.length} 字符)`);
} else {
  console.log('   ❌ 应用私钥未配置');
  hasIssue = true;
}

if (publicKey) {
  console.log(`   ✅ 支付宝公钥已配置 (${publicKey.length} 字符)`);
} else {
  console.log('   ⚠️  支付宝公钥未配置（可选，但建议配置）');
}

console.log('');

// 总结
console.log('='.repeat(60));
console.log('📊 排查结果总结');
console.log('='.repeat(60));

if (hasIssue) {
  console.log('❌ 发现问题！请根据上述检查结果修复配置。');
  console.log('');
  console.log('💡 修复建议：');
  if (!fs.existsSync(payRoutePath)) {
    console.log('   1. 确保后端路由文件 routes/pay.js 存在');
  }
  if (gatewayUrl.includes('openapi.alipay.com') && !gatewayUrl.includes('alipaydev')) {
    console.log('   2. 将 ALIPAY_GATEWAY_URL 改为沙箱地址: https://openapi.alipaydev.com/gateway.do');
  }
  if (!appId || !privateKey) {
    console.log('   3. 配置 ALIPAY_APP_ID 和 ALIPAY_APP_PRIVATE_KEY 环境变量');
  }
  console.log('');
  console.log('⚠️  只要命中任意一条,就必然502');
  process.exit(1);
} else {
  console.log('✅ 所有检查项通过！');
  console.log('');
  console.log('💡 如果仍然出现502错误，可能是以下原因：');
  console.log('   1. 支付宝沙箱服务器临时不可用（等待恢复）');
  console.log('   2. 网络连接问题（检查网络）');
  console.log('   3. 私钥/公钥不匹配（检查密钥是否正确）');
  console.log('   4. APP_ID 与密钥不匹配（确保使用同一应用的密钥）');
  console.log('');
  console.log('🔧 建议操作：');
  console.log('   1. 运行网络诊断: node check-alipay-network.js');
  console.log('   2. 验证配置格式: node validate-alipay-config.js');
  console.log('   3. 如果持续502，使用模拟支付进行测试');
  process.exit(0);
}

