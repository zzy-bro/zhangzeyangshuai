import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import dotenv from 'dotenv'
import authRoutes from './routes/auth.js'
import { errorHandler } from './middleware/errorHandler.js'

// 加载环境变量
dotenv.config()

// 检查关键环境变量
if (!process.env.JWT_SECRET) {
  console.error('❌ 错误: JWT_SECRET 未配置！请在 .env 文件中设置 JWT_SECRET')
  process.exit(1)
}
if (!process.env.JWT_REFRESH_SECRET) {
  console.error('❌ 错误: JWT_REFRESH_SECRET 未配置！请在 .env 文件中设置 JWT_REFRESH_SECRET')
  process.exit(1)
}

console.log('✅ 环境变量检查通过')
console.log('   JWT_SECRET 长度:', process.env.JWT_SECRET.length)
console.log('   JWT_SECRET 前10个字符:', process.env.JWT_SECRET.substring(0, 10))
console.log('   JWT_SECRET 后10个字符:', process.env.JWT_SECRET.substring(process.env.JWT_SECRET.length - 10))
console.log('   JWT_REFRESH_SECRET 长度:', process.env.JWT_REFRESH_SECRET.length)
console.log('   JWT_EXPIRE:', process.env.JWT_EXPIRE || '30m')
console.log('   JWT_REFRESH_EXPIRE:', process.env.JWT_REFRESH_EXPIRE || '7d')
console.log('⚠️  请确保登录和验证时使用相同的JWT_SECRET！')

const app = express()
const PORT = process.env.PORT || 3000

// 中间件
app.use(cors({
  origin: [
    'http://localhost:5173',  // uniapp H5
    'http://localhost:5174',  // Vue3 后台管理系统
    'http://localhost:8080',  // uniapp H5（备用端口）
    'http://localhost:3000',  // 本地测试
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'authorization'],
  preflightContinue: false,
  optionsSuccessStatus: 204
}))

app.use(cookieParser())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// 请求日志中间件（用于调试）
app.use((req, res, next) => {
  if (req.path.startsWith('/api/auth')) {
    const timestamp = new Date().toISOString()
    console.log(`\n========== [${timestamp}] ==========`)
    console.log(`${req.method} ${req.path}`)
    console.log('请求头键:', Object.keys(req.headers))
    console.log('authorization:', req.headers['authorization'] || req.headers['Authorization'] || '未提供')
    console.log('origin:', req.headers['origin'] || '未提供')
    console.log('=====================================\n')
  }
  next()
})

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'API服务器运行正常' })
})

// 路由
app.use('/api/auth', authRoutes)

// 404处理
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: '接口不存在' 
  })
})

// 错误处理
app.use(errorHandler)

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`)
  console.log(`📝 API文档: http://localhost:${PORT}/health`)
  console.log(`🔐 认证接口: http://localhost:${PORT}/api/auth/login`)
})

export default app

