import type { RouteRecordRaw } from 'vue-router'

export const scheduleRoutes: RouteRecordRaw[] = [
  {
    path: '/grafik',
    name: 'schedule',
    alias: '/dzialy/grafik.html',
    component: () => import('@/pages/schedule/SchedulePage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Grafik',
      pageSubtitle: 'Plan pracy działów produkcyjnych',
      navigationKey: 'schedule',
      requiresAuth: true,
    },
  },
]
