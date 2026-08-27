import type { RouteRecordRaw } from 'vue-router'

import { appConfig } from '@/config/app.config'

export const authRoutes: RouteRecordRaw[] = [
  {
    path: appConfig.loginRoute,
    name: 'login',
    component: () => import('@/pages/auth/LoginPage.vue'),
    meta: {
      layout: 'blank',
      requiresGuest: true,
    },
  },

  {
    path: '/register',
    name: 'register',
    component: () => import('@/pages/auth/RegisterPage.vue'),
    meta: {
      layout: 'blank',
      requiresGuest: true,
    },
  },
]
