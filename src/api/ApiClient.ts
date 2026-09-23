import type { AxiosInstance, AxiosResponse } from 'axios'

import { toDownloadedFile, type DownloadedFile } from './files/download'
import { createMultipartFormData, type MultipartOptions, type MultipartPayload } from './files/multipart'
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

  protected postMultipart<TResponse>(
    url: string,
    payload: MultipartPayload,
    options?: MultipartOptions,
    config?: ApiRequestConfig,
  ): Promise<TResponse> {
    return this.post<TResponse, FormData>(url, createMultipartFormData(payload, options), config)
  }

  protected patchMultipart<TResponse>(
    url: string,
    payload: MultipartPayload,
    options?: MultipartOptions,
    config?: ApiRequestConfig,
  ): Promise<TResponse> {
    return this.patch<TResponse, FormData>(url, createMultipartFormData(payload, options), config)
  }

  protected async download(
    url: string,
    fallbackFilename: string,
    config?: ApiRequestConfig,
  ): Promise<DownloadedFile> {
    const response = await this.requestDownload(url, config)

    return toDownloadedFile(response, fallbackFilename)
  }

  protected async downloadOrNull(
    url: string,
    fallbackFilename: string,
    config?: ApiRequestConfig,
  ): Promise<DownloadedFile | null> {
    const response = await this.requestDownload(url, config)

    return response.status === 204 ? null : toDownloadedFile(response, fallbackFilename)
  }

  private requestDownload(url: string, config?: ApiRequestConfig): Promise<AxiosResponse<Blob>> {
    return this.http.get<Blob>(url, { ...config, responseType: 'blob' })
  }
}
