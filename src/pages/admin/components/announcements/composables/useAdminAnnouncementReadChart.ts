import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { graphic, init, type ECharts, type EChartsOption } from 'echarts'

import { uiAnimationDurations } from '@/constants/ui.constants'
import type { AnnouncementStats } from '@/types/announcements/responses/announcements.response.types'

export function useAdminAnnouncementReadChart(stats: Ref<AnnouncementStats[]>) {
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

  onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    chart?.dispose()
  })

  return { chartElement, hasReadHistory }
}

function createChartOption(stats: AnnouncementStats[]): EChartsOption {
  const color = '#121f68'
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
      backgroundColor: 'rgba(21, 23, 33, .94)',
      borderWidth: 0,
      textStyle: { color: '#fff', fontSize: 12 },
      valueFormatter: (value) => `${value} osób przeczytało`,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: days.map(formatDay),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#eef0f5' } },
      axisLabel: { color: '#7e8399', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitNumber: 4,
      axisLabel: { color: '#7e8399', fontSize: 11 },
      splitLine: { lineStyle: { color: '#f0f2f6', type: 'dashed' } },
    },
    series: [
      {
        type: 'line',
        data: cumulativeReads,
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { color, width: 3 },
        itemStyle: { color: '#ed1c24', borderColor: '#fff', borderWidth: 2 },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: `${color}55` },
            { offset: 1, color: `${color}03` },
          ]),
        },
      },
    ],
  }
}

function formatDay(value: string): string {
  return new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: 'short' }).format(
    new Date(`${value}T12:00:00`),
  )
}
