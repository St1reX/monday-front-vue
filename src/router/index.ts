import { createRouter, createWebHistory } from 'vue-router'

import { appConfig } from '@/config/app.config'

const router = createRouter({
  history: createWebHistory(appConfig.routerBaseUrl),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/pages/HomePage.vue'),
    },
    {
      path: appConfig.loginRoute,
      name: 'login',
      component: () => import('@/pages/LoginPage.vue'),
    },
  ],
})

export default router
