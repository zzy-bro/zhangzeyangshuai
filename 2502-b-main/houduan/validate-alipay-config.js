/**
 * 支付宝配置格式验证脚本
 * 检查 .env 文件中的配置格式是否正确
 */
require('dotenv').config();

console.log('🔍 详细检查支付宝沙箱配置格式...\n');

let hasError = false;

// 1. 检查 APP_ID
const appId = process.env.ALIPAY_APP_ID;
if (!appId) {
  console.log('❌ ALIPAY_APP_ID: 未配置');
  hasError = true;
} else {
  // APP_ID 应该是纯数字，长度通常在 16-32 位
  if (!/^\d{10,32}$/.test(appId)) {
    console.log(`⚠️  ALIPAY_APP_ID: 格式可能不正确 (${appId.length} 字符)`);
    console.log('   提示: APP_ID 应该是纯数字，长度通常在 16-32 位\n');
  } else {
    console.log(`✅ ALIPAY_APP_ID: ${appId} (格式正确)\n`);
  }
}

// 2. 检查网关地址
const gatewayUrl = process.env.ALIPAY_GATEWAY_URL;
if (!gatewayUrl) {
  console.log('❌ ALIPAY_GATEWAY_URL: 未配置');
  hasError = true;
} else {
  // 检查是否是有效的 URL
  try {
    const url = new URL(gatewayUrl);
    if (url.protocol !== 'https:') {
      console.log(`⚠️  ALIPAY_GATEWAY_URL: 应该使用 HTTPS (当前: ${url.protocol})`);
    }
    // 检查是否是沙箱地址
    if (!gatewayUrl.includes('alipaydev.com') && !gatewayUrl.includes('alipaydev')) {
      console.log(`⚠️  ALIPAY_GATEWAY_URL: 看起来不是沙箱地址`);
      console.log(`   当前: ${gatewayUrl}`);
      console.log(`   建议: https://openapi.alipaydev.com/gateway.do 或 https://openapi-sandbox.dl.alipaydev.com/gateway.do\n`);
    } else {
      console.log(`✅ ALIPAY_GATEWAY_URL: ${gatewayUrl} (格式正确)\n`);
    }
  } catch (e) {
    console.log(`❌ ALIPAY_GATEWAY_URL: URL 格式错误 - ${e.message}`);
    hasError = true;
  }
}

// 3. 检查应用私钥
const appPrivateKey = process.env.ALIPAY_APP_PRIVATE_KEY;
if (!appPrivateKey) {
  console.log('❌ ALIPAY_APP_PRIVATE_KEY: 未配置');
  hasError = true;
} else {
  const keyLength = appPrivateKey.length;
  console.log(`📝 ALIPAY_APP_PRIVATE_KEY: 已配置 (${keyLength} 字符)`);
  
  // 检查是否包含换行符（PEM格式）
  if (appPrivateKey.includes('\n') || appPrivateKey.includes('\\n')) {
    console.log('   ⚠️  检测到换行符，如果是Base64格式应该去除换行符');
  }
  
  // 检查是否包含PEM头尾
  if (appPrivateKey.includes('BEGIN PRIVATE KEY') || appPrivateKey.includes('BEGIN RSA PRIVATE KEY')) {
    console.log('   ℹ️  检测到PEM格式（包含 BEGIN/END 标记）');
    console.log('   提示: alipay-sdk 支持PEM格式，但Base64字符串更简洁');
  }
  
  // Base64格式检查（RSA私钥Base64编码后通常 >800字符）
  if (keyLength < 800) {
    console.log('   ⚠️  密钥长度较短，可能不完整');
    console.log('   提示: RSA2048私钥Base64编码后通常 >800 字符\n');
  } else if (keyLength > 2000) {
    console.log('   ⚠️  密钥长度异常长，可能包含多余字符\n');
  } else {
    // 检查Base64字符集
    const base64Pattern = /^[A-Za-z0-9+/=]+$/;
    if (!base64Pattern.test(appPrivateKey.replace(/\s/g, ''))) {
      console.log('   ⚠️  密钥包含非Base64字符，可能格式不正确\n');
    } else {
      console.log('   ✅ 密钥格式正确（Base64字符串）\n');
    }
  }
}

// 4. 检查支付宝公钥
const alipayPublicKey = process.env.ALIPAY_PUBLIC_KEY;
if (!alipayPublicKey) {
  console.log('❌ ALIPAY_PUBLIC_KEY: 未配置');
  hasError = true;
} else {
  const keyLength = alipayPublicKey.length;
  console.log(`📝 ALIPAY_PUBLIC_KEY: 已配置 (${keyLength} 字符)`);
  
  // 检查是否包含换行符
  if (alipayPublicKey.includes('\n') || alipayPublicKey.includes('\\n')) {
    console.log('   ⚠️  检测到换行符，如果是Base64格式应该去除换行符');
  }
  
  // 检查是否包含PEM头尾
  if (alipayPublicKey.includes('BEGIN PUBLIC KEY')) {
    console.log('   ℹ️  检测到PEM格式（包含 BEGIN/END 标记）');
  }
  
  // Base64格式检查（RSA公钥Base64编码后通常 >200字符）
  if (keyLength < 200) {
    console.log('   ⚠️  公钥长度较短，可能不完整');
    console.log('   提示: RSA2048公钥Base64编码后通常 >200 字符\n');
  } else {
    // 检查Base64字符集
    const base64Pattern = /^[A-Za-z0-9+/=]+$/;
    if (!base64Pattern.test(alipayPublicKey.replace(/\s/g, ''))) {
      console.log('   ⚠️  公钥包含非Base64字符，可能格式不正确\n');
    } else {
      console.log('   ✅ 公钥格式正确（Base64字符串）\n');
    }
  }
}

// 5. 检查其他配置
console.log('📋 其他配置项:');
console.log(`   ALIPAY_SIGN_TYPE: ${process.env.ALIPAY_SIGN_TYPE || 'RSA2'} ${process.env.ALIPAY_SIGN_TYPE === 'RSA2' ? '✅' : '⚠️'}`);
console.log(`   ALIPAY_CHARSET: ${process.env.ALIPAY_CHARSET || 'UTF-8'} ${process.env.ALIPAY_CHARSET === 'UTF-8' ? '✅' : '⚠️'}`);
console.log(`   ALIPAY_FORMAT: ${process.env.ALIPAY_FORMAT || 'JSON'} ${process.env.ALIPAY_FORMAT === 'JSON' ? '✅' : '⚠️'}\n`);

// 6. 尝试创建SDK实例验证配置
console.log('🧪 尝试创建支付宝SDK实例验证配置...');
try {
  const AlipaySdk = require('alipay-sdk').default;
  const testSdk = new AlipaySdk({
    appId: process.env.ALIPAY_APP_ID,
    privateKey: process.env.ALIPAY_APP_PRIVATE_KEY,
    signType: process.env.ALIPAY_SIGN_TYPE || 'RSA2',
    gateway: process.env.ALIPAY_GATEWAY_URL || 'https://openapi.alipaydev.com/gateway.do',
    alipayPublicKey: process.env.ALIPAY_PUBLIC_KEY,
    charset: process.env.ALIPAY_CHARSET || 'utf-8',
  });
  console.log('   ✅ SDK实例创建成功，配置格式正确！\n');
} catch (error) {
  console.log(`   ❌ SDK实例创建失败: ${error.message}`);
  console.log(`   错误详情: ${error.stack}\n`);
  hasError = true;
}

// 总结
if (hasError) {
  console.log('❌ 配置检查发现问题，请根据上述提示修复');
} else {
  console.log('✅ 所有配置格式检查通过！');
}

