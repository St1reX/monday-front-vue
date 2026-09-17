import { nextTick, onBeforeUnmount, onMounted, ref, watch, type ComputedRef } from 'vue'
import { graphic, init, type ECharts, type EChartsOption } from 'echarts'

import { uiAnimationDurations } from '@/constants/ui.constants'
import type { ChatGroupMessage } from '@/types/chat/responses/chat.response.types'

type AdminChatChartsInput = {
  messages: ComputedRef<ChatGroupMessage[]>
  userDepartments: ComputedRef<Map<number, string>>
}

const displayedDepartments = [
  { label: 'Błotniki', values: ['blotniki', 'błotniki'] },
  { label: 'Magazyn Laskowa', values: ['magazyn-laskowa', 'magazyn laskowa'] },
  { label: 'Opaski', values: ['opaski'] },
  { label: 'Progi', values: ['progi'] },
  { label: 'SS', values: ['ss'] },
] as const

export function useAdminChatCharts(input: AdminChatChartsInput) {
  const activityChart = ref<HTMLElement>()
  const departmentsChart = ref<HTMLElement>()
  const charts: ECharts[] = []
  let resizeObserver: ResizeObserver | undefined

  function destroyCharts(): void {
    charts.splice(0).forEach((chart) => chart.dispose())
  }

  function renderCharts(): void {
    destroyCharts()
    if (!activityChart.value || !departmentsChart.value) return

    const activity = init(activityChart.value)
    const departments = init(departmentsChart.value)
    charts.push(activity, departments)
    activity.setOption(createActivityOption(input.messages.value))
    departments.setOption(createDepartmentOption(input.messages.value, input.userDepartments.value))
  }

  onMounted(() => {
    resizeObserver = new ResizeObserver(() => charts.forEach((chart) => chart.resize()))
    if (activityChart.value) resizeObserver.observe(activityChart.value)
    if (departmentsChart.value) resizeObserver.observe(departmentsChart.value)
  })

  watch([input.messages, input.userDepartments], async () => {
    await nextTick()
    renderCharts()
  }, { flush: 'post' })

  onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    destroyCharts()
  })

  return { activityChart, departmentsChart }
}

function createActivityOption(messages: ChatGroupMessage[]): EChartsOption {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    return date
  })
  const dayKeys = days.map(toDateKey)
  const countByDay = new Map(dayKeys.map((key) => [key, 0]))
  messages.forEach((message) => {
    const key = toDateKey(new Date(message.createdAt))
    countByDay.set(key, (countByDay.get(key) || 0) + 1)
  })

  return {
    animationDuration: uiAnimationDurations.chart,
    animationEasing: 'cubicOut',
    grid: { top: 16, right: 10, bottom: 24, left: 32 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(21, 23, 33, .92)',
      borderWidth: 0,
      textStyle: { color: '#fff', fontSize: 12 },
      valueFormatter: (value) => `${value} wiadomości`,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: days.map((day) => new Intl.DateTimeFormat('pl-PL', { weekday: 'short' }).format(day)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#edf0f5' } },
      axisLabel: { color: '#7e8399', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitNumber: 3,
      axisLabel: { color: '#7e8399', fontSize: 11 },
      splitLine: { lineStyle: { color: '#f0f2f6', type: 'dashed' } },
    },
    series: [{
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 7,
      data: dayKeys.map((key) => countByDay.get(key) || 0),
      lineStyle: { color: '#121f68', width: 3 },
      itemStyle: { color: '#5860d7', borderColor: '#fff', borderWidth: 2 },
      areaStyle: {
        color: new graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#5860d755' },
          { offset: 1, color: '#5860d704' },
        ]),
      },
    }],
  }
}

function createDepartmentOption(messages: ChatGroupMessage[], departments: Map<number, string>): EChartsOption {
  const entries = displayedDepartments
    .map((department) => {
      const values: readonly string[] = department.values

      return {
        name: department.label,
        value: messages.filter((message) =>
          values.includes(normalizeDepartment(departments.get(message.userId))),
        ).length,
      }
    })
    .filter((department) => department.value > 0)

  return {
    animationDuration: uiAnimationDurations.chart,
    animationEasing: 'cubicOut',
    tooltip: { trigger: 'item', valueFormatter: (value) => `${value} wiadomości` },
    series: [{
      type: 'pie',
      radius: ['54%', '76%'],
      center: ['50%', '52%'],
      padAngle: 3,
      itemStyle: { borderRadius: 5, borderColor: '#fff', borderWidth: 2 },
      label: { color: '#5d6a80', fontSize: 11, formatter: '{b}\n{c}' },
      labelLine: { length: 9, length2: 7 },
      data: entries,
      color: ['#121f68', '#5860d7', '#88a2e8', '#b9c5f5', '#d7ddf8'],
    }],
  }
}

function normalizeDepartment(department?: string): string {
  return (department || '').trim().toLocaleLowerCase('pl')
}

function toDateKey(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}
