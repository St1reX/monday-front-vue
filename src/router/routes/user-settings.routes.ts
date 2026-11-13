import type { RouteRecordRaw } from 'vue-router'

export const userSettingsRoutes: RouteRecordRaw[] = [
  {
    path: '/ustawienia',
    name: 'settings',
    component: () => import('@/pages/settings/SettingsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Ustawienia',
      pageSubtitle: 'Profil, bezpieczeństwo i preferencje',
      navigationKey: 'settings',
      requiresAuth: true,
    },
  },
]
