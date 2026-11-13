const defaultDepartmentColor = 'var(--app-default-entity-color)'

export function getDepartmentColor(color?: string | null): string {
  return color || defaultDepartmentColor
}

export function getDepartmentBadgeStyle(color?: string | null): Record<string, string> {
  const departmentColor = getDepartmentColor(color)

  return {
    backgroundColor: `color-mix(in srgb, ${departmentColor} 12%, var(--color-white))`,
    borderColor: `color-mix(in srgb, ${departmentColor} 35%, var(--color-white))`,
    color: departmentColor,
  }
}
