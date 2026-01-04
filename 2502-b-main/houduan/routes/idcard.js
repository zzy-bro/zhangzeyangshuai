const express = require('express');
const fetch = require('node-fetch');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { optionalAuthenticate } = require('../middleware/auth');
const IdCardVerify = require('../models/IdCardVerify');

const router = express.Router();

// 配置multer用于文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/idcards');
    // 确保目录存在
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // 生成唯一文件名：时间戳 + 随机数 + 原始扩展名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `idcard-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 限制文件大小为5MB
  },
  fileFilter: (req, file, cb) => {
    // 只允许图片文件
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      cb(null, true);
    } else {
      req.fileValidationError = '只允许上传图片文件（jpeg, jpg, png, gif）';
      cb(null, false);
    }
  }
});

// 处理multer错误的包装函数
const handleUploadError = (fn) => {
  return (req, res, next) => {
    fn(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ success: false, message: '文件大小不能超过5MB' });
          }
          return res.status(400).json({ success: false, message: err.message });
        }
        return res.status(400).json({ success: false, message: err.message });
      }
      next();
    });
  };
};

// 存储上传的图片信息（临时，实际应该存数据库）
const uploadedImages = new Map();

/**
 * 上传身份证正面图片
 */
router.post('/upload-front', optionalAuthenticate, handleUploadError(upload.single('frontImage')), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传身份证正面图片' });
    }

    const imageId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    uploadedImages.set(imageId, {
      path: req.file.path,
      filename: req.file.filename,
      type: 'front',
      uploadedAt: new Date()
    });

    res.json({
      success: true,
      message: '身份证正面图片上传成功',
      imageId: imageId,
      filename: req.file.filename
    });
  } catch (error) {
    console.error('上传身份证正面图片失败:', error);
    res.status(500).json({
      success: false,
      message: '上传图片失败',
      error: error.message
    });
  }
});

/**
 * 上传身份证反面图片
 */
router.post('/upload-back', optionalAuthenticate, handleUploadError(upload.single('backImage')), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传身份证反面图片' });
    }

    const imageId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    uploadedImages.set(imageId, {
      path: req.file.path,
      filename: req.file.filename,
      type: 'back',
      uploadedAt: new Date()
    });

    res.json({
      success: true,
      message: '身份证反面图片上传成功',
      imageId: imageId,
      filename: req.file.filename
    });
  } catch (error) {
    console.error('上传身份证反面图片失败:', error);
    res.status(500).json({
      success: false,
      message: '上传图片失败',
      error: error.message
    });
  }
});

/**
 * OCR识别身份证（上传图片后自动识别）
 * 支持只上传图片，自动识别姓名和身份证号
 * 支持分步上传：先上传正面，再上传反面（通过formData中的frontImageId关联）
 */
router.post('/ocr-recognize', optionalAuthenticate, handleUploadError(upload.fields([
  { name: 'frontImage', maxCount: 1 },
  { name: 'backImage', maxCount: 1 }
])), async (req, res) => {
  try {
    const frontFile = req.files && req.files['frontImage'] && req.files['frontImage'][0];
    const backFile = req.files && req.files['backImage'] && req.files['backImage'][0];
    const frontImageIdFromForm = req.body && req.body.frontImageId; // 如果分步上传，会有这个字段
    
    // 如果formData中有frontImageId，说明是分步上传反面图片
    if (frontImageIdFromForm && backFile) {
      const existingFront = uploadedImages.get(frontImageIdFromForm);
      if (!existingFront) {
        return res.status(400).json({ success: false, message: '未找到对应的正面图片，请重新上传' });
      }
      
      // 保存反面图片信息
      const backImageId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      uploadedImages.set(backImageId, {
        path: backFile.path,
        filename: backFile.filename,
        type: 'back',
        uploadedAt: new Date()
      });
      
      // 识别反面（可选）
      let backOcr = null;
      try {
        backOcr = await recognizeIdCard(backFile.path, 'back');
      } catch (e) {
        console.warn('反面OCR识别失败，但不影响整体流程:', e.message);
      }
      
      // 获取正面OCR结果（应该已经识别过了）
      const frontOcr = await recognizeIdCard(existingFront.path, 'front');
      const ocrData = frontOcr?.data || {};
      
      return res.json({
        success: true,
        message: '反面图片上传成功',
        data: {
          name: ocrData.name || '',
          idNumber: ocrData.idNumber || '',
          address: ocrData.address || '',
          birth: ocrData.birth || '',
          gender: ocrData.gender || '',
          nationality: ocrData.nationality || '',
          issueDate: backOcr?.data?.issueDate || '',
          expiryDate: backOcr?.data?.expiryDate || '',
          issueAuthority: backOcr?.data?.issueAuthority || ''
        },
        frontImageId: frontImageIdFromForm,
        backImageId: backImageId,
        ocrResult: frontOcr
      });
    }
    
    // 正常流程：上传正面图片（必须）
    if (!frontFile) {
      return res.status(400).json({ success: false, message: '请上传身份证正面图片' });
    }
    
    // 保存图片信息
    const frontImageId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    uploadedImages.set(frontImageId, {
      path: frontFile.path,
      filename: frontFile.filename,
      type: 'front',
      uploadedAt: new Date()
    });
    
    let backImageId = null;
    if (backFile) {
      backImageId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      uploadedImages.set(backImageId, {
        path: backFile.path,
        filename: backFile.filename,
        type: 'back',
        uploadedAt: new Date()
      });
    }
    
    // 进行OCR识别
    console.log('🔍 开始OCR识别身份证信息...');
    const frontOcr = await recognizeIdCard(frontFile.path, 'front');
    
    // 如果OCR未配置或失败，允许用户手动输入
    if (!frontOcr || (!frontOcr.success && !frontOcr.requiresManualInput)) {
      // 检查是否是因为非身份证导致的失败
      if (frontOcr && frontOcr.isNotIdCard) {
      return res.status(400).json({
        success: false,
          message: frontOcr.message || '上传的图片不是有效的身份证照片，请重新上传清晰的身份证正面照片',
        frontImageId: frontImageId,
          backImageId: backImageId,
          requiresManualInput: false,
          isNotIdCard: true,
          reason: frontOcr.reason
        });
      }
      
      return res.status(400).json({
        success: false,
        message: frontOcr?.message || 'OCR识别失败，请确保图片清晰且为身份证正面照片',
        frontImageId: frontImageId,
        backImageId: backImageId,
        requiresManualInput: frontOcr?.requiresManualInput || false
      });
    }
    
    // 如果OCR未配置，返回图片ID供用户手动输入
    if (frontOcr.requiresManualInput) {
      return res.json({
        success: true,
        message: '图片上传成功，请手动输入身份证信息',
        requiresManualInput: true,
        data: {
          name: '',
          idNumber: '',
          address: '',
          birth: '',
          gender: '',
          nationality: ''
        },
        frontImageId: frontImageId,
        backImageId: backImageId,
        hint: 'OCR功能未配置，请手动输入姓名和身份证号'
      });
    }
    
    // 检查是否被标记为非身份证
    if (frontOcr.isNotIdCard) {
      return res.status(400).json({
        success: false,
        message: frontOcr.message || '上传的图片不是有效的身份证照片，请重新上传清晰的身份证正面照片',
        frontImageId: frontImageId,
        backImageId: backImageId,
        requiresManualInput: false,
        isNotIdCard: true,
        reason: frontOcr.reason
      });
    }
    
    const ocrData = frontOcr.data || {};
    const name = ocrData.name || '';
    const idNumber = ocrData.idNumber || '';
    
    // 严格验证：如果姓名和身份证号都为空，说明不是身份证
    if (!name && !idNumber) {
      console.warn('⚠️ OCR识别结果为空，可能不是身份证');
      return res.status(400).json({
        success: false,
        message: '未识别到身份证信息（姓名和身份证号），请确保上传的是清晰的身份证正面照片',
        frontImageId: frontImageId,
        backImageId: backImageId,
        requiresManualInput: false,
        isNotIdCard: true,
        reason: '识别结果为空'
      });
    }
    
    // 如果只有其中一个字段，标记为部分识别，允许用户手动输入
    const isPartial = !name || !idNumber;
    
    if (isPartial) {
      console.warn('⚠️ OCR识别结果不完整，但返回图片ID供用户手动输入');
      console.warn('识别到的数据:', ocrData);
      
      // 返回部分成功，包含已识别的信息和图片ID
      return res.json({
        success: true,
        message: 'OCR识别部分成功，请手动补充信息',
        partial: true, // 标记为部分识别
        data: {
          name: name || '',
          idNumber: idNumber || '',
          address: ocrData.address || '',
          birth: ocrData.birth || '',
          gender: ocrData.gender || '',
          nationality: ocrData.nationality || ''
        },
        frontImageId: frontImageId,
        backImageId: backImageId,
        ocrResult: frontOcr,
        hint: '未能完全识别姓名或身份证号，请手动输入'
      });
    }
    
    // 如果上传了反面，也进行识别（可选）
    let backOcr = null;
    if (backFile) {
      try {
        backOcr = await recognizeIdCard(backFile.path, 'back');
      } catch (e) {
        console.warn('反面OCR识别失败，但不影响整体流程:', e.message);
      }
    }
    
    res.json({
      success: true,
      message: 'OCR识别成功',
      data: {
        name: name,
        idNumber: idNumber,
        address: ocrData.address || '',
        birth: ocrData.birth || '',
        gender: ocrData.gender || '',
        nationality: ocrData.nationality || '',
        // 反面信息
        issueDate: backOcr?.data?.issueDate || '',
        expiryDate: backOcr?.data?.expiryDate || '',
        issueAuthority: backOcr?.data?.issueAuthority || ''
      },
      frontImageId: frontImageId,
      backImageId: backImageId,
      ocrResult: frontOcr
    });
  } catch (error) {
    console.error('OCR识别失败:', error);
    res.status(500).json({
      success: false,
      message: 'OCR识别失败',
      error: error.message
    });
  }
});

/**
 * 验证OCR识别结果是否为身份证
 * @param {Object} extractedData - OCR提取的数据
 * @param {String} side - 'front' 或 'back'
 * @returns {Object} { isValid: boolean, message: string, reason: string }
 */
function validateIdCardData(extractedData, side) {
  const { name, idNumber, address, birth, gender, nationality, issueDate, expiryDate, issueAuthority } = extractedData;
  
  // 正面必须有的字段 - 严格验证
  if (side === 'front') {
    // 必须同时有姓名和身份证号
    if (!name || !idNumber) {
      return {
        isValid: false,
        message: '未识别到完整的身份证信息（姓名和身份证号），请确保上传的是清晰的身份证正面照片',
        reason: '缺少姓名或身份证号'
      };
    }
    
    // 检查身份证号格式（18位，1-9开头，最后一位是数字或X）
    const idCardRegex = /^[1-9]\d{16}[\dXx]$/;
    if (!idCardRegex.test(idNumber)) {
      return {
        isValid: false,
        message: '身份证号格式不正确，请上传清晰的身份证正面照片',
        reason: '身份证号格式验证失败'
      };
    }
    
    // 检查姓名格式（中文姓名，2-10个汉字，允许少数民族姓名）
    const chineseNameRegex = /^[\u4e00-\u9fa5]{2,10}$/;
    if (!chineseNameRegex.test(name)) {
      return {
        isValid: false,
        message: '姓名格式不正确，请确保上传的是有效的身份证照片',
        reason: '姓名格式验证失败'
      };
    }
    
    // 必须至少有一个其他身份证字段（地址、出生日期、性别、民族）
    // 这样可以确保识别到的是身份证，而不是其他包含姓名和身份证号的文档
    const hasOtherIdCardFields = address || birth || gender || nationality;
    if (!hasOtherIdCardFields) {
      return {
        isValid: false,
        message: '未识别到足够的身份证信息，请确保上传的是完整的身份证正面照片',
        reason: '缺少其他身份证字段（地址、出生日期、性别、民族等）'
      };
    }
  }
  
  // 反面必须有的字段（至少有一个）
  if (side === 'back') {
    const hasBackFields = issueDate || expiryDate || issueAuthority;
    if (!hasBackFields) {
      // 反面字段缺失，但不强制要求（有些身份证可能没有有效期）
      console.warn('⚠️ 身份证反面识别结果不完整，但允许继续');
    }
  }
  
  return {
    isValid: true,
    message: '验证通过',
    reason: '符合身份证特征'
  };
}

/**
 * 使用数脉API识别身份证
 */
async function recognizeIdCardWithShumai(imagePath, side, config) {
  try {
    // 读取图片文件并转换为base64
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    
    console.log(`📸 开始使用数脉API识别身份证${side === 'front' ? '正面' : '反面'}`);
    console.log(`📤 数脉API接口地址: ${config.endpoint}`);
    
    // 数脉API请求参数（根据实际API文档调整）
    const requestBody = {
      image: base64Image,
      side: side === 'front' ? 'front' : 'back'
    };
    
    // 构建请求头
    const headers = {
      'Content-Type': 'application/json'
    };
    
    // 如果有AppCode，使用AppCode认证（优先）
    if (config.appCode) {
      headers['Authorization'] = `APPCODE ${config.appCode}`;
      console.log('🔐 使用AppCode认证');
    } else if (config.appKey && config.appSecret) {
      // 使用AppKey和AppSecret认证（需要签名）
      const timestamp = Date.now();
      const nonce = Math.random().toString(36).substring(2);
      // 数脉API的签名算法（根据实际API文档调整）
      headers['AppKey'] = config.appKey;
      headers['Timestamp'] = timestamp.toString();
      headers['Nonce'] = nonce;
      // 注意：实际签名算法需要根据数脉API文档实现
      console.log('🔐 使用AppKey认证');
    }
    
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ 数脉API调用失败: HTTP ${response.status}`);
      console.error(`错误信息: ${errorText}`);
      return {
        success: false,
        message: `OCR接口调用失败（HTTP ${response.status}），请确保上传的是身份证照片`,
        requiresManualInput: false,
        isNotIdCard: true // 标记为可能不是身份证
      };
    }
    
    const result = await response.json();
    console.log(`📥 数脉API识别结果:`, JSON.stringify(result, null, 2));
    
    // 解析数脉API返回结果（根据实际返回格式调整）
    let ocrData = null;
    
    // 检查成功标识
    const isSuccess = result.code === 200 || 
                     result.status === 200 ||
                     result.success === true ||
                     (result.data && result.data.code === 200);
    
    if (isSuccess) {
      ocrData = result.data || result.result || result;
    } else {
      // API返回失败，可能不是身份证
      console.warn('⚠️ 数脉API识别失败，可能不是身份证:', result.message || result.msg);
      return {
        success: false,
        message: result.message || result.msg || '上传的图片不是有效的身份证照片，请重新上传',
        requiresManualInput: false,
        isNotIdCard: true
      };
    }
    
    // 提取识别结果（根据数脉API实际返回格式调整字段名）
    const extractedData = {
      name: ocrData.name || ocrData.姓名 || ocrData.realName || '',
      idNumber: ocrData.idNumber || ocrData.id_number || ocrData.身份证号 || ocrData.号码 || '',
      address: ocrData.address || ocrData.地址 || ocrData.domicile || '',
      birth: ocrData.birth || ocrData.出生 || ocrData.birthday || ocrData.birthDate || '',
      gender: ocrData.gender || ocrData.性别 || ocrData.sex || '',
      nationality: ocrData.nationality || ocrData.民族 || ocrData.ethnicity || '',
      issueDate: ocrData.issueDate || ocrData.签发日期 || '',
      expiryDate: ocrData.expiryDate || ocrData.有效期限 || ocrData.失效日期 || '',
      issueAuthority: ocrData.issueAuthority || ocrData.签发机关 || ''
    };
    
    // 清理数据
    Object.keys(extractedData).forEach(key => {
      if (typeof extractedData[key] === 'string') {
        extractedData[key] = extractedData[key].trim();
      }
    });
    
    // 严格验证：必须同时有姓名和身份证号，且格式正确
    if (side === 'front') {
      if (!extractedData.name || !extractedData.idNumber) {
        console.warn('⚠️ 数脉API识别结果不完整，缺少姓名或身份证号');
        return {
          success: false,
          message: '未识别到完整的身份证信息（姓名和身份证号），请确保上传的是清晰的身份证正面照片',
          requiresManualInput: false,
          isNotIdCard: true
        };
      }
      
      // 验证身份证号格式
      const idCardRegex = /^[1-9]\d{16}[\dXx]$/;
      if (!idCardRegex.test(extractedData.idNumber)) {
        console.warn('⚠️ 身份证号格式不正确:', extractedData.idNumber);
        return {
          success: false,
          message: '身份证号格式不正确，请确保上传的是有效的身份证照片',
          requiresManualInput: false,
          isNotIdCard: true
        };
      }
      
      // 验证姓名格式（中文姓名）
      const chineseNameRegex = /^[\u4e00-\u9fa5]{2,10}$/;
      if (!chineseNameRegex.test(extractedData.name)) {
        console.warn('⚠️ 姓名格式异常，可能不是身份证:', extractedData.name);
        return {
          success: false,
          message: '姓名格式不正确，请确保上传的是有效的身份证照片',
          requiresManualInput: false,
          isNotIdCard: true
        };
      }
      
      // 必须至少有一个其他身份证字段（地址、出生日期、性别、民族）
      const hasOtherIdCardFields = extractedData.address || extractedData.birth || extractedData.gender || extractedData.nationality;
      if (!hasOtherIdCardFields) {
        console.warn('⚠️ 缺少其他身份证字段，可能不是身份证');
        return {
          success: false,
          message: '未识别到足够的身份证信息，请确保上传的是完整的身份证正面照片',
          requiresManualInput: false,
          isNotIdCard: true
        };
      }
    }
    
    console.log(`✅ 数脉API识别成功:`, extractedData);
    return {
      success: true,
      data: extractedData,
      raw: result
    };
  } catch (error) {
    console.error('❌ 数脉API识别失败:', error);
    return {
      success: false,
      message: 'OCR识别失败，请手动输入身份证信息',
      error: error.message,
      requiresManualInput: true
    };
  }
}

/**
 * 调用OCR识别身份证信息
 * 支持数脉API（优先）和阿里云OCR
 */
async function recognizeIdCard(imagePath, side) {
  try {
    // 优先使用数脉API
    const shumaiAppKey = process.env.SHUMAI_APP_KEY || '';
    const shumaiAppSecret = process.env.SHUMAI_APP_SECRET || '';
    const shumaiAppCode = process.env.SHUMAI_APP_CODE || '';
    const shumaiEndpoint = process.env.SHUMAI_OCR_ENDPOINT || 'https://api.shumai.com/api/ocr/idcard';
    
    // 阿里云OCR配置（备用）
    const ocrEndpoint = process.env.ALIYUN_OCR_ENDPOINT || '';
    const ocrAppcode = process.env.ALIYUN_OCR_APPCODE || '';
    const accessKeyId = process.env.ALIYUN_OCR_ACCESS_KEY_ID || '';
    const accessKeySecret = process.env.ALIYUN_OCR_ACCESS_KEY_SECRET || '';
    const ocrRegion = process.env.ALIYUN_OCR_REGION || 'cn-hangzhou';
    
    // 检查数脉API配置
    const hasShumaiConfig = (shumaiAppKey && shumaiAppSecret) || shumaiAppCode;
    
    // 检查阿里云配置（备用）
    const hasAccessKey = accessKeyId && accessKeySecret;
    const hasAppCode = ocrAppcode;
    
    if (!hasShumaiConfig && (!ocrEndpoint || (!hasAccessKey && !hasAppCode))) {
      console.warn('⚠️ 未配置OCR服务（需要数脉API或阿里云OCR），跳过OCR识别');
      return {
        success: false,
        message: 'OCR功能未配置，请手动输入身份证信息',
        requiresManualInput: true
      };
    }

    // 优先使用数脉API
    if (hasShumaiConfig) {
      return await recognizeIdCardWithShumai(imagePath, side, {
        appKey: shumaiAppKey,
        appSecret: shumaiAppSecret,
        appCode: shumaiAppCode,
        endpoint: shumaiEndpoint
      });
    }

    // 读取图片文件并转换为base64
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');

    console.log(`📸 开始OCR识别身份证${side === 'front' ? '正面' : '反面'}`);
    console.log(`📤 OCR接口地址: ${ocrEndpoint}`);
    console.log(`🔐 认证方式: ${hasAccessKey ? 'AccessKey' : 'AppCode'}`);

    let response;
    
    if (hasAccessKey) {
      // 使用AccessKey认证（阿里云官方服务）
      // 注意：AccessKey认证需要签名，这里使用简化的方式
      // 实际生产环境建议使用阿里云SDK
      
      // 构建完整的API URL
      // 阿里云OCR API通常格式：https://{endpoint}/api/v1/service/invokeapi_{api_code}
      // 这里需要根据实际API文档调整
      const apiUrl = ocrEndpoint.startsWith('http') 
        ? ocrEndpoint 
        : `https://${ocrEndpoint}/api/v1/service/invokeapi_xxxxx`; // 需要替换为实际API代码
      
      // 构建请求体
      const requestBody = {
        Body: base64Image, // 阿里云OCR通常使用Body字段
        // 或者可能是 ImageUrl 或 ImageBase64
      };
      
      // 生成签名（简化版，建议使用SDK）
      // 这里提供一个基础示例，实际应该使用阿里云SDK或正确的签名算法
      const timestamp = new Date().toISOString();
      const nonce = Math.random().toString(36).substring(2);
      
      // 注意：AccessKey签名比较复杂，建议使用SDK
      // 这里先尝试直接调用，如果失败需要安装 @alicloud/ocr-api20210707 SDK
      console.warn('⚠️ AccessKey认证需要使用SDK，当前代码可能无法正常工作');
      console.warn('⚠️ 建议：安装 @alicloud/ocr-api20210707 SDK 或使用AppCode认证');
      
      // 尝试直接调用（可能失败，需要正确的签名）
      response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-acs-version': '2021-07-07',
          'x-acs-action': 'RecognizeIdcard',
        },
        body: JSON.stringify(requestBody)
      });
      
    } else {
      // 使用AppCode认证（云市场服务）
      const requestBody = {
        image: base64Image,
      };

      try {
        response = await fetch(ocrEndpoint, {
          method: 'POST',
          headers: {
            'Authorization': `APPCODE ${ocrAppcode}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody)
        });
      } catch (jsonError) {
        // 如果JSON格式失败，尝试使用form-urlencoded格式
        console.log('⚠️ JSON格式请求失败，尝试使用form-urlencoded格式');
        const form = new URLSearchParams();
        form.append('image', base64Image);
        
        response = await fetch(ocrEndpoint, {
          method: 'POST',
          headers: {
            'Authorization': `APPCODE ${ocrAppcode}`,
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
          },
          body: form
        });
      }
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ OCR接口调用失败: HTTP ${response.status}`);
      console.error(`错误信息: ${errorText}`);
      return {
        success: false,
        message: `OCR接口调用失败（HTTP ${response.status}），请手动输入身份证信息`,
        requiresManualInput: true
      };
    }

    // 解析响应
    let result;
    const responseText = await response.text();
    console.log(`📥 OCR接口原始响应长度: ${responseText.length} 字符`);
    console.log(`📥 OCR接口原始响应（前500字符）:`, responseText.substring(0, 500));
    
    try {
      result = JSON.parse(responseText);
      console.log(`📥 OCR识别解析结果:`, JSON.stringify(result, null, 2));
      
      // 详细打印可能包含身份证号的字段
      console.log('🔍 检查可能包含身份证号的字段:');
      const possibleIdFields = ['idNumber', 'id_number', '身份证号', '号码', 'number', 'idCardNumber', 'cardNo', '公民身份号码'];
      possibleIdFields.forEach(field => {
        if (result[field] !== undefined) {
          console.log(`  - ${field}: ${result[field]}`);
        }
        if (result.data && result.data[field] !== undefined) {
          console.log(`  - data.${field}: ${result.data[field]}`);
        }
        if (result.result && result.result[field] !== undefined) {
          console.log(`  - result.${field}: ${result.result[field]}`);
        }
      });
    } catch (parseError) {
      console.error('❌ OCR响应解析失败:', parseError.message);
      console.error('原始响应内容:', responseText);
      return {
        success: false,
        message: 'OCR响应解析失败，请手动输入身份证信息',
        requiresManualInput: true
      };
    }

    // 统一处理不同格式的OCR返回结果
    // 阿里云市场OCR服务返回格式可能不同，需要根据实际情况调整字段名
    let ocrData = null;
    
    // 检查多种可能的成功标识
    const isSuccess = result.success === true || 
                     result.code === 200 || 
                     result.status === 200 ||
                     result.code === '200' ||
                     (result.data && (result.data.code === 200 || result.data.success === true)) ||
                     (result.result && result.result.code === 200);
    
    if (isSuccess) {
      // 尝试多种可能的数据路径
      ocrData = result.data || result.result || result.content || result.body || result;
    } else if (result.data) {
      // 有些接口即使失败也会返回data字段，尝试解析
      ocrData = result.data;
    } else if (result.result) {
      // 有些接口使用result字段
      ocrData = result.result;
    }
    
    if (ocrData && (typeof ocrData === 'object')) {
      // 提取识别结果（根据实际返回格式调整字段名）
      // 常见字段名：name/姓名, idNumber/id_number/身份证号/号码, address/地址等
      // 尝试多种可能的字段名组合
      const extractedData = {
        name: ocrData.name || 
              ocrData.姓名 || 
              ocrData.name_result || 
              ocrData.Name || 
              ocrData.真实姓名 ||
              ocrData.realName ||
              ocrData.real_name ||
              (ocrData.words && ocrData.words.find(w => w.key === '姓名')?.value) ||
              (ocrData.items && ocrData.items.find(i => i.key === '姓名')?.value) ||
              '',
        idNumber: (() => {
          // 尝试多种可能的字段名
          let idNum = ocrData.idNumber || 
                      ocrData.id_number || 
                      ocrData.身份证号 || 
                      ocrData.号码 || 
                      ocrData.number || 
                      ocrData.idCardNumber || 
                      ocrData.IdNumber || 
                      ocrData.IDNumber ||
                      ocrData.公民身份号码 ||
                      ocrData.身份证号码 ||
                      ocrData.cardNo ||
                      ocrData.card_no ||
                      ocrData.CardNo ||
                      ocrData.CARDNO ||
                      ocrData.num ||
                      ocrData.Num ||
                      ocrData.NUM ||
                      (ocrData.words && ocrData.words.find(w => w.key === '公民身份号码' || w.key === '身份证号' || w.key === '号码')?.value) ||
                      (ocrData.items && ocrData.items.find(i => i.key === '公民身份号码' || i.key === '身份证号' || i.key === '号码')?.value) ||
                      '';
          
          // 如果直接字段提取失败，尝试从OCR识别的文本中提取身份证号
          if (!idNum || idNum.trim() === '') {
            // 尝试从OCR识别的所有文本中查找18位身份证号
            const textFields = [
              ocrData.text,
              ocrData.content,
              ocrData.result,
              ocrData.data,
              ocrData.ocrText,
              ocrData.recognizedText,
              // 如果是数组格式
              Array.isArray(ocrData.words) ? ocrData.words.map(w => w.value || w.text || w).join(' ') : '',
              Array.isArray(ocrData.items) ? ocrData.items.map(i => i.value || i.text || i).join(' ') : '',
              Array.isArray(ocrData.lines) ? ocrData.lines.map(l => l.text || l.value || l).join(' ') : '',
            ];
            
            // 从文本中提取18位身份证号（可能包含X）
            for (const text of textFields) {
              if (typeof text === 'string' && text.length > 0) {
                // 匹配18位身份证号：1-9开头，17位数字，最后一位是数字或X
                const idCardRegex = /[1-9]\d{16}[\dXx]/g;
                const matches = text.match(idCardRegex);
                if (matches && matches.length > 0) {
                  // 取第一个匹配的身份证号
                  idNum = matches[0].toUpperCase();
                  console.log(`✅ 从OCR文本中提取到身份证号: ${idNum}`);
                  break;
                }
              }
            }
          }
          
          return idNum;
        })(),
        address: ocrData.address || 
                 ocrData.地址 || 
                 ocrData.address_result || 
                 ocrData.Address ||
                 (ocrData.words && ocrData.words.find(w => w.key === '住址')?.value) ||
                 (ocrData.items && ocrData.items.find(i => i.key === '住址')?.value) ||
                 '',
        birth: ocrData.birth || 
               ocrData.出生 || 
               ocrData.birth_result || 
               ocrData.birthday || 
               ocrData.Birth ||
               ocrData.出生日期 ||
               (ocrData.words && ocrData.words.find(w => w.key === '出生')?.value) ||
               (ocrData.items && ocrData.items.find(i => i.key === '出生')?.value) ||
               '',
        gender: ocrData.gender || 
                ocrData.性别 || 
                ocrData.gender_result || 
                ocrData.Gender ||
                (ocrData.words && ocrData.words.find(w => w.key === '性别')?.value) ||
                (ocrData.items && ocrData.items.find(i => i.key === '性别')?.value) ||
                '',
        nationality: ocrData.nationality || 
                     ocrData.民族 || 
                     ocrData.Nationality ||
                     (ocrData.words && ocrData.words.find(w => w.key === '民族')?.value) ||
                     (ocrData.items && ocrData.items.find(i => i.key === '民族')?.value) ||
                     '',
        // 反面特有字段
        issueDate: ocrData.issueDate || 
                   ocrData.签发日期 || 
                   ocrData.IssueDate ||
                   (ocrData.words && ocrData.words.find(w => w.key === '签发日期')?.value) ||
                   (ocrData.items && ocrData.items.find(i => i.key === '签发日期')?.value) ||
                   '',
        expiryDate: ocrData.expiryDate || 
                    ocrData.有效期限 || 
                    ocrData.失效日期 || 
                    ocrData.ExpiryDate ||
                    (ocrData.words && ocrData.words.find(w => w.key === '有效期限')?.value) ||
                    (ocrData.items && ocrData.items.find(i => i.key === '有效期限')?.value) ||
                    '',
        issueAuthority: ocrData.issueAuthority || 
                        ocrData.签发机关 || 
                        ocrData.IssueAuthority ||
                        (ocrData.words && ocrData.words.find(w => w.key === '签发机关')?.value) ||
                        (ocrData.items && ocrData.items.find(i => i.key === '签发机关')?.value) ||
                        '',
      };
      
      // 清理提取的数据（移除空白字符）
      Object.keys(extractedData).forEach(key => {
        if (typeof extractedData[key] === 'string') {
          extractedData[key] = extractedData[key].trim();
        }
      });
      
      // 验证是否为身份证：检查身份证号格式和关键字段
      const isValidIdCard = validateIdCardData(extractedData, side);
      
      if (!isValidIdCard.isValid) {
        console.warn('⚠️ OCR识别结果不符合身份证特征:', isValidIdCard.reason);
        return {
          success: false,
          message: isValidIdCard.message || '上传的图片不是有效的身份证照片，请重新上传清晰的身份证正面或反面照片',
          requiresManualInput: false,
          isNotIdCard: true, // 标记为非身份证
          reason: isValidIdCard.reason
        };
      }
      
      // 检查是否至少提取到了姓名或身份证号
      if (extractedData.name || extractedData.idNumber) {
        console.log(`✅ OCR识别成功:`, extractedData);
        console.log(`📋 提取的姓名: "${extractedData.name}"`);
        console.log(`📋 提取的身份证号: "${extractedData.idNumber}"`);
        
        // 如果身份证号为空，尝试从原始数据中再次查找
        if (!extractedData.idNumber || extractedData.idNumber.trim() === '') {
          console.warn('⚠️ 身份证号提取失败，尝试从原始数据中查找...');
          console.log('🔍 原始OCR数据的所有键:', Object.keys(ocrData));
          console.log('🔍 原始OCR数据（前1000字符）:', JSON.stringify(ocrData, null, 2).substring(0, 1000));
        }
        
        return {
          success: true,
          data: extractedData,
          raw: result // 保存原始返回数据用于调试
        };
      } else {
        console.warn('⚠️ OCR识别返回数据但未提取到有效信息');
        console.warn('🔍 OCR原始数据（前1000字符）:', JSON.stringify(ocrData, null, 2).substring(0, 1000));
        return {
          success: false,
          message: 'OCR识别未提取到有效信息，请手动输入身份证信息',
          requiresManualInput: true
        };
      }
    } else {
      console.warn('⚠️ OCR识别返回格式异常或未识别到数据:', JSON.stringify(result, null, 2));
      return {
        success: false,
        message: 'OCR识别返回格式异常，请手动输入身份证信息',
        requiresManualInput: true
      };
    }
  } catch (error) {
    console.error('❌ OCR识别失败:', error);
    return {
      success: false,
      message: 'OCR识别失败，请手动输入身份证信息',
      error: error.message,
      requiresManualInput: true
    };
  }
}

/**
 * 身份证实名认证（支持图片真实验证）
 * 前置：需在 .env 配置 ALIYUN_IDCARD_APPCODE 与 ALIYUN_IDCARD_ENDPOINT
 * 注意：此接口不需要强制登录，但如果有token会记录用户ID
 */
router.post('/verify', optionalAuthenticate, async (req, res) => {
  try {
    let { name, idNumber, frontImageId, backImageId } = req.body || {};
    
    // 如果只提供了图片ID，尝试从OCR结果中获取姓名和身份证号
    if ((!name || !idNumber) && (frontImageId || backImageId)) {
      console.log('ℹ️ 未提供姓名和身份证号，尝试从OCR结果中获取...');
      
      // 优先使用正面图片进行OCR识别
      const imageId = frontImageId || backImageId;
      const image = uploadedImages.get(imageId);
      
      if (image) {
        try {
          const ocrResult = await recognizeIdCard(image.path, image.type);
          if (ocrResult && ocrResult.success && ocrResult.data) {
            name = name || ocrResult.data.name || '';
            idNumber = idNumber || ocrResult.data.idNumber || '';
            console.log(`✅ 从OCR结果获取: 姓名=${name}, 身份证号=${idNumber ? idNumber.substring(0, 6) + '****' : '未识别'}`);
          }
        } catch (ocrError) {
          console.warn('⚠️ OCR识别失败，无法自动获取姓名和身份证号:', ocrError.message);
        }
      }
    }
    
    if (!name || !idNumber) {
      return res.status(400).json({ success: false, message: 'name 与 idNumber 均为必填，或请提供有效的身份证图片' });
    }

    // 如果提供了图片ID，进行OCR识别和图片真实验证
    let ocrResult = null;
    let imageVerified = false;
    
    if (frontImageId && backImageId) {
      const frontImage = uploadedImages.get(frontImageId);
      const backImage = uploadedImages.get(backImageId);
      
      if (frontImage && backImage) {
        try {
          // 调用OCR识别身份证信息
          console.log('🔍 开始OCR识别...');
          const frontOcr = await recognizeIdCard(frontImage.path, 'front');
          const backOcr = await recognizeIdCard(backImage.path, 'back');
          
          if (frontOcr && frontOcr.success) {
            ocrResult = frontOcr;
            
            // 验证OCR识别的姓名和身份证号是否与用户输入一致
            const ocrName = frontOcr.data?.name || '';
            const ocrIdNumber = frontOcr.data?.idNumber || '';
            
            // 简单的字符串比对（实际应该更严格）
            const nameMatch = ocrName.includes(name.trim()) || name.trim().includes(ocrName);
            const idNumberMatch = ocrIdNumber === idNumber.trim().toUpperCase();
            
            if (nameMatch && idNumberMatch) {
              imageVerified = true;
              console.log('✅ OCR识别结果与用户输入一致');
            } else {
              console.log('⚠️ OCR识别结果与用户输入不一致');
              console.log(`OCR识别: 姓名=${ocrName}, 身份证号=${ocrIdNumber}`);
              console.log(`用户输入: 姓名=${name.trim()}, 身份证号=${idNumber.trim().toUpperCase()}`);
            }
          } else {
            console.warn('⚠️ OCR识别失败或未配置，跳过OCR验证，继续实名认证');
          }
        } catch (ocrError) {
          // OCR识别失败不影响实名认证流程
          console.warn('⚠️ OCR识别过程出错，跳过OCR验证:', ocrError.message);
          console.warn('⚠️ 将继续进行实名认证验证');
        }
      } else {
        console.warn('⚠️ 未找到上传的图片，跳过OCR识别');
      }
    } else {
      console.log('ℹ️ 未提供图片ID，跳过OCR识别，直接进行实名认证');
    }

    // 检查是否配置了阿里云实名认证API
    const endpoint = process.env.ALIYUN_IDCARD_ENDPOINT;
    const appcode = process.env.ALIYUN_IDCARD_APPCODE;
    
    // 如果没有配置阿里云API，使用本地验证（仅验证格式和OCR一致性）
    if (!endpoint || !appcode) {
      console.warn('⚠️ 未配置阿里云实名认证API，使用本地验证模式');
      
      // 本地验证：验证身份证号格式和OCR一致性
      const idCardRegex = /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/;
      if (!idCardRegex.test(idNumber)) {
        return res.status(400).json({
          success: false,
          message: '身份证号格式不正确',
          verified: false
        });
      }
      
      // 如果提供了图片且OCR验证通过，认为认证成功
      // 否则仅验证格式，不进行真实身份验证
      const localVerified = imageVerified || false;
      
      // 保存认证记录
      try {
        const verifyRecord = new IdCardVerify({
          userId: req.user && req.user.id ? req.user.id : undefined,
          name: name,
          idNumber: idNumber,
          status: localVerified ? 'verified' : 'pending', // pending表示未进行真实验证
          verifyResult: { mode: 'local', imageVerified },
          bizCode: localVerified ? '1' : '0',
          failReason: localVerified ? undefined : '未配置阿里云API，仅进行格式验证',
          frontImageId: frontImageId || undefined,
          backImageId: backImageId || undefined,
          ocrResult: ocrResult || undefined,
          imageVerified: imageVerified || false,
        });
        await verifyRecord.save();
        console.log(`✅ 本地验证记录已保存: ${localVerified ? '通过（OCR验证）' : '待验证（仅格式验证）'}`);
      } catch (dbError) {
        console.error('❌ 保存认证记录失败:', dbError.message);
      }
      
      if (localVerified) {
        return res.json({
          success: true,
          message: '身份证格式验证通过（OCR验证通过，但未进行真实身份验证）',
          verified: true,
          mode: 'local',
          imageVerified: true,
          ocrResult: ocrResult || undefined,
          hint: '当前为本地验证模式，如需真实身份验证，请配置阿里云实名认证API'
        });
      } else {
        return res.json({
          success: true,
          message: '身份证格式验证通过（未进行真实身份验证）',
          verified: false,
          mode: 'local',
          imageVerified: false,
          hint: '当前为本地验证模式，仅验证格式。如需真实身份验证，请配置阿里云实名认证API或上传清晰的身份证图片进行OCR验证'
        });
      }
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
    console.log(`📤 使用AppCode: ${appcode.substring(0, 8)}...`);

    // 检查接口地址格式
    if (!endpoint.includes('http://') && !endpoint.includes('https://')) {
      console.error('❌ 接口地址格式错误，缺少协议（http://或https://）');
      return res.status(500).json({
        success: false,
        message: '接口地址配置错误，请检查 .env 文件中的 ALIYUN_IDCARD_ENDPOINT',
        error: '接口地址格式不正确，需要包含 http:// 或 https://',
      });
    }
    
    // 检查接口地址是否看起来完整（常见问题：地址被截断）
    if (endpoint.endsWith('/verif') && !endpoint.endsWith('/verify')) {
      console.warn('⚠️ 接口地址可能不完整，检测到 /verif，应该是 /verify');
      console.warn('⚠️ 建议检查 .env 文件中的接口地址是否完整');
    }
    
    // 检测可能使用了已用完的服务（sfzybx是杭州优必信，用量已用完）
    if (endpoint.includes('sfzybx.market.alicloudapi.com')) {
      console.warn('⚠️ 检测到使用了 sfzybx 域名（杭州优必信服务）');
      console.warn('⚠️ 该服务的用量可能已用完（0/30/30），建议切换到其他服务');
      console.warn('⚠️ 推荐使用杭州快证签的服务（有剩余用量49/50）');
    }

    // 先尝试 form-urlencoded 格式（阿里云常见格式）
    let resp;
    let lastError = null;
    
    // 尝试多种参数名组合
    const paramCombinations = [
      { nameField: 'name', idField: 'idNumber' },
      { nameField: 'name', idField: 'idcard' },
      { nameField: 'name', idField: 'idCard' },
    ];
    
    // 如果配置了自定义字段名，优先使用
    if (nameField !== 'name' || idField !== 'idNumber') {
      paramCombinations.unshift({ nameField, idField });
    }
    
    for (let i = 0; i < paramCombinations.length; i++) {
      const params = paramCombinations[i];
      const form = new URLSearchParams();
      form.append(params.nameField, name);
      form.append(params.idField, idNumber);
      
      try {
        console.log(`📤 尝试参数组合 ${i + 1}/${paramCombinations.length}: ${params.nameField}=${name}, ${params.idField}=${idNumber.substring(0, 6)}****`);
        console.log(`📤 发送请求到: ${endpoint}`);
        
        resp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `APPCODE ${appcode}`,
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          },
          body: form,
        });
        
        console.log('📥 收到响应，状态码:', resp.status);
        console.log('📥 响应头Content-Type:', resp.headers.get('content-type'));
        
        // 如果成功（200），跳出循环
        if (resp.status === 200) {
          console.log(`✅ 参数组合 ${i + 1} 成功`);
          break;
        }
        
        // 如果是403，尝试下一个参数组合
        if (resp.status === 403 && i < paramCombinations.length - 1) {
          console.warn(`⚠️ 参数组合 ${i + 1} 返回403，尝试下一个组合...`);
          lastError = { status: 403, params };
          continue;
        }
        
        // 其他错误，跳出循环
        break;
      } catch (fetchError) {
        console.error(`❌ 参数组合 ${i + 1} 请求失败:`, fetchError.message);
        lastError = { error: fetchError.message, params };
        
        // 如果是最后一个组合，返回错误
        if (i === paramCombinations.length - 1) {
          return res.status(500).json({
            success: false,
            message: '无法连接到阿里云接口',
            error: fetchError.message,
          });
        }
        // 否则继续尝试下一个
        continue;
      }
    }
    
    // 如果所有参数组合都失败，使用最后一次的错误信息
    if (!resp || resp.status !== 200) {
      if (lastError && lastError.status === 403) {
        let errorText = '';
        try {
          errorText = await resp.text();
        } catch (e) {
          errorText = '无法读取响应内容';
        }
        console.error('❌ 所有参数组合都返回403');
        console.error('📋 当前使用的接口地址:', endpoint);
        
        // 提供更详细的错误提示
        let detailedHint = '请检查：1. AppCode是否正确 2. 服务是否过期 3. 接口地址是否完整';
        
        // 如果使用了sfzybx域名，提示可能的原因
        if (endpoint.includes('sfzybx.market.alicloudapi.com')) {
          detailedHint += '\n\n⚠️ 特别提示：检测到使用了 sfzybx 域名（杭州优必信服务）';
          detailedHint += '\n该服务的用量可能已用完（0/30/30），导致403错误';
          detailedHint += '\n建议：切换到杭州快证签的服务（有剩余用量49/50）';
          detailedHint += '\n操作：在云市场"我的服务"中找到"身份实名认证"（杭州快证签），点击"接口"获取正确的接口地址';
        }
        
        return res.status(500).json({
          success: false,
          message: '认证失败（403），请检查AppCode和接口地址',
          error: 'HTTP 403 Forbidden',
          hint: detailedHint,
          httpStatus: 403,
          endpoint: endpoint,
          triedParams: paramCombinations,
        });
      }
    }

    // 先处理HTTP错误状态码（在读取响应体之前，避免403时读取失败）
    if (resp.status === 403) {
      let errorText = '';
      try {
        errorText = await resp.text();
      } catch (e) {
        errorText = '无法读取响应内容';
      }
      console.error('❌ 403 Forbidden - 认证失败');
      console.error('响应内容:', errorText);
      console.error('📋 当前使用的接口地址:', endpoint);
      
      // 提供更详细的错误提示
      let detailedHint = '请检查：1. .env 文件中的 ALIYUN_IDCARD_APPCODE 是否正确 2. 云市场服务是否已过期 3. 接口地址是否完整';
      
      // 如果使用了sfzybx域名，提示可能的原因
      if (endpoint.includes('sfzybx.market.alicloudapi.com')) {
        detailedHint += '\n\n⚠️ 特别提示：检测到使用了 sfzybx 域名（杭州优必信服务）';
        detailedHint += '\n该服务的用量可能已用完（0/30/30），导致403错误';
        detailedHint += '\n建议：切换到杭州快证签的服务（有剩余用量49/50）';
        detailedHint += '\n操作：在云市场"我的服务"中找到"身份实名认证"（杭州快证签），点击"接口"获取正确的接口地址';
      }
      
      // 如果接口地址不完整
      if (endpoint.endsWith('/verif') && !endpoint.endsWith('/verify')) {
        detailedHint += '\n\n⚠️ 接口地址可能不完整：检测到 /verif，应该是 /verify';
      }
      
      return res.status(500).json({
        success: false,
        message: '认证失败（403），请检查AppCode是否正确或是否已过期',
        error: 'HTTP 403 Forbidden',
        hint: detailedHint,
        httpStatus: 403,
        endpoint: endpoint,
        rawResponse: errorText.substring(0, 500),
      });
    }
    
    if (resp.status === 401) {
      let errorText = '';
      try {
        errorText = await resp.text();
      } catch (e) {
        errorText = '无法读取响应内容';
      }
      console.error('❌ 401 Unauthorized - 未授权');
      console.error('响应内容:', errorText);
      return res.status(500).json({
        success: false,
        message: '未授权（401），请检查AppCode是否正确',
        error: 'HTTP 401 Unauthorized',
        hint: '请检查 .env 文件中的 ALIYUN_IDCARD_APPCODE 是否正确',
        httpStatus: 401,
        rawResponse: errorText.substring(0, 500),
      });
    }

    const raw = await resp.text();
    console.log('📥 HTTP状态码:', resp.status);
    console.log('📥 响应头Content-Type:', resp.headers.get('content-type'));
    console.log('📥 响应体长度:', raw.length);
    console.log('📥 阿里云原始响应（完整内容）:', raw);
    
    // 检查响应是否为空
    if (!raw || raw.trim().length === 0) {
      console.error('❌ 响应体为空');
      return res.status(500).json({
        success: false,
        message: '阿里云接口返回空响应，请检查接口地址和参数',
        error: '响应体为空',
        httpStatus: resp.status,
        contentType: resp.headers.get('content-type'),
        hint: '可能原因：1. 接口地址不正确 2. AppCode无效 3. 请求参数格式错误',
      });
    }
    
    let data;
    try {
      // 尝试解析JSON
      data = JSON.parse(raw);
      console.log('✅ JSON解析成功:', JSON.stringify(data, null, 2));
    } catch (err) {
      // 返回非 JSON 时，尝试提取有用信息
      console.error('❌ JSON解析失败，原始内容（完整）:', raw);
      console.error('❌ JSON解析错误:', err.message);
      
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
      // 尝试从原始响应中提取错误信息
      let errorMessage = '阿里云接口返回格式异常，请检查接口配置和参数';
      
      // 尝试提取可能的错误信息
      if (raw.includes('错误') || raw.includes('error') || raw.includes('Error')) {
        const errorMatch = raw.match(/(错误|error|Error)[：:]\s*([^\n<]+)/i);
        if (errorMatch && errorMatch[2]) {
          errorMessage = errorMatch[2].trim();
        }
      }
      
      // 如果响应是纯文本且较短，直接使用
      if (raw.trim().length < 200 && !raw.includes('<') && !raw.includes('{')) {
        errorMessage = raw.trim();
      }
      
      return res.status(500).json({
        success: false,
        message: errorMessage,
        error: '无法解析响应为JSON',
        httpStatus: resp.status,
        contentType: resp.headers.get('content-type'),
        rawResponse: raw.substring(0, 1000), // 增加返回的原始内容长度
        hint: '请查看后端日志中的完整响应内容，检查接口地址和AppCode是否正确',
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
    
    // 检查 desc 字段（某些接口返回 desc: "一致" 表示成功）
    const desc = data.desc || (data.data && data.data.desc);
    const descStr = desc ? String(desc).trim() : '';
    
    // 判断认证是否通过
    // 阿里云身份证认证：BizCode === 1 表示校验一致（认证成功）
    // 但有些接口可能返回 0 表示成功，需要结合消息和desc字段判断
    let isVerified = bizCode === 1 || bizCode === '1' || bizCode === 'success' || bizCode === true;
    
    // 如果业务码不是1，但消息或desc表明成功，则认为成功
    if (!isVerified) {
      // 检查消息是否包含成功关键词
      const successKeywords = ['成功', '通过', 'success', '核验一致', '一致', '匹配'];
      const msgSuccess = msg && successKeywords.some(keyword => msg.includes(keyword));
      const descSuccess = descStr && successKeywords.some(keyword => descStr.includes(keyword));
      
      if (msgSuccess || descSuccess) {
        console.log(`✅ 根据消息或desc字段判断为成功: msg="${msg}", desc="${descStr}"`);
        isVerified = true;
        // 如果业务码是0但实际成功，更新业务码为1以便后续处理
        if (bizCode === 0 || bizCode === '0') {
          console.log('ℹ️ 业务码为0但实际成功，视为业务码1');
          bizCode = 1;
        }
      }
    }
    
    // 提取消息（以业务码为准，message字段仅作参考）
    let failMessage = '身份证实名认证失败';
    let successMessage = '身份证实名认证通过';
    
    // 优先根据业务码判断，而不是message字段
    if (isVerified) {
      // 认证成功
      if (descStr && (descStr.includes('一致') || descStr.includes('匹配'))) {
        successMessage = descStr;
      } else if (msg && msg !== '成功' && msg !== '通过' && msg !== 'success') {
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
      } else if (descStr && (descStr.includes('不一致') || descStr.includes('不匹配'))) {
        failMessage = descStr;
      } else if (msg) {
        failMessage = msg;
      } else {
        // 没有明确的错误消息，根据业务码生成
        failMessage = `身份证实名认证失败（业务码: ${bizCode || '未知'}）`;
      }
    }

    // 综合判断：最终以阿里云实名认证结果为准
    // OCR验证仅作为辅助验证，失败不影响最终结果
    // 如果提供了图片且OCR验证通过，可以增强信任度，但不作为必要条件
    const finalVerified = isVerified; // 只要阿里云实名认证成功，就认为认证通过
    
    // 记录OCR验证状态（用于日志和返回信息）
    if (frontImageId) {
      if (imageVerified) {
        console.log('✅ OCR验证通过，增强认证可信度');
      } else {
        console.log('⚠️ OCR验证未通过，但不影响最终认证结果（以阿里云实名认证为准）');
      }
    }

    // 保存认证记录到数据库（支持未登录用户）
    try {
      const verifyRecord = new IdCardVerify({
        userId: req.user && req.user.id ? req.user.id : undefined, // 未登录用户为undefined
        name: name,
        idNumber: idNumber,
        status: finalVerified ? 'verified' : 'failed',
        verifyResult: data,
        bizCode: bizCode ? String(bizCode) : undefined,
        failReason: finalVerified ? undefined : failMessage,
        frontImageId: frontImageId || undefined,
        backImageId: backImageId || undefined,
        ocrResult: ocrResult || undefined,
        imageVerified: imageVerified || false,
      });
      await verifyRecord.save();
      if (req.user && req.user.id) {
        console.log(`✅ 认证记录已保存（用户ID: ${req.user.id}）: ${finalVerified ? '通过' : '失败'}`);
      } else {
        console.log(`✅ 认证记录已保存（未登录用户）: ${finalVerified ? '通过' : '失败'}`);
      }
    } catch (dbError) {
      console.error('❌ 保存认证记录失败:', dbError.message);
      // 数据库错误不影响接口返回
    }
    
    // 认证成功后，清理上传的图片文件
    if (finalVerified) {
      // 删除正面图片
      if (frontImageId) {
        const frontImage = uploadedImages.get(frontImageId);
        if (frontImage && fs.existsSync(frontImage.path)) {
          try {
            fs.unlinkSync(frontImage.path);
            console.log(`🗑️ 已删除正面图片: ${frontImage.path}`);
          } catch (deleteError) {
            console.warn(`⚠️ 删除正面图片失败: ${deleteError.message}`);
          }
        }
        uploadedImages.delete(frontImageId);
      }
      // 删除反面图片
      if (backImageId) {
        const backImage = uploadedImages.get(backImageId);
        if (backImage && fs.existsSync(backImage.path)) {
          try {
            fs.unlinkSync(backImage.path);
            console.log(`🗑️ 已删除反面图片: ${backImage.path}`);
          } catch (deleteError) {
            console.warn(`⚠️ 删除反面图片失败: ${deleteError.message}`);
          }
        }
        uploadedImages.delete(backImageId);
      }
    } else {
      // 认证失败时，只从内存中删除引用，保留文件（可选：用于调试）
      if (frontImageId) {
        uploadedImages.delete(frontImageId);
      }
      if (backImageId) {
        uploadedImages.delete(backImageId);
      }
    }
    
    if (finalVerified) {
      // 认证成功
      let responseMessage = successMessage;
      // 如果提供了图片，在消息中说明OCR验证状态
      if (frontImageId) {
        if (imageVerified) {
          responseMessage = `${successMessage}（OCR验证通过）`;
        } else {
          responseMessage = `${successMessage}（OCR验证未通过，但实名认证已通过）`;
        }
      }
      
      return res.json({
        success: true,
        message: responseMessage,
        verified: true,
        data,
        ocrResult: ocrResult || undefined,
        imageVerified: imageVerified || false,
      });
    } else {
      // 认证失败
      return res.status(200).json({
        success: false,
        message: failMessage,
        verified: false,
        bizCode: bizCode,
        data,
        ocrResult: ocrResult || undefined,
        imageVerified: imageVerified || false,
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

