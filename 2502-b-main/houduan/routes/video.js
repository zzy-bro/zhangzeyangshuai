const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { optionalAuthenticate } = require('../middleware/auth');

const router = express.Router();

// 配置multer用于大文件视频上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/videos');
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
    cb(null, `video-${uniqueSuffix}${ext}`);
  }
});

// 大文件上传配置 - 支持最大500MB的视频文件
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 限制文件大小为500MB（可根据需要调整）
    fieldSize: 500 * 1024 * 1024  // 字段大小限制
  },
  fileFilter: (req, file, cb) => {
    // 允许常见的视频格式
    const allowedTypes = /mp4|mov|avi|wmv|flv|webm|mkv|m4v|3gp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = file.mimetype && file.mimetype.startsWith('video/');
    
    if (extname || mimetype) {
      cb(null, true);
    } else {
      req.fileValidationError = '只允许上传视频文件（mp4, mov, avi, wmv, flv, webm, mkv, m4v, 3gp）';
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
            return res.status(400).json({ 
              success: false, 
              message: '文件大小不能超过500MB' 
            });
          }
          if (err.code === 'LIMIT_FIELD_SIZE') {
            return res.status(400).json({ 
              success: false, 
              message: '字段大小超过限制' 
            });
          }
          return res.status(400).json({ 
            success: false, 
            message: err.message 
          });
        }
        return res.status(400).json({ 
          success: false, 
          message: err.message 
        });
      }
      next();
    });
  };
};

/**
 * 上传视频文件
 * POST /api/video/upload
 * Body: FormData with field name 'video'
 */
router.post('/upload', optionalAuthenticate, handleUploadError(upload.single('video')), async (req, res) => {
  try {
    // 检查文件验证错误
    if (req.fileValidationError) {
      return res.status(400).json({
        success: false,
        message: req.fileValidationError
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: '请上传视频文件'
      });
    }

    // 获取文件信息
    const fileInfo = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
      uploadedAt: new Date()
    };

    // 计算文件大小（MB）
    const fileSizeMB = (fileInfo.size / (1024 * 1024)).toFixed(2);

    console.log(`✅ 视频上传成功: ${fileInfo.originalName} (${fileSizeMB}MB)`);

    res.json({
      success: true,
      message: '视频上传成功',
      data: {
        fileId: fileInfo.filename,
        filename: fileInfo.filename,
        originalName: fileInfo.originalName,
        mimetype: fileInfo.mimetype,
        size: fileInfo.size,
        sizeMB: fileSizeMB,
        path: fileInfo.path,
        url: `/uploads/videos/${fileInfo.filename}`, // 相对路径，实际使用时需要配置静态文件服务
        uploadedAt: fileInfo.uploadedAt
      }
    });
  } catch (error) {
    console.error('上传视频失败:', error);
    res.status(500).json({
      success: false,
      message: '上传视频失败',
      error: error.message
    });
  }
});

/**
 * 批量上传多个视频文件
 * POST /api/video/upload-multiple
 * Body: FormData with field name 'videos' (multiple files)
 */
router.post('/upload-multiple', optionalAuthenticate, handleUploadError(upload.array('videos', 10)), async (req, res) => {
  try {
    // 检查文件验证错误
    if (req.fileValidationError) {
      return res.status(400).json({
        success: false,
        message: req.fileValidationError
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请上传至少一个视频文件'
      });
    }

    // 处理所有上传的文件
    const uploadedFiles = req.files.map(file => {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
      return {
        fileId: file.filename,
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        sizeMB: fileSizeMB,
        path: file.path,
        url: `/uploads/videos/${file.filename}`,
        uploadedAt: new Date()
      };
    });

    console.log(`✅ 批量上传成功: ${uploadedFiles.length} 个视频文件`);

    res.json({
      success: true,
      message: `成功上传 ${uploadedFiles.length} 个视频文件`,
      data: uploadedFiles,
      count: uploadedFiles.length
    });
  } catch (error) {
    console.error('批量上传视频失败:', error);
    res.status(500).json({
      success: false,
      message: '批量上传视频失败',
      error: error.message
    });
  }
});

/**
 * 获取上传的视频文件信息
 * GET /api/video/info/:filename
 */
router.get('/info/:filename', optionalAuthenticate, (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(__dirname, '../uploads/videos', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: '视频文件不存在'
      });
    }

    const stats = fs.statSync(filePath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    res.json({
      success: true,
      data: {
        filename: filename,
        size: stats.size,
        sizeMB: fileSizeMB,
        createdAt: stats.birthtime,
        modifiedAt: stats.mtime,
        url: `/uploads/videos/${filename}`
      }
    });
  } catch (error) {
    console.error('获取视频信息失败:', error);
    res.status(500).json({
      success: false,
      message: '获取视频信息失败',
      error: error.message
    });
  }
});

/**
 * 删除视频文件
 * DELETE /api/video/:filename
 */
router.delete('/:filename', optionalAuthenticate, (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(__dirname, '../uploads/videos', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: '视频文件不存在'
      });
    }

    fs.unlinkSync(filePath);

    console.log(`✅ 视频文件已删除: ${filename}`);

    res.json({
      success: true,
      message: '视频文件删除成功'
    });
  } catch (error) {
    console.error('删除视频文件失败:', error);
    res.status(500).json({
      success: false,
      message: '删除视频文件失败',
      error: error.message
    });
  }
});

module.exports = router;

