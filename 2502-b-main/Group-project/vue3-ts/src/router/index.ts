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

// 路由守卫（已临时关闭认证拦截，所有路由均可直接访问）
router.beforeEach((_to, _from, next) => {
  next()
})

export default router
