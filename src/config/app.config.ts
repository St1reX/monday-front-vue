const environment = (import.meta.env.VITE_ENVIRONMENT ?? 'development').toLowerCase()

function getApiBaseUrl(): string {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL
  }

  if (environment === 'prod' || environment === 'production') {
    return import.meta.env.VITE_PROD_API_URL ?? '/api'
  }

  return import.meta.env.VITE_DEV_API_URL ?? '/api'
}

function getSocketUrl(): string {
  if (environment === 'prod' || environment === 'production') {
    return import.meta.env.VITE_PROD_SOCKET_URL ?? ''
  }

  return import.meta.env.VITE_DEV_SOCKET_URL ?? ''
}

export const appConfig = {
  environment,
  apiBaseUrl: getApiBaseUrl(),
  socketUrl: getSocketUrl(),
  routerBaseUrl: import.meta.env.BASE_URL,
  loginRoute: '/login',
} as const
