import type { LaserQueueItem } from './lasers.response.types'

export type LaserOrderGroup = {
  key: string
  label: string
  meta: string | null
  dateTo: string | null
  items: LaserQueueItem[]
}
