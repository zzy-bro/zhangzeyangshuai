const express = require('express');
const fetch = require('node-fetch');
const { optionalAuthenticate } = require('../middleware/auth');
const IdCardVerify = require('../models/IdCardVerify');

const router = express.Router();

/**
 * 身份证实名认证（两要素核验：姓名 + 身份证号）
 * 前置：需在 .env 配置 ALIYUN_IDCARD_APPCODE 与 ALIYUN_IDCARD_ENDPOINT
 * 注意：此接口不需要强制登录，但如果有token会记录用户ID
 */
router.post('/verify', optionalAuthenticate, async (req, res) => {
  try {
    const { name, idNumber } = req.body || {};
    if (!name || !idNumber) {
      return res.status(400).json({ success: false, message: 'name 与 idNumber 均为必填' });
    }

    const endpoint = process.env.ALIYUN_IDCARD_ENDPOINT;
    const appcode = process.env.ALIYUN_IDCARD_APPCODE;
    if (!endpoint || !appcode) {
      return res.status(500).json({ success: false, message: '后端未配置阿里云参数，请检查 .env' });
    }

    // 允许通过 env 修改字段名，兼容不同厂商接口字段
    // 阿里云常见字段名：name/idNumber 或 name/idcard
    // 注意：如果.env中配置错误，会使用默认值
    let nameField = process.env.ALIYUN_IDCARD_NAME_FIELD || 'name';
    let idField = process.env.ALIYUN_IDCARD_ID_FIELD || 'idNumber';
    
    // 清理字段名（移除可能的引号和空格）
    nameField = nameField.trim().replace(/^["']|["']$/g, '');
    idField = idField.trim().replace(/^["']|["']$/g, '');
    
    // 验证字段名是否有效（不能是身份证号或姓名本身）
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(nameField)) {
      console.warn(`⚠️ 姓名字段名无效 "${nameField}"，使用默认值 "name"`);
      nameField = 'name';
    }
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(idField)) {
      console.warn(`⚠️ 身份证字段名无效 "${idField}"，使用默认值 "idNumber"`);
      idField = 'idNumber';
    }

    console.log(`📤 调用阿里云接口: ${endpoint}`);
    console.log(`📤 请求参数: ${nameField}=${name}, ${idField}=${idNumber.substring(0, 6)}****${idNumber.substring(idNumber.length - 4)}`);

    // 先尝试 form-urlencoded 格式（阿里云常见格式）
    const form = new URLSearchParams();
    form.append(nameField, name);
    form.append(idField, idNumber);

    let resp;
    try {
      resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `APPCODE ${appcode}`,
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        },
        body: form,
      });
    } catch (fetchError) {
      console.error('❌ 网络请求失败:', fetchError.message);
      return res.status(500).json({
        success: false,
        message: '无法连接到阿里云接口',
        error: fetchError.message,
      });
    }

    const raw = await resp.text();
    console.log('📥 HTTP状态码:', resp.status);
    console.log('📥 响应头Content-Type:', resp.headers.get('content-type'));
    console.log('📥 阿里云原始响应（前500字符）:', raw.substring(0, 500));
    
    let data;
    try {
      // 尝试解析JSON
      data = JSON.parse(raw);
    } catch (err) {
      // 返回非 JSON 时，尝试提取有用信息
      console.error('❌ JSON解析失败，原始内容（前500字符）:', raw.substring(0, 500));
      
      // 检查是否是HTML错误页面
      if (raw.includes('<html') || raw.includes('<!DOCTYPE') || raw.includes('<body')) {
        // 尝试从HTML中提取错误信息
        let errorMsg = '阿里云接口返回HTML格式，请检查接口地址和参数';
        const titleMatch = raw.match(/<title[^>]*>(.*?)<\/title>/is);
        const h1Match = raw.match(/<h1[^>]*>(.*?)<\/h1>/is);
        const errorMatch = raw.match(/错误[：:]\s*(.*?)(?:<|$)/i);
        
        if (titleMatch) errorMsg = `HTML错误: ${titleMatch[1].trim()}`;
        else if (h1Match) errorMsg = `HTML错误: ${h1Match[1].trim()}`;
        else if (errorMatch) errorMsg = `错误: ${errorMatch[1].trim()}`;
        
        return res.status(500).json({
          success: false,
          message: errorMsg,
          error: '返回格式为HTML而非JSON',
          httpStatus: resp.status,
          rawResponse: raw.substring(0, 500),
        });
      }
      
      // 检查是否是XML格式
      if (raw.trim().startsWith('<?xml') || raw.trim().startsWith('<')) {
        return res.status(500).json({
          success: false,
          message: '阿里云接口返回XML格式，请检查接口配置',
          error: '返回格式为XML而非JSON',
          httpStatus: resp.status,
          rawResponse: raw.substring(0, 500),
        });
      }
      
      // 检查是否是纯文本错误（通常是错误消息）
      if (raw.trim().length < 1000) {
        const trimmed = raw.trim();
        // 检查是否包含常见错误关键词
        if (trimmed.includes('错误') || trimmed.includes('error') || trimmed.includes('Error')) {
          return res.status(500).json({
            success: false,
            message: trimmed,
            error: '返回格式不是JSON',
            httpStatus: resp.status,
            rawResponse: trimmed,
          });
        }
      }
      
      // 其他情况 - 返回详细信息供调试
      return res.status(500).json({
        success: false,
        message: '阿里云接口返回格式异常，请检查接口配置和参数',
        error: '无法解析响应为JSON',
        httpStatus: resp.status,
        contentType: resp.headers.get('content-type'),
        rawResponse: raw.substring(0, 500),
        hint: '请查看后端日志中的完整响应内容',
      });
    }

    // HTTP 状态码检查
    if (!resp.ok) {
      console.error('❌ 阿里云接口HTTP错误:', resp.status, data);
      return res.status(resp.status).json({
        success: false,
        message: '阿里云接口调用失败',
        data,
      });
    }

    // 解析阿里云返回的业务结果
    // 阿里云身份证认证常见返回格式：
    // 格式1: {"BizCode": 1, ...} 或 {"bizCode": 1, ...}
    // 格式2: {"code": 200, "data": {"result": 1, "msg": "核验一致"}}
    // 格式3: {"status": 1, ...}
    // 注意：不要将HTTP状态码（如200）当作业务码
    
    console.log('📋 阿里云返回数据:', JSON.stringify(data, null, 2));
    
    // 优先查找 BizCode（阿里云标准字段）
    let bizCode = data.BizCode || data.bizCode;
    
    // 如果没有BizCode，查找其他可能的业务码字段
    if (!bizCode) {
      // 检查是否有嵌套的 data 对象（格式2）
      if (data.data && typeof data.data === 'object') {
        // 优先查找 data.result（这是实际业务码）
        if (data.data.result !== undefined && data.data.result !== null) {
          bizCode = data.data.result;
        } else if (data.data.BizCode !== undefined) {
          bizCode = data.data.BizCode;
        } else if (data.data.code !== undefined) {
          const codeNum = Number(data.data.code);
          // 排除HTTP状态码范围
          if (isNaN(codeNum) || codeNum < 100 || codeNum > 599) {
            bizCode = data.data.code;
          }
        }
      }
      
      // 如果还没找到，查找顶层字段
      if (!bizCode) {
        const possibleCodes = [data.result, data.status, data.returnCode, data.retCode];
        for (const code of possibleCodes) {
          // 排除HTTP状态码范围（100-599）
          if (code !== undefined && code !== null) {
            const codeNum = Number(code);
            // 如果不在HTTP状态码范围内，或者是字符串，才认为是业务码
            if (isNaN(codeNum) || codeNum < 100 || codeNum > 599) {
              bizCode = code;
              break;
            }
          }
        }
      }
      
      // 最后尝试 data.code（但要排除HTTP状态码）
      if (!bizCode && data.code !== undefined) {
        const codeNum = Number(data.code);
        // 排除HTTP状态码范围（100-599）
        if (isNaN(codeNum) || codeNum < 100 || codeNum > 599) {
          bizCode = data.code;
        }
      }
    }
    
    console.log('🔍 解析到的业务码:', bizCode);
    console.log('🔍 HTTP状态码:', resp.status);
    
    // 如果还是没找到业务码，尝试从data.data中提取消息来判断
    if (!bizCode && data.data && data.data.msg) {
      const msg = data.data.msg;
      if (msg.includes('一致') || msg.includes('匹配') || msg.includes('成功')) {
        console.warn('⚠️ 未找到业务码，但根据消息判断可能成功');
        bizCode = 1; // 假设成功
      }
    }

    // 判断认证是否通过
    // 阿里云身份证认证：BizCode === 1 表示校验一致（认证成功）
    // 其他值（2=不一致, 3=查无记录）或 undefined 都视为失败
    const isVerified = bizCode === 1 || bizCode === '1' || bizCode === 'success' || bizCode === true;
    
    // 提取消息（以业务码为准，message字段仅作参考）
    let failMessage = '身份证实名认证失败';
    let successMessage = '身份证实名认证通过';
    
    // 提取消息（优先从 data.data.msg，然后是顶层字段）
    const getMessage = () => {
      if (data.data && data.data.msg) {
        return data.data.msg.trim();
      }
      if (data.message) return data.message.trim();
      if (data.msg) return data.msg.trim();
      return null;
    };
    
    const msg = getMessage();
    
    // 优先根据业务码判断，而不是message字段
    if (isVerified) {
      // 认证成功
      if (msg && msg !== '成功' && msg !== '通过' && msg !== 'success') {
        successMessage = msg;
      } else if (msg === '核验一致') {
        successMessage = '核验一致，认证通过';
      }
    } else {
      // 认证失败 - 根据业务码确定具体原因
      if (bizCode === 2 || bizCode === '2') {
        failMessage = '姓名与身份证号不匹配';
      } else if (bizCode === 3 || bizCode === '3') {
        failMessage = '查无此身份证记录';
      } else if (data.error || data.errorMessage) {
        failMessage = data.error || data.errorMessage;
      } else if (msg) {
        // 如果消息是"成功"但业务码不是1，说明解析有问题
        if (msg === '成功' || msg === '通过' || msg === 'success' || msg === '核验一致') {
          // 这种情况不应该发生，但如果发生了，说明业务码解析有问题
          console.warn('⚠️ 检测到消息为"成功"但业务码不匹配，可能是解析错误');
          failMessage = `认证失败（业务码: ${bizCode || '未知'}）`;
        } else {
          failMessage = msg;
        }
      } else {
        // 没有明确的错误消息，根据业务码生成
        failMessage = `身份证实名认证失败（业务码: ${bizCode || '未知'}）`;
      }
    }

    // 保存认证记录到数据库（如果有用户ID则保存，否则跳过）
    if (req.user && req.user.id) {
      try {
        const verifyRecord = new IdCardVerify({
          userId: req.user.id,
          name: name,
          idNumber: idNumber,
          status: isVerified ? 'verified' : 'failed',
          verifyResult: data,
          bizCode: bizCode ? String(bizCode) : undefined,
          failReason: isVerified ? undefined : failMessage,
        });
        await verifyRecord.save();
        console.log(`✅ 认证记录已保存: ${isVerified ? '通过' : '失败'}`);
      } catch (dbError) {
        console.error('❌ 保存认证记录失败:', dbError.message);
        // 数据库错误不影响接口返回
      }
    } else {
      console.log('ℹ️ 未登录用户，跳过保存认证记录');
    }

    if (isVerified) {
      return res.json({
        success: true,
        message: '身份证实名认证通过',
        verified: true,
        data,
      });
    } else {
      return res.status(200).json({
        success: false,
        message: failMessage,
        verified: false,
        bizCode: bizCode,
        data,
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: '服务器内部错误',
      error: error.message,
    });
  }
});

module.exports = router;

