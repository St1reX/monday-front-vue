import type { RouteRecordRaw } from 'vue-router'

export const errorRoutes: RouteRecordRaw[] = [
  {
    path: '/forbidden',
    name: 'forbidden',
    component: () => import('@/pages/errors/ErrorPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Brak dostępu',
      pageSubtitle: 'Ta część systemu wymaga innych uprawnień',
      requiresAuth: true,
      errorStatus: 403,
    },
  },

  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/errors/ErrorPage.vue'),
    meta: {
      layout: 'blank',
      errorStatus: 404,
    },
  },
]
