import { computed, onScopeDispose, reactive, ref, watch, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import { machineTypes } from '@/constants/machines/machines.const'
import { ApiError } from '@/api/errors'
import type { ReadyForWarehouseErrorDetails } from '@/types/orders/responses/orders.response.types'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { normalizeSearchText } from '@/utils/formatting/stringUtils'
import { useAuthStore } from '@/stores/auth.store'
import { useTransportPrompt } from '@/components/transports/composables/useTransportPrompt'
import { orderStatusCodes } from '@/constants/orders/orders.const'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import type { Order, OrderItem, Pallet } from '@/types/orders/responses/orders.response.types'
import type { ProductAssignee } from '@/types/products/responses/products.response.types'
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
  manualDimensions: string
  status: string | null
  laserId: number | null
  palletId: number | null
  assignedToId: number | null
  notes: string
}

export const addPalletOptionValue = 'add-pallet' as const
export type PalletOptionValue = number | null | typeof addPalletOptionValue

const defaultFilters: OrderItemFilters = {
  assignedToId: null,
  search: '',
  status: null,
  laserId: null,
  palletId: null,
}

const statusSortDelayMs = 20_000

type UseOrderDetailsItemsOptions = {
  items: Ref<OrderItem[]>
  order: Ref<Order | null>
  pallets: Ref<Pallet[]>
  statuses: Ref<StatusResponse[]>
  machines: Ref<Machine[]>
  users: Ref<ProductAssignee[]>
  refreshItemsAndPallets: (orderId: number) => Promise<void>
  setOrder: (order: Order) => void
  upsertItem: (item: OrderItem) => void
  handleItemConflict: (itemId: number) => void
}

export function useOrderDetailsItems({
  items,
  order,
  pallets,
  statuses,
  machines,
  users,
  refreshItemsAndPallets,
  setOrder,
  upsertItem,
  handleItemConflict,
}: UseOrderDetailsItemsOptions) {
  const router = useRouter()
  const toast = useAppToast()
  const authStore = useAuthStore()
  const transportPrompt = useTransportPrompt()
  const dialogVisible = ref(false)
  const machineAssignmentDialogVisible = ref(false)
  const isAssigningMachine = ref(false)
  const readyForWarehouseDialogVisible = ref(false)
  const readyForWarehouseConfirmed = ref(false)
  const readyForWarehouseErrors = ref<string[]>([])
  const lockedOrderDialogVisible = ref(false)
  const isSaving = ref(false)
  const formError = ref<string | null>(null)
  const lockedOrderDialogShownFor = ref<number | null>(null)
  const delayedStatusSortOrders = ref(new Map<number, number>())
  const statusSortDelayTimers = new Map<number, ReturnType<typeof window.setTimeout>>()

  const filters = reactive<OrderItemFilters>({ ...defaultFilters })

  const form = reactive<OrderItemForm>({
    id: null,
    manualDimensions: '',
    status: null,
    laserId: null,
    palletId: null,
    assignedToId: null,
    notes: '',
  })

  const canSaveForm = computed(() => form.id !== null)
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
    ...pallets.value.map((pallet) => ({
      label: pallet.name,
      value: pallet.id,
      locked: pallet.locked,
    })),
    { label: 'Dodaj nową paletę', value: addPalletOptionValue },
  ])
  const statusOptions = computed(() => [
    { label: 'Bez statusu', value: null, isCutStatus: false },
    ...statuses.value.map((status) => ({
      label: status.label,
      value: status.code,
      isCutStatus: status.isCutStatus,
    })),
  ])
  const machineOptions = computed(() => [
    { label: 'Bez maszyny', value: null },
    ...machines.value
      .filter((laser) => laser.active)
      .map((laser) => ({ label: laser.name, value: laser.id })),
  ])
  const userOptions = computed(() => [
    { label: 'Opiekun produktu', value: null },
    ...users.value.map((user) => ({ label: user.username, value: user.id })),
  ])
  const assigneeFilterOptions = computed(() => [
    { label: 'Wszystkie osoby', value: null },
    ...getAssigneeFilterOptions(items.value),
  ])

  const filteredItems = computed(() => {
    const query = normalizeSearchText(filters.search)

    return items.value
      .filter((item) => {
        const matchesSearch =
          !query ||
          normalizeSearchText(item.product.skuCode).includes(query) ||
          normalizeSearchText(item.product.model).includes(query) ||
          normalizeSearchText(item.notes).includes(query) ||
          normalizeSearchText(item.product.manualDimensions).includes(query)
        const matchesStatus = !filters.status || item.status?.code === filters.status
        const matchesLaser = filters.laserId === null || item.laserId === filters.laserId
        const matchesPallet = filters.palletId === null || item.palletId === filters.palletId
        const matchesAssignee =
          filters.assignedToId === null || getItemAssignee(item)?.id === filters.assignedToId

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
      itemsWithoutLaser: items.value.filter((item) => item.laserId === null).length,
      totalQuantity,
      finishedQuantity,
      progress: totalQuantity ? Math.round((finishedQuantity / totalQuantity) * 100) : 0,
      palletCount: pallets.value.length,
    }
  })

  function openEditDialog(item: OrderItem): void {
    if (isOrderLocked.value) return

    formError.value = null
    Object.assign(form, {
      id: item.id,
      manualDimensions: item.product.manualDimensions ?? '',
      status: item.status?.code ?? null,
      laserId: item.laserId,
      palletId: item.palletId,
      assignedToId: item.assignedToId ?? item.product.assignedToId,
      notes: item.notes ?? '',
    })
    dialogVisible.value = true
  }

  async function saveItem(): Promise<void> {
    if (isOrderLocked.value) return

    if (!order.value || !canSaveForm.value || form.id === null) {
      formError.value = 'Nie udało się ustalić edytowanej pozycji.'
      return
    }

    isSaving.value = true
    formError.value = null

    try {
      const previousItem = items.value.find((item) => item.id === form.id) ?? null
      if (!previousItem) {
        formError.value = 'Edytowana pozycja nie istnieje.'
        return
      }
      const manualDimensions = form.manualDimensions.trim() || null
      const assignedToId =
        form.assignedToId === getItemAssigneeId(previousItem) ? undefined : form.assignedToId
      const payload = {
        status: form.status,
        laserId: form.laserId,
        assignedToId,
        notes: form.notes.trim() || null,
      }
      const savedItem = await ordersApiClient.patchItem(order.value.id, form.id, {
        ...payload,
        manualDimensions,
        expectedUpdatedAt: previousItem.updatedAt,
      })

      upsertItem(savedItem)
      if (form.palletId !== savedItem.palletId) {
        await changeItemPallet(savedItem, form.palletId)
      }

      dialogVisible.value = false
      showItemFieldChanged(getChangedItemFields(previousItem, manualDimensions), savedItem)
      if (machines.value.some((machine) => machine.id === savedItem.laserId && machine.type === machineTypes.LASER)) {
        transportPrompt.askAfterStatusChange(previousItem.status, savedItem.status)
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
      const updatedItem = await ordersApiClient.patchItemStatus(
        order.value.id,
        item.id,
        statusCode,
        item.updatedAt,
      )
      delayItemStatusSort(item)
      upsertItem(updatedItem)
      showItemFieldChanged('Status', item)
      if (machines.value.some((machine) => machine.id === updatedItem.laserId && machine.type === machineTypes.LASER)) {
        transportPrompt.askAfterStatusChange(item.status, updatedItem.status)
      }
    } catch (error) {
      handleItemUpdateError(error, item.id)
    }
  }

  async function assignMachineToUnassignedItems(machineId: number): Promise<void> {
    if (!order.value || isOrderLocked.value || isAssigningMachine.value) return

    const orderId = order.value.id
    isAssigningMachine.value = true
    try {
      const result = await ordersApiClient.assignMachineToUnassignedItems(orderId, { machineId })
      machineAssignmentDialogVisible.value = false
      if (order.value?.id === orderId) await refreshItemsAndPallets(orderId)
      toast.success('Przypisano maszynę seryjnie', `Liczba przypisanych pozycji: ${result.assignedCount}.`)
    } finally {
      isAssigningMachine.value = false
    }
  }

  async function changeItemLaser(item: OrderItem, laserId: number | null): Promise<void> {
    if (!order.value || isOrderLocked.value) return

    try {
      upsertItem(
        await ordersApiClient.patchItem(order.value.id, item.id, {
          laserId,
          expectedUpdatedAt: item.updatedAt,
        }),
      )
      showItemFieldChanged('Maszyna', item)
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

  async function changeItemAssignee(item: OrderItem, userId: number | null): Promise<void> {
    if (!order.value || isOrderLocked.value) return

    try {
      upsertItem(
        await ordersApiClient.patchItem(order.value.id, item.id, {
          assignedToId: userId,
          expectedUpdatedAt: item.updatedAt,
        }),
      )
      showItemFieldChanged('Osoba', item)
    } catch (error) {
      handleItemUpdateError(error, item.id)
    }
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
      const updatedOrder = await ordersApiClient.markReadyForWarehouse(order.value.id)
      setOrder(updatedOrder)
      await refreshItemsAndPallets(updatedOrder.id)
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

  function goToPalletsToAdd(): void {
    if (!order.value) return

    void router.push({
      name: 'orders-pallets',
      params: {
        department: order.value.department.slug,
        id: order.value.id,
      },
      query: { create: 'true' },
    })
  }

  function clearFilters(): void {
    Object.assign(filters, defaultFilters)
  }

  function getPalletName(palletId: number | null): string {
    if (!palletId) return 'Bez palety'

    return pallets.value.find((pallet) => pallet.id === palletId)?.name ?? `Paleta #${palletId}`
  }

  function getItemAssignee(item: OrderItem): ProductAssignee | null {
    return item.assignedTo ?? item.product.assignedTo
  }

  function getItemAssigneeId(item: OrderItem): number | null {
    return getItemAssignee(item)?.id ?? null
  }

  function getAssigneeFilterOptions(
    orderItems: OrderItem[],
  ): Array<{ label: string; value: number }> {
    const assignees = new Map<number, { assignee: ProductAssignee; itemCount: number }>()

    orderItems.forEach((item) => {
      const assignee = getItemAssignee(item)
      if (!assignee) return

      const current = assignees.get(assignee.id)
      assignees.set(assignee.id, {
        assignee,
        itemCount: (current?.itemCount ?? 0) + 1,
      })
    })

    return [...assignees.values()]
      .sort((left, right) => left.assignee.username.localeCompare(right.assignee.username, 'pl'))
      .map(({ assignee, itemCount }) => ({
        label: `${assignee.username} (${itemCount})`,
        value: assignee.id,
      }))
  }

  function sortItems(left: OrderItem, right: OrderItem): number {
    const statusDiff = getItemStatusSortOrder(left) - getItemStatusSortOrder(right)
    if (statusDiff !== 0) return statusDiff

    return (left.sortOrder ?? left.id) - (right.sortOrder ?? right.id)
  }

  function getItemStatusSortOrder(item: OrderItem): number {
    return delayedStatusSortOrders.value.get(item.id) ?? item.status?.sortOrder ?? 0
  }

  function delayItemStatusSort(item: OrderItem): void {
    const existingTimer = statusSortDelayTimers.get(item.id)
    if (existingTimer) window.clearTimeout(existingTimer)

    if (!delayedStatusSortOrders.value.has(item.id)) {
      delayedStatusSortOrders.value = new Map(delayedStatusSortOrders.value).set(
        item.id,
        item.status?.sortOrder ?? 0,
      )
    }

    statusSortDelayTimers.set(
      item.id,
      window.setTimeout(() => {
        statusSortDelayTimers.delete(item.id)
        const nextDelayedSortOrders = new Map(delayedStatusSortOrders.value)
        nextDelayedSortOrders.delete(item.id)
        delayedStatusSortOrders.value = nextDelayedSortOrders
      }, statusSortDelayMs),
    )
  }

  function isItemFinished(item: OrderItem): boolean {
    return Boolean(item.finishedAt || item.status?.isTerminal)
  }

  onScopeDispose(() => {
    statusSortDelayTimers.forEach((timer) => window.clearTimeout(timer))
  })

  function handleItemUpdateError(error: unknown, itemId: number): void {
    if (error instanceof ApiError && error.status === 409) {
      handleItemConflict(itemId)
      toast.warning('Pozycja wymaga odświeżenia', 'Ktoś zmienił ją przed Twoim zapisem.')
      return
    }

    toast.error(
      'Nie udało się zapisać pozycji',
      error instanceof ApiError ? error.message : undefined,
    )
  }

  function getChangedItemFields(
    previousItem: OrderItem | null,
    manualDimensions: string | null,
  ): string[] {
    if (!previousItem) return ['Pozycja']

    const fields: string[] = []
    if ((previousItem.status?.code ?? null) !== form.status) fields.push('Status')
    if (previousItem.laserId !== form.laserId) fields.push('Maszyna')
    if ((previousItem.assignedToId ?? previousItem.product.assignedToId) !== form.assignedToId)
      fields.push('Osoba')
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
    assignMachineToUnassignedItems,
    machineAssignmentDialogVisible,
    isAssigningMachine,
    assigneeFilterOptions,
    canSaveForm,
    canSendToWarehouse,
    changeItemLaser,
    changeItemPallet,
    changeItemStatus,
    changeItemAssignee,
    clearFilters,
    confirmReadyForWarehouse,
    dialogVisible,
    filteredItems,
    filters,
    form,
    formError,
    goToPalletsToAdd,
    getPalletName,
    goToPallets,
    isOrderLocked,
    isSaving,
    machineOptions,
    lockedOrderDialogVisible,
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
