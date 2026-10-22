import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const warehouseAccess = {
  page: {
    modules: {
      [modules.warehouse]: accessLevels.read,
    },
  },
  archive: {
    modules: {
      [modules.warehouse]: accessLevels.read,
      [modules.shortages]: accessLevels.read,
    },
  },
} as const satisfies Record<string, AccessRequirement>
