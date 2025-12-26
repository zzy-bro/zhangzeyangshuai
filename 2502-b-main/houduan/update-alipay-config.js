/**
 * 支付宝配置更新辅助脚本
 * 用于快速更新 .env 文件中的支付宝配置
 * 
 * 使用方法：
 * 1. 修改下面的配置值
 * 2. 运行: node update-alipay-config.js
 */

const fs = require('fs');
const path = require('path');

// ==========================================
// 请在这里填写你的完整配置信息
// ==========================================

const config = {
  // 支付宝应用ID（必填）
  APP_ID: '你的APPID',
  
  // 应用私钥（必填）- 从密钥工具复制完整私钥
  APP_PRIVATE_KEY: `你的完整应用私钥`,
  
  // 支付宝公钥（必填）- 从开放平台加签管理复制
  PUBLIC_KEY: `你的完整支付宝公钥`,
  
  // 应用公钥（可选）- 从密钥工具复制
  APP_PUBLIC_KEY: `你的完整应用公钥`,
};

// ==========================================
// 更新 .env 文件
// ==========================================

const envPath = path.join(__dirname, '.env');

try {
  let content = fs.readFileSync(envPath, 'utf8');
  
  // 更新 APP_ID
  content = content.replace(/ALIPAY_APP_ID=.*/g, `ALIPAY_APP_ID=${config.APP_ID}`);
  
  // 更新应用私钥（处理多行）
  const privateKeyLines = config.APP_PRIVATE_KEY.split('\n').map(line => line.trim()).filter(line => line);
  const privateKeySingleLine = privateKeyLines.join('');
  content = content.replace(/ALIPAY_APP_PRIVATE_KEY=.*/g, `ALIPAY_APP_PRIVATE_KEY=${privateKeySingleLine}`);
  
  // 更新支付宝公钥（处理多行）
  const publicKeyLines = config.PUBLIC_KEY.split('\n').map(line => line.trim()).filter(line => line);
  const publicKeySingleLine = publicKeyLines.join('');
  content = content.replace(/ALIPAY_PUBLIC_KEY=.*/g, `ALIPAY_PUBLIC_KEY=${publicKeySingleLine}`);
  
  // 更新应用公钥（处理多行）
  if (config.APP_PUBLIC_KEY && config.APP_PUBLIC_KEY !== '你的完整应用公钥') {
    const appPublicKeyLines = config.APP_PUBLIC_KEY.split('\n').map(line => line.trim()).filter(line => line);
    const appPublicKeySingleLine = appPublicKeyLines.join('');
    content = content.replace(/ALIPAY_APP_PUBLIC_KEY=.*/g, `ALIPAY_APP_PUBLIC_KEY=${appPublicKeySingleLine}`);
  }
  
  fs.writeFileSync(envPath, content, 'utf8');
  console.log('✅ 配置已更新！');
  console.log('📋 运行 node check-alipay-config.js 验证配置');
} catch (error) {
  console.error('❌ 更新失败:', error.message);
}

