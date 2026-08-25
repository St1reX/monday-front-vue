import type { ToastMessageOptions } from 'primevue/toast'
import type { ToastServiceMethods } from 'primevue/toastservice'
import { useToast } from 'primevue/usetoast'

import { ApiError } from '@/api/errors'

const defaultToastLife = 5_000

let appToastService: ToastServiceMethods | null = null

export function setAppToastService(toastService: ToastServiceMethods): void {
  appToastService = toastService
}

export function useAppToast() {
  const toast = useToast()

  return {
    success(summary: string, detail?: string): void {
      toast.add(createToast('success', summary, detail))
    },
    info(summary: string, detail?: string): void {
      toast.add(createToast('info', summary, detail))
    },
    warning(summary: string, detail?: string): void {
      toast.add(createToast('warn', summary, detail))
    },
    error(summary: string, detail?: string): void {
      toast.add(createToast('error', summary, detail))
    },
  }
}

export function showApiErrorToast(error: unknown): void {
  const message = error instanceof ApiError ? error.message : 'Nie udało się wykonać żądania.'

  appToastService?.add(createToast('error', 'Błąd', message))
}

function createToast(
  severity: NonNullable<ToastMessageOptions['severity']>,
  summary: string,
  detail?: string,
): ToastMessageOptions {
  return {
    severity,
    summary,
    detail,
    life: defaultToastLife,
  }
}
