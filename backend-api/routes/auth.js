import express from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { authenticateToken, verifyRefreshToken } from '../middleware/auth.js'
import { getUsers, getUserByUsername, createUser } from '../models/user.js'
import { createSession, getSession, getSessionByToken, updateSessionToken, deleteSession, getAllSessions } from '../models/session.js'

const router = express.Router()

/**
 * 用户登录
 * POST /api/auth/login
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body

    // 验证输入
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: '用户名和密码不能为空'
      })
    }

    // 查找用户（这里使用内存数据库，实际项目中应该从数据库查询）
    const user = getUserByUsername(username)

    if (!user) {
      return res.status(401).json({
        success: false,
        message: '用户名或密码错误'
      })
    }

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password)
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: '用户名或密码错误'
      })
    }

    // 检查JWT_SECRET是否配置
    if (!process.env.JWT_SECRET) {
      console.error('登录时JWT_SECRET未配置！')
      return res.status(500).json({
        success: false,
        message: '服务器配置错误'
      })
    }

    // 生成JWT token
    const tokenExpire = process.env.JWT_EXPIRE ? `${process.env.JWT_EXPIRE}s` : '30m'
    console.log('========== 生成Token ==========')
    console.log('用户:', username)
    console.log('过期时间:', tokenExpire)
    console.log('使用的JWT_SECRET长度:', process.env.JWT_SECRET.length)
    console.log('使用的JWT_SECRET前10个字符:', process.env.JWT_SECRET.substring(0, 10))
    console.log('使用的JWT_SECRET后10个字符:', process.env.JWT_SECRET.substring(process.env.JWT_SECRET.length - 10))
    
    const token = jwt.sign(
      { 
        id: user.id, 
        username: user.username,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: tokenExpire }
    )
    
    console.log('✅ Token生成成功')
    console.log('Token长度:', token.length)
    console.log('Token前20个字符:', token.substring(0, 20))
    console.log('Token后20个字符:', token.substring(token.length - 20))
    console.log('================================')

    // 生成refresh token
    const refreshToken = jwt.sign(
      { 
        id: user.id, 
        username: user.username 
      },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
    )

    // 返回用户信息（不包含密码）
    const userInfo = {
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      role: user.role
    }

    // 创建会话（用于单点登录）
    console.log('📝 登录：创建会话，userId:', user.id, 'token长度:', token.length)
    createSession(user.id, token, refreshToken, userInfo)
    console.log('✅ 登录：会话已创建')

    // 设置 Cookie（用于单点登录）
    // 生产环境：如果部署在同一域名下，Cookie 可以共享
    // 开发环境：不同端口的 Cookie 是隔离的
    const cookieOptions = {
      httpOnly: false, // 设置为 false，允许前端 JavaScript 读取
      secure: process.env.NODE_ENV === 'production', // 生产环境使用 HTTPS
      sameSite: 'lax', // 允许跨站点请求
      maxAge: 30 * 60 * 1000 // 30分钟（与 token 过期时间一致）
    }
    
    // 生产环境：如果部署在同一域名下，设置 domain
    if (process.env.NODE_ENV === 'production' && process.env.COOKIE_DOMAIN) {
      cookieOptions.domain = process.env.COOKIE_DOMAIN
    } else if (process.env.NODE_ENV === 'development') {
      // 开发环境：尝试设置 localhost（但不同端口仍然隔离）
      cookieOptions.domain = 'localhost'
    }
    
    res.cookie('sso_token', token, cookieOptions)
    
    res.json({
      success: true,
      token,
      refreshToken,
      user: userInfo
    })
  } catch (error) {
    console.error('登录错误:', error)
    res.status(500).json({
      success: false,
      message: '登录失败，请稍后重试'
    })
  }
})

/**
 * 验证token
 * GET /api/auth/validate
 */
router.get('/validate', authenticateToken, async (req, res) => {
  try {
    // 从token中获取用户信息
    const { id, username } = req.user

    // 从请求头中提取 token（用于检查会话）
    const authHeader = req.headers['authorization']
    let token = authHeader && authHeader.split(' ')[1]
    
    // 清理 token（与中间件保持一致）
    if (token) {
      token = token.replace(/[^a-zA-Z0-9\-_.]/g, '')
    }
    
    // 检查会话是否存在（用于单点登录）
    // 如果会话不存在，说明用户已在其他地方登出
    if (token) {
      console.log('🔍 Token验证：开始查找会话，token长度:', token.length, '前20:', token.substring(0, 20))
      const session = getSessionByToken(token)
      console.log('🔍 Token验证：查找结果:', session ? '找到会话' : '未找到会话')
      if (!session) {
        console.log('⚠️ Token验证：会话不存在，用户可能已在其他地方登出')
        return res.status(401).json({
          success: false,
          valid: false,
          message: '会话已失效，请重新登录',
          sessionExpired: true  // 标记为会话失效
        })
      }
      console.log('✅ Token验证：会话有效，用户:', session.userInfo?.username)
    }

    // 查找用户（实际项目中应该从数据库查询）
    const user = getUserByUsername(username)

    if (!user) {
      return res.status(401).json({
        success: false,
        message: '用户不存在'
      })
    }

    // 返回用户信息
    const userInfo = {
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      role: user.role
    }

    res.json({
      success: true,
      valid: true,
      user: userInfo
    })
  } catch (error) {
    console.error('Token验证错误:', error)
    res.status(500).json({
      success: false,
      message: '验证失败'
    })
  }
})

/**
 * 检查当前登录状态（用于单点登录）
 * GET /api/auth/check
 * 这个接口用于检查是否有其他客户端已登录
 * 可以通过 userId 或 token 来检查
 */
router.get('/check', async (req, res) => {
  try {
    // 方式1：通过 token 检查（从请求头或 Cookie）
    const authHeader = req.headers['authorization']
    let token = authHeader && authHeader.split(' ')[1]
    
    // 如果请求头没有，尝试从 Cookie 读取
    if (!token && req.cookies && req.cookies.sso_token) {
      token = req.cookies.sso_token
    }
    
    if (token) {
      // 验证 token
      if (!process.env.JWT_SECRET) {
        return res.json({
          success: true,
          loggedIn: false,
          message: '服务器配置错误'
        })
      }
      
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const session = getSessionByToken(token)
        
        if (session) {
          return res.json({
            success: true,
            loggedIn: true,
            user: session.userInfo,
            hasSession: true
          })
        }
        
        // 如果会话不存在，但 token 有效，说明可能是新登录
        const user = getUserByUsername(decoded.username)
        if (user) {
          return res.json({
            success: true,
            loggedIn: true,
            user: {
              id: user.id,
              username: user.username,
              email: user.email,
              avatar: user.avatar,
              role: user.role
            },
            hasSession: false
          })
        }
      } catch (err) {
        // Token 无效或过期
        return res.json({
          success: true,
          loggedIn: false,
          message: err.name === 'TokenExpiredError' ? '令牌已过期' : '令牌无效'
        })
      }
    }
    
    // 方式2：通过 userId 检查（查询参数）
    const userId = req.query.userId
    if (userId) {
      const session = getSession(userId)
      if (session) {
        return res.json({
          success: true,
          loggedIn: true,
          user: session.userInfo,
          hasSession: true
        })
      }
    }
    
    res.json({
      success: true,
      loggedIn: false,
      message: '未登录'
    })
  } catch (error) {
    console.error('检查登录状态错误:', error)
    res.status(500).json({
      success: false,
      message: '检查失败'
    })
  }
})

/**
 * 同步登录状态（用于单点登录）
 * POST /api/auth/sync
 * 当 Vue3 启动时，可以通过这个接口检查是否有其他客户端（如 UniApp）已登录
 * 如果检测到有效会话，返回 token 和用户信息
 * 
 * 注意：开发环境下，不同端口的 Cookie 是隔离的，所以通过查询活跃会话来实现同步
 */
router.post('/sync', async (req, res) => {
  try {
    console.log('收到同步请求，检查活跃会话...')
    
    // 方式1：尝试从 Cookie 读取 token（生产环境，同一域名下）
    const cookieToken = req.cookies && req.cookies.sso_token
    
    if (cookieToken) {
      console.log('从 Cookie 读取到 token')
      try {
        // 验证 token
        const decoded = jwt.verify(cookieToken, process.env.JWT_SECRET)
        const session = getSessionByToken(cookieToken)
        
        if (session) {
          console.log('找到会话，返回 token:', session.userInfo?.username)
          return res.json({
            success: true,
            synced: true,
            token: session.token,
            refreshToken: session.refreshToken,
            user: session.userInfo
          })
        }
        
        // 如果会话不存在，但 token 有效，创建会话
        const user = getUserByUsername(decoded.username)
        if (user) {
          const userInfo = {
            id: user.id,
            username: user.username,
            email: user.email,
            avatar: user.avatar,
            role: user.role
          }
          
          // 生成新的 refresh token（如果需要）
          const refreshToken = jwt.sign(
            { id: user.id, username: user.username },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
          )
          
          createSession(user.id, cookieToken, refreshToken, userInfo)
          
          return res.json({
            success: true,
            synced: true,
            token: cookieToken,
            refreshToken: refreshToken,
            user: userInfo
          })
        }
      } catch (err) {
        console.log('Cookie token 验证失败:', err.message)
        // Token 无效或过期，清除 Cookie
        res.clearCookie('sso_token')
      }
    }
    
    // 方式2：查询所有活跃会话（开发环境，不同端口 Cookie 隔离时使用）
    // 返回最新的活跃会话（如果有）
    const allSessions = getAllSessions()
    
    if (allSessions.length > 0) {
      // 返回最新的会话（最后活跃时间最新的）
      const latestSession = allSessions.sort((a, b) => 
        new Date(b.lastActiveTime) - new Date(a.lastActiveTime)
      )[0]
      
      // 验证 token 是否仍然有效
      try {
        jwt.verify(latestSession.token, process.env.JWT_SECRET)
        console.log('找到活跃会话，返回 token:', latestSession.userInfo?.username)
        return res.json({
          success: true,
          synced: true,
          token: latestSession.token,
          refreshToken: latestSession.refreshToken,
          user: latestSession.userInfo
        })
      } catch (err) {
        console.log('活跃会话的 token 已过期，删除会话')
        deleteSession(latestSession.userId)
      }
    }
    
    console.log('没有可同步的登录状态')
    res.json({
      success: true,
      synced: false,
      message: '没有可同步的登录状态'
    })
  } catch (error) {
    console.error('同步登录状态错误:', error)
    res.status(500).json({
      success: false,
      message: '同步失败'
    })
  }
})

/**
 * 刷新token
 * POST /api/auth/refresh
 */
router.post('/refresh', verifyRefreshToken, async (req, res) => {
  try {
    const { id, username } = req.user

    // 查找用户获取角色信息
    const user = getUserByUsername(username)
    const userRole = user ? user.role : 'user'

    // 生成新的access token
    const token = jwt.sign(
      { 
        id, 
        username,
        role: userRole
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '30m' }
    )

    // 更新会话中的 token
    updateSessionToken(id, token)
    
    // 更新 Cookie
    res.cookie('sso_token', token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 60 * 1000
    })

    res.json({
      success: true,
      token
    })
  } catch (error) {
    console.error('Token刷新错误:', error)
    res.status(500).json({
      success: false,
      message: '刷新失败'
    })
  }
})

/**
 * 用户注册（可选功能）
 * POST /api/auth/register
 */
router.post('/register', async (req, res) => {
  try {
    const { username, password, email } = req.body

    // 验证输入
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: '用户名和密码不能为空'
      })
    }

    // 检查用户是否已存在
    if (getUserByUsername(username)) {
      return res.status(400).json({
        success: false,
        message: '用户名已存在'
      })
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10)

    // 创建用户
    const newUser = createUser({
      username,
      password: hashedPassword,
      email: email || '',
      role: 'user'
    })

    res.status(201).json({
      success: true,
      message: '注册成功',
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email
      }
    })
  } catch (error) {
    console.error('注册错误:', error)
    res.status(500).json({
      success: false,
      message: '注册失败，请稍后重试'
    })
  }
})

/**
 * 用户登出（可选功能）
 * POST /api/auth/logout
 */
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // 删除会话（用于单点登录）
    if (req.user && req.user.id) {
      deleteSession(req.user.id)
    }
    
    // 清除 Cookie
    res.clearCookie('sso_token')
    
    res.json({
      success: true,
      message: '登出成功'
    })
  } catch (error) {
    console.error('登出错误:', error)
    res.json({
      success: true,
      message: '登出成功'
    })
  }
})

/**
 * 诊断端点 - 检查JWT配置（仅用于调试）
 * GET /api/auth/debug
 */
router.get('/debug', (req, res) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]
  
  // 尝试验证token
  let tokenValid = false
  let tokenError = null
  if (token && process.env.JWT_SECRET) {
    try {
      // 使用已导入的jwt模块
      jwt.verify(token, process.env.JWT_SECRET)
      tokenValid = true
    } catch (err) {
      tokenError = {
        name: err.name,
        message: err.message
      }
    }
  }
  
  res.json({
    success: true,
    debug: {
      hasJWTSecret: !!process.env.JWT_SECRET,
      jwtSecretLength: process.env.JWT_SECRET?.length || 0,
      jwtSecretPreview: process.env.JWT_SECRET ? 
        `${process.env.JWT_SECRET.substring(0, 10)}...${process.env.JWT_SECRET.substring(process.env.JWT_SECRET.length - 10)}` : 
        '未配置',
      jwtSecretFull: process.env.JWT_SECRET || '未配置', // 仅用于调试，生产环境应移除
      hasToken: !!token,
      tokenLength: token?.length || 0,
      tokenPreview: token ? 
        `${token.substring(0, 20)}...${token.substring(token.length - 20)}` : 
        '未提供',
      tokenFull: token || '未提供', // 仅用于调试，生产环境应移除
      tokenValid: tokenValid,
      tokenError: tokenError,
      tokenExpire: process.env.JWT_EXPIRE || '30m',
      timestamp: new Date().toISOString()
    }
  })
})

export default router

