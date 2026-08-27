import type { RouteRecordRaw } from 'vue-router'

import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const projectsRoutes: RouteRecordRaw[] = [
  {
    path: '/projekty',
    name: 'projects',
    alias: '/dzialy/projekty/projekty.html',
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
]
