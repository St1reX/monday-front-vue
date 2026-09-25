import type { LaserQueueItem } from '@/types/lasers/responses/lasers.response.types'

export function getProductName(item: Pick<LaserQueueItem, 'product'>): string {
  return item.product.model || 'Bez nazwy'
}
