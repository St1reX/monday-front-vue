import type { RouteRecordRaw } from 'vue-router'

import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const adminRoutes: RouteRecordRaw[] = [
  {
    path: '/admin',
    name: 'admin-panel',
    alias: '/dzialy/admin/index.html',
    component: () => import('@/pages/admin/AdminPanelPage.vue'),
    meta: {
      layout: 'blank',
      pageTitle: 'Panel admina',
      navigationKey: 'admin',
      requiresAuth: true,
      access: {
        modules: {
          [modules.adminUsers]: accessLevels.manage,
        },
      },
    },
  },
]
