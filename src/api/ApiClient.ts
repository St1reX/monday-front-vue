import type { AxiosInstance } from 'axios'

import type { ApiRequestConfig } from './api.types'
import { apiHttp } from './http'

export class ApiClient {
  protected readonly http: AxiosInstance

  constructor(http: AxiosInstance = apiHttp) {
    this.http = http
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
}
