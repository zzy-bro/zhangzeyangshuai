const express = require('express');
const AlipaySdk = require('alipay-sdk').default;

const router = express.Router();

// 创建 Alipay SDK 实例
const alipaySdk = new AlipaySdk({
  appId: process.env.ALIPAY_APP_ID,
  privateKey: process.env.ALIPAY_APP_PRIVATE_KEY,
  signType: process.env.ALIPAY_SIGN_TYPE || 'RSA2',
  gateway: process.env.ALIPAY_GATEWAY_URL || 'https://openapi.alipaydev.com/gateway.do',
  alipayPublicKey: process.env.ALIPAY_PUBLIC_KEY,
  charset: process.env.ALIPAY_CHARSET || 'utf-8',
  timeout: 5000,
});

function getBaseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.get('host');
  return `${proto}://${host}`;
}

/**
 * 创建支付宝沙箱支付订单
 * 前端传入：
 *  - amount: 金额（数字，如 50）
 *  - subject: 订单标题（如：王医生就诊费）
 *  - appointmentId: 预约ID（可选，用于业务关联）
 */
// 为方便沙箱测试，暂时不做登录校验（不使用 authenticate 中间件）
router.post('/alipay/createOrder', async (req, res) => {
  try {
    const { amount, subject, appointmentId } = req.body || {};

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

    const bizContent = {
      outTradeNo,
      productCode: 'FAST_INSTANT_TRADE_PAY', // 电脑网站支付
      totalAmount,
      subject: subject || '预约就诊费用',
      body: appointmentId ? `appointmentId:${appointmentId}` : undefined,
    };

    // 生成支付链接（GET 方式）
    let payUrl;
    try {
      payUrl = await alipaySdk.exec(
        'alipay.trade.page.pay',
        {
          notify_url: notifyUrl,
          return_url: returnUrl,
          bizContent,
        },
        { method: 'GET' }
      );
    } catch (sdkError) {
      // 某些情况下 SDK 会实际发起 HTTP 请求并收到 302 跳转，此时会抛出错误，
      // 但我们可以从返回头里的 location 中拿到真实跳转地址。
      const location =
        sdkError?.serverResult?.headers?.location ||
        sdkError?.serverResult?.res?.headers?.location;

      if (location) {
        payUrl = location;
      } else {
        throw sdkError;
      }
    }

    return res.json({
      success: true,
      message: '创建支付订单成功',
      payUrl,
      outTradeNo,
    });
  } catch (error) {
    console.error('创建支付宝订单失败:', error);
    return res.status(500).json({
      success: false,
      message: '创建支付宝订单失败',
      error: error.message,
    });
  }
});

// 同步回跳：支付完成后跳转回前端“我的预约”页面
router.get('/alipay/return', (req, res) => {
  const frontendUrl =
    process.env.FRONTEND_APPOINTMENTS_URL ||
    'http://localhost:5174/#/pages/mine/appointments?from=alipay&status=success';

  const { out_trade_no, trade_no } = req.query || {};

  const redirectUrl = new URL(frontendUrl);
  if (out_trade_no) redirectUrl.searchParams.set('out_trade_no', out_trade_no);
  if (trade_no) redirectUrl.searchParams.set('trade_no', trade_no);
  redirectUrl.searchParams.set('status', redirectUrl.searchParams.get('status') || 'success');

  res.send(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>支付成功，正在跳转...</title>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
  <style>
    body { font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans',sans-serif; text-align: center; padding: 40px 16px; }
    h2 { color: #2ecc71; margin-bottom: 16px; }
    p { color: #666; margin-bottom: 8px; }
    .link { color: #3498db; text-decoration: none; }
  </style>
</head>
<body>
  <h2>支付成功（沙箱环境）</h2>
  <p>正在返回应用的“我的预约”页面，请稍候...</p>
  <p>如果长时间没有跳转，请点击下面的链接：</p>
  <p><a class="link" href="${redirectUrl.toString()}">返回我的预约</a></p>
  <script>
    setTimeout(function () {
      window.location.href = ${JSON.stringify(redirectUrl.toString())};
    }, 800);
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

module.exports = router;


