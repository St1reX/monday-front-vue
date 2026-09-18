import { computed, reactive, ref, watch, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import { ApiError } from '@/api/errors'
import type { ReadyForWarehouseErrorDetails } from '@/types/orders/responses/orders.response.types'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useAuthStore } from '@/stores/auth.store'
import {
  laserStatusCodes,
  orderStatusCodes,
} from '@/constants/orders/orders.const'
import type { Laser } from '@/types/lasers/responses/lasers.response.types'
import type {
  Order,
  OrderItem,
  OrderItemProduct,
  Pallet,
} from '@/types/orders/responses/orders.response.types'
import type { Product, ProductAssignee } from '@/types/products/responses/products.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'

export type OrderItemFilters = {
  assignedToId: number | null
  search: string
  status: string | null
  laserId: number | null
  palletId: number | null
}

export type OrderItemForm = {
  id: number | null
  product: Product | OrderItemProduct | null
  quantity: number
  manualDimensions: string
  status: string | null
  laserId: number | null
  palletId: number | null
  assignedToId: number | null
  notes: string
}

type UseOrderDetailsItemsOptions = {
  items: Ref<OrderItem[]>
  order: Ref<Order | null>
  pallets: Ref<Pallet[]>
  statuses: Ref<StatusResponse[]>
  lasers: Ref<Laser[]>
  users: Ref<ProductAssignee[]>
  refreshItemsAndPallets: (orderId: number) => Promise<void>
  removeItem: (itemId: number) => void
  setItems: (items: OrderItem[]) => void
  setOrder: (order: Order) => void
  upsertItem: (item: OrderItem) => void
  handleItemConflict: (itemId: number) => void
}

export function useOrderDetailsItems({
  items,
  order,
  pallets,
  statuses,
  lasers,
  users,
  refreshItemsAndPallets,
  removeItem,
  setItems,
  setOrder,
  upsertItem,
  handleItemConflict,
}: UseOrderDetailsItemsOptions) {
  const router = useRouter()
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const authStore = useAuthStore()
  const dialogVisible = ref(false)
  const readyForWarehouseDialogVisible = ref(false)
  const readyForWarehouseConfirmed = ref(false)
  const readyForWarehouseErrors = ref<string[]>([])
  const lockedOrderDialogVisible = ref(false)
  const isSaving = ref(false)
  const formError = ref<string | null>(null)
  const lockedOrderDialogShownFor = ref<number | null>(null)

  const filters = reactive<OrderItemFilters>({
    assignedToId: null,
    search: '',
    status: null,
    laserId: null,
    palletId: null,
  })

  const form = reactive<OrderItemForm>({
    id: null,
    product: null,
    quantity: 1,
    manualDimensions: '',
    status: null,
    laserId: null,
    palletId: null,
    assignedToId: null,
    notes: '',
  })

  const canSaveForm = computed(() => Boolean(form.product && form.quantity > 0))
  const isOrderLocked = computed(() =>
    Boolean(
      order.value?.isArchived || order.value?.status?.code === orderStatusCodes.sentToWarehouse,
    ),
  )
  const canSendToWarehouse = computed(() =>
    Boolean(
      order.value &&
      !isOrderLocked.value &&
      order.value.status?.code !== orderStatusCodes.sentToWarehouse,
    ),
  )

  watch(
    () => form.product?.id,
    () => {
      form.assignedToId = form.product?.assignedToId ?? null
    },
  )

  watch(
    () => order.value?.id,
    () => {
      if (
        !order.value ||
        !isOrderLocked.value ||
        lockedOrderDialogShownFor.value === order.value.id
      )
        return

      lockedOrderDialogShownFor.value = order.value.id
      lockedOrderDialogVisible.value = true
    },
  )

  const palletOptions = computed(() => [
    { label: 'Bez palety', value: null },
    ...pallets.value.map((pallet) => ({
      label: pallet.name,
      value: pallet.id,
    })),
  ])
  const palletAssignmentOptions = computed(() => [
    { label: 'Bez palety', value: null },
    ...pallets.value
      .filter((pallet) => !pallet.locked)
      .map((pallet) => ({ label: pallet.name, value: pallet.id })),
  ])
  const statusOptions = computed(() => [
    { label: 'Puste', value: null },
    ...statuses.value.map((status) => ({ label: status.label, value: status.code })),
  ])
  const laserOptions = computed(() => [
    { label: 'Bez lasera', value: null },
    ...lasers.value
      .filter((laser) => laser.active)
      .map((laser) => ({ label: laser.name, value: laser.id })),
  ])
  const userOptions = computed(() => [
    { label: 'Bez osoby', value: null },
    ...users.value.map((user) => ({ label: user.username, value: user.id })),
  ])
  const assigneeFilterOptions = computed(() => [
    { label: 'Wszystkie osoby', value: null },
    ...[...new Map(
      items.value
        .map((item) => item.product.assignedTo)
        .filter((assignee): assignee is ProductAssignee => Boolean(assignee))
        .map((assignee) => [assignee.id, assignee]),
    ).values()]
      .sort((left, right) => left.username.localeCompare(right.username, 'pl'))
      .map((assignee) => ({ label: assignee.username, value: assignee.id })),
  ])

  const filteredItems = computed(() => {
    const query = normalize(filters.search)

    return items.value
      .filter((item) => {
        const matchesSearch =
          !query ||
          normalize(item.product.skuCode).includes(query) ||
          normalize(item.product.model).includes(query) ||
          normalize(item.product.assignedTo?.username).includes(query) ||
          normalize(item.notes).includes(query) ||
          normalize(item.laser?.name).includes(query) ||
          normalize(getPalletName(item.palletId)).includes(query)
        const matchesStatus = !filters.status || item.status?.code === filters.status
        const matchesLaser = filters.laserId === null || item.laserId === filters.laserId
        const matchesPallet = filters.palletId === null || item.palletId === filters.palletId
        const matchesAssignee =
          filters.assignedToId === null || item.product.assignedToId === filters.assignedToId

        return matchesSearch && matchesStatus && matchesLaser && matchesPallet && matchesAssignee
      })
      .sort(sortItems)
  })

  const summary = computed(() => {
    const totalQuantity = items.value.reduce((sum, item) => sum + item.quantity, 0)
    const finishedQuantity = items.value
      .filter(isItemFinished)
      .reduce((sum, item) => sum + item.quantity, 0)

    return {
      totalItems: items.value.length,
      totalQuantity,
      finishedQuantity,
      progress: totalQuantity ? Math.round((finishedQuantity / totalQuantity) * 100) : 0,
      palletCount: pallets.value.length,
    }
  })

  function openAddDialog(): void {
    if (isOrderLocked.value) return

    formError.value = null
    Object.assign(form, {
      id: null,
      product: null,
      quantity: 1,
      manualDimensions: '',
      status: null,
      laserId: null,
      palletId: null,
      assignedToId: null,
      notes: '',
    })
    dialogVisible.value = true
  }

  function openEditDialog(item: OrderItem): void {
    if (isOrderLocked.value) return

    formError.value = null
    Object.assign(form, {
      id: item.id,
      product: item.product,
      quantity: item.quantity,
      manualDimensions: item.product.manualDimensions ?? '',
      status: item.status?.code ?? null,
      laserId: item.laserId,
      palletId: item.palletId,
      assignedToId: item.product.assignedToId,
      notes: item.notes ?? '',
    })
    dialogVisible.value = true
  }

  async function saveItem(): Promise<void> {
    if (isOrderLocked.value) return

    const status = form.status
    if (!order.value || !canSaveForm.value || !form.product || !status) {
      formError.value = 'Uzupełnij produkt, ilość i status.'
      return
    }

    isSaving.value = true
    formError.value = null

    try {
      const previousItem = form.id
        ? items.value.find((item) => item.id === form.id) ?? null
        : null
      const manualDimensions = form.manualDimensions.trim() || null
      const payload = {
        productId: form.product.id,
        quantity: form.quantity,
        status,
        laserStatus: laserStatusCodes.waiting,
        laserId: form.laserId,
        assignedToId: form.assignedToId,
        notes: form.notes.trim() || null,
        cutAt: null,
        finishedAt: null,
      }
      let savedItem = form.id
        ? await ordersApiClient.patchItem(order.value.id, form.id, {
            ...payload,
            expectedUpdatedAt: items.value.find((item) => item.id === form.id)?.updatedAt,
          })
        : await ordersApiClient.addItem(order.value.id, payload)

      if (form.id && manualDimensions !== form.product.manualDimensions) {
        const product = await productsApiClient.patchProduct(savedItem.productId, { manualDimensions })
        setItems(
          items.value.map((candidate) => {
            if (candidate.productId !== product.id) return candidate

            return {
              ...candidate,
              product: {
                ...candidate.product,
                manualDimensions: product.manualDimensions,
              },
            }
          }),
        )
        savedItem = {
          ...savedItem,
          product: {
            ...savedItem.product,
            manualDimensions: product.manualDimensions,
          },
        }
      }

      upsertItem(savedItem)
      if (form.palletId !== savedItem.palletId) {
        await changeItemPallet(savedItem, form.palletId)
      }

      dialogVisible.value = false
      if (form.id) {
        showItemFieldChanged(getChangedItemFields(previousItem, manualDimensions), savedItem)
      } else {
        toast.success('Pozycja została dodana', `SKU ${savedItem.product.skuCode}`)
      }
    } catch (error) {
      if (form.id && error instanceof ApiError && error.status === 409) {
        handleItemConflict(form.id)
      }
      formError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać pozycji.'
    } finally {
      isSaving.value = false
    }
  }

  async function changeItemStatus(item: OrderItem, statusCode: string | null): Promise<void> {
    if (!order.value || isOrderLocked.value) return

    try {
      upsertItem(await ordersApiClient.patchItemStatus(order.value.id, item.id, statusCode, item.updatedAt))
      showItemFieldChanged('Status', item)
    } catch (error) {
      handleItemUpdateError(error, item.id)
    }
  }

  async function changeItemLaser(item: OrderItem, laserId: number | null): Promise<void> {
    if (!order.value || isOrderLocked.value) return

    try {
      upsertItem(await ordersApiClient.patchItem(order.value.id, item.id, { laserId, expectedUpdatedAt: item.updatedAt }))
      showItemFieldChanged('Laser', item)
    } catch (error) {
      handleItemUpdateError(error, item.id)
    }
  }

  async function changeItemPallet(item: OrderItem, palletId: number | null): Promise<void> {
    if (!order.value || isOrderLocked.value) return

    try {
      await ordersApiClient.assignItemPallet(order.value.id, item.id, palletId, item.updatedAt)
      await refreshItemsAndPallets(order.value.id)
      showItemFieldChanged('Paleta', item)
    } catch (error) {
      handleItemUpdateError(error, item.id)
    }
  }

  async function changeProductAssignee(item: OrderItem, userId: number | null): Promise<void> {
    if (isOrderLocked.value) return

    const assignment = await productsApiClient.setProductAssignment(item.productId, userId)

    setItems(
      items.value.map((candidate) => {
        if (candidate.productId !== item.productId) return candidate

        return {
          ...candidate,
          product: {
            ...candidate.product,
            assignedToId: assignment.assignedTo?.id ?? null,
            assignedTo: assignment.assignedTo,
          },
        }
      }),
    )
    showItemFieldChanged('Osoba', item)
  }

  function confirmDeleteItem(item: OrderItem): void {
    if (!order.value || isOrderLocked.value) return

    confirm.require({
      header: 'Usunąć pozycję?',
      message: `Czy na pewno usunąć ${item.product.model} (${item.product.skuCode})?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        if (!order.value) return

        try {
          await ordersApiClient.deleteItem(order.value.id, item.id)
          removeItem(item.id)
          toast.success('Pozycja usunięta', item.product.skuCode)
        } catch (error) {
          handleItemUpdateError(error, item.id)
        }
      },
    })
  }

  async function confirmReadyForWarehouse(): Promise<void> {
    if (!order.value || !canSendToWarehouse.value) return

    if (!readyForWarehouseDialogVisible.value) {
      readyForWarehouseConfirmed.value = false
      readyForWarehouseErrors.value = []
      readyForWarehouseDialogVisible.value = true
      return
    }

    if (!readyForWarehouseConfirmed.value) return

    isSaving.value = true
    readyForWarehouseErrors.value = []

    try {
      setOrder(await ordersApiClient.markReadyForWarehouse(order.value.id))
      readyForWarehouseDialogVisible.value = false
      readyForWarehouseConfirmed.value = false
      toast.success('Zamówienie zgłoszone', order.value.name ?? `#${order.value.id}`)
    } catch (error) {
      readyForWarehouseErrors.value = toDialogErrors(error, 'Nie udało się zgłosić zamówienia.')
      readyForWarehouseConfirmed.value = false
    } finally {
      isSaving.value = false
    }
  }

  function goToPallets(): void {
    if (!order.value) return

    void router.push({
      name: 'orders-pallets',
      params: {
        department: order.value.department.slug,
        id: order.value.id,
      },
    })
  }

  function clearFilters(): void {
    filters.assignedToId = null
    filters.search = ''
    filters.status = null
    filters.laserId = null
    filters.palletId = null
  }

  function getPalletName(palletId: number | null): string {
    if (!palletId) return 'Bez palety'

    return pallets.value.find((pallet) => pallet.id === palletId)?.name ?? `Paleta #${palletId}`
  }

  function sortItems(left: OrderItem, right: OrderItem): number {
    const statusDiff = getItemStatusSortOrder(left) - getItemStatusSortOrder(right)
    if (statusDiff !== 0) return statusDiff

    return (left.sortOrder ?? left.id) - (right.sortOrder ?? right.id)
  }

  function getItemStatusSortOrder(item: OrderItem): number {
    return item.status?.sortOrder ?? 0
  }

  function isItemFinished(item: OrderItem): boolean {
    return Boolean(item.finishedAt || item.status?.isTerminal)
  }

  function normalize(value: unknown): string {
    return String(value ?? '')
      .trim()
      .toLowerCase()
  }

  function handleItemUpdateError(error: unknown, itemId: number): void {
    if (error instanceof ApiError && error.status === 409) {
      handleItemConflict(itemId)
      toast.warning('Pozycja wymaga odświeżenia', 'Ktoś zmienił ją przed Twoim zapisem.')
      return
    }

    toast.error('Nie udało się zapisać pozycji', error instanceof ApiError ? error.message : undefined)
  }

  function getChangedItemFields(
    previousItem: OrderItem | null,
    manualDimensions: string | null,
  ): string[] {
    if (!previousItem) return ['Pozycja']

    const fields: string[] = []
    if (previousItem.productId !== form.product?.id) fields.push('Produkt')
    if (previousItem.quantity !== form.quantity) fields.push('Ilość')
    if ((previousItem.status?.code ?? null) !== form.status) fields.push('Status')
    if (previousItem.laserId !== form.laserId) fields.push('Laser')
    if (previousItem.product.assignedToId !== form.assignedToId) fields.push('Osoba')
    if (previousItem.notes !== (form.notes.trim() || null)) fields.push('Uwagi')
    if (previousItem.product.manualDimensions !== manualDimensions) fields.push('Wymiar')

    return fields.length ? fields : ['Pozycja']
  }

  function showItemFieldChanged(fields: string | string[], item: OrderItem): void {
    const changedFields = Array.isArray(fields) ? fields : [fields]
    const fieldLabels = changedFields.map((field) => `„${field}”`).join(', ')
    toast.success(
      `${changedFields.length === 1 ? 'Pole' : 'Pola'} ${fieldLabels} ${changedFields.length === 1 ? 'zostało' : 'zostały'} zmienione`,
      `Pozycja SKU ${item.product.skuCode} została zmieniona przez użytkownika ${authStore.user?.username ?? 'nieznany'}.`,
    )
  }

  function toDialogErrors(error: unknown, fallbackMessage: string): string[] {
    if (error instanceof ApiError && isReadyForWarehouseErrorDetails(error.details?.details)) {
      return toReadyForWarehouseErrorMessages(error.details.details)
    }

    const message = error instanceof ApiError ? error.message : fallbackMessage

    return message
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
  }

  function isReadyForWarehouseErrorDetails(value: unknown): value is ReadyForWarehouseErrorDetails {
    return (
      typeof value === 'object' &&
      value !== null &&
      'type' in value &&
      value.type === 'READY_FOR_WAREHOUSE_VALIDATION'
    )
  }

  function toReadyForWarehouseErrorMessages(details: ReadyForWarehouseErrorDetails): string[] {
    const errors: string[] = []

    if (!details.hasItems) {
      errors.push('Zamówienie nie ma pozycji.')
    }

    if (details.notReadyItems > 0) {
      errors.push(
        `${details.notReadyItems} ${
          details.notReadyItems === 1
            ? 'pozycja nie ma statusu końcowego'
            : 'pozycji nie ma statusu końcowego'
        }.`,
      )
    }

    if (details.unassignedItems > 0) {
      errors.push(
        `${details.unassignedItems} ${
          details.unassignedItems === 1
            ? 'pozycja nie jest przypisana do palety'
            : 'pozycji nie jest przypisanych do palety'
        }.`,
      )
    }

    if (details.notReadyPallets > 0) {
      errors.push(
        `${details.notReadyPallets} ${
          details.notReadyPallets === 1
            ? 'paleta nie jest zgłoszona do odbioru'
            : 'palet nie jest zgłoszonych do odbioru'
        }.`,
      )
    }

    return errors
  }

  return {
    assigneeFilterOptions,
    canSaveForm,
    canSendToWarehouse,
    changeItemLaser,
    changeItemPallet,
    changeItemStatus,
    changeProductAssignee,
    clearFilters,
    confirmDeleteItem,
    confirmReadyForWarehouse,
    dialogVisible,
    filteredItems,
    filters,
    form,
    formError,
    getPalletName,
    goToPallets,
    isOrderLocked,
    isSaving,
    laserOptions,
    lockedOrderDialogVisible,
    openAddDialog,
    openEditDialog,
    palletAssignmentOptions,
    palletOptions,
    readyForWarehouseConfirmed,
    readyForWarehouseDialogVisible,
    readyForWarehouseErrors,
    saveItem,
    statusOptions,
    summary,
    userOptions,
  }
}
