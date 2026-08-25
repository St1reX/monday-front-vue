import { createRouter, createWebHistory } from 'vue-router'

import { useRequireAccess } from '@/composables/useRequireAccess'
import { useRequireAuth } from '@/composables/useRequireAuth'
import { useRequireGuest } from '@/composables/useRequireGuest'
import { appConfig } from '@/config/app.config'
import './routeMeta.types'

const router = createRouter({
  history: createWebHistory(appConfig.routerBaseUrl),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/pages/home/HomePage.vue'),
      meta: {
        requiresAuth: true,
      },
    },
    {
      path: appConfig.loginRoute,
      name: 'login',
      component: () => import('@/pages/auth/LoginPage.vue'),
      meta: {
        requiresGuest: true,
      },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/pages/auth/RegisterPage.vue'),
      meta: {
        requiresGuest: true,
      },
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: () => import('@/pages/errors/ErrorPage.vue'),
      meta: {
        requiresAuth: true,
        errorStatus: 403,
      },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/pages/errors/ErrorPage.vue'),
      meta: {
        errorStatus: 404,
      },
    },
  ],
})

router.beforeEach(async (to) => {
  if (to.meta.requiresGuest) {
    const { requireGuest } = useRequireGuest()
    return requireGuest()
  }

  if (to.meta.requiresAuth) {
    const { requireAuth } = useRequireAuth()
    const authResult = await requireAuth(to.fullPath)

    if (authResult !== true) {
      return authResult
    }
  }

  if (to.meta.access) {
    const { requireAccess } = useRequireAccess()
    return requireAccess(to.meta.access, to.fullPath)
  }

  return true
})

router.onError((error) => {
  console.error('Router navigation error:', error)
})

export default router
