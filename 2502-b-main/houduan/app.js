// 加载环境变量
require('dotenv').config();
// 导入依赖
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const http = require('http');

// 导入模型以确保它们被注册
require('./models/User');
require('./models/AdminUser'); // 管理员用户模型（用于 vue3-ts，映射到 users-ht 集合）
require('./models/IdCardVerify');
require('./models/VerificationCode');
require('./models/TrackingEvent');
require('./models/Message'); // 消息模型
require('./models/Consultation'); // 咨询记录模型
require('./models/Staff'); // 员工模型

const idcardRoutes = require('./routes/idcard');
const chatRoutes = require('./routes/chat');
const authRoutes = require('./routes/auth');
const adminAuthRoutes = require('./routes/admin-auth'); // 管理员认证路由（用于 vue3-ts）
const trackingRoutes = require('./routes/tracking');
const videoRoutes = require('./routes/video'); // 视频上传路由
const staffRoutes = require('./routes/staff'); // 员工管理路由
const loginRoutes = require('./routes/login'); // 登录验证码相关路由
// 支付路由（如果需要可以取消注释并安装 alipay-sdk）
// const payRoutes = require('./routes/pay');

// 创建Express应用
const app = express();
// 创建 HTTP 服务器（用于 Socket.IO）
const server = http.createServer(app);
// 从环境变量获取端口，默认使用8001端口以避免冲突
const port = process.env.PORT || 3000;

// 中间件 - 增加请求体大小限制以支持大图片上传（50MB）
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 配置静态文件服务 - 用于访问上传的文件
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 请求日志中间件
app.use((req, res, next) => {
  console.log(`📝 ${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// 解决CORS跨域问题 - 必须在所有路由之前
app.use((req, res, next) => {
  const origin = req.headers.origin;

  // 允许的前端地址（支持通过环境变量配置）
  // 默认允许常见的开发端口，也可以通过环境变量 ALLOWED_ORIGINS 配置（多个地址用逗号分隔）
  const defaultOrigins = [
    'http://localhost:5174', // Vue3 管理端（Vite默认端口）
    'http://localhost:5173', // uniapp H5 端或其他前端（Vite默认端口）
    'http://localhost:3000', // 如果前端和后端在同一端口
    'http://127.0.0.1:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
    'https://bee-chalcographic-unsharply.ngrok-free.dev', // ngrok 前端域名
  ];
  
  // 从环境变量读取额外允许的源（多个地址用逗号分隔）
  const envOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',').map(org => org.trim())
    : [];
  
  const allowedOrigins = [...defaultOrigins, ...envOrigins];

  // 开发环境：允许所有localhost和127.0.0.1的请求（方便调试）
  // 生产环境：只允许配置的源
  if (process.env.NODE_ENV === 'development') {
    // 开发环境：允许所有localhost、127.0.0.1和配置的源
    if (origin && (
      origin.includes('localhost') || 
      origin.includes('127.0.0.1') || 
      allowedOrigins.includes(origin)
    )) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }
  } else {
    // 生产环境：只允许配置的源
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }
  }
  
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24小时
  
  // 处理预检请求
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});

// 连接 MongoDB
let dbConnected = false;
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    dbConnected = true;
    console.log('✅ 已成功连接到 Atlas 数据库');
    
    // 检查连接状态
    const db = mongoose.connection;
    console.log(`📊 数据库名称: ${db.name}`);
    console.log(`🔗 连接主机: ${db.host}`);
    console.log(`🎯 连接端口: ${db.port}`);
  })
  .catch(err => {
    console.error('❌ 数据库连接失败:', err.message);
    console.log('⚠️  服务器将继续运行，但数据库相关功能将不可用');
  });

// 定义一个简单的数据模型
const TestSchema = new mongoose.Schema({
  name: String,
  message: String,
  createdAt: { type: Date, default: Date.now }
});
const TestModel = mongoose.model('Test', TestSchema);

// 测试路由 - 创建测试数据
app.get('/test', async (req, res) => {
  if (!dbConnected) {
    return res.status(503).json({
      success: false,
      message: '数据库未连接，请检查 MONGODB_URI 配置'
    });
  }
  
  try {
    const testDoc = new TestModel({
      name: '团队测试用户',
      message: '这是一条测试数据，证明数据库连接成功！'
    });
    await testDoc.save();
    
    res.json({
      success: true,
      message: '测试数据创建成功！',
      data: testDoc
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 获取所有测试数据
app.get('/data', async (req, res) => {
  if (!dbConnected) {
    return res.status(503).json({
      success: false,
      message: '数据库未连接，请检查 MONGODB_URI 配置'
    });
  }
  
  try {
    const allData = await TestModel.find();
    res.json({
      success: true,
      count: allData.length,
      data: allData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 新增POST路由 - 创建自定义数据
app.post('/data', async (req, res) => {
  if (!dbConnected) {
    return res.status(503).json({
      success: false,
      message: '数据库未连接，请检查 MONGODB_URI 配置'
    });
  }
  
  try {
    // 从请求体中获取数据
    const { name, message } = req.body;
    
    // 验证必要字段
    if (!name || !message) {
      return res.status(400).json({
        success: false,
        message: '请提供 name 和 message 字段'
      });
    }
    
    // 创建新的数据记录
    const newData = new TestModel({
      name,
      message
    });
    
    await newData.save();
    
    res.status(201).json({
      success: true,
      message: '数据创建成功！',
      data: newData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 健康检查路由
app.get('/health', (req, res) => {
  res.json({
    status: '🟢 服务正常',
    database: dbConnected ? '🟢 已连接' : '🔴 未连接',
    timestamp: new Date().toISOString()
  });
});

// 身份证实名认证
app.use('/api/idcard', idcardRoutes);
// 聊天相关路由
app.use('/api/chat', chatRoutes);
// 认证相关路由（登录、注册）- 用于 uniapp，数据存储到 users 集合
app.use('/api/auth', authRoutes);
// 管理员认证相关路由（登录、注册）- 用于 vue3-ts 后台管理，数据存储到 users-ht 集合
app.use('/api/admin-auth', adminAuthRoutes);
// 埋点统计相关路由
app.use('/api/tracking', trackingRoutes);
// 视频上传相关路由
app.use('/api/video', videoRoutes);
// 员工管理相关路由
app.use('/api/staff', staffRoutes);
// 登录验证码相关路由
app.use('/api/login', loginRoutes);
// 支付相关路由（如果需要可以取消注释并安装 alipay-sdk）
// app.use('/api/pay', payRoutes);

// 删除测试数据路由 - 删除所有测试数据
app.delete('/data', async (req, res) => {
  if (!dbConnected) {
    return res.status(503).json({
      success: false,
      message: '数据库未连接，请检查 MONGODB_URI 配置'
    });
  }
  
  try {
    const result = await TestModel.deleteMany({});
    res.json({
      success: true,
      message: `成功删除 ${result.deletedCount} 条测试数据！`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 动态集合处理函数
function setupCollectionRoutes(collectionName) {
  // 获取集合模型（动态创建）
  const getCollectionModel = () => {
    // 如果模型已存在，直接返回
    if (mongoose.models[collectionName]) {
      return mongoose.models[collectionName];
    }
    
    // 创建通用模式
    const Schema = new mongoose.Schema({
      name: String,
      message: String,
      createdAt: { type: Date, default: Date.now },
      // 允许存储任意字段
      [Symbol('__any__')]: mongoose.Schema.Types.Mixed
    }, { strict: false });
    
    return mongoose.model(collectionName, Schema, collectionName);
  };

  // GET - 获取集合所有数据（暂时不需要认证以便测试）
  app.get(`/${collectionName}`, (req, res, next) => next(), async (req, res) => {
    if (!dbConnected) {
      return res.status(503).json({
        success: false,
        message: '数据库未连接，请检查 MONGODB_URI 配置'
      });
    }
    
    try {
      const Model = getCollectionModel();
      const data = await Model.find(req.query);
      res.json({
        success: true,
        count: data.length,
        data: data
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // POST - 创建新数据（暂时不需要认证以便测试）
  app.post(`/${collectionName}`, (req, res, next) => next(), async (req, res) => {
    if (!dbConnected) {
      return res.status(503).json({
        success: false,
        message: '数据库未连接，请检查 MONGODB_URI 配置'
      });
    }
    
    try {
      const Model = getCollectionModel();
      const newData = new Model(req.body);
      await newData.save();
      
      res.status(201).json({
        success: true,
        message: '数据创建成功！',
        data: newData
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // PUT - 更新指定ID的数据（暂时不需要认证以便测试）
  app.put(`/${collectionName}/:id`, (req, res, next) => next(), async (req, res) => {
    if (!dbConnected) {
      return res.status(503).json({
        success: false,
        message: '数据库未连接，请检查 MONGODB_URI 配置'
      });
    }
    
    try {
      const Model = getCollectionModel();
      const { id } = req.params;
      
      const updatedData = await Model.findByIdAndUpdate(
        id,
        req.body,
        { new: true, runValidators: true }
      );
      
      if (!updatedData) {
        return res.status(404).json({
          success: false,
          message: '未找到指定ID的数据'
        });
      }
      
      res.json({
        success: true,
        message: '数据更新成功！',
        data: updatedData
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });

  // DELETE - 删除指定ID的数据（暂时不需要认证以便测试）
  app.delete(`/${collectionName}/:id`, (req, res, next) => next(), async (req, res) => {
    if (!dbConnected) {
      return res.status(503).json({
        success: false,
        message: '数据库未连接，请检查 MONGODB_URI 配置'
      });
    }
    
    try {
      const Model = getCollectionModel();
      const { id } = req.params;
      
      const deletedData = await Model.findByIdAndDelete(id);
      
      if (!deletedData) {
        return res.status(404).json({
          success: false,
          message: '未找到指定ID的数据'
        });
      }
      
      res.json({
        success: true,
        message: '数据删除成功！'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  });
}

// 为所有MongoDB集合设置路由
const collections = ['zxx', 'zzy','zxxx'];
collections.forEach(collection => setupCollectionRoutes(collection));

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('错误:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || '服务器内部错误',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在'
  });
});

// 初始化 Socket.IO
const { initSocketIO } = require('./socket');
const io = initSocketIO(server);

// 启动服务器，使用配置的端口
server.listen(port, () => {
  console.log(`🚀 服务器运行在 http://localhost:${port}`);
  console.log(`📊 健康检查: http://localhost:${port}/health`);
  console.log(`🔌 Socket.IO 服务已启动`);
});

// 导出 io 实例供其他模块使用
module.exports = { app, server, io };