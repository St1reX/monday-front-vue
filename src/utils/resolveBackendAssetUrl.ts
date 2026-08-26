import { appConfig } from '@/config/app.config'

export function resolveBackendAssetUrl(path: string | null | undefined): string | undefined {
  if (!path) {
    return undefined
  }

  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:')) {
    return path
  }

  if (!path.startsWith('/') || !appConfig.apiBaseUrl.startsWith('http')) {
    return path
  }

  return `${appConfig.apiBaseUrl.replace(/\/api\/?$/, '')}${path}`
}
