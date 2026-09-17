import type { LaserQueueItem } from '../responses/lasers.response.types'

export type LaserOrderGroup = {
  key: string
  label: string
  meta: string | null
  dateTo: string | null
  items: LaserQueueItem[]
}
