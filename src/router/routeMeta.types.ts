import 'vue-router'

import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import type { RouteLocationRaw } from 'vue-router'

export type AppRouteLayout = 'app' | 'blank'

export type AppNavigationKey =
  | 'dashboard'
  | 'orders'
  | 'shortages'
  | 'materials'
  | 'dxf-library'
  | 'schedule'
  | 'archive'
  | 'announcements'
  | 'todo-list'
  | 'warehouse'
  | 'transports'
  | 'admin'
  | 'settings'

declare module 'vue-router' {
  interface RouteMeta {
    layout?: AppRouteLayout
    pageTitle?: string
    pageSubtitle?: string
    navigationKey?: AppNavigationKey
    showBack?: boolean
    backTo?: RouteLocationRaw
    tourId?: string
    requiresAuth?: boolean
    requiresGuest?: boolean
    access?: AccessRequirement
    errorStatus?: 403 | 404 | 500
  }
}
