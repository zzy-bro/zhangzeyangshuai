<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="logo">✔</div>
        <div class="brand-text">
          <div class="name">Heal.Care</div>
          <div class="subtitle">健康</div>
        </div>
      </div>

      <nav class="nav">
        <RouterLink to="/" class="nav-item" active-class="active" exact-active-class="active">
          <span class="icon">🏠</span>
          <span>首页</span>
        </RouterLink>
        <RouterLink to="/schedule" class="nav-item" active-class="active">
          <span class="icon">📅</span>
          <span>日程安排</span>
        </RouterLink>
        <RouterLink to="/patients" class="nav-item" active-class="active">
          <span class="icon">🧾</span>
          <span>患者列表</span>
        </RouterLink>
        <RouterLink to="/appointments" class="nav-item" active-class="active">
          <span class="icon">📋</span>
          <span>预约列表</span>
        </RouterLink>
        <RouterLink to="/staff" class="nav-item" active-class="active">
          <span class="icon">🩺</span>
          <span>员工列表</span>
        </RouterLink>
        <RouterLink to="/help" class="nav-item" active-class="active">
          <span class="icon">❓</span>
          <span>帮助中心</span>
        </RouterLink>
        <RouterLink to="/chat" class="nav-item" active-class="active">
          <span class="icon">💬</span>
          <span>在线咨询</span>
        </RouterLink>
        <RouterLink to="/ai-analysis" class="nav-item" active-class="active">
          <span class="icon">📊</span>
          <span>AI数据分析</span>
        </RouterLink>
        <RouterLink to="/ai-assistant" class="nav-item" active-class="active">
          <span class="icon">🤖</span>
          <span>AI医疗助手</span>
        </RouterLink>
        <RouterLink to="/human-body" class="nav-item" active-class="active">
          <span class="icon">👤</span>
          <span>3D人体模型</span>
        </RouterLink>
        <RouterLink to="/analytics" class="nav-item" active-class="active">
          <span class="icon">📈</span>
          <span>数据统计</span>
        </RouterLink>
      </nav>

      <div class="version">v1.8.5.0 版权所有 2024 ShenDu</div>
    </aside>

    <section class="main">
      <RouterView />
    </section>
  </div>
</template>

<style scoped>
.app-shell {
  display: grid;
  grid-template-columns: 220px 1fr;
  min-height: 100vh;
}

.sidebar {
  background: #f5f7f4;
  border-right: 1px solid #e4e8e1;
  padding: 24px 16px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
}

.logo {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #46c266;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 18px;
}

.brand-text .name {
  font-size: 18px;
}

.brand-text .subtitle {
  font-size: 13px;
  color: #6e736c;
}

.nav {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  color: #4b5148;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}

.nav-item.active,
.nav-item:hover {
  background: #e8f4eb;
  color: #2f9b52;
}

.icon {
  width: 22px;
  text-align: center;
}

.version {
  margin-top: auto;
  font-size: 12px;
  color: #99a29b;
}

.main {
  min-height: 100vh;
  background: transparent;
}

/* 暗色模式下的侧边栏样式 */
:global(.dark) .sidebar {
  background: #16202d !important;
  border-right-color: #1e2a3a !important;
}

:global(.dark) .brand-text .name,
:global(.dark) .brand-text .subtitle {
  color: #ffffff !important;
}

:global(.dark) .nav-item {
  color: #e0e6ed !important;
}

:global(.dark) .nav-item.active,
:global(.dark) .nav-item:hover {
  background: #1e2a3a !important;
  color: #4fc3f7 !important;
}

:global(.dark) .version {
  color: #9eb3c7 !important;
}

@media (max-width: 1100px) {
  .app-shell {
    grid-template-columns: 200px 1fr;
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
</style>

