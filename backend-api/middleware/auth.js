import jwt from 'jsonwebtoken'

/**
 * JWT认证中间件
 * 验证请求头中的token
 */
export const authenticateToken = (req, res, next) => {
  // Express 会将请求头转换为小写，所以直接使用小写
  const authHeader = req.headers['authorization']
  let token = authHeader && authHeader.split(' ')[1] // Bearer TOKEN
  
  // 清理token，移除可能的特殊字符（但保留JWT有效字符）
  if (token) {
    // 移除所有非JWT有效字符（只保留字母、数字、-、_、.）
    token = token.replace(/[^a-zA-Z0-9\-_.]/g, '')
  }

  if (!token) {
    console.log('未提供token')
    console.log('所有请求头键:', Object.keys(req.headers))
    console.log('authorization头:', req.headers['authorization'])
    console.log('Authorization头:', req.headers['Authorization'])
    return res.status(401).json({
      success: false,
      message: '未提供认证令牌'
    })
  }

  // 检查JWT_SECRET是否配置
  if (!process.env.JWT_SECRET) {
    console.error('验证时JWT_SECRET未配置！')
    return res.status(500).json({
      success: false,
      message: '服务器配置错误'
    })
  }

  console.log('收到token验证请求')
  console.log('原始Authorization头:', req.headers['authorization'])
  console.log('提取的Token长度:', token.length)
  console.log('Token前20个字符:', token.substring(0, 20))
  console.log('Token后20个字符:', token.substring(token.length - 20))
  console.log('Token完整内容:', token)
  console.log('Token是否包含逗号:', token.includes(','))
  console.log('Token是否包含空格:', token.includes(' '))
  console.log('验证时使用JWT_SECRET长度:', process.env.JWT_SECRET.length)
  console.log('JWT_SECRET前10个字符:', process.env.JWT_SECRET.substring(0, 10))
  console.log('JWT_SECRET后10个字符:', process.env.JWT_SECRET.substring(process.env.JWT_SECRET.length - 10))

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      // 记录详细错误信息用于调试
      console.error('========== JWT验证失败 ==========')
      console.error('错误类型:', err.name)
      console.error('错误信息:', err.message)
      console.error('收到的Token长度:', token.length)
      console.error('收到的Token前20个字符:', token.substring(0, 20))
      console.error('收到的Token后20个字符:', token.substring(token.length - 20))
      console.error('使用的JWT_SECRET长度:', process.env.JWT_SECRET.length)
      console.error('使用的JWT_SECRET前10个字符:', process.env.JWT_SECRET.substring(0, 10))
      console.error('使用的JWT_SECRET后10个字符:', process.env.JWT_SECRET.substring(process.env.JWT_SECRET.length - 10))
      console.error('================================')
      
      // 根据错误类型返回不同的状态码
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: '令牌已过期'
        })
      }
      if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: '令牌无效'
        })
      }
      
      return res.status(401).json({
        success: false,
        message: '令牌验证失败'
      })
    }
    console.log('✅ Token验证成功，用户:', user.username)
    req.user = user
    next()
  })
}

/**
 * 验证refresh token
 */
export const verifyRefreshToken = (req, res, next) => {
  const { refreshToken } = req.body

  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      message: '未提供刷新令牌'
    })
  }

  jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: '刷新令牌无效或已过期'
      })
    }
    req.user = user
    next()
  })
}

