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
    activeWorkers: 0,
    workerCompletion: [],
  },
  shortages: {
    completedItems: 0,
    completedQty: 0,
    cutItems: 0,
    cutQty: 0,
  },
  productionRate: null,
}

export { statisticsDepartments }

export function useAdminDailyPerformanceStatistics() {
  const statistics = ref<DailyPerformanceStatistics>(emptyStatistics)
  const department = ref('all')
  const selectedDate = ref(new Date())
  const isLoading = ref(true)
  const loadFailed = ref(false)

  const formattedDate = computed(() =>
    new Intl.DateTimeFormat('pl-PL', { dateStyle: 'full' }).format(selectedDate.value),
  )

  function formatNumber(value: number): string {
    return new Intl.NumberFormat('pl-PL').format(value)
  }

  async function loadStatistics(): Promise<void> {
    isLoading.value = true
    loadFailed.value = false

    try {
      statistics.value = await adminStatisticsApiClient.getDailyPerformanceStatistics({
        department: department.value,
        date: toDateParam(selectedDate.value),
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

  watch([department, selectedDate], () => {
    void loadStatistics()
  })

  return {
    department,
    formatNumber,
    formattedDate,
    isLoading,
    loadFailed,
    loadStatistics,
    selectedDate,
    statistics,
  }
}

function toDateParam(date: Date): string {
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return offsetDate.toISOString().slice(0, 10)
}
