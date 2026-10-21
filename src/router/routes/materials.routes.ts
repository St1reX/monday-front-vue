import type { RouteRecordRaw } from 'vue-router'

import { accessRequirements } from '@/constants/accessRequirements'

export const materialsRoutes: RouteRecordRaw[] = [
  {
    path: '/materialy',
    name: 'materials',
    component: () => import('@/pages/materials/MaterialsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Materiały',
      pageSubtitle: 'Rejestr materiałów dla laserów',
      navigationKey: 'materials',
      requiresAuth: true,
      access: accessRequirements.materials,
    },
  },
]
