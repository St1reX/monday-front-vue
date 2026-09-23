export const printSourceKinds = {
  productionSite: 'production-site',
  warehouse: 'warehouse',
} as const

export type PrintSourceKind = (typeof printSourceKinds)[keyof typeof printSourceKinds]
