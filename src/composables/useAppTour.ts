import { driver, type Alignment, type Driver, type Side } from 'driver.js'
import 'driver.js/dist/driver.css'

export type AppTourStep = {
  target: string
  title: string
  description: string
  side?: Side
  align?: Alignment
}

export function useAppTour(steps: AppTourStep[]) {
  let tour: Driver | null = null

  function start(): void {
    tour?.destroy()

    tour = driver({
      animate: true,
      allowClose: true,
      overlayOpacity: 0.7,
      smoothScroll: true,
      stagePadding: 8,
      stageRadius: 8,
      showProgress: true,
      progressText: 'Krok {{current}} z {{total}}',
      nextBtnText: 'Dalej',
      prevBtnText: 'Wstecz',
      doneBtnText: 'Gotowe',
      closeBtnLabel: 'Zamknij samouczek',
      popoverClass: 'app-tour-popover',
      skipMissingElement: true,
      steps: steps.map((step) => ({
        element: step.target,
        popover: {
          title: step.title,
          description: step.description,
          side: step.side,
          align: step.align,
        },
      })),
    })

    tour.drive()
  }

  function stop(): void {
    tour?.destroy()
  }

  return {
    start,
    stop,
  }
}
