import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const ordersAccess = {
  menu: {
    modules: {
      [modules.orders]: accessLevels.read,
    },
  },
  details: {
    modules: {
      [modules.orders]: accessLevels.read,
      [modules.products]: accessLevels.read,
      [modules.lasers]: accessLevels.read,
    },
  },
  pallets: {
    modules: {
      [modules.orders]: accessLevels.read,
    },
  },
  edit: {
    modules: {
      [modules.orders]: accessLevels.write,
    },
  },
  manage: {
    modules: {
      [modules.orders]: accessLevels.manage,
    },
  },
  chat: {
    modules: {
      [modules.orderChat]: accessLevels.read,
    },
  },
  manageChat: {
    modules: {
      [modules.orderChat]: accessLevels.manage,
    },
  },
} as const satisfies Record<string, AccessRequirement>
