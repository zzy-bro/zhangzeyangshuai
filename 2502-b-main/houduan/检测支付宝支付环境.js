/**
 * 检测支付宝支付环境
 * 用于检测：
 * 1. 支付URL是否为沙箱版本
 * 2. 回调地址是否正确
 * 3. 订单参数是否完整
 */

const { AlipaySdk } = require('alipay-sdk');
require('dotenv').config();

// 检查配置
const hasAlipayConfig = process.env.ALIPAY_APP_ID && process.env.ALIPAY_APP_PRIVATE_KEY;

if (!hasAlipayConfig) {
  console.error('❌ 支付宝配置不完整');
  process.exit(1);
}

let alipaySdk = null;
try {
  alipaySdk = new AlipaySdk({
    appId: process.env.ALIPAY_APP_ID,
    privateKey: process.env.ALIPAY_APP_PRIVATE_KEY,
    signType: process.env.ALIPAY_SIGN_TYPE || 'RSA2',
    gateway: process.env.ALIPAY_GATEWAY_URL || 'https://openapi.alipaydev.com/gateway.do',
    alipayPublicKey: process.env.ALIPAY_PUBLIC_KEY,
    charset: process.env.ALIPAY_CHARSET || 'utf-8',
    timeout: 30000,
  });
  console.log('✅ 支付宝 SDK 初始化成功');
} catch (error) {
  console.error('❌ SDK初始化失败:', error.message);
  process.exit(1);
}

// 测试生成支付URL
async function testPayUrl() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🧪 测试支付URL生成');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const testCases = [
    {
      name: '移动端支付（wap.pay）',
      isMobile: true,
      method: 'alipay.trade.wap.pay'
    },
    {
      name: 'PC端支付（page.pay）',
      isMobile: false,
      method: 'alipay.trade.page.pay'
    }
  ];

  const baseUrl = process.env.NATAPP_URL || 'http://localhost:3000';
  const notifyUrl = `${baseUrl}/api/pay/alipay/notify`;
  const returnUrl = `${baseUrl}/api/pay/alipay/return`;

  console.log('📋 回调地址配置:');
  console.log('  - baseUrl:', baseUrl);
  console.log('  - notifyUrl:', notifyUrl);
  console.log('  - returnUrl:', returnUrl);
  console.log('');

  for (const testCase of testCases) {
    console.log(`\n📱 测试: ${testCase.name}`);
    console.log('─────────────────────────────────────────────────────');

    try {
      const outTradeNo = `TEST${Date.now()}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
      const totalAmount = '0.01';
      const subject = '测试支付';

      let payUrl;
      let bizContent;

      if (testCase.isMobile) {
        bizContent = {
          outTradeNo,
          totalAmount,
          subject,
          quitUrl: returnUrl,
        };

        payUrl = alipaySdk.pageExecute(testCase.method, 'GET', {
          notify_url: notifyUrl,
          return_url: returnUrl,
          quit_url: returnUrl,
          bizContent,
        });
      } else {
        bizContent = {
          outTradeNo,
          productCode: 'FAST_INSTANT_TRADE_PAY',
          totalAmount,
          subject,
        };

        payUrl = alipaySdk.pageExecute(testCase.method, 'GET', {
          notify_url: notifyUrl,
          return_url: returnUrl,
          bizContent,
        });
      }

      // 检查支付URL
      console.log('✅ 支付URL生成成功');
      console.log('  - URL长度:', payUrl.length);
      console.log('  - 前200字符:', payUrl.substring(0, 200));
      
      // 检查是否为沙箱版本
      const isSandbox = payUrl.includes('sandbox') || payUrl.includes('alipaydev.com');
      console.log('  - 是否为沙箱版本:', isSandbox ? '✅ 是' : '❌ 否');
      
      if (!isSandbox) {
        console.warn('  ⚠️  警告：支付URL不是沙箱版本！');
      }

      // 检查回调地址
      const hasNotifyUrl = payUrl.includes(encodeURIComponent(notifyUrl)) || payUrl.includes('notify_url');
      const hasReturnUrl = payUrl.includes(encodeURIComponent(returnUrl)) || payUrl.includes('return_url');
      
      console.log('  - 包含notify_url:', hasNotifyUrl ? '✅' : '❌');
      console.log('  - 包含return_url:', hasReturnUrl ? '✅' : '❌');

      // 检查订单参数
      const hasOutTradeNo = payUrl.includes(outTradeNo);
      const hasTotalAmount = payUrl.includes(totalAmount);
      const hasSubject = payUrl.includes(encodeURIComponent(subject));
      
      console.log('  - 包含outTradeNo:', hasOutTradeNo ? '✅' : '❌');
      console.log('  - 包含totalAmount:', hasTotalAmount ? '✅' : '❌');
      console.log('  - 包含subject:', hasSubject ? '✅' : '❌');

      // 检查签名
      const hasSign = payUrl.includes('sign=');
      console.log('  - 包含签名:', hasSign ? '✅' : '❌');

      if (!hasSign) {
        console.error('  ❌ 错误：支付URL缺少签名！');
      }

      // 解析URL参数
      try {
        const urlObj = new URL(payUrl);
        const params = new URLSearchParams(urlObj.search);
        
        console.log('\n  📋 URL参数检查:');
        console.log('    - method:', params.get('method') || '未找到');
        console.log('    - app_id:', params.get('app_id') || '未找到');
        console.log('    - sign:', params.get('sign') ? '已存在' : '❌ 未找到');
        console.log('    - sign_type:', params.get('sign_type') || '未找到');
        
        // 检查biz_content
        const bizContentStr = params.get('biz_content');
        if (bizContentStr) {
          try {
            const bizContentObj = JSON.parse(bizContentStr);
            console.log('    - biz_content解析成功:');
            console.log('      * out_trade_no:', bizContentObj.out_trade_no || '未找到');
            console.log('      * total_amount:', bizContentObj.total_amount || '未找到');
            console.log('      * subject:', bizContentObj.subject || '未找到');
          } catch (e) {
            console.warn('    ⚠️  biz_content解析失败:', e.message);
          }
        } else {
          console.warn('    ⚠️  biz_content未找到');
        }
      } catch (e) {
        console.warn('  ⚠️  URL解析失败:', e.message);
      }

    } catch (error) {
      console.error('❌ 测试失败:', error.message);
      console.error('   错误详情:', error);
    }
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ 测试完成');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// 运行测试
testPayUrl().catch(error => {
  console.error('❌ 测试执行失败:', error);
  process.exit(1);
});



