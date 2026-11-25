import type { RouteRecordRaw } from 'vue-router'
import { todoListAccess } from '@/constants/access'

export const todoListRoutes: RouteRecordRaw[] = [
  {
    path: '/lista-zadan',
    name: 'todo-list',
    component: () => import('@/pages/todo-list/TodoListPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Lista zadań',
      pageSubtitle: 'Co trzeba zrobić i kto się tym zajmuje',
      navigationKey: 'todo-list',
      requiresAuth: true,
      access: todoListAccess.page,
    },
  },
]
