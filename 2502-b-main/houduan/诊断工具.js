/**
 * 诊断工具：检查阿里云实名认证配置
 * 运行方式：node 诊断工具.js
 */

require('dotenv').config();

console.log('🔍 开始诊断阿里云实名认证配置...\n');

// 检查环境变量
const endpoint = process.env.ALIYUN_IDCARD_ENDPOINT;
const appcode = process.env.ALIYUN_IDCARD_APPCODE;

console.log('1. 检查环境变量配置：');
console.log('   ALIYUN_IDCARD_ENDPOINT:', endpoint || '❌ 未配置');
console.log('   ALIYUN_IDCARD_APPCODE:', appcode ? `${appcode.substring(0, 8)}...` : '❌ 未配置');

if (!endpoint || !appcode) {
  console.log('\n❌ 配置不完整，请检查 .env 文件');
  process.exit(1);
}

console.log('\n2. 检查接口地址格式：');
if (!endpoint.includes('http://') && !endpoint.includes('https://')) {
  console.log('   ❌ 接口地址缺少协议（http://或https://）');
} else {
  console.log('   ✅ 接口地址包含协议');
}

if (endpoint.endsWith('/verif') && !endpoint.endsWith('/verify')) {
  console.log('   ⚠️  警告：接口地址以 /verif 结尾，可能是 /verify');
  console.log('   💡 建议：检查API文档确认完整地址');
} else if (endpoint.endsWith('/verify')) {
  console.log('   ✅ 接口地址以 /verify 结尾');
} else {
  console.log('   ⚠️  接口地址格式异常，请确认');
}

console.log('\n3. 检查AppCode格式：');
if (appcode.length < 20) {
  console.log('   ⚠️  AppCode长度较短，可能不正确');
} else {
  console.log('   ✅ AppCode长度正常');
}

console.log('\n4. 建议检查项：');
console.log('   - 登录阿里云控制台 → 云市场 → 我的服务');
console.log('   - 找到"身份证实名认证"服务');
console.log('   - 点击"接口"或"调试"查看完整接口地址');
console.log('   - 确认AppCode与服务详情中的一致');
console.log('   - 检查服务是否已过期');

console.log('\n5. 常见问题：');
console.log('   - 接口地址不完整：确保包含完整的路径（如 /idcard/verify）');
console.log('   - AppCode错误：从云市场服务详情中复制完整的AppCode');
console.log('   - 服务过期：检查服务的到期时间');
console.log('   - 参数名错误：某些接口使用 idcard 而不是 idNumber');

console.log('\n✅ 诊断完成');

