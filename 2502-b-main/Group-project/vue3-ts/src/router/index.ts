import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import ScheduleView from '../views/ScheduleView.vue'
import PatientsView from '../views/PatientsView.vue'
import AppointmentsView from '../views/AppointmentsView.vue'
import StaffView from '../views/StaffView.vue'
import HelpView from '../views/HelpView.vue'
import AIAnalysisView from '../views/AIAnalysisView.vue'
import AIAssistantView from '../views/AIAssistantView.vue'
import HumanBodyView from '../views/HumanBodyView.vue'
import ChatView from '../views/ChatView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: MainLayout,
      children: [
        {
          path: '',
          name: 'home',
          component: AIAnalysisView,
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
      ],
    },
  ],
})

export default router
