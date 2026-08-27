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

  {
    path: '/ustawienia/index.html',
    name: 'settings',
    alias: '/ustawienia',
    component: () => import('@/pages/settings/SettingsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Ustawienia',
      pageSubtitle: 'Profil i bezpieczeństwo konta',
      navigationKey: 'settings',
      requiresAuth: true,
    },
  },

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
