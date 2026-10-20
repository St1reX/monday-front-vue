import { computed, ref } from 'vue'
import * as XLSX from 'xlsx'

import { contractorsApiClient } from '@/api/contractors/ContractorsApiClient'
import type { ContractorSavePayload } from '@/types/contractors/requests/contractors.request.types'
import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import {
  warehouseOrderTypeLabel,
  warehouseOrderTypes,
  type WarehouseOrderType,
} from '@/constants/warehouse/warehouseWorkflow.const'
import type {
  Contractor,
  ContractorCourierOption,
} from '@/types/contractors/responses/contractors.response.types'
import type {
  WarehouseOrderImportMapping,
  WarehouseOrderImportValidation,
} from '@/types/warehouse/requests/warehouse.request.types'

type ImportSheet = {
  name: string
  rows: unknown[][]
}

type ManualItem = { skuCode: string; quantity: string }

const requiredMappingFields = ['skuColumn', 'quantityColumn'] as const

export function useWarehouseOrderImport() {
  const visible = ref(false)
  const contractors = ref<Contractor[]>([])
  const selectedContractorId = ref<number | null>(null)
  const orderType = ref<WarehouseOrderType>(warehouseOrderTypes.bulk)
  const dateTo = ref<Date | null>(null)
  const file = ref<File | null>(null)
  const sheets = ref<ImportSheet[]>([])
  const selectedSheetIndex = ref(0)
  const firstRowIsHeader = ref(true)
  const mapping = ref<WarehouseOrderImportMapping>({
    sheetIndex: 0,
    dataStartRow: 1,
    skuColumn: -1,
    quantityColumn: -1,
    departmentColumn: null,
    modelColumn: null,
  })
  const validation = ref<WarehouseOrderImportValidation | null>(null)
  const fileReadError = ref<string | null>(null)
  const isLoading = ref(false)
  const isValidating = ref(false)
  const isCreating = ref(false)
  const isAddingContractor = ref(false)
  const contractorDialogVisible = ref(false)
  const courierOptions = ref<ContractorCourierOption[]>([])
  const manualItems = ref<ManualItem[]>([])
  const isMapperVisible = ref(false)

  const currentSheet = computed(() => sheets.value[selectedSheetIndex.value] ?? null)
  const fileName = computed(() => file.value?.name ?? 'Nie wybrano pliku XLSX.')
  const sheetOptions = computed(() =>
    sheets.value.map((sheet, index) => ({ label: sheet.name, value: index })),
  )
  const previewRows = computed(() => currentSheet.value?.rows.slice(0, 6) ?? [])
  const columnCount = computed(() => Math.max(0, ...previewRows.value.map((row) => row.length)))
  const columnOptions = computed(() =>
    Array.from({ length: columnCount.value }, (_, index) => ({
      label: columnLabel(index),
      value: index,
    })),
  )
  const orderTypeOptions = [
    {
      label: warehouseOrderTypeLabel(warehouseOrderTypes.bulk),
      value: warehouseOrderTypes.bulk,
    },
    {
      label: warehouseOrderTypeLabel(warehouseOrderTypes.small),
      value: warehouseOrderTypes.small,
    },
    {
      label: warehouseOrderTypeLabel(warehouseOrderTypes.internal),
      value: warehouseOrderTypes.internal,
    },
  ]
  const isSmallOrder = computed(() => orderType.value === warehouseOrderTypes.small)
  const isInternalOrder = computed(() => orderType.value === warehouseOrderTypes.internal)
  const isManualOrder = computed(() => isSmallOrder.value || isInternalOrder.value)
  const hasValidManualItems = computed(() =>
    manualItems.value.length > 0 &&
    manualItems.value.every(
      (item) =>
        item.skuCode.trim() &&
        Number.isInteger(Number(item.quantity)) &&
        Number(item.quantity) > 0,
    ),
  )
  const canValidate = computed(
    () =>
      (isManualOrder.value || Boolean(file.value)) &&
      (isInternalOrder.value || selectedContractorId.value !== null) &&
      (!isManualOrder.value || hasValidManualItems.value) &&
      (isManualOrder.value || requiredMappingFields.every((field) => mapping.value[field] >= 0)) &&
      Boolean(dateTo.value) &&
      !isValidating.value,
  )
  const canCreate = computed(
    () => validation.value?.valid === true && !isCreating.value,
  )

  async function open(): Promise<void> {
    visible.value = true
    reset()
    isLoading.value = true
    try {
      const [contractorRows, courierRows] = await Promise.all([
        contractorsApiClient.getContractors(),
        contractorsApiClient.getCourierOptions(),
      ])
      contractors.value = contractorRows
      courierOptions.value = courierRows
    } finally {
      isLoading.value = false
    }
  }

  function close(): void {
    visible.value = false
  }

  function reset(): void {
    selectedContractorId.value = null
    orderType.value = warehouseOrderTypes.bulk
    dateTo.value = null
    file.value = null
    sheets.value = []
    selectedSheetIndex.value = 0
    firstRowIsHeader.value = true
    mapping.value = createEmptyMapping()
    validation.value = null
    fileReadError.value = null
    manualItems.value = []
    isMapperVisible.value = false
  }

  async function selectFile(nextFile: File | null): Promise<void> {
    file.value = nextFile
    validation.value = null
    fileReadError.value = null
    sheets.value = []
    selectedSheetIndex.value = 0
    mapping.value = createEmptyMapping()
    if (!nextFile) return
    if (!/\.xlsx?$/i.test(nextFile.name)) {
      file.value = null
      fileReadError.value = 'Wybierz plik w formacie XLSX lub XLS.'
      return
    }

    try {
      const workbook = XLSX.read(await nextFile.arrayBuffer(), { type: 'array' })
      sheets.value = workbook.SheetNames.flatMap((name) => {
        const worksheet = workbook.Sheets[name]
        if (!worksheet) return []

        return [
          {
            name,
            rows: XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
              header: 1,
              blankrows: true,
              defval: '',
            }),
          },
        ]
      })
      if (!sheets.value.length) throw new Error()
      applyAutoMapping()
    } catch {
      file.value = null
      fileReadError.value = 'Nie udało się odczytać pliku. Wybierz poprawny plik XLSX lub XLS.'
    }
  }

  function selectSheet(index: number): void {
    selectedSheetIndex.value = index
    validation.value = null
    mapping.value = createEmptyMapping()
    applyAutoMapping()
    isMapperVisible.value = mapping.value.skuColumn < 0 || mapping.value.quantityColumn < 0
  }

  function setFirstRowIsHeader(value: boolean): void {
    firstRowIsHeader.value = value
    validation.value = null
    mapping.value.dataStartRow = value ? 1 : 0
    if (value) applyAutoMapping()
  }

  function changeOrderType(value: WarehouseOrderType): void {
    orderType.value = value
    validation.value = null
    if (
      (value === warehouseOrderTypes.small || value === warehouseOrderTypes.internal) &&
      !manualItems.value.length
    ) {
      manualItems.value = [{ skuCode: '', quantity: '' }]
    }
  }

  function addManualItem(): void {
    manualItems.value.push({ skuCode: '', quantity: '' })
    validation.value = null
  }

  function removeManualItem(index: number): void {
    manualItems.value.splice(index, 1)
    validation.value = null
  }

  function clearValidation(): void {
    validation.value = null
  }

  function openContractorDialog(): void {
    contractorDialogVisible.value = true
  }

  async function addContractor(payload: ContractorSavePayload): Promise<void> {
    if (isAddingContractor.value) return

    isAddingContractor.value = true
    try {
      const contractor = await contractorsApiClient.addContractor(payload)
      contractors.value = [...contractors.value, contractor]
      selectedContractorId.value = contractor.id
      contractorDialogVisible.value = false
    } finally {
      isAddingContractor.value = false
    }
  }

  async function validate(): Promise<void> {
    if (!canValidate.value) return

    isValidating.value = true
    try {
      const importFile = await buildImportFile()
      validation.value = await warehouseApiClient.validateImport(importFile, buildRequest())
      isMapperVisible.value = !validation.value.valid || validation.value.newProducts.length > 0
    } finally {
      isValidating.value = false
    }
  }

  async function create(): Promise<void> {
    if (!canCreate.value) return

    isCreating.value = true
    try {
      await warehouseApiClient.createOrderFromImport(await buildImportFile(), buildRequest())
      close()
    } finally {
      isCreating.value = false
    }
  }

  function buildRequest() {
    return {
      ...(isInternalOrder.value ? {} : { contractorId: selectedContractorId.value! }),
      orderType: orderType.value,
      dateTo: toRequiredIsoDate(dateTo.value),
      noPallets: false,
      invertedPacking: false,
      mapping: isManualOrder.value
        ? {
            sheetIndex: 0,
            dataStartRow: 1,
            skuColumn: 0,
            quantityColumn: 1,
            departmentColumn: null,
            modelColumn: null,
          }
        : {
            ...mapping.value,
            sheetIndex: selectedSheetIndex.value,
            dataStartRow: firstRowIsHeader.value ? 1 : 0,
          },
    }
  }

  async function buildImportFile(): Promise<File> {
    if (!isManualOrder.value) {
      if (!file.value) throw new Error('Wybierz plik XLSX.')
      return file.value
    }

    const rows = manualItems.value
      .filter((item) => item.skuCode.trim() || item.quantity.trim())
      .map((item) => [item.skuCode.trim(), item.quantity.trim()])
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet([['SKU', 'Ilość'], ...rows]),
      'Pozycje',
    )

    return new File(
      [XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })],
      'reczne-pozycje.xlsx',
      {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    )
  }

  function applyAutoMapping(): void {
    if (!firstRowIsHeader.value) return
    const header = currentSheet.value?.rows[0] ?? []
    const findColumn = (names: string[]) =>
      header.findIndex((value) => names.includes(normalizeHeader(value)))

    mapping.value = {
      ...mapping.value,
      dataStartRow: 1,
      skuColumn: findColumn(['sku', 'bom', 'kod', 'code']),
      quantityColumn: findColumn(['ilość', 'ilosc', 'quantity', 'qty', 'sztuki']),
      departmentColumn: toNullableColumn(findColumn(['dział', 'dzial', 'department'])),
      modelColumn: toNullableColumn(findColumn(['nazwa', 'model', 'name'])),
    }
  }

  return {
    canCreate,
    canValidate,
    close,
    columnOptions,
    create,
    currentSheet,
    dateTo,
    contractorDialogVisible,
    courierOptions,
    fileReadError,
    fileName,
    file,
    firstRowIsHeader,
    isAddingContractor,
    isCreating,
    isLoading,
    isValidating,
    isMapperVisible,
    isInternalOrder,
    isManualOrder,
    isSmallOrder,
    manualItems,
    mapping,
    open,
    openContractorDialog,
    orderType,
    orderTypeOptions,
    previewRows,
    selectedContractorId,
    selectedSheetIndex,
    sheetOptions,
    selectFile,
    selectSheet,
    changeOrderType,
    setFirstRowIsHeader,
    contractors,
    validation,
    validate,
    addManualItem,
    addContractor,
    removeManualItem,
    clearValidation,
    visible,
  }
}

function createEmptyMapping(): WarehouseOrderImportMapping {
  return {
    sheetIndex: 0,
    dataStartRow: 1,
    skuColumn: -1,
    quantityColumn: -1,
    departmentColumn: null,
    modelColumn: null,
  }
}

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLocaleLowerCase('pl-PL')
}

function columnLabel(index: number): string {
  return `Kolumna ${String.fromCharCode(65 + index)}`
}

function toNullableColumn(index: number): number | null {
  return index >= 0 ? index : null
}

function toIsoDate(date: Date | null): string | null {
  if (!date) return null

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function toRequiredIsoDate(date: Date | null): string {
  const value = toIsoDate(date)
  if (value) return value

  throw new Error('Wybierz termin realizacji.')
}
