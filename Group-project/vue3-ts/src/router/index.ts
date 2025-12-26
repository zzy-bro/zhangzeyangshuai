import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import MainLayout from '../layouts/MainLayout.vue'
import HomeView from '../views/HomeView.vue'
import ScheduleView from '../views/ScheduleView.vue'
import PatientsView from '../views/PatientsView.vue'
import AppointmentsView from '../views/AppointmentsView.vue'
import StaffView from '../views/StaffView.vue'
import HelpView from '../views/HelpView.vue'
import AIAnalysisView from '../views/AIAnalysisView.vue'
import AIAssistantView from '../views/AIAssistantView.vue'
import HumanBodyView from '../views/HumanBodyView.vue'
import LoginView from '../views/LoginView.vue'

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
      ],
    },
  ],
})

// 路由守卫
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // 每次路由变化时，先同步 localStorage（用于单点登录）
  // 这样如果 UniApp 登录后，Vue3 也能检测到
  authStore.syncFromLocalStorage()

  // 如果访问登录页且已登录，重定向到首页
  if (to.path === '/login' && authStore.isAuthenticated) {
    next('/')
    return
  }

  // 如果路由需要认证
  if (to.meta.requiresAuth) {
    if (!authStore.isAuthenticated) {
      // 未登录，跳转到登录页
      next('/login')
      return
    }

    // 验证token是否有效
    const isValid = await authStore.validateToken()
    if (!isValid) {
      // Token无效，跳转到登录页
      next('/login')
      return
    }
  }

  next()
})

export default router
