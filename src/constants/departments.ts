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
