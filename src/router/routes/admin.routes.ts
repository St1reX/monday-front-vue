import type { RouteRecordRaw } from 'vue-router'

import { administrationAccess } from '@/constants/access'

export const adminRoutes: RouteRecordRaw[] = [
  {
    path: '/admin',
    name: 'admin-panel',
    component: () => import('@/pages/admin/AdminPanelPage.vue'),
    meta: {
      layout: 'blank',
      pageTitle: 'Panel admina',
      navigationKey: 'admin',
      requiresAuth: true,
      access: administrationAccess.page,
    },
  },
  {
    path: '/admin/easter-egg',
    name: 'admin-easter-egg',
    component: () => import('@/pages/admin/EasterEggGamesPage.vue'),
    meta: {
      layout: 'blank',
      pageTitle: 'Easter Egg',
      requiresAuth: true,
      access: administrationAccess.page,
    },
  },
]
