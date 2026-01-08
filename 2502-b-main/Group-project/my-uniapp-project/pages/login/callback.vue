<template>
  <view class="callback-container">
    <view v-if="loading" class="status-text">正在完成第三方登录，请稍候...</view>
    <view v-else-if="error" class="status-text error">{{ error }}</view>
    <view v-else class="status-text success">登录成功，正在跳转...</view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { request } from '@/utils/request.js'

const loading = ref(true)
const error = ref('')

// 解析 URL 查询参数（H5 环境）
const getQueryParam = (key) => {
  if (typeof window === 'undefined') return ''
  const href = window.location.href
  const queryString = href.split('?')[1] || ''
  const searchParams = new URLSearchParams(queryString)
  return searchParams.get(key) || ''
}

onMounted(async () => {
  const type = getQueryParam('type')
  const code = getQueryParam('code')

  if (!type || !code) {
    error.value = '授权信息不完整，请重新登录'
    loading.value = false
    return
  }

  try {
    const res = await request({
      url: '/auth/login/callback',
      method: 'POST',
      data: { type, code },
      needAuth: false,
      showError: false
    })

    if (res && res.success && res.token) {
      uni.setStorageSync('token', res.token)
      if (res.data) {
        uni.setStorageSync('userInfo', res.data)
      }

      uni.showToast({
        title: '登录成功！',
        icon: 'success',
        duration: 1500
      })

      setTimeout(() => {
        uni.switchTab({
          url: '/pages/index/index'
        })
      }, 800)
    } else {
      error.value = res?.message || '第三方登录失败，请重试'
    }
  } catch (e) {
    console.error('第三方登录失败:', e)
    error.value = e.message || '网络错误，请稍后重试'
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.callback-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #4facfe 50%, #00f2fe 100%);
  padding: 40rpx;
}

.status-text {
  font-size: 32rpx;
  color: #ffffff;
  text-align: center;
  line-height: 1.6;
}

.status-text.error {
  color: #ffe4e4;
}

.status-text.success {
  color: #e3fff1;
}
</style>


