import type { RouteRecordRaw } from 'vue-router'

import { lasersAccess } from '@/constants/access'

export const lasersRoutes: RouteRecordRaw[] = [
  {
    path: '/laser',
    name: 'laser',
    component: () => import('@/pages/lasers/LaserPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Laser',
      pageSubtitle: 'Kolejka cięcia, braki i historia pracy laserów',
      navigationKey: 'laser',
      tourId: 'laser',
      requiresAuth: true,
      access: lasersAccess.page,
    },
  },
]
