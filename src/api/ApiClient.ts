import axios, {
  type AxiosInstance,
  type AxiosResponse,
} from 'axios'

import { showApiErrorToast } from '@/composables/useAppToast'
import { appConfig } from '@/config/app.config'
import { socketClient } from '@/sockets/SocketClient'
import type { ApiRequestConfig } from './api.types'
import { normalizeApiError } from './errors'

let isUnauthorizedRedirectInProgress = false

export class ApiClient {
  protected readonly http: AxiosInstance

  constructor(baseURL = appConfig.apiBaseUrl) {
    this.http = axios.create({
      baseURL,
      headers: {
        Accept: 'application/json',
        'X-Client-Id': socketClient.getClientId(),
      },
      timeout: 30_000,
      withCredentials: true,
    })

    this.installInterceptors()
  }

  protected async request<TResponse>(config: ApiRequestConfig): Promise<TResponse> {
    const response = await this.http.request<TResponse>(config)

    return response.data
  }

  protected get<TResponse>(
    url: string,
    config?: ApiRequestConfig,
  ): Promise<TResponse> {
    return this.request<TResponse>({ ...config, method: 'GET', url })
  }

  protected post<TResponse, TBody = unknown>(
    url: string,
    data?: TBody,
    config?: ApiRequestConfig,
  ): Promise<TResponse> {
    return this.request<TResponse>({ ...config, method: 'POST', url, data })
  }

  protected patch<TResponse, TBody = unknown>(
    url: string,
    data?: TBody,
    config?: ApiRequestConfig,
  ): Promise<TResponse> {
    return this.request<TResponse>({ ...config, method: 'PATCH', url, data })
  }

  protected put<TResponse, TBody = unknown>(
    url: string,
    data?: TBody,
    config?: ApiRequestConfig,
  ): Promise<TResponse> {
    return this.request<TResponse>({ ...config, method: 'PUT', url, data })
  }

  protected delete<TResponse>(
    url: string,
    config?: ApiRequestConfig,
  ): Promise<TResponse> {
    return this.request<TResponse>({ ...config, method: 'DELETE', url })
  }

  private installInterceptors(): void {
    this.http.interceptors.response.use(
      (response: AxiosResponse) => response,
      (error: unknown) => {
        const apiError = normalizeApiError(error)
        const config = axios.isAxiosError(error) ? (error.config as ApiRequestConfig | undefined) : undefined

        if (config?.showErrorToast !== false) {
          showApiErrorToast(apiError)
        }

        if (config?.redirectOnUnauthorized !== false) {
          this.redirectUnauthorizedUser(apiError.status)
        }

        return Promise.reject(apiError)
      },
    )
  }

  private redirectUnauthorizedUser(status?: number): void {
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
}

export const apiClient = new ApiClient()
