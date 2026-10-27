type StatusWithColor = {
  color: string | null
}

const defaultStatusColor = 'var(--app-default-entity-color)'

export function getStatusColor(status: StatusWithColor | null | undefined): string {
  return status?.color || defaultStatusColor
}

export function getStatusStyle(status: StatusWithColor | null | undefined): Record<string, string> {
  if (!status?.color) return {}

  return {
    background: `${status.color}1f`,
    color: status.color,
  }
}
