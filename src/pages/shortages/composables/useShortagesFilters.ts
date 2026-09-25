import { computed, ref, type Ref } from 'vue'

import type { Laser } from '@/types/lasers/responses/lasers.response.types'
import type { Product } from '@/types/products/responses/products.response.types'
import type { Shortage } from '@/types/shortages/responses/shortages.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import moment from '@/utils/formatDate'
import { normalizeSearchText } from '@/utils/stringUtils'

type UseShortagesFiltersOptions = {
  shortages: Ref<Shortage[]>
  statuses: Ref<StatusResponse[]>
  lasers: Ref<Laser[]>
  productsById: Ref<Map<number, Product>>
}

export function useShortagesFilters({
  shortages,
  statuses,
  lasers,
  productsById,
}: UseShortagesFiltersOptions) {
  const search = ref('')
  const selectedStatus = ref<string | null>(null)
  const selectedLaserId = ref<number | null>(null)

  const activeShortages = computed(() => shortages.value.filter((shortage) => !shortage.isArchived))
  const statusOptions = computed(() =>
    statuses.value.map((status) => ({
      label: status.label,
      value: status.code,
    })),
  )
  const laserOptions = computed(() =>
    lasers.value
      .filter((laser) => laser.active)
      .map((laser) => ({
        label: laser.name,
        value: laser.id,
      })),
  )
  const filteredShortages = computed(() => {
    const normalizedSearch = normalizeSearchText(search.value)

    return activeShortages.value
      .filter((shortage) => {
        const product = shortage.productId ? productsById.value.get(shortage.productId) : null
        const matchesStatus = !selectedStatus.value || shortage.status.code === selectedStatus.value
        const matchesLaser = !selectedLaserId.value || shortage.laserId === selectedLaserId.value
        const matchesSearch =
          !normalizedSearch ||
          normalizeSearchText(shortage.productName).includes(normalizedSearch) ||
          normalizeSearchText(shortage.skuCode).includes(normalizedSearch) ||
          normalizeSearchText(shortage.dimension).includes(normalizedSearch) ||
          normalizeSearchText(shortage.reason).includes(normalizedSearch) ||
          normalizeSearchText(shortage.creatorName).includes(normalizedSearch) ||
          normalizeSearchText(product?.model).includes(normalizedSearch)

        return matchesStatus && matchesLaser && matchesSearch
      })
      .sort(sortShortages)
  })
  const totalQuantity = computed(() =>
    activeShortages.value.reduce((sum, shortage) => sum + shortage.quantity, 0),
  )
  const cutQuantity = computed(() =>
    activeShortages.value
      .filter((shortage) => shortage.cutAt || shortage.status.code === 'CUT')
      .reduce((sum, shortage) => sum + shortage.quantity, 0),
  )
  const manualCount = computed(
    () => activeShortages.value.filter((shortage) => !shortage.productId).length,
  )

  function clearFilters(): void {
    search.value = ''
    selectedStatus.value = null
    selectedLaserId.value = null
  }

  function sortShortages(left: Shortage, right: Shortage): number {
    const leftStatus = left.status.sortOrder ?? 0
    const rightStatus = right.status.sortOrder ?? 0
    if (leftStatus !== rightStatus) return leftStatus - rightStatus

    return moment(right.updatedAt).valueOf() - moment(left.updatedAt).valueOf()
  }

  return {
    activeShortages,
    clearFilters,
    cutQuantity,
    filteredShortages,
    laserOptions,
    manualCount,
    search,
    selectedLaserId,
    selectedStatus,
    statusOptions,
    totalQuantity,
  }
}
