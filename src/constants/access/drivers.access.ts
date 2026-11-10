import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const driversAccess = {
  read: { modules: { [modules.drivers]: accessLevels.read } },
  write: { modules: { [modules.drivers]: accessLevels.write } },
  manage: { modules: { [modules.drivers]: accessLevels.manage } },
} as const satisfies Record<string, AccessRequirement>
