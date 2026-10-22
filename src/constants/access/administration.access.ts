import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const administrationAccess = {
  page: {
    modules: {
      [modules.administration]: accessLevels.manage,
    },
  },
} as const satisfies Record<string, AccessRequirement>
