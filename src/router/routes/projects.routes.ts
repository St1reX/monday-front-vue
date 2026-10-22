import type { RouteRecordRaw } from 'vue-router'

import { projectsAccess } from '@/constants/access'

export const projectsRoutes: RouteRecordRaw[] = [
  {
    path: '/projekty',
    name: 'projects',
    component: () => import('@/pages/projects/ProjectsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Projekty',
      pageSubtitle: 'Zadania, wdrożenia i ustalenia zespołu',
      navigationKey: 'projects',
      requiresAuth: true,
      access: projectsAccess.page,
    },
  },
]
