import type { AxiosRequestConfig } from 'axios'

import { apiClient } from './client'

export async function apiRequest<TResponse>(
  config: AxiosRequestConfig,
): Promise<TResponse> {
  const response = await apiClient.request<TResponse>(config)

  return response.data
}
