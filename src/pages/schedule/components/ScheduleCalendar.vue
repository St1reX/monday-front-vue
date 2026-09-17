<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Calendar from '@toast-ui/calendar'
import type {
  ToastCalendarEvent,
  ToastCalendarOptions,
  ToastCalendarRenderedEvent,
} from '@toast-ui/calendar'
import '@toast-ui/calendar/toastui-calendar.css'

import type {
  ScheduleDepartment,
  ScheduleEntry,
} from '@/types/schedule/responses/schedule.response.types'
import type { ScheduleEntryInput } from '@/types/schedule/requests/schedule.request.types'

type SelectDateTimeInfo = {
  start: Date
  end: Date
  isAllday: boolean
}

type UpdatedEventInfo = {
  event: ToastCalendarRenderedEvent
  changes: ToastCalendarEvent
}

const calendarIdPrefix = 'department'

const props = defineProps<{
  departments: ScheduleDepartment[]
  entries: ScheduleEntry[]
  selectedDepartmentSlug: string
}>()

const emit = defineEmits<{
  createEntry: [input: ScheduleEntryInput]
  viewEntry: [entry: ScheduleEntry]
  updateEntry: [id: number, input: Partial<ScheduleEntryInput>]
  rangeChange: [range: { from: string; to: string }]
}>()

const calendarElement = ref<HTMLElement | null>(null)
let calendar: Calendar | null = null

onMounted(() => {
  if (!calendarElement.value) {
    return
  }

  calendar = new Calendar(calendarElement.value, createCalendarOptions())
  installCalendarHandlers(calendar)
  renderCalendarEvents()
  emitCurrentRange()
})

onBeforeUnmount(() => {
  calendar?.destroy()
  calendar = null
})

watch(
  () => props.entries,
  () => renderCalendarEvents(),
  { deep: true },
)

watch(
  () => props.departments,
  () => {
    calendar?.setCalendars(createCalendars())
    renderCalendarEvents()
  },
  { deep: true },
)

function createCalendarOptions(): ToastCalendarOptions {
  return {
    defaultView: 'month',
    usageStatistics: false,
    useFormPopup: false,
    useDetailPopup: false,
    gridSelection: {
      enableClick: true,
      enableDblClick: true,
    },
    calendars: createCalendars(),
    week: {
      startDayOfWeek: 1,
      dayNames: ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'],
      hourStart: 5,
      hourEnd: 22,
      taskView: false,
      eventView: ['time'],
      showNowIndicator: true,
    },
    month: {
      startDayOfWeek: 1,
      dayNames: ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'],
      visibleEventCount: 4,
    },
    template: {
      time: renderScheduleEvent,
      allday: renderScheduleEvent,
    },
  }
}

function createCalendars(): NonNullable<ToastCalendarOptions['calendars']> {
  return props.departments.map((department, index) => ({
    id: getDepartmentCalendarId(department.slug),
    name: department.name,
    color: '#ffffff',
    backgroundColor: getDepartmentColor(index),
    dragBackgroundColor: getDepartmentColor(index),
    borderColor: getDepartmentColor(index),
  }))
}

function installCalendarHandlers(calendarInstance: Calendar): void {
  calendarInstance.on('selectDateTime', (info: SelectDateTimeInfo) => {
    const start = info.start
    emit('createEntry', {
      departmentSlug: props.selectedDepartmentSlug,
      workDate: formatDateKey(start),
      machineName: '',
      personName: '',
      timeMinutes: getTimeMinutes(start),
    })

    calendarInstance.clearGridSelections()
  })

  calendarInstance.on('beforeCreateEvent', (event: ToastCalendarEvent) => {
    const start = toDate(event.start)
    emit('createEntry', {
      departmentSlug: getSlugFromCalendarId(event.calendarId),
      workDate: formatDateKey(start),
      machineName: event.location || '',
      personName: event.title || '',
      timeMinutes: getTimeMinutes(start),
    })
  })

  calendarInstance.on('clickEvent', ({ event }: { event: ToastCalendarRenderedEvent }) => {
    const entry = findEntryByEvent(event)
    if (entry) {
      emit('viewEntry', entry)
    }
  })

  calendarInstance.on('beforeUpdateEvent', (info: UpdatedEventInfo) => {
    const entry = findEntryByEvent(info.event)
    if (!entry) {
      return
    }

    const input = createPatchInputFromCalendarChanges(info)
    emit('updateEntry', entry.id, input)
  })
}

function renderCalendarEvents(): void {
  if (!calendar) {
    return
  }

  calendar.clear()
  calendar.createEvents(props.entries.map(toCalendarEvent))
}

function toCalendarEvent(entry: ScheduleEntry): ToastCalendarEvent {
  return {
    id: String(entry.id),
    calendarId: getDepartmentCalendarId(entry.departmentSlug),
    title: entry.personName,
    body: entry.machineName,
    location: entry.machineName,
    category: 'time',
    start: entry.start,
    end: entry.end,
    isReadOnly: false,
    raw: entry,
  }
}

function createPatchInputFromCalendarChanges(info: UpdatedEventInfo): Partial<ScheduleEntryInput> {
  const start = toDate(info.changes.start ?? info.event.start)
  const calendarId = info.changes.calendarId ?? info.event.calendarId

  return {
    departmentSlug: getSlugFromCalendarId(calendarId),
    workDate: formatDateKey(start),
    timeMinutes: getTimeMinutes(start),
  }
}

function findEntryByEvent(
  event: ToastCalendarRenderedEvent | ToastCalendarEvent,
): ScheduleEntry | undefined {
  const rawEntry = event.raw as ScheduleEntry | undefined

  return rawEntry ?? props.entries.find((entry) => String(entry.id) === event.id)
}

function getDepartmentCalendarId(departmentSlug: string): string {
  return `${calendarIdPrefix}:${departmentSlug}`
}

function getSlugFromCalendarId(calendarId: string | undefined): string {
  return calendarId?.replace(`${calendarIdPrefix}:`, '') || props.selectedDepartmentSlug
}

function getDepartmentColor(index: number): string {
  const colors = ['#121f68', '#ed1c24', '#4f5f96', '#7e8399', '#263a8f'] as const

  return colors[index % colors.length] ?? colors[0]
}

function toDate(value: unknown): Date {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof value.toDate === 'function'
  ) {
    return value.toDate() as Date
  }

  return new Date(String(value))
}

function formatDateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function getTimeMinutes(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}

function renderScheduleEvent(event: ToastCalendarEvent): string {
  const personName = escapeHtml(event.title)
  const machineName = escapeHtml(event.body)
  const machineMarkup = machineName
    ? [
        '<span class="schedule-calendar-event__separator" aria-hidden="true">|</span>',
        `<span class="schedule-calendar-event__machine">${machineName}</span>`,
      ].join('')
    : ''

  return `<span class="schedule-calendar-event"><strong>${personName}</strong>${machineMarkup}</span>`
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function emitCurrentRange(): void {
  if (!calendar) {
    return
  }

  emit('rangeChange', {
    from: formatDateKey(calendar.getDateRangeStart().toDate()),
    to: formatDateKey(calendar.getDateRangeEnd().toDate()),
  })
}

function move(offset: -1 | 1): void {
  if (offset === -1) {
    calendar?.prev()
  } else {
    calendar?.next()
  }

  emitCurrentRange()
}

function today(): void {
  calendar?.today()
  emitCurrentRange()
}

function changeView(view: 'week' | 'month'): void {
  calendar?.changeView(view)
  emitCurrentRange()
}

defineExpose({
  changeView,
  move,
  today,
})
</script>

<template>
  <div ref="calendarElement" class="schedule-calendar" />
</template>

<style scoped>
.schedule-calendar {
  min-height: 720px;
  height: min(76vh, 820px);
}

.schedule-calendar :deep(.toastui-calendar-layout) {
  border-color: rgba(126, 131, 153, 0.16);
}

.schedule-calendar :deep(.toastui-calendar-day-name-item),
.schedule-calendar :deep(.toastui-calendar-weekday-grid-date-decorator) {
  font-family: inherit;
}

.schedule-calendar :deep(.toastui-calendar-timegrid-timezone) {
  color: var(--app-text-muted);
  font-family: inherit;
  font-weight: 800;
}

.schedule-calendar :deep(.toastui-calendar-event-time-content) {
  font-family: inherit;
  font-weight: 850;
  line-height: 1.18;
  white-space: normal;
}

.schedule-calendar :deep(.toastui-calendar-weekday-event-title) {
  padding-left: 6px;
  color: var(--app-text);
  font-family: inherit;
  font-size: 0.74rem;
  line-height: 24px;
}

.schedule-calendar
  :deep(.toastui-calendar-weekday-event-dot + .toastui-calendar-weekday-event-title) {
  color: var(--app-text);
}

.schedule-calendar :deep(.schedule-calendar-event) {
  min-width: 0;
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: 5px;
  overflow: hidden;
}

.schedule-calendar :deep(.schedule-calendar-event strong),
.schedule-calendar :deep(.schedule-calendar-event__machine) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.schedule-calendar :deep(.schedule-calendar-event strong) {
  flex: 0 1 auto;
}

.schedule-calendar :deep(.schedule-calendar-event__machine) {
  flex: 1 1 auto;
  opacity: 0.78;
  font-weight: 750;
}

.schedule-calendar :deep(.schedule-calendar-event__separator) {
  flex: 0 0 auto;
  opacity: 0.48;
  font-weight: 800;
}

.schedule-calendar :deep(.toastui-calendar-event-time-content .schedule-calendar-event) {
  display: block;
}

.schedule-calendar :deep(.toastui-calendar-event-time-content .schedule-calendar-event strong),
.schedule-calendar :deep(.toastui-calendar-event-time-content .schedule-calendar-event__machine) {
  display: block;
}

.schedule-calendar :deep(.toastui-calendar-event-time-content .schedule-calendar-event__separator) {
  display: block;
  width: 100%;
  height: 1px;
  margin: 5px 0;
  background: rgba(255, 255, 255, 0.42);
  overflow: hidden;
  color: transparent;
}

.schedule-calendar :deep(.toastui-calendar-event-time-content .schedule-calendar-event__machine) {
  font-size: 0.72rem;
}

@media (max-width: 760px) {
  .schedule-calendar {
    min-height: 620px;
    height: 72vh;
  }
}
</style>
