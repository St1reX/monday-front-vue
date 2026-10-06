import { ordersMenuTour } from './appTours/ordersMenuTour'
import { laserTour } from './appTours/laserTour'
import { shortagesTour } from './appTours/shortagesTour'
import type { AppTourDefinition } from './appTours/appTour.types'

const appTours: Record<string, AppTourDefinition> = {
  laser: laserTour,
  ordersMenu: ordersMenuTour,
  shortages: shortagesTour,
}

export function getAppTour(tourId: string | undefined): AppTourDefinition | undefined {
  if (!tourId) return undefined

  return appTours[tourId]
}
