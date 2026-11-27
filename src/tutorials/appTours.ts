import { ordersMenuTour } from './appTours/ordersMenuTour'
import { orderDetailsTour } from './appTours/orderDetailsTour'
import { orderPalletsTour } from './appTours/orderPalletsTour'
import { shortagesTour } from './appTours/shortagesTour'
import type { AppTourDefinition } from './appTours/appTour.types'

const appTours: Record<string, AppTourDefinition> = {
  orderDetails: orderDetailsTour,
  orderPallets: orderPalletsTour,
  ordersMenu: ordersMenuTour,
  shortages: shortagesTour,
}

export function getAppTour(tourId: string | undefined): AppTourDefinition | undefined {
  if (!tourId) return undefined

  return appTours[tourId]
}
