import { accessLevels } from './accessLevels'
import { modules } from './modules'
import type { AccessRequirement } from '@/composables/auth/useRequireAccess'

export const accessRequirements = {
  ordersMenu: {
    modules: {
      [modules.orders]: accessLevels.read,
    },
  },
  departmentOrderDetails: {
    modules: {
      [modules.orders]: accessLevels.read,
      [modules.products]: accessLevels.read,
      [modules.lasers]: accessLevels.read,
    },
  },
  departmentOrderPallets: {
    modules: {
      [modules.orders]: accessLevels.read,
    },
  },
  shortages: {
    modules: {
      [modules.shortages]: accessLevels.read,
      [modules.products]: accessLevels.read,
      [modules.lasers]: accessLevels.read,
    },
  },
  materials: {
    modules: {
      [modules.materialInventory]: accessLevels.read,
      [modules.lasers]: accessLevels.read,
    },
  },
  laser: {
    modules: {
      [modules.lasers]: accessLevels.read,
    },
  },
  warehouse: {
    modules: {
      [modules.warehouse]: accessLevels.read,
    },
  },
  warehouseArchive: {
    modules: {
      [modules.warehouse]: accessLevels.read,
      [modules.shortages]: accessLevels.read,
    },
  },
  projects: {
    modules: {
      [modules.projects]: accessLevels.read,
    },
  },
  announcements: {
    modules: {
      [modules.announcements]: accessLevels.read,
    },
  },
  admin: {
    modules: {
      [modules.administration]: accessLevels.manage,
    },
  },
} as const satisfies Record<string, AccessRequirement>
