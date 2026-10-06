import { ordersMenuTour } from './appTours/ordersMenuTour'
import type { AppTourDefinition } from './appTours/appTour.types'

const appTours: Record<string, AppTourDefinition> = {
  'orders-menu': ordersMenuTour,
}

export function getAppTour(tourId: string | undefined): AppTourDefinition | undefined {
  if (!tourId) return undefined

  return appTours[tourId]
}
