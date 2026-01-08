import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import MainLayout from '../layouts/MainLayout.vue'
import HomeView from '../views/HomeView.vue'
import ScheduleView from '../views/ScheduleView.vue'
import PatientsView from '../views/PatientsView.vue'
import AppointmentsView from '../views/AppointmentsView.vue'
import StaffView from '../views/StaffView.vue'
import StaffDetail from '../views/StaffDetail.vue'
import HelpView from '../views/HelpView.vue'
import AIAnalysisView from '../views/AIAnalysisView.vue'
import AIAssistantView from '../views/AIAssistantView.vue'
import HumanBodyView from '../views/HumanBodyView.vue'
import LoginView from '../views/LoginView.vue'
import ChatView from '../views/ChatView.vue'
import AnalyticsView from '../views/AnalyticsView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { requiresAuth: false },
    },
    {
      path: '/',
      component: MainLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'home',
          component: HomeView,
        },
        {
          path: 'schedule',
          name: 'schedule',
          component: ScheduleView,
        },
        {
          path: 'patients',
          name: 'patients',
          component: PatientsView,
        },
        {
          path: 'appointments',
          name: 'appointments',
          component: AppointmentsView,
        },
        {
          path: 'staff',
          name: 'staff',
          component: StaffView,
        },
        {
          path: 'staff/:id',
          name: 'staff-detail',
          component: StaffDetail,
        },
        {
          path: 'help',
          name: 'help',
          component: HelpView,
        },
        {
          path: 'ai-analysis',
          name: 'ai-analysis',
          component: AIAnalysisView,
        },
        {
          path: 'ai-assistant',
          name: 'ai-assistant',
          component: AIAssistantView,
        },
        {
          path: 'human-body',
          name: 'human-body',
          component: HumanBodyView,
        },
        {
          path: 'chat',
          name: 'chat',
          component: ChatView,
        },
        {
          path: 'analytics',
          name: 'analytics',
          component: AnalyticsView,
        },
      ],
    },
  ],
})

// 路由守卫：未登录不能进入需要认证的页面
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()

  // 每次导航前，同步一次本地存储（确保从 UniApp 或其他页面同步的 token 生效）
  if (authStore.syncFromLocalStorage) {
    authStore.syncFromLocalStorage()
  }

  const isAuthenticated = authStore.isAuthenticated
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth)

  // 已登录用户访问登录页，则直接跳到首页
  if (to.path === '/login' && isAuthenticated) {
    next(from.path && from.path !== '/login' ? from.fullPath : '/')
    return
  }

  // 需要登录但当前未登录，跳转到登录页并带上重定向地址
  if (requiresAuth && !isAuthenticated) {
    next({
      path: '/login',
      query: { redirect: to.fullPath },
    })
    return
  }

  next()
})

export default router
