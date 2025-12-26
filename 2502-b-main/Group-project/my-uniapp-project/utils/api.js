/**
 * API请求封装
 */

// API基础URL
const API_BASE_URL = 'http://localhost:3000/api'

/**
 * 统一的请求方法
 * @param {Object} options 请求配置
 * @returns {Promise} 请求结果
 */
export function request(options) {
  return new Promise((resolve, reject) => {
    const {
      url,
      method = 'GET',
      data = {},
      header = {},
      showLoading = false,
      showError = true,
    } = options

    // 显示加载提示
    if (showLoading) {
      uni.showLoading({
        title: '加载中...',
        mask: true,
      })
    }


    // 设置默认请求头
    if (!header['Content-Type']) {
      header['Content-Type'] = 'application/json'
    }

    // 发起请求
    uni.request({
      url: url.startsWith('http') ? url : `${API_BASE_URL}${url}`,
      method,
      data,
      header,
      success: async (res) => {
        // 隐藏加载提示
        if (showLoading) {
          uni.hideLoading()
        }

        // 处理401未授权
        if (res.statusCode === 401) {
          handleError(res, showError)
          reject(new Error('未授权访问'))
          return
        }

        // 处理其他状态码
        if (res.statusCode === 200) {
          resolve(res.data)
        } else {
          handleError(res, showError)
          reject(new Error(res.data?.message || `请求失败: ${res.statusCode}`))
        }
      },
      fail: (err) => {
        // 隐藏加载提示
        if (showLoading) {
          uni.hideLoading()
        }
        handleError(err, showError)
        reject(err)
      },
    })
  })
}

/**
 * 错误处理
 */
function handleError(error, showError) {
  if (showError) {
    let message = '请求失败，请稍后重试'
    
    if (error.statusCode) {
      switch (error.statusCode) {
        case 400:
          message = '请求参数错误'
          break
        case 401:
          message = '未授权访问'
          break
        case 403:
          message = '没有权限访问'
          break
        case 404:
          message = '请求的资源不存在'
          break
        case 500:
          message = '服务器错误'
          break
        default:
          message = error.data?.message || `请求失败: ${error.statusCode}`
      }
    } else if (error.errMsg) {
      if (error.errMsg.includes('timeout')) {
        message = '请求超时，请检查网络'
      } else if (error.errMsg.includes('fail')) {
        message = '网络连接失败，请检查网络'
      }
    }

    uni.showToast({
      title: message,
      icon: 'none',
      duration: 2000,
    })
  }
}

/**
 * GET请求
 */
export function get(url, params = {}, options = {}) {
  // 将params拼接到url
  if (Object.keys(params).length > 0) {
    const queryString = Object.keys(params)
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
      .join('&')
    url += (url.includes('?') ? '&' : '?') + queryString
  }
  return request({
    url,
    method: 'GET',
    ...options,
  })
}

/**
 * POST请求
 */
export function post(url, data = {}, options = {}) {
  return request({
    url,
    method: 'POST',
    data,
    ...options,
  })
}

/**
 * PUT请求
 */
export function put(url, data = {}, options = {}) {
  return request({
    url,
    method: 'PUT',
    data,
    ...options,
  })
}

/**
 * DELETE请求
 */
export function del(url, options = {}) {
  return request({
    url,
    method: 'DELETE',
    ...options,
  })
}

/**
 * 文件上传
 */
export function upload(url, filePath, name = 'file', formData = {}, options = {}) {
  return new Promise((resolve, reject) => {
    const header = {}

    uni.uploadFile({
      url: url.startsWith('http') ? url : `${API_BASE_URL}${url}`,
      filePath,
      name,
      formData,
      header,
      success: (res) => {
        try {
          const data = JSON.parse(res.data)
          if (res.statusCode === 200) {
            resolve(data)
          } else {
            reject(new Error(data.message || '上传失败'))
          }
        } catch (e) {
          reject(new Error('响应数据解析失败'))
        }
      },
      fail: (err) => {
        reject(err)
      },
      ...options,
    })
  })
}

