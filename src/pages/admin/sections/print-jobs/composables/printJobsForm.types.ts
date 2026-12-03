

import { printSizes, type PrintSize } from '@/constants/print-jobs/printJobs.const'

export type PrintJobForm = {
  clientId: number | null
  skuCode: string
  productName: string
  quantity: number
  isColor: boolean
  printSize: PrintSize
  file: File | null
}

export function createPrintJobForm(): PrintJobForm {
  return {
    clientId: null,
    skuCode: '',
    productName: '',
    quantity: 1,
    isColor: false,
    printSize: printSizes.medium,
    file: null,
  }
}
