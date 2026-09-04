export const contractorCouriers = {
  gls: 'gls',
  inpost: 'inpost',
} as const

export type OrderContractorCourier = (typeof contractorCouriers)[keyof typeof contractorCouriers]

export const contractorCourierMeta: Record<
  OrderContractorCourier,
  {
    color: string
    background: string
    border: string
  }
> = {
  gls: {
    color: '#44256f',
    background: '#f1eaff',
    border: '#d7c5ff',
  },
  inpost: {
    color: '#4b3a00',
    background: '#fff5bf',
    border: '#f4d84e',
  },
}
