import { projectTaskStatusCodes } from '@/constants/projects/projects.const'
import type { ProjectAssignee, ProjectStatus } from '@/types/projects/types/projects.response.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

export function formatProjectDate(value: string): string {
  return new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function getUserInitial(username: string | null | undefined): string {
  return username?.charAt(0).toUpperCase() ?? '?'
}

export function getAssigneeAvatar(assignee: ProjectAssignee): string | undefined {
  return resolveBackendAssetUrl(assignee.avatar) || undefined
}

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
