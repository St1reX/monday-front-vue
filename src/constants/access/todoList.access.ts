import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'

export const todoListAccess = {
  page: { modules: { [modules.todoList]: accessLevels.read } },
  write: { modules: { [modules.todoList]: accessLevels.write } },
  manage: { modules: { [modules.todoList]: accessLevels.manage } },
} as const satisfies Record<string, AccessRequirement>
