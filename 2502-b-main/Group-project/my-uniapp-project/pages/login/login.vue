<template>
  <view class="login-container">
    <view class="login-box">
      <view class="login-title">用户登录</view>
      <view class="login-form">
        <view class="form-item">
          <input
            v-model="username"
            type="text"
            placeholder="请输入用户名"
            class="input"
            :disabled="loading"
          />
        </view>
        <view class="form-item">
          <input
            v-model="password"
            type="password"
            placeholder="请输入密码"
            class="input"
            :disabled="loading"
          />
        </view>
        <view v-if="errorMessage" class="error-message">
          {{ errorMessage }}
        </view>
        <button
          class="login-button"
          :disabled="loading || !username || !password"
          @click="handleLogin"
        >
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { login, isAuthenticated } from '@/utils/auth.js'

const username = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

// 检查是否已登录（单点登录：如果Vue3已登录，这里也应该自动登录）
onMounted(() => {
  // #ifdef H5
  if (isAuthenticated()) {
    // 已登录，直接跳转到首页
    uni.switchTab({
      url: '/pages/index/index',
    })
  }
  // #endif
})

const handleLogin = async () => {
  if (!username.value || !password.value) {
    errorMessage.value = '请输入用户名和密码'
    return
  }

  errorMessage.value = ''
  loading.value = true

  try {
    await login(username.value, password.value)
    // 登录成功，跳转到首页
    uni.showToast({
      title: '登录成功',
      icon: 'success',
    })
    setTimeout(() => {
      uni.switchTab({
        url: '/pages/index/index',
      })
    }, 1500)
  } catch (error) {
    errorMessage.value = error.message || '登录失败，请检查用户名和密码'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 40rpx;
}

.login-box {
  width: 100%;
  max-width: 600rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 60rpx 40rpx;
  box-shadow: 0 20rpx 80rpx rgba(0, 0, 0, 0.1);
}

.login-title {
  text-align: center;
  font-size: 48rpx;
  font-weight: 600;
  color: #333;
  margin-bottom: 60rpx;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 30rpx;
}

.form-item {
  width: 100%;
}

.input {
  width: 100%;
  height: 88rpx;
  padding: 0 30rpx;
  border: 2rpx solid #e5e5ea;
  border-radius: 12rpx;
  font-size: 28rpx;
  background: #f8f9fa;
  box-sizing: border-box;
}

.input:focus {
  border-color: #667eea;
  background: #fff;
}

.error-message {
  color: #f56565;
  font-size: 24rpx;
  text-align: center;
  padding: 20rpx;
  background: #fed7d7;
  border-radius: 12rpx;
}

.login-button {
  width: 100%;
  height: 88rpx;
  background: #667eea;
  color: #fff;
  border: none;
  border-radius: 12rpx;
  font-size: 32rpx;
  font-weight: 600;
  margin-top: 20rpx;
}

.login-button:disabled {
  opacity: 0.6;
}
</style>

