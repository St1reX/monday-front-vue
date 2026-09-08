export const departments = {
  progi: 'progi',
  opaski: 'opaski',
  blotniki: 'blotniki',
  ss: 'ss',
  magazynLaskowa: 'magazyn-laskowa',
} as const

export const allDepartments = 'all'

export type DepartmentSlug = (typeof departments)[keyof typeof departments]
export type AllDepartments = typeof allDepartments

type DepartmentBadgeColors = {
  background: string
  color: string
  border: string
}

const defaultDepartmentBadgeColors: DepartmentBadgeColors = {
  background: '#f1f5f9',
  color: '#334155',
  border: '#cbd5e1',
}

export const departmentBadgeColors: Record<DepartmentSlug, DepartmentBadgeColors> = {
  [departments.progi]: {
    background: '#dbeafe',
    color: '#1e40af',
    border: '#93c5fd',
  },
  [departments.blotniki]: {
    background: '#fce7f3',
    color: '#9d174d',
    border: '#f9a8d4',
  },
  [departments.ss]: {
    background: '#ede9fe',
    color: '#5b21b6',
    border: '#c4b5fd',
  },
  [departments.opaski]: {
    background: '#dcfce7',
    color: '#166534',
    border: '#86efac',
  },
  [departments.magazynLaskowa]: {
    background: '#f1f5f9',
    color: '#334155',
    border: '#cbd5e1',
  },
}

export function getDepartmentBadgeStyle(departmentSlug?: string): Record<string, string> {
  const colors =
    departmentBadgeColors[departmentSlug as DepartmentSlug] ?? defaultDepartmentBadgeColors

  return {
    backgroundColor: colors.background,
    color: colors.color,
    borderColor: colors.border,
  }
}
