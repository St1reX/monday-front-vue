import type { RouteRecordRaw } from 'vue-router'

export const generalRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/home/HomePage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Dashboard',
      pageSubtitle: 'Centrum operacyjne systemu Monday',
      navigationKey: 'dashboard',
      showBack: false,
      requiresAuth: true,
    },
  },

  {
    path: '/intro',
    name: 'intro',
    component: () => import('@/pages/intro/IntroPage.vue'),
    meta: {
      layout: 'blank',
      requiresAuth: true,
    },
  },
]
