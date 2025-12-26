// API基础URL配置
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

interface RequestOptions extends RequestInit {
  url: string
  data?: any
  showError?: boolean
}

/**
 * 统一的请求封装
 */
export async function request<T = any>(options: RequestOptions): Promise<T> {
  const { url, data, showError = true, ...fetchOptions } = options

  // 构建完整URL
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`

  // 设置请求头
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(fetchOptions.headers as Record<string, string> | undefined),
  }

  try {
    const response = await fetch(fullUrl, {
      ...fetchOptions,
      headers,
      body: data ? JSON.stringify(data) : fetchOptions.body,
    })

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

