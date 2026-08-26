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
  ScheduleEntryInput,
} from '@/types/schedule/models/schedule.model'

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
  editEntry: [entry: ScheduleEntry]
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
      time(event) {
        return `<strong>${event.title}</strong><span>${event.body || ''}</span>`
      },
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
      emit('editEntry', entry)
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

function findEntryByEvent(event: ToastCalendarRenderedEvent | ToastCalendarEvent): ScheduleEntry | undefined {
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
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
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
  display: grid;
  gap: 2px;
  font-family: inherit;
  font-weight: 850;
}

.schedule-calendar :deep(.toastui-calendar-event-time-content span) {
  opacity: 0.82;
  font-size: 0.72rem;
  font-weight: 700;
}

@media (max-width: 760px) {
  .schedule-calendar {
    min-height: 620px;
    height: 72vh;
  }
}
</style>
