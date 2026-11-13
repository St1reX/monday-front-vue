declare module '@toast-ui/calendar' {
  export type ToastCalendarDate = Date | string | number | { toDate(): Date }

  export type ToastCalendarEvent = {
    id?: string
    calendarId?: string
    title?: string
    body?: string
    location?: string
    category?: 'milestone' | 'task' | 'allday' | 'time'
    start?: ToastCalendarDate
    end?: ToastCalendarDate
    isReadOnly?: boolean
    raw?: unknown
  }

  export type ToastCalendarRenderedEvent = ToastCalendarEvent & {
    id: string
    calendarId: string
    start: { toDate(): Date }
    end: { toDate(): Date }
  }

  export type ToastCalendarOptions = {
    defaultView?: 'month' | 'week' | 'day'
    usageStatistics?: boolean
    useFormPopup?: boolean
    useDetailPopup?: boolean
    gridSelection?:
      | boolean
      | {
          enableClick?: boolean
          enableDblClick?: boolean
        }
    calendars?: Array<{
      id: string
      name: string
      color?: string
      backgroundColor?: string
      dragBackgroundColor?: string
      borderColor?: string
    }>
    week?: Record<string, unknown>
    month?: Record<string, unknown>
    theme?: Partial<
      Record<'common' | 'week' | 'month', Record<string, string | Record<string, string | number | null>>>
    >
    template?: {
      time?: (event: ToastCalendarEvent) => string
      allday?: (event: ToastCalendarEvent) => string
    }
  }

  export default class Calendar {
    constructor(container: Element | string, options?: ToastCalendarOptions)
    destroy(): void
    clear(): void
    createEvents(events: ToastCalendarEvent[]): void
    setCalendars(calendars: NonNullable<ToastCalendarOptions['calendars']>): void
    clearGridSelections(): void
    prev(): void
    next(): void
    today(): void
    changeView(view: 'month' | 'week' | 'day'): void
    getDateRangeStart(): { toDate(): Date }
    getDateRangeEnd(): { toDate(): Date }
    on(eventName: string, handler: (event: any) => void): void
  }
}

declare module '@toast-ui/calendar/toastui-calendar.css' {}
