import { computed, toRef, unref, type MaybeRef, type Ref } from 'vue'

import { useLocalStorageState } from '@/composables/browser/useLocalStorageState'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { Product } from '@/types/products/responses/products.response.types'
import type { Shortage } from '@/types/shortages/responses/shortages.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import moment from '@/utils/date/formatDate'
import { normalizeSearchText } from '@/utils/formatting/stringUtils'

type UseShortagesFiltersOptions = {
  shortages: Ref<Shortage[]>
  statuses: Ref<StatusResponse[]>
  lasers: Ref<Machine[]>
  productsById: Ref<Map<number, Product>>
  departmentSlug: MaybeRef<string>
  userId: MaybeRef<number | null | undefined>
}

type ShortagesFilters = {
  search: string
  selectedStatus: string | null
  selectedLaserId: number | null
}

const defaultFilters: ShortagesFilters = {
  search: '',
  selectedStatus: null,
  selectedLaserId: null,
}

export function useShortagesFilters({
  shortages,
  statuses,
  lasers,
  productsById,
  departmentSlug,
  userId,
}: UseShortagesFiltersOptions) {
  const filters = useLocalStorageState(
    computed(
      () => `monday:filters:v1:shortages:${unref(userId) ?? 'anonymous'}:${unref(departmentSlug)}`,
    ),
    defaultFilters,
  )
  const search = toRef(filters.value, 'search')
  const selectedStatus = toRef(filters.value, 'selectedStatus')
  const selectedLaserId = toRef(filters.value, 'selectedLaserId')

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
          normalizeSearchText(product?.skuCode).includes(normalizedSearch) ||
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
  const shortagesWithoutLaser = computed(
    () => activeShortages.value.filter((shortage) => shortage.laserId === null).length,
  )

  function clearFilters(): void {
    Object.assign(filters.value, defaultFilters)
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
    shortagesWithoutLaser,
    search,
    selectedLaserId,
    selectedStatus,
    statusOptions,
    totalQuantity,
  }
}
