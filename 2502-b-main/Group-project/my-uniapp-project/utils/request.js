/**
 * uni-app 请求工具
 * 统一处理请求、token、错误处理
 */
import { API_BASE_URL } from './config.js'

const BASE_URL = 'http://localhost:3000/api'; // 后端API基础地址

/**
 * 统一请求方法
 * @param {Object} options 请求配置
 * @param {String} options.url 请求路径（相对路径）
 * @param {String} options.method 请求方法 GET/POST/PUT/DELETE
 * @param {Object} options.data 请求数据
 * @param {Boolean} options.needAuth 是否需要认证（默认true）
 * @param {Boolean} options.showLoading 是否显示加载提示（默认true）
 * @param {Boolean} options.showError 是否显示错误提示（默认true）
 */
export function request(options) {
  return new Promise((resolve, reject) => {
    const { 
      url, 
      method = 'GET', 
      data = {}, 
      needAuth = true,
      showLoading = true,
      showError = true
    } = options;

    // 标记是否显示了loading，确保配对使用
    let loadingShown = false;

    // 统一的隐藏loading函数
    const hideLoadingSafe = () => {
      if (showLoading && loadingShown) {
        try {
          uni.hideLoading();
          loadingShown = false;
        } catch (e) {
          console.warn('hideLoading失败:', e);
        }
      }
    };

    try {
      // 获取token - 直接读取两个KEY，确保兼容
      let token = '';
      if (needAuth) {
        try {
          // 优先读取 sso_token（新KEY）
          token = uni.getStorageSync('sso_token') || '';
          // 如果新KEY没有，读取旧KEY：token
          if (!token) {
            token = uni.getStorageSync('token') || '';
            // 如果从旧KEY读到，同步到新KEY
            if (token) {
              uni.setStorageSync('sso_token', token);
              console.log('✅ 从旧KEY读取token并同步到新KEY');
            }
          }
          // H5环境下，也检查localStorage
          // #ifdef H5
          if (!token && typeof localStorage !== 'undefined') {
            token = localStorage.getItem('sso_token') || localStorage.getItem('token') || '';
            if (token) {
              // 同步到uni.storage
              uni.setStorageSync('sso_token', token);
              uni.setStorageSync('token', token);
            }
          }
          // #endif
        } catch (e) {
          console.error('获取token失败:', e);
          token = '';
        }
      }

      // 构建请求头
      const header = {
        'Content-Type': 'application/json',
      };
      if (token && needAuth) {
        header['Authorization'] = `Bearer ${token}`;
      }

      // 显示加载提示（可选）
      if (showLoading) {
        try {
          uni.showLoading({
            title: '处理中...',
            mask: true,
          });
          loadingShown = true;
        } catch (e) {
          console.warn('showLoading失败:', e);
        }
      }

      uni.request({
        url: BASE_URL + url,
        method: method,
        data: data,
        header: header,
        success: (res) => {
          // 确保隐藏loading
          hideLoadingSafe();

          // HTTP状态码检查
          if (res.statusCode === 200 || res.statusCode === 201) {
            const result = res.data;

            // 业务状态检查
            if (result.success === false) {
              // 业务失败
              const errorMsg = result.message || '请求失败';
              if (showError) {
                uni.showToast({
                  title: errorMsg,
                  icon: 'none',
                  duration: 2000,
                });
              }
              reject(result);
            } else {
              // 成功
              resolve(result);
            }
          } else if (res.statusCode === 401) {
            // 未授权，清除token并跳转登录
            uni.removeStorageSync('token');
            uni.removeStorageSync('userInfo');
            uni.removeStorageSync('userProfile');
            uni.removeStorageSync('currentUserId');
            if (showError) {
              uni.showToast({
                title: '登录已过期，请重新登录',
                icon: 'none',
              });
            }
            setTimeout(() => {
              uni.reLaunch({
                url: '/pages/login/login',
              });
            }, 1500);
            reject(res.data);
          } else {
            // 其他HTTP错误
            const errorMsg = res.data?.message || `请求失败(${res.statusCode})`;
            if (showError) {
              uni.showToast({
                title: errorMsg,
                icon: 'none',
              });
            }
            reject(res.data);
          }
        },
        fail: (err) => {
          // 确保隐藏loading
          hideLoadingSafe();
          
          console.error('请求失败:', err);
          const errorMsg = err.errMsg || '网络请求失败，请检查网络连接';
          if (showError) {
            uni.showToast({
              title: errorMsg.includes('timeout') ? '请求超时，请重试' : '网络请求失败，请检查网络连接',
              icon: 'none',
              duration: 2000,
            });
          }
          reject(err);
        },
      });
    } catch (error) {
      // 如果发生异常，确保隐藏loading
      hideLoadingSafe();
      console.error('请求异常:', error);
      reject(error);
    }
  });
}

/**
 * GET请求
 */
export function get(url, data = {}, needAuth = true) {
  return request({ url, method: 'GET', data, needAuth });
}

/**
 * POST请求
 */
export function post(url, data = {}, needAuth = true) {
  return request({ url, method: 'POST', data, needAuth });
}

/**
 * PUT请求
 */
export function put(url, data = {}, needAuth = true) {
  return request({ url, method: 'PUT', data, needAuth });
}

/**
 * DELETE请求
 */
export function del(url, data = {}, needAuth = true) {
  return request({ url, method: 'DELETE', data, needAuth });
}

// 默认导出request函数（兼容性）
export default request;

