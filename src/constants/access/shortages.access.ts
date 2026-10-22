import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const shortagesAccess = {
  page: {
    modules: {
      [modules.shortages]: accessLevels.read,
      [modules.products]: accessLevels.read,
      [modules.lasers]: accessLevels.read,
    },
  },
  edit: {
    modules: {
      [modules.shortages]: accessLevels.write,
    },
  },
  editProductAssignments: {
    modules: {
      [modules.products]: accessLevels.write,
    },
  },
} as const satisfies Record<string, AccessRequirement>
