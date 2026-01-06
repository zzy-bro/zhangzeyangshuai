const express = require('express');
const { AlipaySdk } = require('alipay-sdk');

const router = express.Router();

// ============= 最基础的沙箱支付配置 =============
// 检查支付宝配置是否完整
const hasAlipayConfig = process.env.ALIPAY_APP_ID && process.env.ALIPAY_APP_PRIVATE_KEY;

// 只有在配置完整时才初始化 Alipay SDK
let alipaySdk = null;
if (hasAlipayConfig) {
  try {
    alipaySdk = new AlipaySdk({
      appId: process.env.ALIPAY_APP_ID,
      privateKey: process.env.ALIPAY_APP_PRIVATE_KEY,
      signType: process.env.ALIPAY_SIGN_TYPE || 'RSA2',
      gateway: process.env.ALIPAY_GATEWAY_URL || 'https://openapi.alipaydev.com/gateway.do',
      alipayPublicKey: process.env.ALIPAY_PUBLIC_KEY,
      charset: process.env.ALIPAY_CHARSET || 'utf-8',
      timeout: 30000, // 30 秒，给支付宝服务器足够的响应时间
    });
    console.log('✅ 支付宝 SDK 初始化成功');
  } catch (error) {
    console.warn('⚠️  支付宝 SDK 初始化失败:', error.message);
  }
} else {
  console.warn('⚠️  支付宝配置不完整，支付功能将不可用。请配置 ALIPAY_APP_ID 和 ALIPAY_APP_PRIVATE_KEY');
}

// 获取当前服务的基础地址（用于拼接回调地址）
function getBaseUrl(req) {
  // 优先使用环境变量中的 natapp 地址（如果配置了）
  if (process.env.NATAPP_URL) {
    return process.env.NATAPP_URL;
  }
  
  // 检查是否有 x-forwarded-host（natapp 转发时会设置）
  const forwardedHost = req.headers['x-forwarded-host'];
  const forwardedProto = req.headers['x-forwarded-proto'];
  
  if (forwardedHost) {
    const proto = forwardedProto || 'http';
    return `${proto}://${forwardedHost}`;
  }
  
  // 使用标准的 host 头
  const proto = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.get('host');
  return `${proto}://${host}`;
}

// 简单的 User-Agent 设备类型判断
function isMobileDevice(req) {
  const userAgent = req.headers['user-agent'] || '';
  const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile|CriOS/i;
  return mobileRegex.test(userAgent);
}

// 从 SDK 抛出的错误中尽量提取可用的支付 URL（用于超时或 302 等场景）
function extractPayUrlFromError(sdkError) {
  if (!sdkError) return null;

  // 调试：打印错误对象的关键字段
  console.log('🔍 调试：尝试从错误对象提取URL，错误类型:', sdkError?.name);
  
  // 1. 优先查找完整的 URL（包含 gateway.do 和查询参数）
  // 检查多个可能的位置
  const possibleUrls = [
    sdkError?.url,
    sdkError?.requestUrl,
    sdkError?.res?.url,
    sdkError?.res?.requestUrl,
    sdkError?.res?.requestUrls?.[0],
    sdkError?.serverResult?.url,
    sdkError?.serverResult?.requestUrl,
    sdkError?.serverResult?.res?.url,
    sdkError?.serverResult?.res?.requestUrl,
    sdkError?.serverResult?.res?.requestUrls?.[0],
    sdkError?.data?.url,
    sdkError?.response?.url,
  ];

  for (const url of possibleUrls) {
    if (url && typeof url === 'string' && url.includes('gateway.do')) {
      // 确保是完整的URL（包含协议和查询参数）
      if (url.startsWith('http') && url.includes('?')) {
        console.log('✅ 从 possibleUrls 提取到完整URL');
        return url;
      }
      // 如果不包含协议，补上
      if (url.startsWith('/') || url.startsWith('gateway.do')) {
        const base = process.env.ALIPAY_GATEWAY_URL?.replace('/gateway.do', '') || 'https://openapi.alipaydev.com';
        const fullUrl = url.startsWith('/') ? `${base}${url}` : `${base}/${url}`;
        if (fullUrl.includes('?')) {
          console.log('✅ 从 possibleUrls 补全URL');
          return fullUrl;
        }
      }
    }
  }

  // 2. 如果有 302 Location 头（通常是完整的重定向URL）
  const location =
    sdkError?.location ||
    sdkError?.serverResult?.headers?.location ||
    sdkError?.serverResult?.res?.headers?.location ||
    sdkError?.headers?.location ||
    sdkError?.res?.headers?.location;
  if (location && typeof location === 'string') {
    // 如果location是完整URL，直接返回
    if (location.startsWith('http') && location.includes('gateway.do')) {
      console.log('✅ 从 Location 头提取到完整URL');
      return location;
    }
    // 如果是相对路径，补全
    if (location.includes('gateway.do')) {
      const base = process.env.ALIPAY_GATEWAY_URL?.replace('/gateway.do', '') || 'https://openapi.alipaydev.com';
      const fullUrl = location.startsWith('/') ? `${base}${location}` : `${base}/${location}`;
      console.log('✅ 从 Location 头补全URL');
      return fullUrl;
    }
  }

  // 3. 尝试从错误消息中提取URL（有些SDK会把URL放在message里）
  if (sdkError?.message && typeof sdkError.message === 'string') {
    // 匹配完整的支付URL（包含查询参数）
    const urlMatch = sdkError.message.match(/https?:\/\/[^\s\)]+gateway\.do[^\s\)]*/);
    if (urlMatch && urlMatch[0]) {
      console.log('✅ 从错误消息中提取到URL');
      return urlMatch[0];
    }
  }

  // 4. 尝试从错误对象的字符串表示中提取（JSON序列化后可能包含完整URL）
  try {
    const errorStr = JSON.stringify(sdkError);
    const urlMatch = errorStr.match(/https?:\/\/[^"'\s]+gateway\.do[^"'\s]*/);
    if (urlMatch && urlMatch[0]) {
      console.log('✅ 从错误对象JSON中提取到URL');
      return urlMatch[0];
    }
  } catch (e) {
    // JSON序列化失败，忽略
  }

  // 5. 如果有 path（以 /gateway.do 开头），补上网关域名
  const path =
    sdkError.path ||
    sdkError?.res?.path ||
    sdkError?.serverResult?.path;
  if (path && typeof path === 'string' && path.includes('gateway.do')) {
    if (path.startsWith('http')) {
      return path;
    }
    const base = process.env.ALIPAY_GATEWAY_URL?.replace('/gateway.do', '') || 'https://openapi.alipaydev.com';
    const fullUrl = path.startsWith('/') ? `${base}${path}` : `${base}/${path}`;
    console.log('⚠️ 从 path 补全URL（可能不完整）');
    return fullUrl;
  }

  console.log('❌ 未能从错误对象中提取到完整URL');
  return null;
}

/**
 * 创建支付宝沙箱支付订单（基础版）
 * 前端传入：
 *  - amount: 金额（数字，如 50）
 *  - subject: 订单标题（如：王医生就诊费用）
 *  - appointmentId: 预约ID（可选，用于业务关联）
 *  - isMobile: 是否为移动端（可选，前端可主动指定）
 *
 * 逻辑尽量简单：根据设备类型选择 wap.pay 或 page.pay，直接拿到 payUrl 返回给前端。
 * 如果支付宝返回 302，我们从错误对象里提取 location 当成 payUrl 使用。
 */
// 为方便沙箱测试，这里不做登录校验
router.post('/alipay/createOrder', async (req, res) => {
  const { amount, subject, appointmentId, isMobile, useMock = false, forceBrowser = false } = req.body || {};
  
  // 如果请求使用模拟支付，或者支付宝SDK未配置，使用模拟支付
  const shouldUseMock = useMock || process.env.USE_MOCK_PAYMENT === 'true' || !alipaySdk;
  
  if (shouldUseMock) {
    console.log('🎭 使用模拟支付（支付宝沙箱不可用或未配置）');
    const totalAmount = Number(amount).toFixed(2);
    const outTradeNo = `MOCK${Date.now()}${Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, '0')}`;
    
    // 返回模拟支付页面URL
    const baseUrl = getBaseUrl(req);
    const mockPayUrl = `${baseUrl}/api/pay/mock/pay?outTradeNo=${outTradeNo}&amount=${totalAmount}&subject=${encodeURIComponent(subject || '预约就诊费用')}&appointmentId=${appointmentId || ''}`;
    
    return res.json({
      success: true,
      message: '创建模拟支付订单成功',
      payUrl: mockPayUrl,
      outTradeNo,
      payMethod: 'mock',
      isMobile: isMobile !== undefined ? isMobile : isMobileDevice(req),
      isMock: true
    });
  }
  
  // 检查支付宝配置是否完整
  if (!alipaySdk) {
    return res.status(503).json({
      success: false,
      message: '支付宝支付功能未配置，请配置 ALIPAY_APP_ID 和 ALIPAY_APP_PRIVATE_KEY 环境变量'
    });
  }
  
  try {

    if (!amount || Number.isNaN(Number(amount))) {
      return res.status(400).json({
        success: false,
        message: 'amount 金额必填且必须为数字',
      });
    }

    const totalAmount = Number(amount).toFixed(2);
    const outTradeNo = `APPT${Date.now()}${Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, '0')}`;

    const baseUrl = getBaseUrl(req);
    const notifyUrl = `${baseUrl}/api/pay/alipay/notify`;
    const returnUrl = `${baseUrl}/api/pay/alipay/return`;
    
    // 调试：打印基础地址信息
    console.log('🌐 基础地址信息:');
    console.log('  - baseUrl:', baseUrl);
    console.log('  - notifyUrl:', notifyUrl);
    console.log('  - returnUrl:', returnUrl);
    console.log('  - req.headers.host:', req.get('host'));
    console.log('  - x-forwarded-host:', req.headers['x-forwarded-host']);
    console.log('  - x-forwarded-proto:', req.headers['x-forwarded-proto']);

    // 设备类型：前端传了就用前端的，否则用 UA 判断
    // 如果 forceBrowser=true，强制使用PC端支付方式（纯浏览器支付，不尝试打开APP）
    const isMobileDevice_ = forceBrowser 
      ? false 
      : (isMobile !== undefined ? isMobile : isMobileDevice(req));
    
    if (forceBrowser) {
      console.log('🌐 强制使用浏览器支付模式（不尝试打开APP）');
    }

    let payUrl;
    let payMethod;

    if (isMobileDevice_) {
      // 移动端：手机网站支付
      console.log('📱 基础版：检测到移动设备，使用 alipay.trade.wap.pay');
      payMethod = 'alipay.trade.wap.pay';

      const bizContent = {
        outTradeNo,
        totalAmount,
        subject: subject || '预约就诊费用',
        body: appointmentId ? `appointmentId:${appointmentId}` : undefined,
        quitUrl: returnUrl,
      };
      
      // 调试：打印回调地址信息
      console.log('📋 移动端支付参数:');
      console.log('  - notify_url:', notifyUrl);
      console.log('  - return_url:', returnUrl);
      console.log('  - quit_url:', returnUrl);
      console.log('  - outTradeNo:', outTradeNo);
      console.log('  - totalAmount:', totalAmount);
      console.log('  - subject:', subject || '预约就诊费用');
      
      try {
        // 使用 pageExecute 方法配合 GET，直接返回 URL
        console.log('🔄 移动端：使用 pageExecute 方法获取支付URL...');
        payUrl = alipaySdk.pageExecute(payMethod, 'GET', {
            notify_url: notifyUrl,
            return_url: returnUrl,
            quit_url: returnUrl,
            bizContent,
        });
        console.log('✅ 移动端支付URL生成成功（pageExecute方法）');
      } catch (execError) {
        console.warn('⚠️ pageExecute GET方法失败，尝试使用POST方法生成表单...');
        // 如果GET方法失败，尝试使用POST方法生成HTML表单
          try {
          console.log('🔄 尝试使用 pageExecute POST 方法（返回HTML form）...');
          const htmlForm = alipaySdk.pageExecute(payMethod, 'POST', {
              notify_url: notifyUrl,
              return_url: returnUrl,
              quit_url: returnUrl,
              bizContent,
            });
            // 从 HTML form 中提取 action URL 和参数
            const formMatch = htmlForm.match(/<form[^>]+action="([^"]+)"[^>]*>/i);
            if (formMatch && formMatch[1]) {
              // 提取所有 hidden input 的值
              const inputs = htmlForm.match(/<input[^>]+type="hidden"[^>]*>/gi) || [];
              const params = new URLSearchParams();
              inputs.forEach(input => {
                const nameMatch = input.match(/name="([^"]+)"/i);
                const valueMatch = input.match(/value="([^"]*)"/i);
                if (nameMatch && valueMatch) {
                  params.append(nameMatch[1], valueMatch[1]);
                }
              });
              const actionUrl = formMatch[1];
              payUrl = actionUrl + (actionUrl.includes('?') ? '&' : '?') + params.toString();
              console.log('✅ 从HTML form中提取到支付URL');
            } else {
              throw new Error('无法从HTML form中提取支付URL');
            }
          } catch (pageExecError) {
          console.error('❌ pageExecute POST方法也失败:', pageExecError?.message);
            throw execError; // 抛出原始错误
        }
      }
    } else {
      // PC 端：电脑网站支付
      console.log('💻 基础版：检测到 PC 设备，使用 alipay.trade.page.pay');
      payMethod = 'alipay.trade.page.pay';

      const bizContent = {
        outTradeNo,
        productCode: 'FAST_INSTANT_TRADE_PAY',
        totalAmount,
        subject: subject || '预约就诊费用',
        body: appointmentId ? `appointmentId:${appointmentId}` : undefined,
      };

      try {
        // 使用 pageExecute 方法配合 GET，直接返回 URL
        console.log('🔄 PC端：使用 pageExecute 方法获取支付URL...');
        payUrl = alipaySdk.pageExecute(payMethod, 'GET', {
            notify_url: notifyUrl,
            return_url: returnUrl,
            bizContent,
        });
        console.log('✅ PC端支付URL生成成功（pageExecute方法）');
      } catch (execError) {
        console.warn('⚠️ pageExecute GET方法失败，尝试使用POST方法生成表单...');
        // 如果GET方法失败，尝试使用POST方法生成HTML表单
          try {
          console.log('🔄 尝试使用 pageExecute POST 方法（返回HTML form）...');
          const htmlForm = alipaySdk.pageExecute(payMethod, 'POST', {
              notify_url: notifyUrl,
              return_url: returnUrl,
              bizContent,
            });
            // 从 HTML form 中提取 action URL 和参数
            const formMatch = htmlForm.match(/<form[^>]+action="([^"]+)"[^>]*>/i);
            if (formMatch && formMatch[1]) {
              // 提取所有 hidden input 的值
              const inputs = htmlForm.match(/<input[^>]+type="hidden"[^>]*>/gi) || [];
              const params = new URLSearchParams();
              inputs.forEach(input => {
                const nameMatch = input.match(/name="([^"]+)"/i);
                const valueMatch = input.match(/value="([^"]*)"/i);
                if (nameMatch && valueMatch) {
                  params.append(nameMatch[1], valueMatch[1]);
                }
              });
              const actionUrl = formMatch[1];
              payUrl = actionUrl + (actionUrl.includes('?') ? '&' : '?') + params.toString();
              console.log('✅ 从HTML form中提取到支付URL');
            } else {
              throw new Error('无法从HTML form中提取支付URL');
            }
          } catch (pageExecError) {
          console.error('❌ pageExecute POST方法也失败:', pageExecError?.message);
            throw execError; // 抛出原始错误
        }
      }
    }

    // 验证 payUrl 是否完整
    if (!payUrl || typeof payUrl !== 'string') {
      console.error('❌ payUrl 为空或无效:', payUrl);
      return res.status(500).json({
        success: false,
        message: '支付URL生成失败，请重试',
        error: 'payUrl is empty or invalid',
      });
    }

    // 检查 payUrl 是否包含必要的部分
    if (!payUrl.includes('gateway.do')) {
      console.error('❌ payUrl 不完整，缺少 gateway.do:', payUrl.substring(0, 200));
      return res.status(500).json({
        success: false,
        message: '支付URL格式错误，请联系技术支持',
        error: 'payUrl missing gateway.do',
        payUrl: payUrl.substring(0, 100), // 返回部分URL用于调试
      });
    }

    // 检查 payUrl 是否包含查询参数
    if (!payUrl.includes('?')) {
      console.error('❌ payUrl 不完整，缺少查询参数:', payUrl.substring(0, 200));
      return res.status(500).json({
        success: false,
        message: '支付URL格式错误，请联系技术支持',
        error: 'payUrl missing query parameters',
        payUrl: payUrl.substring(0, 100), // 返回部分URL用于调试
      });
    }

    // 记录完整的 payUrl（仅记录前200字符，避免日志过长）
    console.log('✅ 支付URL验证通过，长度:', payUrl.length);
    console.log('🔗 payUrl 前200字符:', payUrl.substring(0, 200));

    // 检测支付URL是否为沙箱版本
    const isSandbox = payUrl.includes('sandbox') || payUrl.includes('alipaydev.com');
    
    // 检查支付URL的关键参数
    const urlCheck = {
      hasGateway: payUrl.includes('gateway.do'),
      hasMethod: payUrl.includes('method='),
      hasSign: payUrl.includes('sign='),
      hasNotifyUrl: payUrl.includes('notify_url') || payUrl.includes(encodeURIComponent(notifyUrl)),
      hasReturnUrl: payUrl.includes('return_url') || payUrl.includes(encodeURIComponent(returnUrl)),
      isSandbox: isSandbox
    };
    
    console.log('🔍 支付URL检查结果:');
    console.log('  - 包含gateway.do:', urlCheck.hasGateway ? '✅' : '❌');
    console.log('  - 包含method:', urlCheck.hasMethod ? '✅' : '❌');
    console.log('  - 包含签名:', urlCheck.hasSign ? '✅' : '❌');
    console.log('  - 包含notify_url:', urlCheck.hasNotifyUrl ? '✅' : '❌');
    console.log('  - 包含return_url:', urlCheck.hasReturnUrl ? '✅' : '❌');
    console.log('  - 是否为沙箱版本:', urlCheck.isSandbox ? '✅ 是' : '⚠️ 否');
    
    if (!urlCheck.hasSign) {
      console.error('❌ 警告：支付URL缺少签名！');
    }
    if (!urlCheck.hasNotifyUrl || !urlCheck.hasReturnUrl) {
      console.warn('⚠️ 警告：支付URL可能缺少回调地址！');
    }
    if (!urlCheck.isSandbox) {
      console.warn('⚠️ 警告：支付URL不是沙箱版本！');
    }

    return res.json({
      success: true,
      message: '创建支付订单成功',
      payUrl,
      outTradeNo,
      payMethod,
      isMobile: isMobileDevice_,
      forceBrowser: forceBrowser || false,
      isSandbox: isSandbox,
      urlCheck: urlCheck
    });
  } catch (error) {
    console.error('创建支付宝订单失败:', error);
    console.error('错误详情:', {
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
      response: error.response?.status,
      stack: error.stack?.substring(0, 200)
    });
    
    // 检测各种可能的错误情况，自动降级到模拟支付
    const errorMessage = (error.message || '').toLowerCase();
    const errorCode = error.code || '';
    const statusCode = error.statusCode || error.response?.status || '';
    
    const isGatewayError = 
      errorMessage.includes('502') || 
      errorMessage.includes('503') || 
      errorMessage.includes('bad gateway') ||
      errorMessage.includes('service unavailable') ||
      errorMessage.includes('timeout') ||
      errorMessage.includes('econnrefused') ||
      errorMessage.includes('enotfound') ||
      errorMessage.includes('network') ||
      errorCode.includes('ECONNREFUSED') ||
      errorCode.includes('ETIMEDOUT') ||
      errorCode.includes('ENOTFOUND') ||
      statusCode === 502 ||
      statusCode === 503 ||
      statusCode === 504;
    
    // 如果检测到网关错误或网络错误，自动降级到模拟支付
    if (isGatewayError) {
      console.log('⚠️ 支付宝沙箱不可用（错误类型：' + (errorMessage || errorCode || statusCode) + '），自动切换到模拟支付');
      const totalAmount = Number(amount).toFixed(2);
      const outTradeNo = `MOCK${Date.now()}${Math.floor(Math.random() * 10000)
        .toString()
        .padStart(4, '0')}`;
      
      const baseUrl = getBaseUrl(req);
      const mockPayUrl = `${baseUrl}/api/pay/mock/pay?outTradeNo=${outTradeNo}&amount=${totalAmount}&subject=${encodeURIComponent(subject || '预约就诊费用')}&appointmentId=${appointmentId || ''}`;
      
      return res.json({
        success: true,
        message: '支付宝沙箱不可用，已自动切换到模拟支付',
        payUrl: mockPayUrl,
        outTradeNo,
        payMethod: 'mock',
        isMobile: isMobileDevice_,
        isMock: true,
        fallback: true,
        originalError: errorMessage || errorCode || 'Unknown error'
      });
    }
    
    // 其他错误，返回错误信息
    return res.status(500).json({
      success: false,
      message: '创建支付宝订单失败',
      error: error.message || '未知错误',
      code: error.code,
      hint: '如果支付宝沙箱持续不可用，可以设置环境变量 USE_MOCK_PAYMENT=true 强制使用模拟支付'
    });
  }
});

// 应用网关地址（支付宝开放平台可能需要配置此地址）
router.all('/alipay/gateway', (req, res) => {
  console.log('📡 收到应用网关请求:', req.method, req.url);
  console.log('📋 请求参数:', req.query, req.body);
  
  // 支付宝应用网关通常用于接收一些系统通知，这里简单返回成功
  res.json({
    success: true,
    message: '应用网关地址正常',
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url
  });
});

// 同步回跳：支付完成后跳转回前端"我的预约"页面
router.get('/alipay/return', (req, res) => {
  const frontendUrl =
    process.env.FRONTEND_APPOINTMENTS_URL ||
    'http://localhost:5174/#/pages/mine/appointments?from=alipay&status=success';

  const { out_trade_no, trade_no } = req.query || {};

  const redirectUrl = new URL(frontendUrl);
  if (out_trade_no) redirectUrl.searchParams.set('out_trade_no', out_trade_no);
  if (trade_no) redirectUrl.searchParams.set('trade_no', trade_no);
  redirectUrl.searchParams.set('status', redirectUrl.searchParams.get('status') || 'success');

  // 检测是否为移动设备，优化移动端显示
  const isMobile = isMobileDevice(req);

  res.send(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>支付成功，正在跳转...</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif; 
      text-align: center; 
      padding: ${isMobile ? '60px 20px' : '40px 16px'}; 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
    }
    .container {
      background: #fff;
      border-radius: ${isMobile ? '20px' : '12px'};
      padding: ${isMobile ? '40px 30px' : '30px 24px'};
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      max-width: ${isMobile ? '90%' : '500px'};
      width: 100%;
    }
    .success-icon {
      font-size: ${isMobile ? '80px' : '60px'};
      margin-bottom: ${isMobile ? '24px' : '16px'};
    }
    h2 { 
      color: #2ecc71; 
      margin-bottom: ${isMobile ? '20px' : '16px'}; 
      font-size: ${isMobile ? '28px' : '24px'};
      font-weight: 600;
    }
    p { 
      color: #666; 
      margin-bottom: ${isMobile ? '16px' : '8px'}; 
      font-size: ${isMobile ? '16px' : '14px'};
      line-height: 1.6;
    }
    .link { 
      display: inline-block;
      color: #3498db; 
      text-decoration: none; 
      padding: ${isMobile ? '12px 24px' : '8px 16px'};
      border: 2px solid #3498db;
      border-radius: ${isMobile ? '25px' : '6px'};
      margin-top: ${isMobile ? '20px' : '12px'};
      font-size: ${isMobile ? '16px' : '14px'};
      transition: all 0.3s;
    }
    .link:hover {
      background: #3498db;
      color: #fff;
    }
    .loading {
      display: inline-block;
      width: 20px;
      height: 20px;
      border: 3px solid rgba(46, 204, 113, 0.3);
      border-radius: 50%;
      border-top-color: #2ecc71;
      animation: spin 1s ease-in-out infinite;
      margin-left: 10px;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="success-icon">✅</div>
    <h2>支付成功（沙箱环境）</h2>
    <p>正在返回应用的"我的预约"页面<span class="loading"></span></p>
    <p style="font-size: ${isMobile ? '14px' : '12px'}; color: #999; margin-top: 20px;">
      如果长时间没有跳转，请点击下面的按钮：
    </p>
    <a class="link" href="${redirectUrl.toString()}">返回我的预约</a>
  </div>
  <script>
    // 移动端优化：立即跳转，减少等待时间
    var redirectDelay = ${isMobile ? '500' : '800'};
    setTimeout(function () {
      window.location.href = ${JSON.stringify(redirectUrl.toString())};
    }, redirectDelay);
    
    // 如果3秒后还没跳转，显示提示
    setTimeout(function() {
      var link = document.querySelector('.link');
      if (link) {
        link.style.display = 'inline-block';
        link.style.background = '#3498db';
        link.style.color = '#fff';
      }
    }, 3000);
  </script>
</body>
</html>`);
});

// 异步通知（这里只做简单日志记录，未做签名校验，正式项目需要严格校验）
router.post('/alipay/notify', express.urlencoded({ extended: false }), (req, res) => {
  console.log('收到支付宝异步通知:', req.body);
  // 按照支付宝文档，这里应该做：签名校验、订单状态更新等
  // 为了演示，先直接返回 success
  res.send('success');
});

// ============= 模拟支付功能（用于开发测试，当支付宝沙箱不可用时） =============

// 模拟支付页面
router.get('/mock/pay', (req, res) => {
  const { outTradeNo, amount, subject, appointmentId } = req.query;
  const frontendUrl = process.env.FRONTEND_APPOINTMENTS_URL || 'http://localhost:5173/#/pages/mine/appointments';
  const returnUrl = `${frontendUrl}?from=mockpay&status=success&out_trade_no=${outTradeNo || ''}`;
  
  const isMobile = isMobileDevice(req);
  
  res.send(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>模拟支付 - 测试环境</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
    }
    .container {
      background: #fff;
      border-radius: ${isMobile ? '20px' : '12px'};
      padding: ${isMobile ? '40px 30px' : '30px 24px'};
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
      max-width: ${isMobile ? '90%' : '500px'};
      width: 100%;
      text-align: center;
    }
    .mock-badge {
      background: #ff9800;
      color: #fff;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 12px;
      display: inline-block;
      margin-bottom: 20px;
      font-weight: 600;
    }
    .amount {
      font-size: ${isMobile ? '48px' : '36px'};
      font-weight: 700;
      color: #333;
      margin: 20px 0;
    }
    .subject {
      font-size: ${isMobile ? '18px' : '16px'};
      color: #666;
      margin-bottom: 30px;
    }
    .info {
      background: #f5f5f5;
      border-radius: 8px;
      padding: 15px;
      margin: 20px 0;
      text-align: left;
      font-size: 14px;
      color: #666;
    }
    .info-item {
      margin: 8px 0;
    }
    .info-label {
      color: #999;
      margin-right: 10px;
    }
    .pay-button {
      width: 100%;
      padding: ${isMobile ? '16px' : '14px'};
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #fff;
      border: none;
      border-radius: ${isMobile ? '25px' : '8px'};
      font-size: ${isMobile ? '18px' : '16px'};
      font-weight: 600;
      cursor: pointer;
      margin-top: 20px;
      transition: transform 0.2s;
    }
    .pay-button:active {
      transform: scale(0.98);
    }
    .warning {
      background: #fff3cd;
      border: 1px solid #ffc107;
      border-radius: 8px;
      padding: 12px;
      margin-top: 20px;
      font-size: 12px;
      color: #856404;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="mock-badge">🎭 模拟支付 - 测试环境</div>
    <div class="amount">¥${amount || '0.00'}</div>
    <div class="subject">${subject || '预约就诊费用'}</div>
    
    <div class="info">
      <div class="info-item">
        <span class="info-label">订单号:</span>
        <span>${outTradeNo || 'N/A'}</span>
      </div>
      ${appointmentId ? `<div class="info-item">
        <span class="info-label">预约ID:</span>
        <span>${appointmentId}</span>
      </div>` : ''}
      <div class="info-item">
        <span class="info-label">支付方式:</span>
        <span>模拟支付（测试用）</span>
      </div>
    </div>
    
    <button class="pay-button" onclick="handlePay()">确认支付（模拟）</button>
    
    <div class="warning">
      ⚠️ 这是模拟支付页面，仅用于开发测试。实际生产环境请使用真实的支付宝支付。
    </div>
  </div>
  
  <script>
    function handlePay() {
      const button = document.querySelector('.pay-button');
      button.textContent = '支付中...';
      button.disabled = true;
      
      setTimeout(() => {
        window.location.href = '${returnUrl}';
      }, 1000);
    }
  </script>
</body>
</html>`);
});

module.exports = router;


