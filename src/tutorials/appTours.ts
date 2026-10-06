import { ordersMenuTour } from './appTours/ordersMenuTour'
import { laserTour } from './appTours/laserTour'
import { orderDetailsTour } from './appTours/orderDetailsTour'
import { orderPalletsTour } from './appTours/orderPalletsTour'
import { shortagesTour } from './appTours/shortagesTour'
import type { AppTourDefinition } from './appTours/appTour.types'

const appTours: Record<string, AppTourDefinition> = {
  laser: laserTour,
  orderDetails: orderDetailsTour,
  orderPallets: orderPalletsTour,
  ordersMenu: ordersMenuTour,
  shortages: shortagesTour,
}

export function getAppTour(tourId: string | undefined): AppTourDefinition | undefined {
  if (!tourId) return undefined

  return appTours[tourId]
}
