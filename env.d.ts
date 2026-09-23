/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_PROD_API_URL?: string
  readonly VITE_DEV_API_URL?: string
  readonly VITE_ENVIRONMENT?: string
  readonly VITE_DEV_SOCKET_URL?: string
  readonly VITE_PROD_SOCKET_URL?: string
  readonly VITE_PRIMEVUE_LICENSE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
