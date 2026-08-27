import type { RouteRecordRaw } from 'vue-router'

export const userSettingsRoutes: RouteRecordRaw[] = [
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
]
