import axios, {
  type AxiosInstance,
  type AxiosResponse,
} from 'axios'

import { showApiErrorToast } from '@/composables/ui/feedback/useAppToast'
import { appConfig } from '@/config/app.config'
import { socketClient } from '@/sockets/SocketClient'
import type { ApiRequestConfig } from './api.types'
import { normalizeApiError } from './errors'

let isUnauthorizedRedirectInProgress = false

function createHttpClient(baseURL: string): AxiosInstance {
  const http = axios.create({
    baseURL,
    headers: {
      Accept: 'application/json',
    },
    timeout: 30_000,
    withCredentials: true,
  })

  http.interceptors.request.use((config) => {
    // Ten sam identyfikator trafia do socketu, aby backend mógł pominąć autora
    // zmiany przy rozsyłaniu zdarzenia i uniknąć ponownej obsługi własnej operacji.
    config.headers.set('X-Client-Id', socketClient.getClientId())

    return config
  })

  http.interceptors.response.use(
    (response: AxiosResponse) => response,
    (error: unknown) => {
      const apiError = normalizeApiError(error)
      const config = axios.isAxiosError(error) ? (error.config as ApiRequestConfig | undefined) : undefined

      if (config?.showErrorToast !== false) {
        showApiErrorToast(apiError)
      }

      if (config?.redirectOnUnauthorized !== false) {
        redirectUnauthorizedUser(apiError.status)
      }

      return Promise.reject(apiError)
    },
  )

  return http
}

function redirectUnauthorizedUser(status?: number): void {
  if (status !== 401 || isUnauthorizedRedirectInProgress) {
    return
  }

  isUnauthorizedRedirectInProgress = true

  void Promise.all([import('@/router'), import('@/stores/auth.store')])
    .then(([{ default: router }, { useAuthStore }]) => {
      useAuthStore().clearUser()

      if (router.currentRoute.value.path === appConfig.loginRoute) {
        return
      }

      return router.replace({
        path: appConfig.loginRoute,
        query: { redirect: router.currentRoute.value.fullPath },
      })
    })
    .catch((error: unknown) => {
      console.error('Unauthorized redirect failed.', error)
    })
    .finally(() => {
      isUnauthorizedRedirectInProgress = false
    })
}

export const apiHttp = createHttpClient(appConfig.apiBaseUrl)
export const backendHttp = createHttpClient(appConfig.apiBaseUrl.replace(/\/api\/?$/, ''))
