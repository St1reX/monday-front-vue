import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { color as chartColor, graphic, init, type ECharts, type EChartsOption } from 'echarts'

import { uiAnimationDurations } from '@/constants/ui.constants'
import { useAppColorScheme } from '@/composables/ui/useAppColorScheme'
import { readCssColor } from '@/utils/styles/readCssColor'
import { formatLocalizedDate } from '@/utils/date/formatDate'
import type { AnnouncementStats } from '@/types/announcements/responses/announcements.response.types'

export function useAdminAnnouncementReadChart(stats: Ref<AnnouncementStats[]>) {
  const colorScheme = useAppColorScheme()
  const chartElement = ref<HTMLElement>()
  const hasReadHistory = computed(() => stats.value.some((item) => item.readAt))
  let chart: ECharts | undefined
  let resizeObserver: ResizeObserver | undefined

  function renderChart(): void {
    chart?.dispose()
    chart = undefined
    resizeObserver?.disconnect()
    resizeObserver = undefined

    if (!chartElement.value || !hasReadHistory.value) return

    chart = init(chartElement.value)
    chart.setOption(createChartOption(stats.value))
    chart.on('finished', observeChartSize)
  }

  function observeChartSize(): void {
    if (!chartElement.value || resizeObserver) return

    resizeObserver = new ResizeObserver(() => chart?.resize())
    resizeObserver.observe(chartElement.value)
  }

  watch(stats, renderChart, { deep: true, flush: 'post' })
  watch(colorScheme, renderChart, { flush: 'post' })

  onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    chart?.dispose()
  })

  return { chartElement, hasReadHistory }
}

function createChartOption(stats: AnnouncementStats[]): EChartsOption {
  const color = readCssColor('--app-chart-primary')
  const readsByDay = new Map<string, number>()
  stats.forEach((item) => {
    if (!item.readAt) return
    const day = item.readAt.slice(0, 10)
    readsByDay.set(day, (readsByDay.get(day) ?? 0) + 1)
  })

  const days = [...readsByDay.keys()].sort()
  let total = 0
  const cumulativeReads = days.map((day) => {
    total += readsByDay.get(day) ?? 0
    return total
  })

  return {
    animationDuration: uiAnimationDurations.chart,
    animationDurationUpdate: uiAnimationDurations.chartUpdate,
    animationEasing: 'cubicOut',
    grid: { top: 18, right: 10, bottom: 26, left: 40 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: chartColor.modifyAlpha(readCssColor('--color-neutral-950'), 0.94),
      borderWidth: 0,
      textStyle: { color: readCssColor('--color-white'), fontSize: 12 },
      valueFormatter: (value) => `${value} osób przeczytało`,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: days.map(formatDay),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: readCssColor('--app-chart-grid') } },
      axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitNumber: 4,
      axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 11 },
      splitLine: { lineStyle: { color: readCssColor('--app-chart-grid'), type: 'dashed' } },
    },
    series: [
      {
        type: 'line',
        data: cumulativeReads,
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { color, width: 3 },
        itemStyle: { color: readCssColor('--color-danger-500'), borderColor: readCssColor('--app-surface'), borderWidth: 2 },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: chartColor.modifyAlpha(color, 0x55 / 255) },
            { offset: 1, color: chartColor.modifyAlpha(color, 0x03 / 255) },
          ]),
        },
      },
    ],
  }
}

function formatDay(value: string): string {
  return formatLocalizedDate(value, 'DD MMM')
}
