import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const dashboardAccess = {
  department: {
    modules: {
      [modules.orders]: accessLevels.read,
      [modules.shortages]: accessLevels.read,
    },
    mode: 'any',
  },
} as const satisfies Record<string, AccessRequirement>
