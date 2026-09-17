import { projectStatusCodes } from '@/constants/projects/projects.const'
import type { ProjectStatus } from '@/types/projects/responses/projects.response.types'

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

  if (status.code === projectStatusCodes.blocked) {
    return 'danger'
  }

  if (status.code === projectStatusCodes.inProgress) {
    return 'info'
  }

  if (status.isDefault) {
    return 'warn'
  }

  return 'secondary'
}
