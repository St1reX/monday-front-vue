import type { RouteRecordRaw } from 'vue-router'

import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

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
      access: {
        modules: {
          [modules.materialInventory]: accessLevels.read,
        },
      },
    },
  },
]
