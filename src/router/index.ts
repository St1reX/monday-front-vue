import { createRouter, createWebHistory } from 'vue-router'

import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useRequireAuth } from '@/composables/auth/useRequireAuth'
import { useRequireGuest } from '@/composables/auth/useRequireGuest'
import { appConfig } from '@/config/app.config'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import './routeMeta.types'

const router = createRouter({
  history: createWebHistory(appConfig.routerBaseUrl),
  routes: [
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
      path: appConfig.loginRoute,
      name: 'login',
      component: () => import('@/pages/auth/LoginPage.vue'),
      meta: {
        layout: 'blank',
        requiresGuest: true,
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
      path: '/register',
      name: 'register',
      component: () => import('@/pages/auth/RegisterPage.vue'),
      meta: {
        layout: 'blank',
        requiresGuest: true,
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
    {
      path: '/projekty',
      name: 'projects',
      alias: ['/dzialy/projekty/projekty.html'],
      component: () => import('@/pages/projects/ProjectsPage.vue'),
      meta: {
        layout: 'app',
        pageTitle: 'Projekty',
        pageSubtitle: 'Zadania, wdrożenia i ustalenia zespołu',
        navigationKey: 'projects',
        requiresAuth: true,
        access: {
          modules: {
            [modules.projects]: accessLevels.read,
          },
        },
      },
    },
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
