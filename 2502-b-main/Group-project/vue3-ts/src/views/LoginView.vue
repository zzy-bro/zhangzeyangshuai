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

        <!-- 标题下方显示当前模式 -->
        <div v-if="mode === 'login'" class="mode-indicator">
          登录
        </div>
        <div v-else class="mode-indicator">
          注册
        </div>

        <!-- 登录表单 -->
        <form
          v-if="mode === 'login'"
          class="form"
          @submit.prevent="handleLogin"
        >
          <!-- 登录方式切换 -->
          <div class="login-type-switch">
            <button
              type="button"
              class="login-type-btn"
              :class="{ active: loginType === 'password' }"
              @click="loginType = 'password'"
            >
              密码登录
            </button>
            <button
              type="button"
              class="login-type-btn"
              :class="{ active: loginType === 'sms' }"
              @click="loginType = 'sms'"
            >
              验证码登录
            </button>
          </div>

          <!-- 密码登录表单 -->
          <template v-if="loginType === 'password'">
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
          </template>

          <!-- 手机号验证码登录表单 -->
          <template v-else>
            <div class="form-item">
              <div class="input-wrapper">
                <span class="input-icon phone-icon" />
                <input
                  v-model="phoneNumber"
                  type="tel"
                  placeholder="请输入手机号"
                  autocomplete="tel"
                />
              </div>
            </div>
            <div class="form-item">
              <div class="verify-code-wrapper">
                <div class="input-wrapper verify-code-input">
                  <span class="input-icon code-icon" />
                  <input
                    v-model="verifyCode"
                    type="text"
                    placeholder="请输入验证码"
                    autocomplete="one-time-code"
                  />
                </div>
                <button
                  type="button"
                  class="send-code-btn"
                  :disabled="sendCodeLoading || codeCountdown > 0"
                  @click="sendVerifyCode"
                >
                  {{ sendCodeLoading ? '发送中...' : codeCountdown > 0 ? `${codeCountdown}秒后重发` : '获取验证码' }}
                </button>
              </div>
            </div>
          </template>

          <div v-if="errorMessage" class="error-message">
            {{ errorMessage }}
          </div>

          <button type="submit" class="primary-button" :disabled="loading">
            {{ loading ? '登录中...' : '登录' }}
          </button>

          <div class="tip-row">
            <span>没有账号？</span>
            <button type="button" class="link-button" @click="switchToRegister">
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
            <button type="button" class="link-button" @click="switchToLogin">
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
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { post } from '@/utils/request'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const mode = ref<'login' | 'register'>('login')
const loginType = ref<'password' | 'sms'>('password') // 登录方式：密码登录 / 验证码登录
const loading = ref(false)
const errorMessage = ref('')

// 登录表单
const loginUsername = ref('')
const loginPassword = ref('')

// 手机号验证码登录
const phoneNumber = ref('')
const verifyCode = ref('')
const sendCodeLoading = ref(false)
const codeCountdown = ref(0) // 倒计时（秒）
let countdownTimer: ReturnType<typeof setInterval> | null = null

// 注册表单
const registerUsername = ref('')
const registerPassword = ref('')
const registerConfirm = ref('')

// 切换到注册页面
function switchToRegister() {
  mode.value = 'register'
  errorMessage.value = ''
  // 清空登录表单
  loginUsername.value = ''
  loginPassword.value = ''
  phoneNumber.value = ''
  verifyCode.value = ''
}

// 切换到登录页面
function switchToLogin() {
  mode.value = 'login'
  loginType.value = 'password'
  errorMessage.value = ''
  // 清空注册表单
  registerUsername.value = ''
  registerPassword.value = ''
  registerConfirm.value = ''
}

// 如果已登录，重定向到首页
onMounted(() => {
  authStore.syncFromLocalStorage()
  if (authStore.isAuthenticated) {
    router.push('/')
  }
})

const handleLogin = async () => {
  errorMessage.value = ''

  // 根据登录类型选择不同的登录方式
  if (loginType.value === 'sms') {
    // 验证码登录
    await handleSmsLogin()
  } else {
    // 密码登录
    await handlePasswordLogin()
  }
}

// 密码登录
const handlePasswordLogin = async () => {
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

// 验证码登录
const handleSmsLogin = async () => {
  if (!phoneNumber.value) {
    errorMessage.value = '请输入手机号'
    return
  }

  if (!verifyCode.value) {
    errorMessage.value = '请输入验证码'
    return
  }

  // 验证手机号格式
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(phoneNumber.value)) {
    errorMessage.value = '请输入正确的手机号'
    return
  }

  loading.value = true
  try {
    interface LoginByCodeResponse {
      success: boolean
      message: string
      token: string
      user: {
        id: string
        username: string
        phone?: string
        email?: string
        status?: string
        lastLogin?: Date
      }
    }

    const response = await post<LoginByCodeResponse>('/login/verify', {
      phoneNumber: phoneNumber.value,
      code: verifyCode.value
    })

    if (response.success && response.token) {
      // 保存token和用户信息（与login方法保持一致）
      // 直接设置localStorage（authStore会自动同步）
      localStorage.setItem('sso_token', response.token)

      if (response.user) {
        localStorage.setItem('sso_user_info', JSON.stringify(response.user))
      }

      // 登录成功后，重置手动登出标志
      localStorage.removeItem('sso_manual_logout')

      // 手动触发authStore同步（因为直接操作了localStorage）
      authStore.syncFromLocalStorage()

      // 通知其他窗口token已更新（与login方法保持一致）
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('sso_token_channel')
        channel.postMessage({
          type: 'token_updated',
          key: 'sso_token',
          value: response.token,
          userInfo: response.user
        })
        channel.close()
      }

      // 如果有 redirect 参数，则登录后跳回原目标路由，否则去首页
      const redirect = (route.query.redirect as string) || '/'
      router.push(redirect)
    } else {
      errorMessage.value = response.message || '登录失败'
    }
  } catch (error: unknown) {
    let errorMsg = '验证码登录失败，请检查验证码是否正确'

    if (error instanceof Error) {
      errorMsg = error.message
      // 如果是连接错误，提供更详细的提示
      if (error.message.includes('无法连接到后端服务器') || error.message.includes('Failed to fetch')) {
        errorMsg = '无法连接到后端服务器，请确保后端服务已启动（默认端口：3000）'
      }
    }

    errorMessage.value = errorMsg
    console.error('验证码登录错误:', error)
  } finally {
    loading.value = false
  }
}

// 发送验证码
const sendVerifyCode = async () => {
  if (!phoneNumber.value) {
    errorMessage.value = '请输入手机号'
    return
  }

  // 验证手机号格式
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(phoneNumber.value)) {
    errorMessage.value = '请输入正确的手机号（11位数字）'
    return
  }

  // 如果正在倒计时，不允许重复发送
  if (codeCountdown.value > 0) {
    return
  }

  sendCodeLoading.value = true
  errorMessage.value = ''

  try {
    const response = await post<{
      success: boolean
      message: string
      code?: string // 开发环境可能返回验证码
    }>('/login/send', {
      phoneNumber: phoneNumber.value
    })

    if (response.success) {
      // 开发环境显示验证码（方便测试）
      if (response.code) {
        alert(`验证码已发送！\n\n开发环境验证码：${response.code}\n（生产环境不会显示）`)
      } else {
        alert('验证码已发送，请查收短信')
      }

      // 开始倒计时（60秒）
      codeCountdown.value = 60
      if (countdownTimer) {
        clearInterval(countdownTimer)
      }
      countdownTimer = setInterval(() => {
        codeCountdown.value--
        if (codeCountdown.value <= 0) {
          if (countdownTimer) {
            clearInterval(countdownTimer)
            countdownTimer = null
          }
        }
      }, 1000)
    } else {
      errorMessage.value = response.message || '发送验证码失败'
    }
  } catch (error: unknown) {
    let errorMsg = '发送验证码失败，请稍后重试'

    if (error instanceof Error) {
      errorMsg = error.message
      // 如果是连接错误，提供更详细的提示
      if (error.message.includes('无法连接到后端服务器') || error.message.includes('Failed to fetch')) {
        errorMsg = '无法连接到后端服务器，请确保后端服务已启动（默认端口：3000）'
      }
    }

    errorMessage.value = errorMsg
    console.error('发送验证码错误:', error)
  } finally {
    sendCodeLoading.value = false
  }
}

// 清理定时器
onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
})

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

.mode-indicator {
  text-align: center;
  font-size: 20px;
  font-weight: 600;
  color: #0c3c7c;
  margin-bottom: 24px;
  letter-spacing: 2px;
}

.login-type-switch {
  display: flex;
  gap: 8px;
  margin-bottom: 18px;
  padding: 4px;
  background: #f3f5fb;
  border-radius: 12px;
}

.login-type-btn {
  flex: 1;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: #5e6a90;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.25s, color 0.25s;
}

.login-type-btn.active {
  background: #ffffff;
  color: #137bff;
  box-shadow: 0 2px 8px rgba(19, 123, 255, 0.15);
  font-weight: 500;
}

.verify-code-wrapper {
  display: flex;
  gap: 12px;
}

.verify-code-input {
  flex: 1;
}

.send-code-btn {
  flex-shrink: 0;
  height: 44px;
  padding: 0 20px;
  border-radius: 999px;
  border: 1px solid #d8e0f0;
  background: #ffffff;
  color: #137bff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s;
  white-space: nowrap;
}

.send-code-btn:hover:not(:disabled) {
  border-color: #137bff;
  background: #f0f7ff;
  box-shadow: 0 2px 8px rgba(19, 123, 255, 0.15);
}

.send-code-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.send-code-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: #f3f5fb;
  color: #a0aec0;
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

.phone-icon::before {
  content: '📱';
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
}

.code-icon::before {
  content: '🔑';
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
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

