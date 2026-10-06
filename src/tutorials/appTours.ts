import type { AppTourStep } from '@/composables/useAppTour'

export type AppTourDefinition = {
  steps: AppTourStep[]
}

const appTours: Record<string, AppTourDefinition> = {}

export function getAppTour(tourId: string | undefined): AppTourDefinition | undefined {
  if (!tourId) return undefined

  return appTours[tourId]
}
