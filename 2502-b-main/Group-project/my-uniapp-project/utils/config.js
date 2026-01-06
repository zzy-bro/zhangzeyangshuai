/**
 * 应用配置
 * 根据运行环境自动切换API地址
 * 
 * Android基座运行时，localhost指向设备本身，需要使用开发机器的IP地址
 * 
 * 配置方式：
 * 1. 在开发机器上运行：ipconfig (Windows) 或 ifconfig (Mac/Linux) 查看IP地址
 * 2. 确保开发机器和Android设备在同一局域网
 * 3. 修改下面的 DEV_MACHINE_IP 为你的开发机器IP地址
 * 
 * 示例：
 * - Windows: 通常是 192.168.x.x 或 10.0.x.x
 * - Mac: 通常是 192.168.x.x
 */

// 开发机器IP地址（请修改为你的实际IP）
const DEV_MACHINE_IP = '192.168.1.100' // ⚠️ 请修改为你的开发机器IP地址
const DEV_PORT = 3000

// 获取运行平台和API地址
let platform = 'unknown'
let API_BASE_URL = ''
let SOCKET_URL = ''

// #ifdef H5
platform = 'h5'
API_BASE_URL = `http://localhost:${DEV_PORT}/api`
SOCKET_URL = `http://localhost:${DEV_PORT}`
// #endif

// #ifndef H5
// #ifdef APP-PLUS
platform = 'app'
// APP环境：优先从存储读取，如果没有则使用默认IP
let apiBaseUrl = ''
try {
  const storedUrl = uni.getStorageSync('API_BASE_URL')
  // 检查存储的地址是否有效（不是natapp等旧地址）
  if (storedUrl && storedUrl.trim()) {
    // 如果包含natapp或无效地址，清除它
    if (storedUrl.includes('natapp') || storedUrl.includes('127.0.0.1:80') || !storedUrl.includes('http')) {
      console.warn('⚠️ 检测到无效的API地址，已清除:', storedUrl)
      uni.removeStorageSync('API_BASE_URL')
      apiBaseUrl = `http://${DEV_MACHINE_IP}:${DEV_PORT}/api`
    } else {
      apiBaseUrl = storedUrl.trim()
      console.log('📦 从存储读取API地址:', apiBaseUrl)
    }
  }
} catch (e) {
  console.warn('读取API_BASE_URL失败:', e)
}

if (!apiBaseUrl) {
  apiBaseUrl = `http://${DEV_MACHINE_IP}:${DEV_PORT}/api`
  console.warn('⚠️ 使用默认API地址:', apiBaseUrl)
  console.warn('⚠️ 如果连接失败，请检查以下事项：')
  console.warn('   1. DEV_MACHINE_IP是否正确（当前:', DEV_MACHINE_IP, ')')
  console.warn('   2. 开发机器和Android设备是否在同一WiFi')
  console.warn('   3. 后端服务是否在运行（http://localhost:3000）')
  console.warn('   4. 防火墙是否允许3000端口')
  console.warn('   5. 如果使用natapp，请清除存储: uni.removeStorageSync("API_BASE_URL")')
}
API_BASE_URL = apiBaseUrl
SOCKET_URL = API_BASE_URL.replace('/api', '')
// #endif

// #ifdef MP
platform = 'mp'
API_BASE_URL = `http://${DEV_MACHINE_IP}:${DEV_PORT}/api`
SOCKET_URL = `http://${DEV_MACHINE_IP}:${DEV_PORT}`
// #endif
// #endif

// 输出配置信息（仅在开发环境）
if (typeof console !== 'undefined') {
  console.log(`📱 运行平台: ${platform || 'unknown'}`)
  console.log(`🌐 API地址: ${API_BASE_URL}`)
  console.log(`🔌 Socket地址: ${SOCKET_URL}`)
}

export {
  API_BASE_URL,
  SOCKET_URL,
  DEV_MACHINE_IP,
  DEV_PORT,
  platform
}

