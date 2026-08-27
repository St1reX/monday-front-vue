import type { RouteRecordRaw } from 'vue-router'

import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const announcementsRoutes: RouteRecordRaw[] = [
  {
    path: '/ogloszenia',
    name: 'announcements',
    alias: ['/dzialy/ogloszenia.html', '/dzialy/ogloszenia/ogloszenia.html'],
    component: () => import('@/pages/announcements/AnnouncementsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Ogłoszenia',
      pageSubtitle: 'Tablica komunikatów systemowych',
      navigationKey: 'announcements',
      requiresAuth: true,
      access: {
        modules: {
          [modules.announcements]: accessLevels.read,
        },
      },
    },
  },
]
