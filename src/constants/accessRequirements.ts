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
      [modules.laser]: accessLevels.read,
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
      [modules.laser]: accessLevels.read,
    },
  },
  materials: {
    modules: {
      [modules.materialInventory]: accessLevels.read,
      [modules.laser]: accessLevels.read,
    },
  },
  laser: {
    modules: {
      [modules.laser]: accessLevels.read,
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
      [modules.adminUsers]: accessLevels.manage,
    },
  },
} as const satisfies Record<string, AccessRequirement>
