export const orderContractorCouriers = ['gls', 'inpost'] as const

export type OrderContractorCourier = (typeof orderContractorCouriers)[number]
