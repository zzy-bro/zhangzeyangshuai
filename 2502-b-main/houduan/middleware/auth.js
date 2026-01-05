const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// 获取User模型（延迟获取，确保模型已注册）
const getUser = () => {
  return mongoose.model('User');
};

/**
 * 认证中间件 - 验证JWT token并设置req.user
 */
const authenticate = async (req, res, next) => {
  try {
    // 从请求头获取token
    const tokenHeader = req.headers.authorization;
    
    if (!tokenHeader) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌'
      });
    }
    
    // 检查token格式 (Bearer token)
    const parts = tokenHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({
        success: false,
        message: '认证令牌格式无效'
      });
    }
    
    const token = parts[1];
    
    // 验证token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your-secret-key'
    );
    
    // 查找用户
    const user = await getUser().findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '用户不存在或已被删除'
      });
    }
    
    // 检查用户状态
    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: '用户账号已被禁用'
      });
    }
    
    // 将用户信息添加到请求对象
    req.user = {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role
    };
    
    // 保存解码的token信息
    req.tokenData = decoded;
    
    next();
  } catch (error) {
    // 处理token验证错误
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: '认证令牌已过期'
      });
    } else if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: '无效的认证令牌'
      });
    }
    
    res.status(500).json({
      success: false,
      message: '认证失败',
      error: error.message
    });
  }
};

/**
 * 可选认证中间件 - 尝试认证但不强制要求
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    // 从请求头获取token
    const tokenHeader = req.headers.authorization;
    
    if (!tokenHeader) {
      // 如果没有提供token，继续请求但不设置user
      return next();
    }
    
    // 检查token格式
    const parts = tokenHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      // 格式错误，继续请求但不设置user
      return next();
    }
    
    const token = parts[1];
    
    // 验证token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your-secret-key'
    );
    
    // 查找用户
    const user = await getUser().findById(decoded.userId);
    if (user && user.status === 'active') {
      req.user = {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      };
      req.tokenData = decoded;
    }
    
    next();
  } catch (error) {
    // token验证失败，继续请求但不设置user
    next();
  }
};

module.exports = { authenticate, optionalAuthenticate };