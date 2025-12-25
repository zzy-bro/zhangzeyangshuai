<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()

// 暗色模式状态
const isDark = ref(false)

// 消息列表显示状态
const showMessages = ref(false)

// 个人信息下拉菜单显示状态
const showUserMenu = ref(false)

// 示例消息数据
const messages = ref([
  { id: 1, title: '新患者预约', content: '患者张三预约了明天的门诊', time: '10分钟前', unread: true },
  { id: 2, title: '系统通知', content: '系统将在今晚进行维护', time: '1小时前', unread: true },
  { id: 3, title: '预约提醒', content: '您有3个待处理的预约', time: '2小时前', unread: false },
])

// 切换暗色模式
const toggleDarkMode = () => {
  isDark.value = !isDark.value
  if (isDark.value) {
    document.documentElement.classList.add('dark')
    localStorage.setItem('theme', 'dark')
  } else {
    document.documentElement.classList.remove('dark')
    localStorage.setItem('theme', 'light')
  }
}

// 初始化主题
onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme === 'dark') {
    isDark.value = true
    document.documentElement.classList.add('dark')
  }
})

// 点击外部关闭下拉菜单
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  if (!target.closest('.user-menu-wrapper') && !target.closest('.user-btn')) {
    showUserMenu.value = false
  }
  if (!target.closest('.messages-dropdown') && !target.closest('.messages-btn')) {
    showMessages.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})

// 处理菜单项点击
const handleMenuClick = (action: string) => {
  showUserMenu.value = false
  if (action === 'logout') {
    // 退出登录
    const authStore = useAuthStore()
    authStore.logout()
    router.push('/login')
  } else if (action === 'settings') {
    // 这里可以添加跳转到设置页面的逻辑
    console.log('打开设置')
  } else if (action === 'profile') {
    // 这里可以添加跳转到个人资料页面的逻辑
    console.log('打开个人资料')
  }
}
</script>

<template>
  <div class="content">
    <header class="topbar">
      <div class="search">
        <svg class="search-icon" viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M8.5 2a6.5 6.5 0 0 1 5.174 10.39l3.468 3.468a1 1 0 1 1-1.414 1.414l-3.468-3.468A6.5 6.5 0 1 1 8.5 2Zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z"
            fill="currentColor"
          />
        </svg>
        <input type="text" placeholder="搜索" />
      </div>
      <div class="top-actions">
        <!-- 亮暗色切换按钮 -->
        <button
          class="icon-btn"
          aria-label="toggle theme"
          @click="toggleDarkMode"
          :title="isDark ? '切换到亮色模式' : '切换到暗色模式'"
        >
          {{ isDark ? '☀️' : '🌙' }}
        </button>

        <!-- 消息按钮 -->
        <div class="messages-wrapper">
          <button
            class="icon-btn messages-btn"
            aria-label="messages"
            @click.stop="showMessages = !showMessages"
            :class="{ 'has-unread': messages.some(m => m.unread) }"
          >
            💬
            <span v-if="messages.some(m => m.unread)" class="badge">{{ messages.filter(m => m.unread).length }}</span>
          </button>

          <!-- 消息下拉列表 -->
          <div v-if="showMessages" class="messages-dropdown">
            <div class="dropdown-header">
              <h3>消息</h3>
              <button class="clear-btn" @click="messages = messages.map(m => ({ ...m, unread: false }))">全部已读</button>
            </div>
            <div class="messages-list">
              <div
                v-for="message in messages"
                :key="message.id"
                class="message-item"
                :class="{ unread: message.unread }"
                @click="message.unread = false"
              >
                <div class="message-content">
                  <div class="message-title">{{ message.title }}</div>
                  <div class="message-text">{{ message.content }}</div>
                  <div class="message-time">{{ message.time }}</div>
                </div>
                <span v-if="message.unread" class="unread-dot"></span>
              </div>
              <div v-if="messages.length === 0" class="empty-messages">暂无消息</div>
            </div>
          </div>
        </div>

        <!-- 个人信息按钮 -->
        <div class="user-menu-wrapper">
          <button
            class="user-btn"
            aria-label="user"
            @click.stop="showUserMenu = !showUserMenu"
          >
            <div class="user-avatar">👤</div>
            <span class="user-name">叶**</span>
            <span class="chevron">▼</span>
          </button>

          <!-- 个人信息下拉菜单 -->
          <div v-if="showUserMenu" class="user-dropdown">
            <div class="dropdown-item" @click="handleMenuClick('profile')">
              <span class="item-icon">👤</span>
              <span>个人</span>
            </div>
            <div class="dropdown-item" @click="handleMenuClick('settings')">
              <span class="item-icon">⚙️</span>
              <span>设置</span>
            </div>
            <div class="dropdown-item" @click="handleMenuClick('logout')">
              <span class="item-icon">🚪</span>
              <span>退出</span>
            </div>
          </div>
        </div>
      </div>
    </header>

    <section class="dashboard-grid">
      <div class="panel-grid">
        <div class="card appointments span-2">
          <div class="card-header">
            <div class="title">预约</div>
            <div class="filters">
              <button class="chip active">全部</button>
              <button class="chip">男性</button>
              <button class="chip">女性</button>
              <button class="chip light">今天</button>
            </div>
          </div>
          <div class="empty">
            <div class="empty-icon">👥</div>
            <div class="empty-title">暂不预约</div>
            <div class="empty-subtitle">您当前没有任何预约</div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="title">患者</div>
            <span class="chip light">本月</span>
          </div>
          <div class="empty small">
            <div class="empty-icon">👥</div>
            <div class="empty-title">暂无预约</div>
            <div class="empty-subtitle">您当前没有任何预约</div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="title">科室</div>
            <span class="chip light">本月</span>
          </div>
          <div class="empty small">
            <div class="empty-icon">🗂️</div>
            <div class="empty-title">暂无预约</div>
            <div class="empty-subtitle">您当前没有任何预约</div>
          </div>
        </div>

        <div class="card span-2">
          <div class="card-header">
            <div class="title">预约就诊记录</div>
          </div>
          <div class="empty">
            <div class="empty-icon">📖</div>
            <div class="empty-title">暂无就诊记录</div>
            <div class="empty-subtitle">您当前没有任何预约</div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="title">患者性别</div>
          </div>
          <div class="pill-grid">
            <div class="pill">
              <span class="pill-icon green">♀</span>
              <div>
                <div class="pill-title">女性</div>
                <div class="pill-subtitle">暂无预约</div>
              </div>
            </div>
            <div class="pill">
              <span class="pill-icon blue">♂</span>
              <div>
                <div class="pill-title">男性</div>
                <div class="pill-subtitle">暂无预约</div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="title">医生与护士</div>
          </div>
          <div class="pill-grid">
            <div class="pill">
              <span class="pill-icon green">医</span>
              <div>
                <div class="pill-title">医生</div>
                <div class="pill-subtitle">暂无预约</div>
              </div>
            </div>
            <div class="pill">
              <span class="pill-icon gray">护</span>
              <div>
                <div class="pill-title">护士</div>
                <div class="pill-subtitle">暂无预约</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="stat-column">
        <div class="stat-card">
          <div class="stat-label">患者总数</div>
          <div class="stat-value">暂无预约</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">预约总数</div>
          <div class="stat-value">暂无预约</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">空闲诊室</div>
          <div class="stat-value">暂无预约</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">救护车参数</div>
          <div class="stat-value">暂无预约</div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.content {
  padding: 22px 26px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  padding: 10px 14px;
  border-radius: 14px;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.06);
  min-width: 280px;
}

.search input {
  border: none;
  outline: none;
  flex: 1;
  font-size: 14px;
  background: transparent;
}

.search-icon {
  width: 16px;
  height: 16px;
  color: #9aa29a;
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.icon-btn {
  border: none;
  background: #fff;
  border-radius: 12px;
  padding: 10px;
  font-size: 16px;
  cursor: pointer;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.06);
  transition: all 0.2s ease;
  position: relative;
}

.icon-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
}

/* 消息按钮样式 */
.messages-wrapper {
  position: relative;
}

.messages-btn {
  position: relative;
}

.messages-btn .badge {
  position: absolute;
  top: -4px;
  right: -4px;
  background: #ff4444;
  color: white;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
}

.messages-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  min-width: 320px;
  max-width: 400px;
  max-height: 500px;
  z-index: 1000;
  overflow: hidden;
}

.dropdown-header {
  padding: 16px;
  border-bottom: 1px solid #eef1eb;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dropdown-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #2d2f31;
}

.clear-btn {
  border: none;
  background: transparent;
  color: #2f9b52;
  font-size: 12px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s ease;
}

.clear-btn:hover {
  background: #e8f4eb;
}

.messages-list {
  max-height: 400px;
  overflow-y: auto;
}

.message-item {
  padding: 12px 16px;
  border-bottom: 1px solid #f5f7f4;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  transition: background 0.2s ease;
  position: relative;
}

.message-item:hover {
  background: #f8faf8;
}

.message-item.unread {
  background: #f0f8f4;
}

.message-item:last-child {
  border-bottom: none;
}

.message-content {
  flex: 1;
}

.message-title {
  font-weight: 600;
  font-size: 14px;
  color: #2d2f31;
  margin-bottom: 4px;
}

.message-text {
  font-size: 13px;
  color: #6e736c;
  margin-bottom: 4px;
  line-height: 1.4;
}

.message-time {
  font-size: 11px;
  color: #99a29b;
}

.unread-dot {
  width: 8px;
  height: 8px;
  background: #2f9b52;
  border-radius: 50%;
  margin-top: 6px;
  flex-shrink: 0;
}

.empty-messages {
  padding: 40px 16px;
  text-align: center;
  color: #99a29b;
  font-size: 14px;
}

/* 个人信息按钮样式 */
.user-menu-wrapper {
  position: relative;
}

.user-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  border: none;
  background: #fff;
  border-radius: 12px;
  padding: 8px 12px;
  cursor: pointer;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.06);
  transition: all 0.2s ease;
}

.user-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #e8f4eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.user-name {
  font-size: 14px;
  color: #2d2f31;
  font-weight: 500;
}

.chevron {
  font-size: 10px;
  color: #6e736c;
  transition: transform 0.2s ease;
}

.user-btn:hover .chevron {
  transform: translateY(2px);
}

.user-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  min-width: 160px;
  z-index: 1000;
  overflow: hidden;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  transition: background 0.2s ease;
  color: #2d2f31;
  font-size: 14px;
}

.dropdown-item:hover {
  background: #f8faf8;
}

.dropdown-item:last-child {
  border-top: 1px solid #eef1eb;
  color: #ff4444;
}

.item-icon {
  font-size: 16px;
  width: 20px;
  text-align: center;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 2fr 0.9fr;
  gap: 16px;
}

.panel-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.stat-column {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.card,
.stat-card {
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
  border: 1px solid #eef1eb;
}

.appointments {
  height: 260px;
  background: linear-gradient(135deg, #f5fbf6, #f2f6f2);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.title {
  font-weight: 700;
  font-size: 16px;
}

.filters {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.chip {
  border: 1px solid #e3e7e1;
  background: #fff;
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12px;
  color: #5c625b;
  cursor: pointer;
}

.chip.active {
  background: #2f9b52;
  color: #fff;
  border-color: #2f9b52;
}

.chip.light {
  background: #f2f5f1;
  color: #5c625b;
}

.empty {
  height: calc(100% - 40px);
  display: grid;
  place-items: center;
  text-align: center;
  color: #6e736c;
}

.empty.small {
  height: auto;
  padding: 14px 0;
}

.empty-icon {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #e7f4eb;
  display: grid;
  place-items: center;
  margin: 0 auto 8px;
  color: #2f9b52;
  font-size: 18px;
}

.empty-title {
  font-weight: 700;
  color: #2f9b52;
  margin-bottom: 4px;
}

.empty-subtitle {
  font-size: 13px;
  color: #7a8078;
}

.span-2 {
  grid-column: span 2;
}

.pill-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.pill {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 10px;
  background: #f6f8f4;
  border-radius: 12px;
}

.pill-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-weight: 700;
  color: #fff;
}

.pill-icon.green {
  background: #35b15a;
}

.pill-icon.blue {
  background: #2f7bd9;
}

.pill-icon.gray {
  background: #7a8088;
}

.pill-title {
  font-weight: 700;
  color: #3a4037;
}

.pill-subtitle {
  color: #7a8078;
  font-size: 13px;
}

.stat-card {
  min-height: 100px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  background: linear-gradient(145deg, #f7fbf7, #f0f5f0);
}

.stat-label {
  font-size: 14px;
  color: #4b5148;
}

.stat-value {
  font-weight: 700;
  color: #2f9b52;
}

@media (max-width: 1100px) {
  .app-shell {
    grid-template-columns: 200px 1fr;
  }

  .dashboard-grid {
    grid-template-columns: 1fr;
  }

  .stat-column {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .stat-card {
    flex: 1 1 200px;
  }
}

@media (max-width: 820px) {
  .app-shell {
    grid-template-columns: 1fr;
  }

  .sidebar {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .nav {
    flex-direction: row;
    flex-wrap: wrap;
  }
}

/* 暗色模式样式 - 深蓝色背景，亮白色字体 */
:global(.dark) .content {
  background: transparent !important;
  color: #ffffff !important;
}

:global(.dark) .card,
:global(.dark) .stat-card {
  background: #1e2a3a !important;
  border-color: #253447 !important;
  color: #ffffff !important;
}

:global(.dark) .appointments {
  background: linear-gradient(135deg, #1e2a3a, #16202d) !important;
}

:global(.dark) .title,
:global(.dark) .stat-label,
:global(.dark) .stat-value {
  color: #ffffff !important;
}

:global(.dark) .chip {
  background: #253447 !important;
  border-color: #2d3f54 !important;
  color: #ffffff !important;
}

:global(.dark) .chip.active {
  background: #4fc3f7 !important;
  border-color: #4fc3f7 !important;
  color: #ffffff !important;
}

:global(.dark) .chip.light {
  background: #253447 !important;
  color: #9eb3c7 !important;
}

:global(.dark) .empty {
  color: #ffffff !important;
}

:global(.dark) .empty-title {
  color: #4fc3f7 !important;
}

:global(.dark) .empty-subtitle {
  color: #9eb3c7 !important;
}

:global(.dark) .empty-icon {
  background: #253447 !important;
  color: #4fc3f7 !important;
}

:global(.dark) .pill {
  background: #253447 !important;
}

:global(.dark) .pill-title {
  color: #ffffff !important;
}

:global(.dark) .pill-subtitle {
  color: #9eb3c7 !important;
}

:global(.dark) .search {
  background: #1e2a3a !important;
  border-color: #253447 !important;
}

:global(.dark) .search input {
  color: #ffffff !important;
}

:global(.dark) .search input::placeholder {
  color: #9eb3c7 !important;
}

:global(.dark) .icon-btn,
:global(.dark) .user-btn {
  background: #1e2a3a !important;
  border-color: #253447 !important;
  color: #ffffff !important;
}

:global(.dark) .user-name {
  color: #ffffff !important;
}

:global(.dark) .chevron {
  color: #9eb3c7 !important;
}

:global(.dark) .messages-dropdown,
:global(.dark) .user-dropdown {
  background: #1e2a3a !important;
  border-color: #253447 !important;
}

:global(.dark) .dropdown-header h3 {
  color: #ffffff !important;
}

:global(.dark) .clear-btn {
  color: #4fc3f7 !important;
}

:global(.dark) .clear-btn:hover {
  background: #253447 !important;
}

:global(.dark) .message-item {
  border-bottom-color: #253447 !important;
  color: #ffffff !important;
}

:global(.dark) .message-item:hover {
  background: #253447 !important;
}

:global(.dark) .message-item.unread {
  background: #1a2332 !important;
}

:global(.dark) .message-title {
  color: #ffffff !important;
}

:global(.dark) .message-text {
  color: #9eb3c7 !important;
}

:global(.dark) .message-time {
  color: #6b8aa3 !important;
}

:global(.dark) .empty-messages {
  color: #9eb3c7 !important;
}

:global(.dark) .dropdown-item {
  color: #ffffff !important;
}

:global(.dark) .dropdown-item:hover {
  background: #253447 !important;
}

:global(.dark) .dropdown-item:last-child {
  border-top-color: #253447 !important;
  color: #ff6b6b !important;
}
</style>

