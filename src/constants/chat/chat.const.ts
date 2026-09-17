export const chatOrderTypes = {
  orders: 'hurt',
  shortages: 'braki',
} as const

export type ChatOrderType = (typeof chatOrderTypes)[keyof typeof chatOrderTypes]
