import moment from 'moment/min/moment-with-locales'

moment.locale('pl')

export type DateValue = Date | string | null | undefined

export function formatLocalizedDate(
  value: DateValue,
  format: string,
  fallback = '-',
): string {
  if (!value) return fallback

  const date = moment(value)

  return date.isValid() ? date.format(format) : fallback
}

export function formatDate(value: DateValue, fallback = '-'): string {
  return formatLocalizedDate(value, 'DD.MM.YYYY', fallback)
}

export function formatDateTime(value: DateValue, fallback = '-'): string {
  return formatLocalizedDate(value, 'DD.MM.YYYY HH:mm', fallback)
}

export function formatDateTimeWithComma(value: DateValue, fallback = '-'): string {
  return formatLocalizedDate(value, 'DD.MM.YYYY, HH:mm', fallback)
}

export function formatShortDate(value: DateValue, fallback = '-'): string {
  return formatLocalizedDate(value, 'DD MMM YYYY', fallback)
}

export function formatShortDateTime(value: DateValue, fallback = '-'): string {
  return formatLocalizedDate(value, 'DD MMM YYYY, HH:mm', fallback)
}

export function formatCompactDateTime(value: DateValue, fallback = '-'): string {
  return formatLocalizedDate(value, 'D MMM YYYY, HH:mm', fallback)
}

export function formatDateKey(value: DateValue, fallback = ''): string {
  return formatLocalizedDate(value, 'YYYY-MM-DD', fallback)
}

export function getTodayDateKey(): string {
  return formatDateKey(new Date())
}

export default moment
