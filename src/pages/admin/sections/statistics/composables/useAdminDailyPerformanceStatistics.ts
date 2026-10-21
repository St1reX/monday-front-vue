import { computed, onMounted, ref, watch } from 'vue'

import { adminStatisticsApiClient } from '@/api/admin/AdminStatisticsApiClient'
import type { DailyPerformanceStatistics } from '@/types/admin/responses/adminStatistics.response.types'

import { statisticsDepartments } from './useAdminStatistics'

const emptyStatistics: DailyPerformanceStatistics = {
  wholesale: {
    completedItems: 0,
    completedQty: 0,
    cutItems: 0,
    cutQty: 0,
  },
  shortages: {
    completedItems: 0,
    completedQty: 0,
    cutItems: 0,
    cutQty: 0,
  },
  workerCompletion: [],
  productionRate: null,
}

export { statisticsDepartments }

export function useAdminDailyPerformanceStatistics() {
  const statistics = ref<DailyPerformanceStatistics>(emptyStatistics)
  const department = ref('all')
  const dateRange = ref<[Date | null, Date | null]>([new Date(), new Date()])
  const isLoading = ref(true)
  const loadFailed = ref(false)

  const formattedDateRange = computed(() => formatDateRange(dateRange.value))

  function formatNumber(value: number): string {
    return new Intl.NumberFormat('pl-PL').format(value)
  }

  async function loadStatistics(): Promise<void> {
    const [dateFrom, dateTo] = dateRange.value
    if (!dateFrom || !dateTo) return

    isLoading.value = true
    loadFailed.value = false

    try {
      statistics.value = await adminStatisticsApiClient.getDailyPerformanceStatistics({
        department: department.value,
        dateFrom: toDateParam(dateFrom),
        dateTo: toDateParam(dateTo),
      })
    } catch {
      loadFailed.value = true
    } finally {
      isLoading.value = false
    }
  }

  onMounted(() => {
    void loadStatistics()
  })

  watch([department, dateRange], () => {
    void loadStatistics()
  })

  return {
    department,
    formatNumber,
    dateRange,
    formattedDateRange,
    isLoading,
    loadFailed,
    loadStatistics,
    statistics,
  }
}

function toDateParam(date: Date): string {
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return offsetDate.toISOString().slice(0, 10)
}

function formatDateRange([dateFrom, dateTo]: [Date | null, Date | null]): string {
  if (!dateFrom || !dateTo) return 'Wybierz zakres dat'

  const formatter = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'full' })
  if (dateFrom.getTime() === dateTo.getTime()) return formatter.format(dateFrom)

  return `${formatter.format(dateFrom)} – ${formatter.format(dateTo)}`
}
