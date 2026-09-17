export const printSourceKinds = {
  department: 'department',
  warehouse: 'warehouse',
} as const

export type PrintSourceKind = (typeof printSourceKinds)[keyof typeof printSourceKinds]
