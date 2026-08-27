import { projectTaskStatusCodes } from '@/constants/projects/projects.const'
import type { ProjectStatus } from '@/types/projects/types/projects.response.types'

export function getStatusStyle(status: ProjectStatus): Record<string, string> {
  if (!status.color) {
    return {}
  }

  return {
    '--project-status-color': status.color,
  }
}

export function getStatusTone(
  status: ProjectStatus,
): 'success' | 'warn' | 'danger' | 'info' | 'secondary' {
  if (status.isTerminal) {
    return 'success'
  }

  if (status.code === projectTaskStatusCodes.blocked) {
    return 'danger'
  }

  if (status.code === projectTaskStatusCodes.inProgress) {
    return 'info'
  }

  if (status.isDefault) {
    return 'warn'
  }

  return 'secondary'
}
