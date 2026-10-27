type StatusWithColor = {
  color: string | null
}

export function getStatusStyle(status: StatusWithColor | null | undefined): Record<string, string> {
  if (!status?.color) return {}

  return {
    background: `${status.color}1f`,
    color: status.color,
  }
}
