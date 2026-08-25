import { createRouter, createWebHistory } from 'vue-router'

import { appConfig } from '@/config/app.config'

const router = createRouter({
  history: createWebHistory(appConfig.routerBaseUrl),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/pages/home/HomePage.vue'),
    },
    {
      path: appConfig.loginRoute,
      name: 'login',
      component: () => import('@/pages/auth/LoginPage.vue'),
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/pages/auth/RegisterPage.vue'),
    },
  ],
})

export default router
