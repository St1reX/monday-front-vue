import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const announcementsAccess = {
  page: {
    modules: {
      [modules.announcements]: accessLevels.read,
    },
  },
  manage: {
    modules: {
      [modules.announcements]: accessLevels.manage,
    },
  },
} as const satisfies Record<string, AccessRequirement>
