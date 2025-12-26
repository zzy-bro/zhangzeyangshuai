/**
 * 会话管理模块
 * 用于单点登录（SSO）
 * 
 * 注意：生产环境建议使用 Redis 等持久化存储
 * 这里使用内存存储作为示例
 */

// 内存存储：userId -> { token, refreshToken, userInfo, loginTime, lastActiveTime }
const sessions = new Map()

/**
 * 创建会话
 * @param {string} userId 用户ID
 * @param {string} token Access Token
 * @param {string} refreshToken Refresh Token
 * @param {object} userInfo 用户信息
 * @returns {object} 会话信息
 */
export function createSession(userId, token, refreshToken, userInfo) {
  const session = {
    userId,
    token,
    refreshToken,
    userInfo,
    loginTime: new Date(),
    lastActiveTime: new Date()
  }
  
  sessions.set(userId, session)
  console.log(`✅ 会话已创建: userId=${userId}, username=${userInfo.username}`)
  
  return session
}

/**
 * 获取会话
 * @param {string} userId 用户ID
 * @returns {object|null} 会话信息
 */
export function getSession(userId) {
  const session = sessions.get(userId)
  if (session) {
    // 更新最后活跃时间
    session.lastActiveTime = new Date()
  }
  return session
}

/**
 * 根据 token 查找会话
 * @param {string} token Access Token
 * @returns {object|null} 会话信息
 */
export function getSessionByToken(token) {
  // 清理 token（与中间件保持一致）
  const cleanToken = token ? token.replace(/[^a-zA-Z0-9\-_.]/g, '') : token
  
  for (const [userId, session] of sessions.entries()) {
    // 也清理会话中的 token 进行比较
    const sessionToken = session.token ? session.token.replace(/[^a-zA-Z0-9\-_.]/g, '') : session.token
    
    if (sessionToken === cleanToken) {
      session.lastActiveTime = new Date()
      console.log(`🔍 找到会话: userId=${userId}, username=${session.userInfo?.username}`)
      return session
    }
  }
  
  console.log(`⚠️ 未找到匹配的会话，token前20字符:`, cleanToken ? cleanToken.substring(0, 20) : 'null')
  console.log(`⚠️ 当前会话总数: ${sessions.size}`)
  return null
}

/**
 * 更新会话的 token
 * @param {string} userId 用户ID
 * @param {string} newToken 新的 Access Token
 */
export function updateSessionToken(userId, newToken) {
  const session = sessions.get(userId)
  if (session) {
    session.token = newToken
    session.lastActiveTime = new Date()
    console.log(`✅ 会话token已更新: userId=${userId}`)
    return true
  }
  return false
}

/**
 * 删除会话
 * @param {string} userId 用户ID
 */
export function deleteSession(userId) {
  const deleted = sessions.delete(userId)
  if (deleted) {
    console.log(`✅ 会话已删除: userId=${userId}`)
  }
  return deleted
}

/**
 * 获取所有活跃会话
 * @returns {Array} 会话列表
 */
export function getAllSessions() {
  return Array.from(sessions.values())
}

/**
 * 清理过期会话（可选，用于定期清理）
 * @param {number} maxAge 最大存活时间（毫秒），默认 7 天
 */
export function cleanExpiredSessions(maxAge = 7 * 24 * 60 * 60 * 1000) {
  const now = new Date()
  let cleaned = 0
  
  for (const [userId, session] of sessions.entries()) {
    if (now - session.lastActiveTime > maxAge) {
      sessions.delete(userId)
      cleaned++
    }
  }
  
  if (cleaned > 0) {
    console.log(`✅ 已清理 ${cleaned} 个过期会话`)
  }
  
  return cleaned
}

