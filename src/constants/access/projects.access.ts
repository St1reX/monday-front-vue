import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const projectsAccess = {
  page: {
    modules: {
      [modules.projects]: accessLevels.read,
    },
  },
  write: {
    modules: {
      [modules.projects]: accessLevels.write,
    },
  },
  manage: {
    modules: {
      [modules.projects]: accessLevels.manage,
    },
  },
} as const satisfies Record<string, AccessRequirement>
