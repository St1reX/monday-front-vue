import { useConfirm } from 'primevue/useconfirm'

type ConfirmOptions = {
  header?: string
  message: string
  acceptLabel?: string
  rejectLabel?: string
  accept: () => void | Promise<void>
}

export function useAppConfirm() {
  const confirm = useConfirm()

  return {
    require(options: ConfirmOptions): void {
      confirm.require({
        header: options.header ?? 'Potwierdź akcję',
        message: options.message,
        rejectProps: {
          label: options.rejectLabel ?? 'Nie',
          severity: 'secondary',
          outlined: true,
        },
        acceptProps: {
          label: options.acceptLabel ?? 'Tak',
          severity: 'danger',
        },
        accept: () => {
          void options.accept()
        },
      })
    },
  }
}
