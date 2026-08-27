import type { RouteRecordRaw } from 'vue-router'

import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const lasersRoutes: RouteRecordRaw[] = [
  {
    path: '/laser',
    name: 'laser',
    alias: '/dzialy/laser/index.html',
    component: () => import('@/pages/lasers/LaserPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Laser',
      pageSubtitle: 'Kolejka cięcia, braki i historia pracy laserów',
      navigationKey: 'laser',
      requiresAuth: true,
      access: {
        modules: {
          [modules.laser]: accessLevels.read,
        },
      },
    },
  },
]
