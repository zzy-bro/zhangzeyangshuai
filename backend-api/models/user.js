import bcrypt from 'bcryptjs'

/**
 * 用户数据模型
 * 注意：这是内存数据库示例，实际项目中应该使用真实数据库（MongoDB、MySQL等）
 */

// 内存用户存储（实际项目中应该使用数据库）
let users = []

// 初始化默认用户（用于测试）
const initDefaultUsers = async () => {
  // 默认管理员账户
  const adminPassword = await bcrypt.hash('admin123', 10)
  users.push({
    id: '1',
    username: 'admin',
    password: adminPassword,
    email: 'admin@example.com',
    avatar: '',
    role: 'admin',
    createdAt: new Date().toISOString()
  })

  // 默认普通用户
  const userPassword = await bcrypt.hash('user123', 10)
  users.push({
    id: '2',
    username: 'user',
    password: userPassword,
    email: 'user@example.com',
    avatar: '',
    role: 'user',
    createdAt: new Date().toISOString()
  })

  console.log('✅ 默认用户已创建:')
  console.log('   管理员: admin / admin123')
  console.log('   普通用户: user / user123')
}

// 初始化
initDefaultUsers()

/**
 * 获取所有用户
 */
export function getUsers() {
  return users.map(user => ({
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    role: user.role
  }))
}

/**
 * 根据用户名查找用户
 */
export function getUserByUsername(username) {
  return users.find(u => u.username === username)
}

/**
 * 根据ID查找用户
 */
export function getUserById(id) {
  return users.find(u => u.id === id)
}

/**
 * 创建新用户
 */
export function createUser(userData) {
  const newUser = {
    id: String(users.length + 1),
    username: userData.username,
    password: userData.password,
    email: userData.email || '',
    avatar: userData.avatar || '',
    role: userData.role || 'user',
    createdAt: new Date().toISOString()
  }
  users.push(newUser)
  return newUser
}

/**
 * 更新用户信息
 */
export function updateUser(id, userData) {
  const userIndex = users.findIndex(u => u.id === id)
  if (userIndex === -1) {
    return null
  }
  users[userIndex] = { ...users[userIndex], ...userData }
  return users[userIndex]
}

/**
 * 删除用户
 */
export function deleteUser(id) {
  const userIndex = users.findIndex(u => u.id === id)
  if (userIndex === -1) {
    return false
  }
  users.splice(userIndex, 1)
  return true
}

