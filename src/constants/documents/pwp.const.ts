export const pwpStates = {
  Queued: 'Queued',
  Validating: 'Validating',
  CreatingPwp: 'CreatingPwp',
  Completed: 'Completed',
  Failed: 'Failed',
  NeedsReconciliation: 'NeedsReconciliation',
} as const
export type PwpState = (typeof pwpStates)[keyof typeof pwpStates]

export const pwpKinds = { add: 'add', set: 'set' } as const
export type PwpKind = (typeof pwpKinds)[keyof typeof pwpKinds]

export const pwpStateLabels: Record<PwpState, string> = {
  [pwpStates.Queued]: 'W kolejce',
  [pwpStates.Validating]: 'Weryfikacja',
  [pwpStates.CreatingPwp]: 'Tworzenie PWP',
  [pwpStates.Completed]: 'Zakończono',
  [pwpStates.Failed]: 'Błąd',
  [pwpStates.NeedsReconciliation]: 'Wymaga uzgodnienia',
}
export const pwpStateSeverities = {
  [pwpStates.Queued]: 'secondary',
  [pwpStates.Validating]: 'info',
  [pwpStates.CreatingPwp]: 'info',
  [pwpStates.Completed]: 'success',
  [pwpStates.Failed]: 'danger',
  [pwpStates.NeedsReconciliation]: 'warn',
} as const satisfies Record<PwpState, string>

export const pwpKindLabels: Record<PwpKind, string> = {
  [pwpKinds.add]: 'Dodanie do stanu',
  [pwpKinds.set]: 'Ustawienie stanu docelowego',
}
