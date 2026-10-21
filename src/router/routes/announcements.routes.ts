import type { RouteRecordRaw } from 'vue-router'

import { accessRequirements } from '@/constants/accessRequirements'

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
      access: accessRequirements.announcements,
    },
  },
]
