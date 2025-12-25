/**
 * 统一的API配置
 * uniapp和Vue3项目共享此配置
 */

// 开发环境
const DEV_API_URL = 'http://localhost:3000/api'

// 生产环境（根据实际情况修改）
const PROD_API_URL = 'https://api.yourdomain.com/api'

// 根据环境自动选择API地址
// 在uniapp中可以通过 process.env.NODE_ENV 判断
// 在Vue3中可以通过 import.meta.env.MODE 判断
export const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? PROD_API_URL 
  : DEV_API_URL

// 导出配置对象
export default {
  baseURL: API_BASE_URL,
  timeout: 10000,
  // 其他配置...
}

