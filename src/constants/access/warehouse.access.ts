import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const warehouseAccess = {
  page: {
    modules: {
      [modules.warehouse]: accessLevels.read,
    },
  },
  write: {
    modules: {
      [modules.warehouse]: accessLevels.write,
    },
  },
  manage: {
    modules: {
      [modules.warehouse]: accessLevels.manage,
    },
  },
  archive: {
    modules: {
      [modules.warehouse]: accessLevels.read,
      [modules.shortages]: accessLevels.read,
    },
  },
} as const satisfies Record<string, AccessRequirement>
