import { useAuthStore } from '@/stores/auth'

// API基础URL配置 - 与uniapp项目使用相同的地址
// 通过环境变量 VITE_API_BASE_URL 配置，默认: http://localhost:3000/api
// 如需修改，请同时修改 .env 文件和 uniapp项目的 utils/auth.js、utils/api.js
const getApiBaseUrl = (): string => {
  let apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  if (!apiBaseUrl) {
    apiBaseUrl = 'http://localhost:3000/api'
  } else {
    // 如果环境变量配置了错误的端口（3001），强制改为3000
    apiBaseUrl = apiBaseUrl.replace(':3001', ':3000')
  }
  return apiBaseUrl
}

const API_BASE_URL = getApiBaseUrl()

interface RequestOptions extends RequestInit {
  url: string
  data?: any
  showError?: boolean
}

/**
 * 统一的请求封装
 */
export async function request<T = any>(options: RequestOptions): Promise<T> {
  const authStore = useAuthStore()
  const { url, data, showError = true, ...fetchOptions } = options

  // 构建完整URL
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`

  // 设置请求头（使用可变的对象，便于添加 Authorization）
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(fetchOptions.headers as Record<string, string> | undefined),
  }

  // 添加token
  const token = authStore.getToken()
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  try {
    const response = await fetch(fullUrl, {
      ...fetchOptions,
      headers,
      body: data ? JSON.stringify(data) : fetchOptions.body,
    })

    // 处理401未授权，尝试刷新token
    if (response.status === 401) {
      const newToken = await authStore.refreshAccessToken()
      if (newToken) {
        // 重试请求
        headers['Authorization'] = `Bearer ${newToken}`
        const retryResponse = await fetch(fullUrl, {
          ...fetchOptions,
          headers,
          body: data ? JSON.stringify(data) : fetchOptions.body,
        })
        
        if (!retryResponse.ok) {
          throw new Error(`Request failed: ${retryResponse.statusText}`)
        }
        
        return await retryResponse.json()
      } else {
        // 刷新失败，跳转到登录页
        authStore.logout()
        window.location.href = '/login'
        throw new Error('Token expired, please login again')
      }
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: response.statusText }))
      throw new Error(errorData.message || `Request failed: ${response.statusText}`)
    }

    return await response.json()
  } catch (error: any) {
    if (showError) {
      console.error('Request error:', error)
      // 这里可以添加全局错误提示
      // 例如使用 Element Plus 的 ElMessage
    }
    throw error
  }
}

/**
 * GET请求
 */
export function get<T = any>(url: string, options?: Omit<RequestOptions, 'url' | 'method'>): Promise<T> {
  return request<T>({ ...options, url, method: 'GET' })
}

/**
 * POST请求
 */
export function post<T = any>(url: string, data?: any, options?: Omit<RequestOptions, 'url' | 'method' | 'data'>): Promise<T> {
  return request<T>({ ...options, url, method: 'POST', data })
}

/**
 * PUT请求
 */
export function put<T = any>(url: string, data?: any, options?: Omit<RequestOptions, 'url' | 'method' | 'data'>): Promise<T> {
  return request<T>({ ...options, url, method: 'PUT', data })
}

/**
 * DELETE请求
 */
export function del<T = any>(url: string, options?: Omit<RequestOptions, 'url' | 'method'>): Promise<T> {
  return request<T>({ ...options, url, method: 'DELETE' })
}

