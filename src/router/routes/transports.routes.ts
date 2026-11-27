import type { RouteRecordRaw } from 'vue-router'
import { driversAccess } from '@/constants/access'

export const transportsRoutes: RouteRecordRaw[] = [
  {
    path: '/transporty',
    name: 'transports',
    component: () => import('@/pages/transports/TransportsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Transporty',
      pageSubtitle: 'Zleć przewóz i sprawdź aktywne transporty',
      navigationKey: 'transports',
      requiresAuth: true,
      access: driversAccess.read,
    },
  },
]
