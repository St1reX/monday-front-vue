export type PrintJobForm = {
  clientId: number | null
  skuCode: string
  productName: string
  quantity: number
  isColor: boolean
  printSize: 'small' | 'medium' | 'large'
  file: File | null
}

export function createPrintJobForm(): PrintJobForm {
  return {
    clientId: null,
    skuCode: '',
    productName: '',
    quantity: 1,
    isColor: false,
    printSize: 'medium',
    file: null,
  }
}
