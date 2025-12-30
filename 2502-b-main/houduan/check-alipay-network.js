/**
 * 支付宝沙箱网络连接诊断工具
 * 用于检查网络连接和支付宝沙箱服务器是否可访问
 */

const https = require('https');
const http = require('http');

console.log('🔍 开始检查支付宝沙箱网络连接...\n');

const gatewayUrl = process.env.ALIPAY_GATEWAY_URL || 'https://openapi.alipaydev.com/gateway.do';

/**
 * 测试HTTPS连接
 */
function testHttpsConnection(url, timeout = 10000) {
  return new Promise((resolve) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || 443,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      timeout: timeout,
      headers: {
        'User-Agent': 'Node.js Alipay SDK Test',
      },
    };

    const startTime = Date.now();
    const req = https.request(options, (res) => {
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        resolve({
          success: true,
          statusCode: res.statusCode,
          duration: duration,
          headers: res.headers,
          dataLength: data.length,
        });
      });
    });

    req.on('error', (error) => {
      const endTime = Date.now();
      resolve({
        success: false,
        error: error.message,
        errorCode: error.code,
        duration: endTime - startTime,
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        success: false,
        error: '请求超时',
        duration: timeout,
      });
    });

    req.end();
  });
}

/**
 * 测试DNS解析
 */
function testDnsResolution(hostname) {
  return new Promise((resolve) => {
    const dns = require('dns');
    const startTime = Date.now();
    
    dns.resolve4(hostname, (err, addresses) => {
      const endTime = Date.now();
      if (err) {
        resolve({
          success: false,
          error: err.message,
          duration: endTime - startTime,
        });
      } else {
        resolve({
          success: true,
          addresses: addresses,
          duration: endTime - startTime,
        });
      }
    });
  });
}

async function runDiagnostics() {
  const urlObj = new URL(gatewayUrl);
  const hostname = urlObj.hostname;

  console.log(`📡 目标服务器: ${gatewayUrl}`);
  console.log(`🌐 主机名: ${hostname}\n`);

  // 1. 测试DNS解析
  console.log('1️⃣  测试DNS解析...');
  const dnsResult = await testDnsResolution(hostname);
  if (dnsResult.success) {
    console.log(`   ✅ DNS解析成功`);
    console.log(`   📍 IP地址: ${dnsResult.addresses.join(', ')}`);
    console.log(`   ⏱️  耗时: ${dnsResult.duration}ms\n`);
  } else {
    console.log(`   ❌ DNS解析失败: ${dnsResult.error}`);
    console.log(`   ⏱️  耗时: ${dnsResult.duration}ms\n`);
    console.log('   💡 建议: 检查网络连接或DNS设置\n');
    return;
  }

  // 2. 测试HTTPS连接（短超时）
  console.log('2️⃣  测试HTTPS连接（10秒超时）...');
  const shortTimeoutResult = await testHttpsConnection(gatewayUrl, 10000);
  if (shortTimeoutResult.success) {
    console.log(`   ✅ 连接成功`);
    console.log(`   📊 状态码: ${shortTimeoutResult.statusCode}`);
    console.log(`   ⏱️  响应时间: ${shortTimeoutResult.duration}ms`);
    console.log(`   📦 响应大小: ${shortTimeoutResult.dataLength} 字节\n`);
  } else {
    console.log(`   ⚠️  连接失败: ${shortTimeoutResult.error}`);
    if (shortTimeoutResult.errorCode) {
      console.log(`   🔢 错误代码: ${shortTimeoutResult.errorCode}`);
    }
    console.log(`   ⏱️  耗时: ${shortTimeoutResult.duration}ms\n`);
    
    // 如果短超时失败，尝试长超时
    console.log('3️⃣  测试HTTPS连接（30秒超时）...');
    const longTimeoutResult = await testHttpsConnection(gatewayUrl, 30000);
    if (longTimeoutResult.success) {
      console.log(`   ✅ 连接成功（需要更长时间）`);
      console.log(`   📊 状态码: ${longTimeoutResult.statusCode}`);
      console.log(`   ⏱️  响应时间: ${longTimeoutResult.duration}ms`);
      console.log(`   📦 响应大小: ${longTimeoutResult.dataLength} 字节\n`);
      console.log('   💡 建议: 网络延迟较高，已增加SDK超时时间到30秒\n');
    } else {
      console.log(`   ❌ 连接仍然失败: ${longTimeoutResult.error}`);
      console.log(`   ⏱️  耗时: ${longTimeoutResult.duration}ms\n`);
      console.log('   💡 可能的原因:');
      console.log('      - 网络防火墙或代理阻止了连接');
      console.log('      - 支付宝沙箱服务器临时不可用');
      console.log('      - 需要配置代理或VPN');
      console.log('      - 杀毒软件或安全软件拦截了HTTPS连接\n');
    }
  }

  // 3. 检查环境变量配置
  console.log('4️⃣  检查环境变量配置...');
  const requiredVars = [
    'ALIPAY_APP_ID',
    'ALIPAY_APP_PRIVATE_KEY',
    'ALIPAY_PUBLIC_KEY',
    'ALIPAY_GATEWAY_URL',
  ];

  let configOk = true;
  requiredVars.forEach((varName) => {
    const value = process.env[varName];
    if (!value) {
      console.log(`   ❌ ${varName}: 未配置`);
      configOk = false;
    } else {
      const displayValue = varName.includes('KEY') 
        ? `${value.substring(0, 20)}... (${value.length} 字符)`
        : value;
      console.log(`   ✅ ${varName}: ${displayValue}`);
    }
  });

  if (!configOk) {
    console.log('\n   💡 建议: 请检查 .env 文件中的配置\n');
  } else {
    console.log('\n   ✅ 所有必需配置都已设置\n');
  }

  // 总结
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  if (dnsResult.success && (shortTimeoutResult.success || longTimeoutResult.success) && configOk) {
    console.log('✅ 网络诊断完成：所有检查通过！');
    console.log('💡 如果仍然无法支付，可能是支付宝沙箱环境的问题。');
  } else {
    console.log('⚠️  网络诊断发现问题，请根据上述建议进行修复。');
  }
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// 运行诊断
runDiagnostics().catch((error) => {
  console.error('❌ 诊断过程出错:', error);
  process.exit(1);
});




