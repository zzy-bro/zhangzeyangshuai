<script setup lang="ts"></script>

<template>
  <router-view />
</template>

<style scoped>
:global(body) {
  margin: 0;
  font-family: 'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  background: linear-gradient(135deg, #f7f9f6, #f1f4f0);
  color: #2d2f31;
}

:global(*),
:global(*::before),
:global(*::after) {
  box-sizing: border-box;
}

:global(a) {
  color: inherit;
  text-decoration: none;
}

:global(#app) {
  min-height: 100vh;
}

.app-shell {
  min-height: 100vh;
}

/* 暗色模式样式 - 深蓝色背景，亮白色字体 */
:global(.dark) {
  color-scheme: dark;
}

:global(.dark body) {
  background: linear-gradient(135deg, #1a2332, #0f1621) !important;
  color: #ffffff !important;
}

:global(.dark #app) {
  background: linear-gradient(135deg, #1a2332, #0f1621);
  color: #ffffff;
}

:global(.dark .app-shell) {
  background: linear-gradient(135deg, #1a2332, #0f1621);
  color: #ffffff;
}

:global(.dark .sidebar) {
  background: #16202d !important;
  border-right-color: #1e2a3a !important;
  color: #ffffff !important;
}

:global(.dark .brand-text .name),
:global(.dark .brand-text .subtitle) {
  color: #ffffff !important;
}

:global(.dark .nav-item) {
  color: #e0e6ed !important;
}

:global(.dark .nav-item.active),
:global(.dark .nav-item:hover) {
  background: #1e2a3a !important;
  color: #4fc3f7 !important;
}

:global(.dark .version) {
  color: #9eb3c7 !important;
}

:global(.dark .main) {
  background: linear-gradient(135deg, #1a2332, #0f1621) !important;
  color: #ffffff !important;
}

:global(.dark .card),
:global(.dark .stat-card),
:global(.dark .search),
:global(.dark .icon-btn),
:global(.dark .user-btn) {
  background: #1e2a3a !important;
  border-color: #253447 !important;
  color: #ffffff !important;
}

:global(.dark .search input) {
  color: #ffffff !important;
}

:global(.dark .search input::placeholder) {
  color: #9eb3c7 !important;
}

:global(.dark .messages-dropdown),
:global(.dark .user-dropdown) {
  background: #1e2a3a !important;
  border-color: #253447 !important;
  color: #ffffff !important;
}

:global(.dark .dropdown-item) {
  color: #ffffff !important;
}

:global(.dark .dropdown-item:hover) {
  background: #253447 !important;
}

:global(.dark .message-item) {
  color: #ffffff !important;
}

:global(.dark .message-item:hover),
:global(.dark .message-item.unread) {
  background: #253447 !important;
}

:global(.dark .message-title),
:global(.dark .message-text),
:global(.dark .message-time) {
  color: #ffffff !important;
}

:global(.dark .title),
:global(.dark .stat-label),
:global(.dark .stat-value),
:global(.dark .empty-title),
:global(.dark .empty-subtitle),
:global(.dark .pill-title),
:global(.dark .pill-subtitle) {
  color: #ffffff !important;
}

:global(.dark .content) {
  background: transparent !important;
  color: #ffffff !important;
}
</style>
