import type { PrintSourceKind } from '@/types/print-jobs/responses/printJobs.response.types'

export type PrintJobForm = {
  sourceKind: PrintSourceKind
  sourceId: number | null
  clientId: number | null
  skuCode: string
  productName: string
  quantity: number
  isColor: boolean
  printSize: 'small' | 'medium' | 'large'
  file: File | null
}

export function createPrintJobForm(sourceKind: PrintSourceKind): PrintJobForm {
  return {
    sourceKind,
    sourceId: null,
    clientId: null,
    skuCode: '',
    productName: '',
    quantity: 1,
    isColor: false,
    printSize: 'medium',
    file: null,
  }
}
