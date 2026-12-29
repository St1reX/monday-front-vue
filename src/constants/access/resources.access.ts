import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const dxfLibraryAccess = {
  page: {
    modules: {
      [modules.products]: accessLevels.read,
    },
  },
  assign: {
    modules: {
      [modules.products]: accessLevels.write,
    },
  },
} as const satisfies Record<string, AccessRequirement>

export const materialsAccess = {
  page: {
    modules: {
      [modules.materialInventory]: accessLevels.read,
    },
  },
  write: {
    modules: {
      [modules.materialInventory]: accessLevels.write,
    },
  },
  manage: {
    modules: {
      [modules.materialInventory]: accessLevels.manage,
    },
  },
} as const satisfies Record<string, AccessRequirement>
