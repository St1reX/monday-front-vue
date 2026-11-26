export const TODO_PRIORITIES = {
  1: { label: 'Najniższy', color: 'var(--color-neutral-600)' },
  2: { label: 'Niski', color: 'var(--color-primary-600)' },
  3: {
    label: 'Normalny',
    color: 'color-mix(in srgb, var(--app-warning) 70%, var(--color-neutral-950))',
  },
  4: { label: 'Wysoki', color: 'var(--color-danger-600)' },
  5: { label: 'Krytyczny', color: 'var(--color-danger-800)' },
} as const

export type TodoPriority = keyof typeof TODO_PRIORITIES

export const TODO_PRIORITY_OPTIONS = ([1, 2, 3, 4, 5] as const).map((value) => ({
  value,
  label: TODO_PRIORITIES[value].label,
}))
