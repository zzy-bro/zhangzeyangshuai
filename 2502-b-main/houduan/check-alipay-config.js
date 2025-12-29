/**
 * 支付宝配置检查脚本
 * 用于验证 .env 文件中的支付宝配置是否完整
 */
require('dotenv').config();

console.log('🔍 检查支付宝沙箱配置...\n');

// 检查 APPID
const appId = process.env.ALIPAY_APP_ID;
if (!appId || appId === '你的APPID') {
  console.log('❌ ALIPAY_APP_ID: 未配置或使用默认值');
  console.log('   请从支付宝开放平台控制台获取 APPID\n');
} else {
  console.log(`✅ ALIPAY_APP_ID: ${appId}\n`);
}

// 检查应用私钥
const appPrivateKey = process.env.ALIPAY_APP_PRIVATE_KEY;
if (!appPrivateKey) {
  console.log('❌ ALIPAY_APP_PRIVATE_KEY: 未配置\n');
} else {
  const keyLength = appPrivateKey.length;
  console.log(`📝 ALIPAY_APP_PRIVATE_KEY: 已配置 (${keyLength} 字符)`);
  if (keyLength < 800) {
    console.log('   ⚠️  警告: 密钥长度较短，可能不完整');
    console.log('   请确保从密钥工具复制了完整的应用私钥\n');
  } else {
    console.log('   ✅ 密钥长度正常\n');
  }
}

// 检查支付宝公钥
const alipayPublicKey = process.env.ALIPAY_PUBLIC_KEY;
if (!alipayPublicKey) {
  console.log('❌ ALIPAY_PUBLIC_KEY: 未配置\n');
} else {
  const keyLength = alipayPublicKey.length;
  console.log(`📝 ALIPAY_PUBLIC_KEY: 已配置 (${keyLength} 字符)`);
  if (keyLength < 200) {
    console.log('   ⚠️  警告: 公钥长度较短，可能不完整');
    console.log('   请从支付宝开放平台 -> 加签管理 -> 复制完整的支付宝公钥\n');
  } else {
    console.log('   ✅ 公钥长度正常\n');
  }
}

// 检查应用公钥（可选）
const appPublicKey = process.env.ALIPAY_APP_PUBLIC_KEY;
if (!appPublicKey) {
  console.log('ℹ️  ALIPAY_APP_PUBLIC_KEY: 未配置（可选）\n');
} else {
  const keyLength = appPublicKey.length;
  console.log(`📝 ALIPAY_APP_PUBLIC_KEY: 已配置 (${keyLength} 字符)\n`);
}

// 检查其他配置
console.log(`✅ ALIPAY_GATEWAY_URL: ${process.env.ALIPAY_GATEWAY_URL || '未配置'}`);
console.log(`✅ ALIPAY_SIGN_TYPE: ${process.env.ALIPAY_SIGN_TYPE || '未配置'}`);
console.log(`✅ ALIPAY_CHARSET: ${process.env.ALIPAY_CHARSET || '未配置'}`);
console.log(`✅ ALIPAY_FORMAT: ${process.env.ALIPAY_FORMAT || '未配置'}\n`);

console.log('📋 配置检查完成！');
console.log('\n💡 提示：');
console.log('1. 如果密钥长度较短，请从密钥工具和开放平台复制完整的密钥');
console.log('2. APPID 需要从支付宝开放平台控制台获取');
console.log('3. 确保所有必填项都已正确配置');

