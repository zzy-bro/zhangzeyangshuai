<template>
  <div class="login-page">
    <!-- 居中的登录 / 注册区域 -->
    <div class="login-panel">
      <div class="login-card">
        <!-- 标题 -->
        <div class="title-row">
          <div class="title-main">AI 医疗后台</div>
          <div class="title-sub">Intelligent Medical Admin Panel</div>
        </div>

        <!-- 表单切换 -->
        <div class="tab-row">
          <button
            type="button"
            class="tab-button"
            :class="{ active: mode === 'login' }"
            @click="mode = 'login'"
          >
            登录
          </button>
          <button
            type="button"
            class="tab-button"
            :class="{ active: mode === 'register' }"
            @click="mode = 'register'"
          >
            注册
          </button>
        </div>

        <!-- 登录表单 -->
        <form
          v-if="mode === 'login'"
          class="form"
          @submit.prevent="handleLogin"
        >
          <div class="form-item">
            <div class="input-wrapper">
              <span class="input-icon user-icon" />
              <input
                v-model="loginUsername"
                type="text"
                placeholder="请输入用户名"
                autocomplete="username"
              />
            </div>
          </div>
          <div class="form-item">
            <div class="input-wrapper">
              <span class="input-icon password-icon" />
              <input
                v-model="loginPassword"
                type="password"
                placeholder="请输入登录密码"
                autocomplete="current-password"
              />
            </div>
          </div>

          <div v-if="errorMessage" class="error-message">
            {{ errorMessage }}
          </div>

          <button type="submit" class="primary-button" :disabled="loading">
            {{ loading ? '登录中...' : '登录' }}
          </button>

          <div class="tip-row">
            <span>没有账号？</span>
            <button type="button" class="link-button" @click="mode = 'register'">
              先注册
            </button>
          </div>
        </form>

        <!-- 注册表单 -->
        <form
          v-else
          class="form"
          @submit.prevent="handleRegister"
        >
          <div class="form-item">
            <div class="input-wrapper">
              <span class="input-icon user-icon" />
              <input
                v-model="registerUsername"
                type="text"
                placeholder="请输入用户名（3-30位）"
                autocomplete="off"
              />
            </div>
          </div>
          <div class="form-item">
            <div class="input-wrapper">
              <span class="input-icon password-icon" />
              <input
                v-model="registerPassword"
                type="password"
                placeholder="请输入密码（至少6位）"
                autocomplete="new-password"
              />
            </div>
          </div>
          <div class="form-item">
            <div class="input-wrapper">
              <span class="input-icon password-icon" />
              <input
                v-model="registerConfirm"
                type="password"
                placeholder="请再次输入密码"
                autocomplete="new-password"
              />
            </div>
          </div>

          <div v-if="errorMessage" class="error-message">
            {{ errorMessage }}
          </div>

          <button type="submit" class="primary-button" :disabled="loading">
            {{ loading ? '注册中...' : '立即注册' }}
          </button>

          <div class="tip-row">
            <span>已有账号？</span>
            <button type="button" class="link-button" @click="mode = 'login'">
              直接登录
            </button>
          </div>
        </form>
      </div>

      <div class="footer-text">
        技术支持：GoldDim Lab Copyright © 2016–
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { post } from '@/utils/request'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const mode = ref<'login' | 'register'>('login')
const loading = ref(false)
const errorMessage = ref('')

// 登录表单
const loginUsername = ref('')
const loginPassword = ref('')

// 注册表单
const registerUsername = ref('')
const registerPassword = ref('')
const registerConfirm = ref('')

// 如果已登录，重定向到首页
onMounted(() => {
  authStore.syncFromLocalStorage()
  if (authStore.isAuthenticated) {
    router.push('/')
  }
})

const handleLogin = async () => {
  errorMessage.value = ''

  if (!loginUsername.value || !loginPassword.value) {
    errorMessage.value = '请输入用户名和密码'
    return
  }

  loading.value = true
  try {
    await authStore.login(loginUsername.value, loginPassword.value)

    // 如果有 redirect 参数，则登录后跳回原目标路由，否则去首页
    const redirect = (route.query.redirect as string) || '/'
    router.push(redirect)
  } catch (error: unknown) {
    let errorMsg = '登录失败，请检查用户名和密码'
    
    if (error instanceof Error) {
      errorMsg = error.message
      // 如果是连接错误，提供更详细的提示
      if (error.message.includes('无法连接到后端服务器') || error.message.includes('Failed to fetch')) {
        errorMsg = '无法连接到后端服务器，请确保后端服务已启动（默认端口：3000）'
      }
    }
    
    errorMessage.value = errorMsg
    console.error('登录错误:', error)
  } finally {
    loading.value = false
  }
}

const handleRegister = async () => {
  errorMessage.value = ''

  if (!registerUsername.value || !registerPassword.value || !registerConfirm.value) {
    errorMessage.value = '请输入完整的注册信息'
    return
  }

  if (registerUsername.value.length < 3 || registerUsername.value.length > 30) {
    errorMessage.value = '用户名长度需在 3-30 个字符之间'
    return
  }

  if (registerPassword.value.length < 6) {
    errorMessage.value = '密码长度至少 6 位'
    return
  }

  if (registerPassword.value !== registerConfirm.value) {
    errorMessage.value = '两次输入的密码不一致'
    return
  }

  loading.value = true
  try {
    await post('/admin-auth/register', {
      username: registerUsername.value,
      password: registerPassword.value,
    })

    // 注册成功后切回登录，并填充用户名
    loginUsername.value = registerUsername.value
    registerUsername.value = ''
    registerPassword.value = ''
    registerConfirm.value = ''
    errorMessage.value = ''
    mode.value = 'login'
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '注册失败，请稍后重试'
    errorMessage.value = message
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 16px;
  /* 背景图：请将图片保存为 public/login-bg.jpg，或修改为自己的路径 */
  background-image: url('/login-bg.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.login-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 24px;
}

.login-card {
  width: 100%;
  max-width: 720px;
  background: #ffffff;
  border-radius: 24px;
  box-shadow: 0 12px 40px rgba(15, 35, 95, 0.16);
  padding: 40px 72px 36px;
  min-height: 340px;
}

.title-row {
  text-align: center;
  margin-bottom: 28px;
}

.title-main {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 4px;
  color: #0c3c7c;
}

.title-sub {
  margin-top: 6px;
  font-size: 13px;
  letter-spacing: 1px;
  color: #7a8bb0;
}

.tab-row {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.tab-button {
  flex: 1;
  height: 40px;
  border-radius: 999px;
  border: none;
  background: #f3f5fb;
  color: #5e6a90;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.25s, color 0.25s, box-shadow 0.25s;
}

.tab-button.active {
  background: linear-gradient(135deg, #137bff, #2ea8ff);
  color: #ffffff;
  box-shadow: 0 6px 16px rgba(19, 123, 255, 0.35);
}

.form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.form-item {
  width: 100%;
}

.input-wrapper {
  display: flex;
  align-items: center;
  border-radius: 999px;
  border: 1px solid #d8e0f0;
  padding: 0 16px;
  background: #f8f9ff;
  transition: border-color 0.25s, box-shadow 0.25s, background 0.25s;
}

.input-wrapper:focus-within {
  border-color: #2f76ff;
  background: #ffffff;
  box-shadow: 0 0 0 2px rgba(47, 118, 255, 0.12);
}

.input-icon {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  margin-right: 10px;
  position: relative;
}

.user-icon::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, #ffffff, #2f76ff);
}

.password-icon::before {
  content: '';
  position: absolute;
  inset: 2px;
  border-radius: 4px;
  border: 2px solid #2f76ff;
}

.input-wrapper input {
  flex: 1;
  height: 44px;
  border: none;
  outline: none;
  background: transparent;
  font-size: 14px;
  color: #222;
}

.input-wrapper input::placeholder {
  color: #a0aec0;
}

.primary-button {
  margin-top: 4px;
  height: 42px;
  width: 100%;
  border-radius: 999px;
  border: none;
  background: linear-gradient(135deg, #137bff, #2ea8ff);
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 10px 24px rgba(19, 123, 255, 0.35);
  transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.2s;
}

.primary-button:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 12px 28px rgba(19, 123, 255, 0.45);
}

.primary-button:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 8px 20px rgba(19, 123, 255, 0.3);
}

.primary-button:disabled {
  opacity: 0.7;
  cursor: default;
  box-shadow: none;
}

.error-message {
  font-size: 13px;
  color: #e53e3e;
  background: #fff5f5;
  border-radius: 999px;
  padding: 8px 14px;
  text-align: center;
}

.tip-row {
  margin-top: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 13px;
  color: #7a869f;
  gap: 4px;
}

.link-button {
  border: none;
  background: transparent;
  color: #137bff;
  font-size: 13px;
  cursor: pointer;
  padding: 0;
}

.footer-text {
  margin-top: 24px;
  font-size: 12px;
  color: #8a94b2;
}

@media (max-width: 960px) {
  .login-page {
    flex-direction: column;
  }

  .login-illustration {
    display: none;
  }

  .login-panel {
    flex: 1;
    padding-top: 80px;
  }
}
</style>

