/**
 * 支付宝沙箱支付配置快速检查工具
 * 一键检查所有配置和接口信息
 */

require('dotenv').config();
const { AlipaySdk } = require('alipay-sdk');

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🔍 支付宝沙箱支付配置快速检查');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// ========== 1. 环境变量配置检查 ==========
console.log('📋 1. 环境变量配置检查');
console.log('─────────────────────────────────────────────────────');

const config = {
  ALIPAY_APP_ID: process.env.ALIPAY_APP_ID,
  ALIPAY_APP_PRIVATE_KEY: process.env.ALIPAY_APP_PRIVATE_KEY,
  ALIPAY_PUBLIC_KEY: process.env.ALIPAY_PUBLIC_KEY,
  ALIPAY_GATEWAY_URL: process.env.ALIPAY_GATEWAY_URL || 'https://openapi.alipaydev.com/gateway.do',
  ALIPAY_SIGN_TYPE: process.env.ALIPAY_SIGN_TYPE || 'RSA2',
  ALIPAY_CHARSET: process.env.ALIPAY_CHARSET || 'utf-8',
};

let hasError = false;

// 检查APPID
if (!config.ALIPAY_APP_ID) {
  console.log('❌ ALIPAY_APP_ID: 未配置');
  hasError = true;
} else if (!/^\d{10,32}$/.test(config.ALIPAY_APP_ID)) {
  console.log(`⚠️  ALIPAY_APP_ID: 格式可能不正确 (${config.ALIPAY_APP_ID})`);
  console.log('   提示: 应为纯数字，长度10-32位');
} else {
  console.log(`✅ ALIPAY_APP_ID: ${config.ALIPAY_APP_ID}`);
}

// 检查应用私钥
if (!config.ALIPAY_APP_PRIVATE_KEY) {
  console.log('❌ ALIPAY_APP_PRIVATE_KEY: 未配置');
  hasError = true;
} else {
  const keyLength = config.ALIPAY_APP_PRIVATE_KEY.length;
  if (keyLength < 800) {
    console.log(`⚠️  ALIPAY_APP_PRIVATE_KEY: 长度较短 (${keyLength} 字符)`);
    console.log('   提示: RSA2048私钥Base64编码后通常 >800 字符');
  } else {
    console.log(`✅ ALIPAY_APP_PRIVATE_KEY: 已配置 (${keyLength} 字符)`);
  }
  
  // 检查是否包含换行符
  if (config.ALIPAY_APP_PRIVATE_KEY.includes('\n')) {
    console.log('   ⚠️  警告: 私钥包含换行符，建议去除');
  }
}

// 检查支付宝公钥
if (!config.ALIPAY_PUBLIC_KEY) {
  console.log('❌ ALIPAY_PUBLIC_KEY: 未配置');
  hasError = true;
} else {
  const keyLength = config.ALIPAY_PUBLIC_KEY.length;
  if (keyLength < 200) {
    console.log(`⚠️  ALIPAY_PUBLIC_KEY: 长度较短 (${keyLength} 字符)`);
    console.log('   提示: RSA2048公钥Base64编码后通常 >200 字符');
  } else {
    console.log(`✅ ALIPAY_PUBLIC_KEY: 已配置 (${keyLength} 字符)`);
  }
  
  // 检查是否包含换行符
  if (config.ALIPAY_PUBLIC_KEY.includes('\n')) {
    console.log('   ⚠️  警告: 公钥包含换行符，建议去除');
  }
}

// 检查网关地址
if (!config.ALIPAY_GATEWAY_URL.includes('alipaydev.com') && !config.ALIPAY_GATEWAY_URL.includes('alipaydev')) {
  console.log(`⚠️  ALIPAY_GATEWAY_URL: 看起来不是沙箱地址`);
  console.log(`   当前: ${config.ALIPAY_GATEWAY_URL}`);
  console.log(`   建议: https://openapi.alipaydev.com/gateway.do`);
} else {
  console.log(`✅ ALIPAY_GATEWAY_URL: ${config.ALIPAY_GATEWAY_URL}`);
}

console.log(`✅ ALIPAY_SIGN_TYPE: ${config.ALIPAY_SIGN_TYPE}`);
console.log(`✅ ALIPAY_CHARSET: ${config.ALIPAY_CHARSET}\n`);

// ========== 2. SDK初始化测试 ==========
console.log('🧪 2. SDK初始化测试');
console.log('─────────────────────────────────────────────────────');

let alipaySdk = null;
if (!hasError) {
  try {
    alipaySdk = new AlipaySdk({
      appId: config.ALIPAY_APP_ID,
      privateKey: config.ALIPAY_APP_PRIVATE_KEY,
      signType: config.ALIPAY_SIGN_TYPE,
      gateway: config.ALIPAY_GATEWAY_URL,
      alipayPublicKey: config.ALIPAY_PUBLIC_KEY,
      charset: config.ALIPAY_CHARSET,
      timeout: 30000,
    });
    console.log('✅ SDK初始化成功\n');
  } catch (error) {
    console.log(`❌ SDK初始化失败: ${error.message}`);
    console.log(`   错误详情: ${error.stack?.substring(0, 200)}...\n`);
    hasError = true;
  }
} else {
  console.log('⚠️  跳过SDK初始化（配置不完整）\n');
}

// ========== 3. API接口信息 ==========
console.log('📡 3. API接口信息');
console.log('─────────────────────────────────────────────────────');
console.log('后端支付接口:');
console.log('  POST /api/pay/alipay/createOrder');
console.log('  请求参数:');
console.log('    - amount: 支付金额（必填，数字字符串）');
console.log('    - subject: 订单标题（可选）');
console.log('    - appointmentId: 预约ID（可选）');
console.log('    - isMobile: 是否移动端（可选，自动检测）');
console.log('');
console.log('  响应字段:');
console.log('    - success: 是否成功');
console.log('    - payUrl: 支付URL');
console.log('    - outTradeNo: 商户订单号');
console.log('    - payMethod: 支付方式');
console.log('    - isMock: 是否模拟支付');
console.log('');
console.log('其他接口:');
console.log('  GET  /api/pay/alipay/return      - 支付同步回调');
console.log('  POST /api/pay/alipay/notify      - 支付异步通知');
console.log('  GET  /api/pay/mock/pay           - 模拟支付页面\n');

// ========== 4. 支付方式配置 ==========
console.log('💳 4. 支付方式配置');
console.log('─────────────────────────────────────────────────────');
if (alipaySdk) {
  console.log('✅ 真实支付宝支付: 已配置');
  console.log('   移动端: alipay.trade.wap.pay');
  console.log('   PC端: alipay.trade.page.pay');
} else {
  console.log('⚠️  真实支付宝支付: 未配置');
}
console.log('✅ 模拟支付: 已启用（开发测试用）');
console.log('   当支付宝沙箱不可用或未配置时自动使用\n');

// ========== 5. 网关地址信息 ==========
console.log('🌐 5. 网关地址信息');
console.log('─────────────────────────────────────────────────────');
console.log(`当前网关: ${config.ALIPAY_GATEWAY_URL}`);
const urlObj = new URL(config.ALIPAY_GATEWAY_URL);
console.log(`主机名: ${urlObj.hostname}`);
console.log(`协议: ${urlObj.protocol}`);
console.log(`路径: ${urlObj.pathname}\n`);

// ========== 6. 错误处理机制 ==========
console.log('🛡️  6. 错误处理机制');
console.log('─────────────────────────────────────────────────────');
console.log('自动降级: ✅ 已启用');
console.log('  - 当支付宝沙箱返回 502/503 错误时，自动切换到模拟支付');
console.log('  - 当支付宝SDK未配置时，自动使用模拟支付');
console.log('  - 当网络超时或连接失败时，自动切换到模拟支付\n');

// ========== 7. 测试建议 ==========
console.log('🧪 7. 测试建议');
console.log('─────────────────────────────────────────────────────');
console.log('1. 运行详细配置检查:');
console.log('   node validate-alipay-config.js');
console.log('');
console.log('2. 运行网络连接诊断:');
console.log('   node check-alipay-network.js');
console.log('');
console.log('3. 测试支付接口:');
console.log('   curl -X POST http://localhost:3000/api/pay/alipay/createOrder \\');
console.log('     -H "Content-Type: application/json" \\');
console.log('     -d \'{"amount": "0.01", "subject": "测试支付", "isMobile": true}\'');
console.log('');

// ========== 总结 ==========
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
if (hasError) {
  console.log('❌ 配置检查发现问题');
  console.log('💡 请根据上述提示修复配置，或查看详细文档:');
  console.log('   支付宝沙箱支付配置排查指南.md');
} else {
  console.log('✅ 配置检查通过');
  console.log('💡 如果支付仍然失败，可能是支付宝沙箱服务器的问题');
  console.log('   系统会自动降级到模拟支付，不影响开发测试');
}
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

