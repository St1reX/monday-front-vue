import type { RouteRecordRaw } from 'vue-router'

import { announcementsAccess } from '@/constants/access'

export const announcementsRoutes: RouteRecordRaw[] = [
  {
    path: '/ogloszenia',
    name: 'announcements',
    component: () => import('@/pages/announcements/AnnouncementsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Ogłoszenia',
      pageSubtitle: 'Tablica komunikatów systemowych',
      navigationKey: 'announcements',
      requiresAuth: true,
      access: announcementsAccess.page,
    },
  },
]
