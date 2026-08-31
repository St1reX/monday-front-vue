import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/errors'
import { lasersApiClient } from '@/api/lasers/LasersApiClient'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { laserStatusCodes, orderStatusCodes } from '@/constants/orders/orders.const'
import type { Laser } from '@/types/lasers/types/lasers.response.types'
import type { Order, OrderItem, OrderItemProduct, Pallet } from '@/types/orders/types/orders.response.types'
import type { Product, ProductAssignee } from '@/types/products/types/products.response.types'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'
import moment from '@/utils/formatDate'

export type OrderItemFilters = {
  search: string
  status: string | null
  laserId: number | null
  palletId: number | null
}

export type OrderItemForm = {
  id: number | null
  product: Product | OrderItemProduct | null
  quantity: number
  status: string | null
  laserId: number | null
  palletId: number | null
  notes: string
}

export function useOrderDetailsPage() {
  const route = useRoute()
  const router = useRouter()
  const loader = useLoadSpinner()
  const toast = useAppToast()
  const confirm = useAppConfirm()

  const order = ref<Order | null>(null)
  const items = ref<OrderItem[]>([])
  const pallets = ref<Pallet[]>([])
  const statuses = ref<StatusResponse[]>([])
  const lasers = ref<Laser[]>([])
  const users = ref<ProductAssignee[]>([])
  const productSuggestions = ref<Product[]>([])
  const dialogVisible = ref(false)
  const duplicateDialogVisible = ref(false)
  const isSaving = ref(false)
  const formError = ref<string | null>(null)

  const filters = reactive<OrderItemFilters>({
    search: '',
    status: null,
    laserId: null,
    palletId: null,
  })

  const form = reactive<OrderItemForm>({
    id: null,
    product: null,
    quantity: 1,
    status: null,
    laserId: null,
    palletId: null,
    notes: '',
  })

  const orderId = computed(() => Number(route.params.id))
  const isPageLoadingVisible = computed(() => loader.isVisible.value)
  const canSaveForm = computed(() => Boolean(form.product && form.status && form.quantity > 0))
  const canSendToWarehouse = computed(() => order.value?.status?.code !== orderStatusCodes.sentToWarehouse)

  const palletOptions = computed(() => [
    { label: 'Bez palety', value: null },
    ...pallets.value.map((pallet) => ({
      label: pallet.name,
      value: pallet.id,
      locked: pallet.locked,
    })),
  ])
  const statusOptions = computed(() => statuses.value.map((status) => ({ label: status.label, value: status.code })))
  const laserOptions = computed(() => [
    { label: 'Bez lasera', value: null },
    ...lasers.value.filter((laser) => laser.active).map((laser) => ({ label: laser.name, value: laser.id })),
  ])
  const userOptions = computed(() => [
    { label: 'Bez osoby', value: null },
    ...users.value.map((user) => ({ label: user.username, value: user.id })),
  ])

  const duplicateGroups = computed(() => {
    const groups = new Map<string, OrderItem[]>()

    items.value.forEach((item) => {
      const sku = item.product.skuCode.trim()
      if (!sku) return

      groups.set(sku, [...(groups.get(sku) ?? []), item])
    })

    return [...groups.entries()]
      .map(([sku, groupItems]) => ({
        sku,
        model: groupItems[0]?.product.model ?? '',
        quantity: groupItems.reduce((sum, item) => sum + item.quantity, 0),
        items: groupItems,
      }))
      .filter((group) => group.items.length > 1)
      .sort((left, right) => right.items.length - left.items.length || right.quantity - left.quantity)
  })
  const duplicateSkuSet = computed(() => new Set(duplicateGroups.value.map((group) => group.sku)))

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

        return matchesSearch && matchesStatus && matchesLaser && matchesPallet
      })
      .sort(sortItems)
  })

  const summary = computed(() => {
    const totalQuantity = items.value.reduce((sum, item) => sum + item.quantity, 0)
    const finishedQuantity = items.value.filter(isItemFinished).reduce((sum, item) => sum + item.quantity, 0)

    return {
      totalItems: items.value.length,
      totalQuantity,
      finishedQuantity,
      progress: totalQuantity ? Math.round((finishedQuantity / totalQuantity) * 100) : 0,
      duplicateCount: duplicateGroups.value.length,
      palletCount: pallets.value.length,
    }
  })

  watch(orderId, () => {
    void loadPageData()
  }, { immediate: true })

  async function loadPageData(): Promise<void> {
    if (!Number.isFinite(orderId.value)) return

    await loader.run(async () => {
      const loadedOrder = await ordersApiClient.getOrder(orderId.value)
      order.value = loadedOrder

      const [loadedItems, loadedPallets, loadedStatuses, loadedLasers, loadedUsers] = await Promise.all([
        ordersApiClient.getItems(loadedOrder.id),
        ordersApiClient.getPallets(loadedOrder.id),
        ordersApiClient.getItemStatuses(loadedOrder.departmentId),
        lasersApiClient.getLasers(),
        productsApiClient.getAssignees(),
      ])

      items.value = loadedItems
      pallets.value = loadedPallets
      statuses.value = loadedStatuses
      lasers.value = loadedLasers
      users.value = loadedUsers
    })
  }

  async function searchProducts(event: { query: string }): Promise<void> {
    const query = event.query.trim()
    if (!order.value || query.length < 2) {
      productSuggestions.value = []
      return
    }

    productSuggestions.value = await productsApiClient.getProducts({
      departmentId: order.value.departmentId,
      search: query,
    })
  }

  function openAddDialog(): void {
    formError.value = null
    Object.assign(form, {
      id: null,
      product: null,
      quantity: 1,
      status: statuses.value[0]?.code ?? null,
      laserId: null,
      palletId: null,
      notes: '',
    })
    dialogVisible.value = true
  }

  function openEditDialog(item: OrderItem): void {
    formError.value = null
    Object.assign(form, {
      id: item.id,
      product: item.product,
      quantity: item.quantity,
      status: item.status?.code ?? null,
      laserId: item.laserId,
      palletId: item.palletId,
      notes: item.notes ?? '',
    })
    dialogVisible.value = true
  }

  async function saveItem(): Promise<void> {
    if (!order.value || !canSaveForm.value || !form.product || !form.status) {
      formError.value = 'Uzupełnij produkt, ilość oraz status.'
      return
    }

    isSaving.value = true
    formError.value = null

    try {
      const payload = {
        productId: form.product.id,
        quantity: form.quantity,
        status: form.status,
        laserStatus: laserStatusCodes.waiting,
        laserId: form.laserId,
        notes: form.notes.trim() || null,
        cutAt: null,
        finishedAt: null,
      }
      const savedItem = form.id
        ? await ordersApiClient.patchItem(order.value.id, form.id, payload)
        : await ordersApiClient.addItem(order.value.id, payload)

      upsertItem(savedItem)
      if (form.palletId !== savedItem.palletId) {
        await changeItemPallet(savedItem, form.palletId)
      }

      dialogVisible.value = false
      toast.success('Pozycja zapisana', savedItem.product.skuCode)
    } catch (error) {
      formError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać pozycji.'
    } finally {
      isSaving.value = false
    }
  }

  async function changeItemStatus(item: OrderItem, statusCode: string): Promise<void> {
    if (!order.value) return

    upsertItem(await ordersApiClient.patchItemStatus(order.value.id, item.id, statusCode))
    toast.success('Status zmieniony', item.product.skuCode)
  }

  async function changeItemLaser(item: OrderItem, laserId: number | null): Promise<void> {
    if (!order.value) return

    upsertItem(await ordersApiClient.patchItem(order.value.id, item.id, { laserId }))
    toast.success('Laser zmieniony', item.product.skuCode)
  }

  async function changeItemPallet(item: OrderItem, palletId: number | null): Promise<void> {
    if (!order.value) return

    await ordersApiClient.assignItemPallet(order.value.id, item.id, palletId)
    await refreshItemsAndPallets(order.value.id)
    toast.success('Paleta zmieniona', item.product.skuCode)
  }

  async function changeProductAssignee(item: OrderItem, userId: number | null): Promise<void> {
    const assignment = await productsApiClient.setProductAssignment(item.productId, userId)

    items.value = items.value.map((candidate) => {
      if (candidate.productId !== item.productId) return candidate

      return {
        ...candidate,
        product: {
          ...candidate.product,
          assignedToId: assignment.assignedTo?.id ?? null,
          assignedTo: assignment.assignedTo,
        },
      }
    })
    toast.success('Przypisanie zmienione', item.product.skuCode)
  }

  function confirmDeleteItem(item: OrderItem): void {
    if (!order.value) return

    confirm.require({
      header: 'Usunąć pozycję?',
      message: `Czy na pewno usunąć ${item.product.model} (${item.product.skuCode})?`,
      acceptLabel: 'Usuń',
      accept: async () => {
        if (!order.value) return

        await ordersApiClient.deleteItem(order.value.id, item.id)
        items.value = items.value.filter((candidate) => candidate.id !== item.id)
        toast.success('Pozycja usunięta', item.product.skuCode)
      },
    })
  }

  function confirmReadyForWarehouse(): void {
    if (!order.value || !canSendToWarehouse.value) return

    confirm.require({
      header: 'Zgłosić zamówienie?',
      message: 'Zamówienie zostanie oznaczone jako gotowe do magazynu.',
      acceptLabel: 'Zgłoś',
      accept: async () => {
        if (!order.value) return

        order.value = await ordersApiClient.markReadyForWarehouse(order.value.id)
        toast.success('Zamówienie zgłoszone', order.value.name ?? `#${order.value.id}`)
      },
    })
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
    filters.search = ''
    filters.status = null
    filters.laserId = null
    filters.palletId = null
  }

  function getPalletName(palletId: number | null): string {
    if (!palletId) return 'Bez palety'

    return pallets.value.find((pallet) => pallet.id === palletId)?.name ?? `Paleta #${palletId}`
  }

  async function refreshItemsAndPallets(id: number): Promise<void> {
    const [loadedItems, loadedPallets] = await Promise.all([
      ordersApiClient.getItems(id),
      ordersApiClient.getPallets(id),
    ])

    items.value = loadedItems
    pallets.value = loadedPallets
  }

  function upsertItem(item: OrderItem): void {
    const index = items.value.findIndex((candidate) => candidate.id === item.id)
    if (index === -1) {
      items.value = [...items.value, item]
      return
    }

    items.value = items.value.map((candidate) => (candidate.id === item.id ? item : candidate))
  }

  function sortItems(left: OrderItem, right: OrderItem): number {
    const doneDiff = Number(isItemFinished(left)) - Number(isItemFinished(right))
    if (doneDiff !== 0) return doneDiff

    return (left.sortOrder ?? left.id) - (right.sortOrder ?? right.id)
  }

  function isItemFinished(item: OrderItem): boolean {
    return Boolean(item.finishedAt || item.status?.isTerminal)
  }

  function formatDate(value: string | null): string {
    return value ? moment(value).format('DD.MM.YYYY') : '-'
  }

  function normalize(value: unknown): string {
    return String(value ?? '').trim().toLowerCase()
  }

  return {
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
    duplicateDialogVisible,
    duplicateGroups,
    duplicateSkuSet,
    filteredItems,
    filters,
    form,
    formError,
    formatDate,
    getPalletName,
    goToPallets,
    isPageLoadingVisible,
    isSaving,
    laserOptions,
    loadPageData,
    openAddDialog,
    openEditDialog,
    order,
    palletOptions,
    pallets,
    productSuggestions,
    saveItem,
    searchProducts,
    statusOptions,
    summary,
    userOptions,
  }
}
