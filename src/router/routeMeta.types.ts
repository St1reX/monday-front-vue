import 'vue-router'

import type { AccessRequirement } from '@/composables/useRequireAccess'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    requiresGuest?: boolean
    access?: AccessRequirement
  }
}
