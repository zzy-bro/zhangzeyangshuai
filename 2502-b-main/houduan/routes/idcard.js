const express = require('express');
const fetch = require('node-fetch');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const FormData = require('form-data');
const { optionalAuthenticate } = require('../middleware/auth');
const IdCardVerify = require('../models/IdCardVerify');
const User = require('../models/User');

const router = express.Router();

/**
 * 压缩图片并转换为base64
 * @param {Buffer} imageBuffer - 图片Buffer
 * @param {Number} maxSizeKB - 最大大小（KB），默认200KB
 * @returns {Promise<{base64: string, sizeKB: number}>}
 */
async function compressAndEncodeImage(imageBuffer, maxSizeKB = 200) {
  try {
    let currentBuffer = imageBuffer;
    let currentSizeKB = currentBuffer.length / 1024;
    let quality = 85; // 初始质量
    
    console.log(`📸 原始图片大小: ${currentSizeKB.toFixed(2)}KB`);
    
    // 如果图片已经小于目标大小，直接返回
    if (currentSizeKB <= maxSizeKB) {
      const base64 = currentBuffer.toString('base64');
      console.log(`✅ 图片无需压缩，base64长度: ${base64.length}字符`);
      return { base64, sizeKB: currentSizeKB };
    }
    
    // 使用sharp压缩图片
    let compressedBuffer = await sharp(currentBuffer)
      .jpeg({ quality: quality, mozjpeg: true })
      .resize(1920, 1920, { 
        fit: 'inside', 
        withoutEnlargement: true 
      })
      .toBuffer();
    
    let compressedSizeKB = compressedBuffer.length / 1024;
    console.log(`📸 压缩后大小: ${compressedSizeKB.toFixed(2)}KB (质量: ${quality})`);
    
    // 如果还是太大，继续降低质量
    while (compressedSizeKB > maxSizeKB && quality > 30) {
      quality -= 10;
      compressedBuffer = await sharp(currentBuffer)
        .jpeg({ quality: quality, mozjpeg: true })
        .resize(1920, 1920, { 
          fit: 'inside', 
          withoutEnlargement: true 
        })
        .toBuffer();
      compressedSizeKB = compressedBuffer.length / 1024;
      console.log(`📸 继续压缩: ${compressedSizeKB.toFixed(2)}KB (质量: ${quality})`);
    }
    
    const base64 = compressedBuffer.toString('base64');
    console.log(`✅ 图片压缩完成，最终大小: ${compressedSizeKB.toFixed(2)}KB，base64长度: ${base64.length}字符`);
    
    return { base64, sizeKB: compressedSizeKB };
  } catch (error) {
    console.error('❌ 图片压缩失败，使用原始图片:', error.message);
    // 如果压缩失败，使用原始图片
    const base64 = imageBuffer.toString('base64');
    return { base64, sizeKB: imageBuffer.length / 1024 };
  }
}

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
    
    // 输出详细的OCR结果用于调试
    console.log('📋 OCR识别结果详情:');
    console.log('  - 姓名:', name);
    console.log('  - 身份证号:', idNumber);
    console.log('  - 完整ocrData:', JSON.stringify(ocrData, null, 2));
    console.log('  - 原始frontOcr:', JSON.stringify(frontOcr, null, 2));
    
    // 严格验证：如果姓名和身份证号都为空，说明不是身份证
    if (!name && !idNumber) {
      console.warn('⚠️ OCR识别结果为空，可能不是身份证');
      console.warn('📋 原始OCR返回（完整）:', JSON.stringify(frontOcr, null, 2));
      // 即使识别为空，也返回图片ID，允许用户手动输入
      return res.json({
        success: true,
        message: 'OCR识别未提取到信息，请手动输入身份证信息',
        requiresManualInput: true,
        data: {
          name: '',
          idNumber: '',
          address: ocrData.address || '',
          birth: ocrData.birth || '',
          gender: ocrData.gender || '',
          nationality: ocrData.nationality || ''
        },
        frontImageId: frontImageId,
        backImageId: backImageId,
        partial: true,
        rawOcrResult: frontOcr // 返回原始结果用于调试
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
 * 使用阿里云市场OCR识别身份证
 */
async function recognizeIdCardWithAliyunMarket(imagePath, side, config) {
  try {
    // 读取图片文件并转换为base64
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    
    console.log(`📸 开始使用阿里云市场OCR识别身份证${side === 'front' ? '正面' : '反面'}`);
    console.log(`📤 接口地址: ${config.endpoint}`);
    console.log(`🔐 使用AppCode认证: ${config.appCode.substring(0, 8)}...`);
    
    // 阿里云市场OCR请求参数
    // 根据API文档：https://cardnumber.market.alicloudapi.com/rest/160601/ocr/ocr_idcard.json
    // 注意：根据实际API文档，可能需要添加side参数
    const requestBody = {
      image: base64Image,
      side: side === 'front' ? 'face' : 'back'  // face表示正面，back表示反面
    };
    
    // 如果API不支持side参数，尝试不传side
    // 有些API可能只需要image参数
    
    // 构建请求头
    const headers = {
      'Content-Type': 'application/json; charset=UTF-8',
      'Authorization': `APPCODE ${config.appCode}`
    };
    
    console.log('📤 发送OCR识别请求...');
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ 阿里云OCR调用失败: HTTP ${response.status}`);
      console.error(`错误信息: ${errorText}`);
      return {
        success: false,
        message: `OCR接口调用失败（HTTP ${response.status}），请手动输入身份证信息`,
        requiresManualInput: true,
        error: errorText
      };
    }
    
    // 解析响应
    let result;
    try {
      const responseText = await response.text();
      console.log(`📥 阿里云OCR原始响应长度: ${responseText.length} 字符`);
      console.log(`📥 阿里云OCR原始响应（前1000字符）:`, responseText.substring(0, 1000));
      
      result = JSON.parse(responseText);
    } catch (parseError) {
      console.error('❌ JSON解析失败:', parseError);
      return {
        success: false,
        message: 'OCR响应解析失败，请手动输入身份证信息',
        requiresManualInput: true,
        error: parseError.message
      };
    }
    
    console.log(`📥 阿里云OCR识别结果（完整）:`, JSON.stringify(result, null, 2));
    
    // 解析阿里云OCR返回结果
    let ocrData = null;
    
    // 检查成功标识
    const isSuccess = result.code === 200 || 
                     result.status === 200 ||
                     result.status === '1' ||
                     result.success === true ||
                     !result.error;
    
    if (isSuccess) {
      // 如果result本身包含身份证字段（如name, sex等），直接使用result
      if (result.name || result.sex || result.address || result.birth || result.idNumber) {
        console.log('📋 检测到result本身包含身份证字段，直接使用result');
        ocrData = result;
      } else {
        ocrData = result.data || result.result || result.content || result.body || result;
      }
      console.log(`📋 提取的ocrData类型:`, typeof ocrData);
      console.log(`📋 提取的ocrData键:`, Object.keys(ocrData || {}));
      console.log(`📋 ocrData内容（完整）:`, JSON.stringify(ocrData, null, 2));
    } else {
      console.warn('⚠️ 阿里云OCR返回状态异常:', result.message || result.msg || result.error || result);
      ocrData = result.data || result.result || result.content || result.body || result;
      
      if (!ocrData || (typeof ocrData === 'object' && Object.keys(ocrData).length === 0)) {
        return {
          success: false,
          message: result.message || result.msg || result.error || 'OCR识别未返回有效数据，请检查API配置或手动输入',
          requiresManualInput: true,
          rawResponse: result
        };
      }
    }
    
    // 提取识别结果（根据阿里云市场OCR实际返回格式调整）
    // 先输出所有字段名用于调试
    console.log('🔍 OCR返回的所有字段名:', Object.keys(ocrData || {}));
    console.log('🔍 OCR返回的完整数据:', JSON.stringify(ocrData, null, 2));
    
    // 尝试从所有文本中提取身份证号（使用正则表达式）
    const extractIdNumberFromText = (data) => {
      // 方法1: 从JSON字符串中提取
      const allText = JSON.stringify(data);
      // 匹配18位身份证号：1-9开头，17位数字，最后一位是数字或X
      const idCardRegex = /[1-9]\d{16}[\dXx]/g;
      let matches = allText.match(idCardRegex);
      if (matches && matches.length > 0) {
        // 过滤掉明显不是身份证号的数字（如日期）
        matches = matches.filter(m => {
          // 排除日期格式（如20041004）
          if (m.startsWith('200') || m.startsWith('19')) {
            return false;
          }
          return true;
        });
        if (matches.length > 0) {
          return matches[0].toUpperCase();
        }
      }
      
      // 方法2: 遍历所有字段值，查找身份证号
      const searchInObject = (obj) => {
        for (const key in obj) {
          if (obj.hasOwnProperty(key)) {
            const value = obj[key];
            if (typeof value === 'string' && value.length >= 18) {
              const match = value.match(/[1-9]\d{16}[\dXx]/);
              if (match) {
                const idNum = match[0].toUpperCase();
                // 验证是否是身份证号（排除日期）
                if (!idNum.startsWith('200') && !idNum.startsWith('19')) {
                  return idNum;
                }
              }
            } else if (typeof value === 'object' && value !== null) {
              const found = searchInObject(value);
              if (found) return found;
            }
          }
        }
        return '';
      };
      
      return searchInObject(data);
    };
    
    const extractedData = {
      name: ocrData.name || 
            ocrData.姓名 || 
            ocrData.realName || 
            ocrData.real_name ||
            ocrData.Name ||
            '',
      idNumber: (() => {
        // 优先尝试从所有文本中提取（因为阿里云OCR可能不直接返回idNumber字段）
        console.log('🔍 首先尝试从OCR文本中提取身份证号...');
        let idNum = extractIdNumberFromText(ocrData);
        if (idNum) {
          console.log(`✅ 从OCR文本中提取到身份证号: ${idNum}`);
          return idNum;
        }
        
        // 如果文本提取失败，尝试多种可能的字段名
        console.log('🔍 文本提取失败，尝试从字段中提取...');
        idNum = ocrData.idNumber || 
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
                ocrData.id ||
                ocrData.ID ||
                ocrData.idcard ||
                ocrData.idCard ||
                ocrData.IDCard ||
                '';
        
        if (idNum && idNum.trim() !== '') {
          console.log(`✅ 从字段中提取到身份证号: ${idNum}`);
          return idNum;
        }
        
        // 最后尝试从原始result中提取
        console.log('🔍 字段提取失败，尝试从原始result中提取...');
        if (result && typeof result === 'object') {
          idNum = extractIdNumberFromText(result);
          if (idNum) {
            console.log(`✅ 从原始result中提取到身份证号: ${idNum}`);
            return idNum;
          }
        }
        
        console.warn('⚠️ 未能提取到身份证号');
        return '';
      })(),
      address: ocrData.address || 
               ocrData.地址 || 
               ocrData.domicile || 
               ocrData.Address ||
               ocrData.addr ||
               '',
      birth: ocrData.birth || 
             ocrData.出生 || 
             ocrData.birthday || 
             ocrData.birthDate || 
             ocrData.出生日期 ||
             ocrData.Birth ||
             '',
      gender: ocrData.gender || 
              ocrData.性别 || 
              ocrData.sex || 
              ocrData.Gender ||
              ocrData.Sex ||
              '',
      nationality: ocrData.nationality || 
                   ocrData.民族 || 
                   ocrData.ethnicity ||
                   ocrData.Nationality ||
                   ocrData.nation ||
                   '',
      issueDate: ocrData.issueDate || 
                 ocrData.签发日期 || 
                 ocrData.IssueDate ||
                 ocrData.issue_date ||
                 '',
      expiryDate: ocrData.expiryDate || 
                  ocrData.有效期限 || 
                  ocrData.失效日期 || 
                  ocrData.ExpiryDate ||
                  ocrData.expiry_date ||
                  '',
      issueAuthority: ocrData.issueAuthority || 
                      ocrData.签发机关 || 
                      ocrData.IssueAuthority ||
                      ocrData.issue_authority ||
                      ''
    };
    
    // 清理数据
    Object.keys(extractedData).forEach(key => {
      if (typeof extractedData[key] === 'string') {
        extractedData[key] = extractedData[key].trim();
      }
    });
    
    console.log(`📋 提取后的数据:`, extractedData);
    
    // 验证结果
    if (side === 'front') {
      if (!extractedData.name || !extractedData.idNumber) {
        console.warn('⚠️ 阿里云OCR识别结果不完整');
        return {
          success: true,
          message: 'OCR识别未提取到信息，请手动输入身份证信息',
          requiresManualInput: true,
          data: extractedData,
          partial: true,
          raw: result
        };
      }
    }
    
    console.log(`✅ 阿里云OCR识别成功:`, extractedData);
    return {
      success: true,
      data: extractedData,
      raw: result
    };
  } catch (error) {
    console.error('❌ 阿里云OCR识别失败:', error);
    return {
      success: false,
      message: 'OCR识别失败，请手动输入身份证信息',
      error: error.message,
      requiresManualInput: true
    };
  }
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
    
    // 构建请求头
    const headers = {};
    
    // 如果有AppCode，使用AppCode认证（优先）
    if (config.appCode) {
      headers['Authorization'] = `APPCODE ${config.appCode}`;
      console.log('🔐 使用AppCode认证:', config.appCode.substring(0, 8) + '...');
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
    
    // 尝试多种请求格式
    let response;
    let lastError = null;
    
    // 方式1: JSON格式
    try {
      const requestBody = {
        image: base64Image,
        side: side === 'front' ? 'front' : 'back'
      };
      
      headers['Content-Type'] = 'application/json';
      
      console.log('📤 尝试JSON格式请求...');
      response = await fetch(config.endpoint, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(requestBody)
      });
      
      if (response.ok) {
        console.log('✅ JSON格式请求成功');
      } else {
        lastError = { status: response.status, format: 'JSON' };
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (jsonError) {
      console.log('⚠️ JSON格式请求失败，尝试form-urlencoded格式...');
      
      // 方式2: form-urlencoded格式
      try {
        const form = new URLSearchParams();
        form.append('image', base64Image);
        form.append('side', side === 'front' ? 'front' : 'back');
        
        headers['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8';
        
        console.log('📤 尝试form-urlencoded格式请求...');
        response = await fetch(config.endpoint, {
          method: 'POST',
          headers: headers,
          body: form
        });
        
        if (!response.ok) {
          lastError = { status: response.status, format: 'form-urlencoded' };
          throw new Error(`HTTP ${response.status}`);
        }
        console.log('✅ form-urlencoded格式请求成功');
      } catch (formError) {
        console.error('❌ form-urlencoded格式请求也失败:', formError.message);
        
        if (lastError) {
          const errorText = await response.text().catch(() => '无法读取错误信息');
          console.error('❌ 两种请求格式都失败');
          console.error('   JSON格式: HTTP', lastError.status);
          console.error('   form格式: HTTP', response.status);
          console.error('   错误信息:', errorText);
          
          return {
            success: false,
            message: `OCR接口调用失败（HTTP ${response.status}），请检查API配置和接口地址`,
            requiresManualInput: true,
            error: `两种请求格式都失败 (JSON: ${lastError.status}, form: ${response.status})`,
            rawError: errorText
          };
        }
        throw formError;
      }
    }
    
    // 检查响应状态
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ 数脉API调用失败: HTTP ${response.status}`);
      console.error(`错误信息: ${errorText}`);
      // 即使失败，也允许手动输入
      return {
        success: false,
        message: `OCR接口调用失败（HTTP ${response.status}），请手动输入身份证信息`,
        requiresManualInput: true,
        isNotIdCard: false, // 不标记为非身份证，可能是API配置问题
        error: errorText
      };
    }
    
    // 尝试解析响应
    let result;
    try {
      const responseText = await response.text();
      console.log(`📥 数脉API原始响应长度: ${responseText.length} 字符`);
      console.log(`📥 数脉API原始响应（前1000字符）:`, responseText.substring(0, 1000));
      
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error('❌ JSON解析失败，尝试其他格式...');
        // 如果不是JSON，返回错误但允许手动输入
        return {
          success: false,
          message: 'OCR接口返回格式异常，请手动输入身份证信息',
          requiresManualInput: true,
          rawResponse: responseText
        };
      }
    } catch (readError) {
      console.error('❌ 读取响应失败:', readError);
      return {
        success: false,
        message: 'OCR接口响应读取失败，请手动输入身份证信息',
        requiresManualInput: true,
        error: readError.message
      };
    }
    console.log(`📥 数脉API识别结果（完整）:`, JSON.stringify(result, null, 2));
    console.log(`📥 数脉API识别结果类型:`, typeof result);
    console.log(`📥 数脉API识别结果键:`, Object.keys(result || {}));
    
    // 解析数脉API返回结果（根据实际返回格式调整）
    let ocrData = null;
    
    // 检查成功标识（支持多种格式）
    const isSuccess = result.code === 200 || 
                     result.status === 200 ||
                     result.status === '1' ||
                     result.success === true ||
                     result.success === 'true' ||
                     (result.data && (result.data.code === 200 || result.data.status === '1')) ||
                     (result.result && (result.result.code === 200 || result.result.status === '1'));
    
    if (isSuccess) {
      // 尝试多种可能的数据路径
      ocrData = result.data || result.result || result.content || result.body || result;
      console.log(`📋 提取的ocrData类型:`, typeof ocrData);
      console.log(`📋 提取的ocrData键:`, Object.keys(ocrData || {}));
      console.log(`📋 ocrData内容（前2000字符）:`, JSON.stringify(ocrData, null, 2).substring(0, 2000));
    } else {
      // API返回失败，但先尝试提取数据（有些API即使失败也可能返回部分数据）
      console.warn('⚠️ 数脉API返回状态异常:', result.message || result.msg || result);
      
      // 仍然尝试提取数据
      ocrData = result.data || result.result || result.content || result.body || result;
      
      // 如果确实没有数据，才返回失败
      if (!ocrData || (typeof ocrData === 'object' && Object.keys(ocrData).length === 0)) {
        return {
          success: false,
          message: result.message || result.msg || '上传的图片不是有效的身份证照片，请重新上传',
          requiresManualInput: false,
          isNotIdCard: true,
          rawResponse: result
        };
      }
    }
    
    // 如果ocrData是字符串，尝试解析
    if (typeof ocrData === 'string') {
      try {
        ocrData = JSON.parse(ocrData);
        console.log('📋 解析字符串格式的ocrData成功');
      } catch (e) {
        console.warn('⚠️ ocrData是字符串但无法解析为JSON:', ocrData.substring(0, 200));
      }
    }
    
    // 提取识别结果（根据数脉API实际返回格式调整字段名）
    // 支持更多可能的字段名组合
    const extractedData = {
      name: ocrData.name || 
            ocrData.姓名 || 
            ocrData.realName || 
            ocrData.real_name ||
            ocrData.name_result ||
            ocrData.Name ||
            ocrData.真实姓名 ||
            (ocrData.words && Array.isArray(ocrData.words) && ocrData.words.find(w => (w.key === '姓名' || w.label === '姓名'))?.value) ||
            (ocrData.items && Array.isArray(ocrData.items) && ocrData.items.find(i => (i.key === '姓名' || i.label === '姓名'))?.value) ||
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
                    (ocrData.words && Array.isArray(ocrData.words) && ocrData.words.find(w => (w.key === '公民身份号码' || w.key === '身份证号' || w.key === '号码' || w.label === '公民身份号码'))?.value) ||
                    (ocrData.items && Array.isArray(ocrData.items) && ocrData.items.find(i => (i.key === '公民身份号码' || i.key === '身份证号' || i.key === '号码' || i.label === '公民身份号码'))?.value) ||
                    '';
        
        // 如果直接字段提取失败，尝试从OCR识别的文本中提取身份证号
        if (!idNum || idNum.trim() === '') {
          console.log('🔍 尝试从OCR文本中提取身份证号...');
          // 尝试从OCR识别的所有文本中查找18位身份证号
          const textFields = [
            ocrData.text,
            ocrData.content,
            ocrData.result,
            ocrData.data,
            ocrData.ocrText,
            ocrData.recognizedText,
            // 如果是数组格式
            Array.isArray(ocrData.words) ? ocrData.words.map(w => w.value || w.text || w.label || w).join(' ') : '',
            Array.isArray(ocrData.items) ? ocrData.items.map(i => i.value || i.text || i.label || i).join(' ') : '',
            Array.isArray(ocrData.lines) ? ocrData.lines.map(l => l.text || l.value || l.label || l).join(' ') : '',
            // 如果是对象，尝试提取所有字符串值
            typeof ocrData === 'object' ? Object.values(ocrData).filter(v => typeof v === 'string').join(' ') : ''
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
               ocrData.domicile || 
               ocrData.address_result ||
               ocrData.Address ||
               (ocrData.words && Array.isArray(ocrData.words) && ocrData.words.find(w => (w.key === '住址' || w.label === '住址'))?.value) ||
               (ocrData.items && Array.isArray(ocrData.items) && ocrData.items.find(i => (i.key === '住址' || i.label === '住址'))?.value) ||
               '',
      birth: ocrData.birth || 
             ocrData.出生 || 
             ocrData.birthday || 
             ocrData.birthDate || 
             ocrData.birth_result ||
             ocrData.Birth ||
             ocrData.出生日期 ||
             (ocrData.words && Array.isArray(ocrData.words) && ocrData.words.find(w => (w.key === '出生' || w.key === '出生日期' || w.label === '出生'))?.value) ||
             (ocrData.items && Array.isArray(ocrData.items) && ocrData.items.find(i => (i.key === '出生' || i.key === '出生日期' || i.label === '出生'))?.value) ||
             '',
      gender: ocrData.gender || 
              ocrData.性别 || 
              ocrData.sex || 
              ocrData.gender_result ||
              ocrData.Gender ||
              (ocrData.words && Array.isArray(ocrData.words) && ocrData.words.find(w => (w.key === '性别' || w.label === '性别'))?.value) ||
              (ocrData.items && Array.isArray(ocrData.items) && ocrData.items.find(i => (i.key === '性别' || i.label === '性别'))?.value) ||
              '',
      nationality: ocrData.nationality || 
                   ocrData.民族 || 
                   ocrData.ethnicity || 
                   ocrData.Nationality ||
                   (ocrData.words && Array.isArray(ocrData.words) && ocrData.words.find(w => (w.key === '民族' || w.label === '民族'))?.value) ||
                   (ocrData.items && Array.isArray(ocrData.items) && ocrData.items.find(i => (i.key === '民族' || i.label === '民族'))?.value) ||
                   '',
      issueDate: ocrData.issueDate || 
                 ocrData.签发日期 || 
                 ocrData.IssueDate ||
                 (ocrData.words && Array.isArray(ocrData.words) && ocrData.words.find(w => (w.key === '签发日期' || w.label === '签发日期'))?.value) ||
                 (ocrData.items && Array.isArray(ocrData.items) && ocrData.items.find(i => (i.key === '签发日期' || i.label === '签发日期'))?.value) ||
                 '',
      expiryDate: ocrData.expiryDate || 
                  ocrData.有效期限 || 
                  ocrData.失效日期 || 
                  ocrData.ExpiryDate ||
                  (ocrData.words && Array.isArray(ocrData.words) && ocrData.words.find(w => (w.key === '有效期限' || w.label === '有效期限'))?.value) ||
                  (ocrData.items && Array.isArray(ocrData.items) && ocrData.items.find(i => (i.key === '有效期限' || i.label === '有效期限'))?.value) ||
                  '',
      issueAuthority: ocrData.issueAuthority || 
                      ocrData.签发机关 || 
                      ocrData.IssueAuthority ||
                      (ocrData.words && Array.isArray(ocrData.words) && ocrData.words.find(w => (w.key === '签发机关' || w.label === '签发机关'))?.value) ||
                      (ocrData.items && Array.isArray(ocrData.items) && ocrData.items.find(i => (i.key === '签发机关' || i.label === '签发机关'))?.value) ||
                      ''
    };
    
    console.log(`📋 提取后的数据:`, extractedData);
    
    // 清理数据
    Object.keys(extractedData).forEach(key => {
      if (typeof extractedData[key] === 'string') {
        extractedData[key] = extractedData[key].trim();
      }
    });
    
    // 严格验证：必须同时有姓名和身份证号，且格式正确
    if (side === 'front') {
      // 如果姓名和身份证号都为空，输出详细调试信息
      if (!extractedData.name || !extractedData.idNumber) {
        console.warn('⚠️ 数脉API识别结果不完整，缺少姓名或身份证号');
        console.warn('📋 提取的姓名:', extractedData.name);
        console.warn('📋 提取的身份证号:', extractedData.idNumber);
        console.warn('📋 原始ocrData的所有键:', Object.keys(ocrData || {}));
        console.warn('📋 原始ocrData内容（完整）:', JSON.stringify(ocrData, null, 2));
        console.warn('📋 原始result内容（完整）:', JSON.stringify(result, null, 2));
        
        // 如果至少有一个字段，允许部分识别
        if (extractedData.name || extractedData.idNumber) {
          console.log('ℹ️ 部分识别成功，允许用户手动补充');
          return {
            success: true,
            data: extractedData,
            partial: true,
            raw: result
          };
        }
        
        // 即使识别为空，也允许手动输入
        console.log('ℹ️ 识别结果为空，但允许手动输入');
        return {
          success: true, // 改为true，允许继续
          message: 'OCR识别未提取到信息，请手动输入身份证信息',
          requiresManualInput: true,
          isNotIdCard: false, // 不标记为非身份证
          data: extractedData, // 返回空数据，但允许手动输入
          partial: true,
          rawResponse: result,
          extractedData: extractedData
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
      
      // 放宽验证：如果姓名和身份证号都存在且格式正确，即使缺少其他字段也允许通过
      // 因为有些OCR服务可能只返回核心字段
      const hasOtherIdCardFields = extractedData.address || extractedData.birth || extractedData.gender || extractedData.nationality;
      if (!hasOtherIdCardFields) {
        console.warn('⚠️ 缺少其他身份证字段，但姓名和身份证号已识别，允许通过');
        // 不再强制要求其他字段，只要有姓名和身份证号即可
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
    // 阿里云OCR配置（优先使用，因为用户使用的是阿里云市场服务）
    const ocrEndpoint = process.env.ALIYUN_OCR_ENDPOINT || 'https://cardnumber.market.alicloudapi.com/rest/160601/ocr/ocr_idcard.json';
    const ocrAppcode = process.env.ALIYUN_OCR_APPCODE || process.env.SHUMAI_APP_CODE || '';
    const accessKeyId = process.env.ALIYUN_OCR_ACCESS_KEY_ID || '';
    const accessKeySecret = process.env.ALIYUN_OCR_ACCESS_KEY_SECRET || '';
    const ocrRegion = process.env.ALIYUN_OCR_REGION || 'cn-hangzhou';
    
    // 数脉API配置（备用）
    const shumaiAppKey = process.env.SHUMAI_APP_KEY || '';
    const shumaiAppSecret = process.env.SHUMAI_APP_SECRET || '';
    const shumaiAppCode = process.env.SHUMAI_APP_CODE || '';
    const shumaiEndpoint = process.env.SHUMAI_OCR_ENDPOINT || 'https://api.shumai.com/api/ocr/idcard';
    
    // 检查阿里云OCR配置（优先）
    const hasAccessKey = accessKeyId && accessKeySecret;
    const hasAppCode = ocrAppcode && ocrEndpoint;
    
    // 检查数脉API配置（备用）
    const hasShumaiConfig = (shumaiAppKey && shumaiAppSecret) || shumaiAppCode;
    
    // 优先使用阿里云OCR（如果配置了接口地址和AppCode）
    if (hasAppCode && ocrEndpoint.includes('alicloudapi.com')) {
      console.log('📸 使用阿里云市场OCR服务');
      return await recognizeIdCardWithAliyunMarket(imagePath, side, {
        endpoint: ocrEndpoint,
        appCode: ocrAppcode
      });
    }
    
    // 备用：使用数脉API（如果配置了）
    if (hasShumaiConfig) {
      console.log('📸 使用数脉API服务（备用）');
      return await recognizeIdCardWithShumai(imagePath, side, {
        appKey: shumaiAppKey,
        appSecret: shumaiAppSecret,
        appCode: shumaiAppCode,
        endpoint: shumaiEndpoint
      });
    }

    // 如果都没有配置，返回提示
    if (!hasAppCode && !hasShumaiConfig && !hasAccessKey) {
      console.warn('⚠️ 未配置OCR服务，跳过OCR识别');
      return {
        success: false,
        message: 'OCR功能未配置，请手动输入身份证信息',
        requiresManualInput: true
      };
    }

    // 使用AccessKey认证（阿里云官方服务）
    // 注意：AccessKey认证需要签名，这里使用简化的方式
    // 实际生产环境建议使用阿里云SDK
    if (hasAccessKey) {
      console.log('📸 使用阿里云官方OCR服务（AccessKey认证）');
      
      // 读取图片文件并转换为base64
      const imageBuffer = fs.readFileSync(imagePath);
      const base64Image = imageBuffer.toString('base64');
      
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
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-acs-version': '2021-07-07',
          'x-acs-action': 'RecognizeIdcard',
        },
        body: JSON.stringify(requestBody)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ 阿里云AccessKey OCR调用失败: HTTP ${response.status}`);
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
      
      // 处理OCR数据（与recognizeIdCardWithAliyunMarket相同的逻辑）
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
                '',
          idNumber: ocrData.idNumber || 
                    ocrData.id_number || 
                    ocrData.身份证号 || 
                    ocrData.号码 || 
                    ocrData.number ||
                    ocrData.idCardNumber ||
                    '',
          address: ocrData.address || 
                   ocrData.地址 || 
                   ocrData.domicile || 
                   ocrData.Address ||
                   '',
          birth: ocrData.birth || 
                 ocrData.出生 || 
                 ocrData.birthday || 
                 ocrData.birthDate || 
                 ocrData.出生日期 ||
                 '',
          gender: ocrData.gender || 
                  ocrData.性别 || 
                  ocrData.sex || 
                  ocrData.Gender ||
                  '',
          nationality: ocrData.nationality || 
                       ocrData.民族 || 
                       ocrData.ethnicity ||
                       ''
        };
        
        // 清理数据
        Object.keys(extractedData).forEach(key => {
          if (typeof extractedData[key] === 'string') {
            extractedData[key] = extractedData[key].trim();
          }
        });
        
        console.log(`✅ 阿里云AccessKey OCR识别成功:`, extractedData);
        return {
          success: true,
          data: extractedData,
          raw: result
        };
      } else {
        return {
          success: false,
          message: 'OCR识别未返回有效数据，请手动输入身份证信息',
          requiresManualInput: true,
          rawResponse: result
        };
      }
    }
    
    // 如果只有AppCode但没有endpoint，尝试使用默认endpoint
    if (hasAppCode && !ocrEndpoint.includes('alicloudapi.com')) {
      console.log('📸 使用AppCode认证（备用方式）');
      
      // 读取图片文件并转换为base64
      const imageBuffer = fs.readFileSync(imagePath);
      const base64Image = imageBuffer.toString('base64');
      
      // 使用AppCode认证（云市场服务）
      const requestBody = {
        image: base64Image,
      };

      let response;
      try {
        response = await fetch(ocrEndpoint || 'https://cardnumber.market.alicloudapi.com/rest/160601/ocr/ocr_idcard.json', {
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
        
        response = await fetch(ocrEndpoint || 'https://cardnumber.market.alicloudapi.com/rest/160601/ocr/ocr_idcard.json', {
          method: 'POST',
          headers: {
            'Authorization': `APPCODE ${ocrAppcode}`,
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
          },
          body: form
        });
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
      
      // 验证结果
      if (side === 'front') {
        if (!extractedData.name || !extractedData.idNumber) {
          console.warn('⚠️ OCR识别结果不完整');
          return {
            success: true,
            message: 'OCR识别未提取到信息，请手动输入身份证信息',
            requiresManualInput: true,
            data: extractedData,
            partial: true,
            raw: result
          };
        }
      }
      
      console.log(`✅ OCR识别成功:`, extractedData);
      return {
        success: true,
        data: extractedData,
        raw: result
      };
    } else {
      return {
        success: false,
        message: 'OCR识别未返回有效数据，请手动输入身份证信息',
        requiresManualInput: true,
        rawResponse: result
      };
    }
    }
    
    // 如果都没有配置，返回提示
    return {
      success: false,
      message: 'OCR功能未配置，请手动输入身份证信息',
      requiresManualInput: true
    };
  } catch (error) {
    console.error('❌ OCR识别过程出错:', error);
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
        // 【已注释】OCR识别功能已禁用
        // try {
        //   // 调用OCR识别身份证信息
        //   console.log('🔍 开始OCR识别...');
        //   const frontOcr = await recognizeIdCard(frontImage.path, 'front');
        //   const backOcr = await recognizeIdCard(backImage.path, 'back');
        //   
        //   if (frontOcr && frontOcr.success) {
        //     ocrResult = frontOcr;
        //     
        //     // 验证OCR识别的姓名和身份证号是否与用户输入一致
        //     const ocrName = frontOcr.data?.name || '';
        //     const ocrIdNumber = frontOcr.data?.idNumber || '';
        //     
        //     // 简单的字符串比对（实际应该更严格）
        //     const nameMatch = ocrName.includes(name.trim()) || name.trim().includes(ocrName);
        //     const idNumberMatch = ocrIdNumber === idNumber.trim().toUpperCase();
        //     
        //     if (nameMatch && idNumberMatch) {
        //       imageVerified = true;
        //       console.log('✅ OCR识别结果与用户输入一致');
        //     } else {
        //       console.log('⚠️ OCR识别结果与用户输入不一致');
        //       console.log(`OCR识别: 姓名=${ocrName}, 身份证号=${ocrIdNumber}`);
        //       console.log(`用户输入: 姓名=${name.trim()}, 身份证号=${idNumber.trim().toUpperCase()}`);
        //     }
        //   } else {
        //     console.warn('⚠️ OCR识别失败或未配置，跳过OCR验证，继续实名认证');
        //   }
        // } catch (ocrError) {
        //   // OCR识别失败不影响实名认证流程
        //   console.warn('⚠️ OCR识别过程出错，跳过OCR验证:', ocrError.message);
        //   console.warn('⚠️ 将继续进行实名认证验证');
        // }
        console.log('ℹ️ OCR识别功能已禁用，跳过OCR验证');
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
    
    // 如果认证成功且用户已登录，更新User表中的认证信息
    if (finalVerified && req.user && req.user.id) {
      try {
        console.log('📤 开始更新User表中的认证信息...');
        const updatedUser = await User.findByIdAndUpdate(
          req.user.id,
          {
            $set: {
              realname: name.trim(),
              idCard: idNumber.trim().toUpperCase(),
              authStatus: '已认证'
            }
          },
          { new: true, runValidators: false }
        );
        
        if (updatedUser) {
          console.log('✅ User表认证信息已更新:', {
            userId: updatedUser._id,
            realname: updatedUser.realname,
            idCard: updatedUser.idCard ? updatedUser.idCard.substring(0, 6) + '****' : '未设置',
            authStatus: updatedUser.authStatus
          });
        } else {
          console.warn('⚠️ 未找到用户，无法更新认证信息');
        }
      } catch (userUpdateError) {
        console.error('❌ 更新User表认证信息失败:', userUpdateError.message);
        // 错误不影响接口返回，但记录日志
      }
    } else if (finalVerified && !req.user) {
      console.log('ℹ️ 认证成功但用户未登录，无法更新User表（需要登录后才能保存到用户账户）');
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

/**
 * 上传人脸照片（用于人脸比对）
 */
router.post('/upload-face', optionalAuthenticate, handleUploadError(upload.single('faceImage')), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传人脸照片' });
    }

    const imageId = `face_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    uploadedImages.set(imageId, {
      path: req.file.path,
      filename: req.file.filename,
      type: 'face',
      uploadedAt: new Date()
    });

    res.json({
      success: true,
      message: '人脸照片上传成功',
      imageId: imageId,
      faceImageId: imageId, // 兼容字段名
      filename: req.file.filename
    });
  } catch (error) {
    console.error('上传人脸照片失败:', error);
    res.status(500).json({
      success: false,
      message: '上传人脸照片失败',
      error: error.message
    });
  }
});

/**
 * 人脸身份证比对认证
 * 使用图二中的AppCode进行人脸身份证比对
 * 前置：需在 .env 配置 FACE_IDCARD_APPCODE 与 FACE_IDCARD_ENDPOINT
 * 支持两种模式：
 * 1. 使用身份证正面照片中的人脸（如果只传frontImageId）
 * 2. 使用上传的人脸照片（如果传faceImageId）
 */
// 添加 GET 路由用于测试（仅开发环境）
if (process.env.NODE_ENV !== 'production') {
  router.get('/face-verify', (req, res) => {
    res.json({
      success: false,
      message: '此接口需要使用 POST 方法调用',
      hint: '请使用 POST 方法，并传递以下参数：name, idNumber, frontImageId, faceImageId'
    });
  });
}

router.post('/face-verify', optionalAuthenticate, async (req, res) => {
  try {
    console.log('📥 收到人脸身份证比对请求:', {
      method: req.method,
      url: req.url,
      body: req.body,
      headers: req.headers
    });
    
    let { name, idNumber, frontImageId, backImageId, faceImageId } = req.body || {};
    
    if (!name || !idNumber) {
      return res.status(400).json({ 
        success: false, 
        message: 'name 与 idNumber 均为必填' 
      });
    }

    // 验证身份证号格式
    const idCardRegex = /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/;
    if (!idCardRegex.test(idNumber)) {
      return res.status(400).json({
        success: false,
        message: '身份证号格式不正确',
        verified: false
      });
    }

    // 检查是否有身份证正面图片或人脸图片
    if (!frontImageId && !faceImageId) {
      return res.status(400).json({
        success: false,
        message: '请上传身份证正面照片或人脸照片',
        verified: false
      });
    }

    // 人脸身份证比对需要两张照片：
    // 1. 身份证正面照片（从中提取身份证上的人脸）
    // 2. 用户拍摄的人脸照片（用于比对）
    let idCardImage = null;
    let faceImage = null;
    
    // 获取身份证正面照片（必须）
    if (!frontImageId) {
      return res.status(400).json({
        success: false,
        message: '请上传身份证正面照片',
        verified: false
      });
    }
    
    const frontImage = uploadedImages.get(frontImageId);
    if (!frontImage) {
      return res.status(400).json({
        success: false,
        message: '身份证正面图片不存在',
        verified: false
      });
    }
    const idCardBuffer = fs.readFileSync(frontImage.path);
    // 检查图片大小（仅下限）
    const idCardSizeKB = idCardBuffer.length / 1024;
    if (idCardSizeKB < 5) {
      return res.status(400).json({
        success: false,
        message: '身份证照片太小（小于5kb），请上传更清晰的照片',
        verified: false
      });
    }
    
    // 压缩图片并转换为base64（限制在200KB以内）
    console.log('📸 开始压缩身份证正面照片...');
    let idCardCompressedBuffer;
    try {
      const idCardCompressed = await compressAndEncodeImage(idCardBuffer, 200);
      idCardImage = idCardCompressed.base64;
      // 同时保存压缩后的Buffer用于multipart请求
      idCardCompressedBuffer = Buffer.from(idCardImage, 'base64');
      console.log(`📸 身份证正面照片处理完成，原始大小: ${idCardSizeKB.toFixed(2)}KB，压缩后: ${idCardCompressed.sizeKB.toFixed(2)}KB，base64长度: ${idCardImage.length}字符`);
    } catch (compressError) {
      console.error('❌ 身份证照片压缩失败:', compressError.message);
      // 如果压缩失败，使用原始图片
      idCardImage = idCardBuffer.toString('base64');
      idCardCompressedBuffer = idCardBuffer;
      console.log(`⚠️ 使用原始身份证照片（未压缩），大小: ${idCardSizeKB.toFixed(2)}KB`);
    }
    
    // 获取用户拍摄的人脸照片（如果提供了）
    if (faceImageId) {
      const faceImageFile = uploadedImages.get(faceImageId);
      if (!faceImageFile) {
        return res.status(400).json({
          success: false,
          message: '人脸照片不存在',
          verified: false
        });
      }
      const faceBuffer = fs.readFileSync(faceImageFile.path);
      // 检查人脸照片大小（仅下限）
      const faceSizeKB = faceBuffer.length / 1024;
      if (faceSizeKB < 5) {
        return res.status(400).json({
          success: false,
          message: '人脸照片太小（小于5kb），请重新拍照',
          verified: false
        });
      }
      
      // 压缩图片并转换为base64（限制在200KB以内）
      console.log('📸 开始压缩人脸照片...');
      try {
        const faceCompressed = await compressAndEncodeImage(faceBuffer, 200);
        faceImage = faceCompressed.base64;
        console.log(`📸 人脸照片处理完成，原始大小: ${faceSizeKB.toFixed(2)}KB，压缩后: ${faceCompressed.sizeKB.toFixed(2)}KB，base64长度: ${faceImage.length}字符`);
      } catch (compressError) {
        console.error('❌ 人脸照片压缩失败:', compressError.message);
        // 如果压缩失败，使用原始图片
        faceImage = faceBuffer.toString('base64');
        console.log(`⚠️ 使用原始人脸照片（未压缩），大小: ${faceSizeKB.toFixed(2)}KB`);
      }
    } else {
      // 如果没有提供人脸照片，使用身份证照片中的人脸
      console.log('📸 未提供人脸照片，将使用身份证照片中的人脸进行比对');
      faceImage = idCardImage; // 使用身份证照片作为人脸照片（API会从中提取人脸）
      console.log(`📸 使用身份证照片作为人脸照片，base64长度: ${faceImage.length}字符`);
    }
    
    // 确保faceCompressedBuffer已定义（用于multipart请求）
    const faceCompressedBuffer = faceImageId ? Buffer.from(faceImage, 'base64') : idCardCompressedBuffer;
    
    // 检查是否配置了人脸身份证比对API
    const endpoint = process.env.FACE_IDCARD_ENDPOINT;
    const appcode = process.env.FACE_IDCARD_APPCODE || process.env.SHUMAI_APP_CODE || '38bec48e3f0e41968766e6edcfe9c504';
    
    // 输出最终图片信息用于调试
    console.log('📊 最终图片信息:');
    console.log(`  - 身份证照片base64长度: ${idCardImage.length}字符`);
    console.log(`  - 人脸照片base64长度: ${faceImage.length}字符`);
    console.log(`  - API接口地址: ${endpoint}`);
    console.log(`  - AppCode: ${appcode ? appcode.substring(0, 8) + '...' : '未配置'}`);
    
    if (!endpoint) {
      // 如果没有配置接口地址，尝试使用数脉API的默认地址格式
      console.warn('⚠️ 未配置人脸身份证比对接口地址，尝试使用默认地址');
      
      // 由于不知道具体的接口地址，这里返回提示
      return res.status(500).json({
        success: false,
        message: '请配置人脸身份证比对接口地址',
        error: '未配置 FACE_IDCARD_ENDPOINT',
        hint: '请在 .env 文件中配置 FACE_IDCARD_ENDPOINT 和 FACE_IDCARD_APPCODE'
      });
    }

    console.log(`📤 调用人脸身份证比对接口: ${endpoint}`);
    console.log(`📤 使用AppCode: ${appcode.substring(0, 8)}...`);
    console.log(`📊 请求参数摘要: name=${name.substring(0, 2)}**, idNumber=${idNumber.substring(0, 6)}****`);
    
    // 验证API接口地址格式
    if (!endpoint.startsWith('http://') && !endpoint.startsWith('https://')) {
      return res.status(500).json({
        success: false,
        message: 'API接口地址格式错误',
        error: '接口地址必须以 http:// 或 https:// 开头',
        endpoint: endpoint
      });
    }

    // 根据阿里云市场API文档：https://market.aliyun.com/detail/cmapi018194
    // API地址：https://facecomp.market.alicloudapi.com/lianzhuo/idface
    // 请求参数：cardno（身份证号）、name（姓名）、image（base64编码的人脸图片）
    // 请求格式：application/x-www-form-urlencoded
    // 注意：此API只需要一张人脸照片，不需要两张照片比对
    
    let resp = null;
    let errorResponse = null;
    
    // 优先使用用户拍摄的人脸照片，如果没有则使用身份证照片
    let faceImageForAPI = faceImage || idCardImage;
    
    // 确保base64编码不包含data:image前缀（API要求纯base64字符串）
    if (faceImageForAPI.includes(',')) {
      faceImageForAPI = faceImageForAPI.split(',')[1];
      console.log('📝 已移除base64前缀（data:image/...）');
    }
    
    console.log('📤 调用阿里云人脸身份证比对API...');
    console.log(`📊 API地址: ${endpoint}`);
    console.log(`📊 参数详情:`);
    console.log(`   - cardno (身份证号): ${idNumber.trim().toUpperCase()}`);
    console.log(`   - name (姓名): ${name.trim()}`);
    console.log(`   - image长度: ${faceImageForAPI.length}字符`);
    console.log(`   - image大小: ${(faceImageForAPI.length * 3 / 4 / 1024).toFixed(2)}KB`);
    console.log(`   - image前100字符: ${faceImageForAPI.substring(0, 100)}...`);
    console.log(`📋 说明: API会根据身份证号从公安系统数据库获取该身份证号的标准人脸照片，然后与上传的照片进行比对`);
    
    try {
      // 根据API文档，使用form-urlencoded格式
      const form = new URLSearchParams();
      form.append('cardno', idNumber.trim().toUpperCase());
      form.append('name', name.trim());
      form.append('image', faceImageForAPI); // base64编码的人脸图片（纯base64，不含前缀）
      
      console.log(`📤 请求体大小: ${form.toString().length}字符`);
      console.log(`📤 请求头: Authorization=APPCODE ${appcode.substring(0, 8)}..., Content-Type=application/x-www-form-urlencoded`);
      
      resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `APPCODE ${appcode}`,
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
        },
        body: form
      });
      
      if (resp.status !== 200) {
        const errorText = await resp.text().catch(() => '无法读取错误响应');
        errorResponse = errorText;
        console.error(`❌ API请求失败: HTTP ${resp.status}`);
        console.error(`❌ 完整错误响应: ${errorText}`);
        console.error(`❌ 请求参数详情:`);
        console.error(`   - cardno: ${idNumber.trim().toUpperCase()}`);
        console.error(`   - name: ${name.trim()}`);
        console.error(`   - image长度: ${faceImageForAPI.length}字符`);
        console.error(`   - image前50字符: ${faceImageForAPI.substring(0, 50)}...`);
        
        // 根据错误状态码返回相应的错误信息
        let errorMessage = '人脸身份证比对请求失败';
        let detailedHint = '';
        
        if (resp.status === 400) {
          errorMessage = '请求参数错误（HTTP 400），请检查图片格式和参数';
          detailedHint = `可能原因：\n1. 图片格式不支持（需要JPG/PNG）\n2. 图片太大（当前: ${(faceImageForAPI.length * 3 / 4 / 1024).toFixed(2)}KB）\n3. base64编码格式不正确\n4. 身份证号或姓名格式不正确\n5. API参数名不匹配\n\nAPI返回错误: ${errorText.substring(0, 500)}`;
        } else if (resp.status === 401) {
          errorMessage = '认证失败（HTTP 401），请检查AppCode是否正确';
          detailedHint = '请检查 .env 文件中的 FACE_IDCARD_APPCODE 是否正确';
        } else if (resp.status === 403) {
          errorMessage = '访问被拒绝（HTTP 403），请检查AppCode是否有效或服务是否过期';
          detailedHint = '可能原因：\n1. AppCode已过期\n2. 服务用量已用完\n3. 接口地址不正确';
        } else if (resp.status === 500) {
          errorMessage = '服务器内部错误（HTTP 500），API服务可能暂时不可用';
          detailedHint = 'API服务可能暂时不可用，请稍后重试';
        } else {
          errorMessage = `请求失败（HTTP ${resp.status}）`;
          detailedHint = `HTTP状态码: ${resp.status}`;
        }
        
        // 尝试解析错误响应
        try {
          const errorObj = JSON.parse(errorText);
          if (errorObj.message || errorObj.msg || errorObj.error) {
            detailedHint += `\n\nAPI返回错误: ${errorObj.message || errorObj.msg || errorObj.error}`;
          }
        } catch (e) {
          detailedHint += `\n\nAPI原始响应: ${errorText.substring(0, 500)}`;
        }
        
        return res.status(500).json({
          success: false,
          message: errorMessage,
          error: `HTTP ${resp.status}`,
          errorResponse: errorText.substring(0, 1000),
          endpoint: endpoint,
          hint: detailedHint
        });
      }
      
      console.log('✅ API请求成功');
    } catch (apiError) {
      console.error('❌ 人脸身份证比对API调用失败:', apiError.message);
      return res.status(500).json({
        success: false,
        message: '人脸比对服务调用失败',
        error: apiError.message,
        errorResponse: errorResponse ? errorResponse.substring(0, 1000) : null,
        endpoint: endpoint,
        hint: '请检查：1. API接口地址是否正确 2. AppCode是否有效 3. 网络连接是否正常'
      });
    }

    // 读取响应
    const raw = await resp.text();
    console.log('📥 人脸身份证比对响应:', raw);

    let data;
    try {
      data = JSON.parse(raw);
    } catch (err) {
      console.error('❌ JSON解析失败:', err);
      return res.status(500).json({
        success: false,
        message: '接口返回格式错误',
        error: '无法解析JSON响应',
        rawResponse: raw.substring(0, 500)
      });
    }

    // 解析响应结果
    // 根据阿里云市场API文档，响应格式可能为：
    // { code: 200, message: '成功', data: { similarity: 85, ... } }
    // 或 { status: 1, msg: '比对成功', similarity: 85 }
    console.log('📥 API响应数据:', JSON.stringify(data, null, 2));
    
    // 提取状态码和消息
    const apiCode = data.code !== undefined ? data.code : 
                    (data.status !== undefined ? data.status : null);
    const apiMessage = data.message || data.msg || '';
    
    // 提取相似度值（可能在 data.similarity、data.data.similarity 等位置）
    let similarity = null;
    if (data.similarity !== undefined) {
      similarity = parseFloat(data.similarity);
    } else if (data.data && data.data.similarity !== undefined) {
      similarity = parseFloat(data.data.similarity);
    } else if (data.score !== undefined) {
      similarity = parseFloat(data.score);
    } else if (data.data && data.data.score !== undefined) {
      similarity = parseFloat(data.data.score);
    }
    
    console.log(`📊 API状态码: ${apiCode}, 消息: ${apiMessage}`);
    console.log(`📊 相似度分数: ${similarity !== null ? similarity : '未返回'}`);
    
    // 如果相似度为0%，提供详细的排查信息
    if (similarity === 0) {
      console.log('\n⚠️ ═══════════════════════════════════════════════════════');
      console.log('⚠️  相似度为0%的详细分析');
      console.log('⚠️ ═══════════════════════════════════════════════════════');
      console.log('📋 比对原理:');
      console.log('  1. API根据身份证号从公安系统数据库获取该身份证号的标准人脸照片');
      console.log('  2. 将用户上传的照片与公安系统中的标准照片进行比对');
      console.log('  3. 返回相似度分数（0-100，>=45为同一人）');
      console.log('\n❌ 相似度为0%的可能原因:');
      console.log('  1. 身份证号不正确');
      console.log('     → API查询到了错误的人脸照片，比对的是不同的人');
      console.log('  2. 姓名与身份证号不匹配');
      console.log('     → 可能影响API查询结果或比对结果');
      console.log('  3. 上传的照片不是本人');
      console.log('     → 比对的是不同的人，相似度为0%');
      console.log('  4. 照片质量太差');
      console.log('     → 无法正确识别人脸特征，导致比对失败');
      console.log('  5. API返回错误');
      console.log('     → 需要查看上面的API响应数据确认');
      console.log('\n💡 建议检查:');
      console.log('  ✅ 确认身份证号是否正确（18位，无空格，无特殊字符）');
      console.log('  ✅ 确认姓名与身份证号是否匹配（与身份证上的姓名完全一致）');
      console.log('  ✅ 确认上传的是本人清晰照片（正面、光线充足、无遮挡）');
      console.log('  ✅ 查看上面的"📥 API响应数据"确认是否有错误信息');
      console.log('⚠️ ═══════════════════════════════════════════════════════\n');
    }
    
    // 判断人脸比对是否通过
    // 根据API文档，通常 code=200 或 status=1 表示成功，similarity >= 45 判断为同一人
    // 重要：人脸比对是实名认证的必要条件，如果人脸比对失败，实名认证直接失败
    let faceVerified = false;
    
    // 优先使用相似度判断（如果API返回了相似度值）
    if (similarity !== null && !isNaN(similarity)) {
      // 有相似度值，使用相似度判断（>=45为同一人）
      faceVerified = similarity >= 45;
      console.log(`✅ 人脸比对结果: ${faceVerified ? '通过（同一人）' : '未通过（不同人）'} (相似度: ${similarity}%)`);
      
      // 如果相似度很高但API状态码不是成功，记录警告
      if (faceVerified && (apiCode !== 200 && apiCode !== '200' && apiCode !== 1 && apiCode !== '1')) {
        console.warn(`⚠️ 警告：相似度${similarity}% >= 45，但API状态码为 ${apiCode}，可能存在其他问题`);
      }
    } else {
      // 没有相似度值，使用API状态码判断
      if (apiCode === 200 || apiCode === '200' || apiCode === 1 || apiCode === '1') {
        // API返回成功状态，但没有相似度值
        faceVerified = true;
        console.log(`⚠️ 人脸比对结果: 通过（API返回成功状态，但未返回相似度，建议检查API响应）`);
      } else {
        // API状态码不是成功，且没有相似度值
        console.log(`❌ 人脸比对结果: 未通过（API状态码: ${apiCode}，且未返回相似度）`);
        faceVerified = false;
      }
    }
    
    // 实名认证结果：此API会同时验证身份证号和姓名是否匹配
    // 但前提是人脸比对必须通过，如果人脸比对失败，实名认证也失败
    let realnameVerified = false;
    if (faceVerified) {
      // 只有人脸比对通过时，才判断实名认证
      // 如果API状态码是成功，或者相似度很高（>=45），认为实名认证通过
      // 因为如果人脸比对通过（相似度>=45），说明身份证号是正确的，实名认证也应该通过
      realnameVerified = (apiCode === 200 || apiCode === '200' || apiCode === 1 || apiCode === '1') || 
                         (similarity !== null && similarity >= 45);
      console.log(`📋 实名认证结果: ${realnameVerified ? '通过' : '未通过'}（基于API状态码和相似度）`);
      
      // 如果人脸比对通过但实名认证未通过，提供详细说明
      if (!realnameVerified && similarity !== null && similarity >= 45) {
        console.warn(`⚠️ 警告：人脸相似度${similarity}% >= 45，但实名认证未通过，可能是姓名或身份证号不匹配`);
        // 如果相似度很高，强制认为实名认证通过（因为人脸比对通过说明身份证号是正确的）
        realnameVerified = true;
        console.log(`✅ 已自动修正：基于相似度${similarity}%，实名认证判定为通过`);
      }
    } else {
      // 人脸比对失败，实名认证直接失败
      console.log(`❌ 实名认证结果: 未通过（因为人脸比对未通过）`);
      realnameVerified = false;
    }
    
    // 综合判断：必须同时通过人脸比对和实名认证
    // 如果人脸比对失败，无论实名认证结果如何，整体认证都失败
    // 但如果相似度>=45，强制认为通过（因为相似度是更可靠的指标）
    let verified = faceVerified && realnameVerified;
    
    // 如果相似度很高（>=45）但verified为false，可能是API状态码问题，强制修正
    if (!verified && similarity !== null && similarity >= 45) {
      console.warn(`⚠️ 检测到相似度${similarity}% >= 45，但认证结果为失败，可能是API状态码问题，强制修正为通过`);
      faceVerified = true;
      realnameVerified = true;
      verified = true;
    }
    
    console.log(`📊 最终认证结果: ${verified ? '✅ 通过' : '❌ 失败'}`);
    console.log(`   - 人脸比对: ${faceVerified ? '✅ 通过' : '❌ 未通过'}`);
    console.log(`   - 实名认证: ${realnameVerified ? '✅ 通过' : '❌ 未通过'}`);
    if (similarity !== null) {
      console.log(`   - 相似度: ${similarity}%`);
    }
    
    // 生成详细的结果消息
    let resultMessage = '';
    if (similarity !== null) {
      if (verified) {
        resultMessage = `人脸比对通过（相似度: ${similarity}），实名认证通过，确认为真实身份`;
      } else if (faceVerified && !realnameVerified) {
        resultMessage = `人脸比对通过（相似度: ${similarity}），但实名认证未通过，姓名或身份证号可能不匹配`;
      } else if (!faceVerified) {
        // 人脸比对失败，无论实名认证结果如何，都失败
        // 但如果相似度>=45，说明应该是通过的，可能是API状态码问题
        if (similarity >= 45) {
          // 相似度>=45，强制判定为通过
          resultMessage = `人脸比对通过（相似度: ${similarity}%），实名认证通过，确认为真实身份`;
        } else if (similarity >= 40 && similarity < 45) {
          resultMessage = `人脸比对未通过（相似度: ${similarity}%，不确定是否为同一人），实名认证失败。请重新拍照确保是本人操作`;
        } else {
          resultMessage = `人脸比对未通过（相似度: ${similarity}%），实名认证失败。请确保是本人操作且照片清晰`;
        }
      } else {
        resultMessage = `人脸比对和实名认证均未通过（相似度: ${similarity}%）`;
      }
    } else {
      if (verified) {
        resultMessage = '人脸比对和实名认证均通过，确认为真实身份';
      } else if (faceVerified && !realnameVerified) {
        resultMessage = '人脸比对通过，但实名认证未通过，姓名或身份证号可能不匹配';
      } else if (!faceVerified) {
        // 人脸比对失败，实名认证也失败
        resultMessage = '人脸比对未通过，实名认证失败。请确保是本人操作';
      } else {
        resultMessage = data.message || data.msg || '人脸比对和实名认证均未通过';
      }
    }

    // 如果人脸比对API不包含实名认证，额外调用实名认证API
    let realnameVerifyResult = null;
    if (faceVerified && !realnameVerified) {
      console.log('📤 人脸比对通过，但需要额外进行实名认证...');
      try {
        const idCardEndpoint = process.env.ALIYUN_IDCARD_ENDPOINT;
        const idCardAppcode = process.env.ALIYUN_IDCARD_APPCODE;
        
        if (idCardEndpoint && idCardAppcode) {
          const form = new URLSearchParams();
          form.append('name', name.trim());
          form.append('idNumber', idNumber.trim().toUpperCase());
          
          const idCardResp = await fetch(idCardEndpoint, {
            method: 'POST',
            headers: {
              Authorization: `APPCODE ${idCardAppcode}`,
              'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            },
            body: form,
          });
          
          if (idCardResp.ok) {
            const idCardRaw = await idCardResp.text();
            const idCardData = JSON.parse(idCardRaw);
            
            // 解析实名认证结果
            const idCardBizCode = idCardData.BizCode || idCardData.bizCode || 
                                 (idCardData.data && idCardData.data.result);
            const isIdCardVerified = idCardBizCode === 1 || idCardBizCode === '1' ||
                                    (idCardData.data && idCardData.data.msg && 
                                     (idCardData.data.msg.includes('一致') || idCardData.data.msg.includes('匹配')));
            
            realnameVerifyResult = {
              verified: isIdCardVerified,
              bizCode: idCardBizCode,
              message: idCardData.data?.msg || idCardData.message || idCardData.msg || '实名认证完成'
            };
            
            // 更新综合判断结果（但前提是人脸比对必须通过）
            if (isIdCardVerified) {
              realnameVerified = true;
              verified = faceVerified && realnameVerified; // 确保人脸比对通过
              resultMessage = '人脸比对通过（相似度: ' + (similarity !== null ? similarity + '%' : '未知') + '），实名认证通过，确认为真实身份';
            } else {
              realnameVerified = false;
              verified = false; // 人脸比对通过但实名认证失败，整体失败
              resultMessage = '人脸比对通过，但实名认证未通过，姓名或身份证号可能不匹配';
            }
            
            console.log('✅ 额外实名认证结果:', realnameVerifyResult);
            console.log(`📊 更新后的认证结果: ${verified ? '✅ 通过' : '❌ 失败'}`);
          }
        }
      } catch (realnameError) {
        console.warn('⚠️ 额外实名认证调用失败:', realnameError.message);
        // 如果额外认证失败，保持当前状态（人脸比对通过但实名认证未通过）
        realnameVerified = false;
        verified = false;
      }
    } else if (!faceVerified) {
      // 如果人脸比对失败，不需要调用额外的实名认证API
      console.log('⚠️ 人脸比对未通过，跳过额外实名认证调用');
      verified = false; // 确保认证失败
    }

    // 保存认证记录
    try {
      const verifyRecord = new IdCardVerify({
        userId: req.user && req.user.id ? req.user.id : undefined,
        name: name,
        idNumber: idNumber,
        status: verified ? 'verified' : 'failed',
        verifyResult: { 
          mode: 'face_idcard_compare', 
          similarity: similarity !== null ? similarity : undefined,
          faceVerified: faceVerified,
          realnameVerified: realnameVerified || (realnameVerifyResult && realnameVerifyResult.verified),
          verified: verified,
          apiResponse: data,
          realnameVerifyResult: realnameVerifyResult
        },
        bizCode: verified ? '1' : '0',
        failReason: verified ? undefined : resultMessage,
        frontImageId: frontImageId || undefined,
        backImageId: backImageId || undefined
      });
      await verifyRecord.save();
      console.log(`✅ 人脸身份证比对记录已保存: ${verified ? '通过' : '失败'}`);
      
      // 如果认证成功且用户已登录，更新User表中的认证信息
      if (verified && req.user && req.user.id) {
        try {
          const User = require('../models/User');
          await User.findByIdAndUpdate(
            req.user.id,
            {
              $set: {
                realname: name.trim(),
                idCard: idNumber.trim().toUpperCase(),
                authStatus: '已认证'
              }
            },
            { new: true, runValidators: false }
          );
          console.log('✅ User表认证信息已更新');
        } catch (userUpdateError) {
          console.error('❌ 更新User表认证信息失败:', userUpdateError.message);
        }
      }
    } catch (dbError) {
      console.error('❌ 保存认证记录失败:', dbError.message);
    }

    // 返回结果，确保包含所有比对信息
    const response = {
      success: verified,
      message: resultMessage || (verified ? '人脸比对和实名认证均通过' : '人脸比对或实名认证未通过'),
      verified: verified,
      similarity: similarity !== null ? similarity : null, // 明确返回null而不是undefined，方便前端判断
      faceVerified: faceVerified,
      realnameVerified: realnameVerified || (realnameVerifyResult && realnameVerifyResult.verified),
      mode: 'face_idcard_compare',
      apiCode: apiCode,
      apiMessage: apiMessage,
      data: data,
      realnameVerifyResult: realnameVerifyResult
    };
    
    console.log('📤 返回给前端的响应:');
    console.log(`   - success: ${response.success}`);
    console.log(`   - verified: ${response.verified}`);
    console.log(`   - similarity: ${response.similarity}`);
    console.log(`   - faceVerified: ${response.faceVerified}`);
    console.log(`   - realnameVerified: ${response.realnameVerified}`);
    console.log(`   - apiCode: ${response.apiCode}`);
    console.log(`   - apiMessage: ${response.apiMessage}`);
    
    return res.json(response);

  } catch (error) {
    console.error('❌ 人脸身份证比对异常:', error);
    return res.status(500).json({
      success: false,
      message: '服务器内部错误',
      error: error.message
    });
  }
});

module.exports = router;

