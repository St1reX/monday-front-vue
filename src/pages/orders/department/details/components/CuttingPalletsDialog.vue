<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  PackageOpen,
  Plus,
  Printer,
  Scissors,
  Search,
  Trash2,
} from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Paginator from 'primevue/paginator'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'

import { orderSocketEvents } from '@/sockets/orders/ordersSocketEvents.const'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { escapeHtml } from '@/utils/formatting/stringUtils'
import { readCssColor } from '@/utils/styles/readCssColor'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useSocketRefreshToast } from '@/composables/socket/useSocketRefreshToast'
import type {
  CuttingPallet,
  CuttingPalletItem,
  CuttingPalletItemUpdate,
  Order,
  OrderItem,
} from '@/types/orders/responses/orders.response.types'
import type { CuttingPalletSocketEvent } from '@/types/orders/sockets/orders.socket.types'

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  disabled: boolean
  order: Order | null
}>()

const emit = defineEmits<{
  'item-updated': [item: CuttingPalletItemUpdate]
}>()

const confirm = useAppConfirm()
const toast = useAppToast()
const { showSocketRefreshToast } = useSocketRefreshToast()
const pallets = ref<CuttingPallet[]>([])
const items = ref<OrderItem[]>([])
const activePalletId = ref<number | null>(null)
const search = ref('')
const isLoading = ref(false)
const isSaving = ref(false)
const pendingItemIds = ref(new Set<number>())
const availableFirst = ref(0)
const palletFirst = ref(0)
const pageSize = 25

const activePallet = computed(
  () => pallets.value.find((pallet) => pallet.id === activePalletId.value) ?? null,
)
const activeItemIds = computed(
  () => new Set(activePallet.value?.items.flatMap((item) => item.orderItemId ? [item.orderItemId] : []) ?? []),
)
const assignedPalletNameByItemId = computed(() => {
  const assignments = new Map<number, string>()

  pallets.value.forEach((pallet) => {
    pallet.items.forEach((item) => {
      if (item.orderItemId) assignments.set(item.orderItemId, pallet.name)
    })
  })

  return assignments
})
const palletItems = computed(() =>
  activePallet.value?.items
    .map((entry) => entry.orderItem)
    .filter((item): item is NonNullable<typeof item> => Boolean(item)) ?? [],
)
const availableItems = computed(() => items.value.filter((item) => !activeItemIds.value.has(item.id)))
const filteredAvailableItems = computed(() => filterItems(availableItems.value, search.value))
const filteredPalletItems = computed(() => filterItems(palletItems.value, search.value))
const paginatedAvailableItems = computed(() => paginateItems(filteredAvailableItems.value, availableFirst.value))
const paginatedPalletItems = computed(() => paginateItems(filteredPalletItems.value, palletFirst.value))
const canEdit = computed(() => Boolean(activePallet.value) && !props.disabled && !isSaving.value)

watch(
  () => [visible.value, props.order?.id] as const,
  ([isVisible]) => {
    if (!isVisible) return
    void loadWorkspace()
  },
)

watch(search, () => {
  availableFirst.value = 0
  palletFirst.value = 0
})

watch(activePalletId, () => {
  palletFirst.value = 0
})

watch([filteredAvailableItems, filteredPalletItems], () => {
  availableFirst.value = normalizeFirst(availableFirst.value, filteredAvailableItems.value.length)
  palletFirst.value = normalizeFirst(palletFirst.value, filteredPalletItems.value.length)
})

useSocketEvent<CuttingPalletSocketEvent>(orderSocketEvents.cuttingPalletsChanged, handleExternalChange)

async function loadWorkspace(showLoader = true): Promise<void> {
  if (!props.order) return

  if (showLoader) isLoading.value = true
  try {
    const [loadedPallets, loadedItems] = await Promise.all([
      ordersApiClient.getCuttingPallets(props.order.id),
      ordersApiClient.getItems(props.order.id),
    ])
    pallets.value = loadedPallets
    items.value = loadedItems

    if (!loadedPallets.some((pallet) => pallet.id === activePalletId.value)) {
      activePalletId.value = loadedPallets[0]?.id ?? null
    }
  } finally {
    if (showLoader) isLoading.value = false
  }
}

async function addPallet(): Promise<void> {
  if (!props.order || props.disabled || isSaving.value) return

  isSaving.value = true
  try {
    const pallet = await ordersApiClient.createCuttingPallet(props.order.id, {})
    pallets.value = [...pallets.value, pallet]
    activePalletId.value = pallet.id
    toast.success('Dodano paletę cięcia', pallet.name)
  } finally {
    isSaving.value = false
  }
}

function confirmDeletePallet(pallet: CuttingPallet): void {
  if (!props.order || props.disabled || isSaving.value) return

  confirm.require({
    header: 'Usunąć paletę cięcia?',
    message: `Paleta „${pallet.name}” musi być pusta, aby można było ją usunąć.`,
    acceptLabel: 'Usuń',
    accept: async () => {
      if (!props.order) return

      isSaving.value = true
      try {
        await ordersApiClient.deleteCuttingPallet(props.order.id, pallet.id)
        pallets.value = pallets.value.filter((candidate) => candidate.id !== pallet.id)
        if (activePalletId.value === pallet.id) {
          activePalletId.value = pallets.value[0]?.id ?? null
        }
        toast.success('Usunięto paletę cięcia', pallet.name)
      } finally {
        isSaving.value = false
      }
    },
  })
}

async function assignItem(item: OrderItem): Promise<void> {
  if (!props.order || !activePallet.value || props.disabled || !item.laserId || pendingItemIds.value.has(item.id)) return

  setItemPending(item.id, true)
  applyLocalAssignment(item.id, activePallet.value.id)
  try {
    const updatedItem = await ordersApiClient.assignItemCuttingPallet(
      props.order.id,
      item.id,
      activePallet.value.id,
      item.updatedAt,
    )
    applyLocalItemUpdate(updatedItem)
    emit('item-updated', updatedItem)
  } catch {
    await restoreWorkspaceAfterFailedAssignment()
  } finally {
    setItemPending(item.id, false)
  }
}

async function unassignItem(item: NonNullable<CuttingPallet['items'][number]['orderItem']>): Promise<void> {
  if (!props.order || props.disabled || pendingItemIds.value.has(item.id)) return

  setItemPending(item.id, true)
  applyLocalAssignment(item.id, null)
  try {
    const updatedItem = await ordersApiClient.assignItemCuttingPallet(props.order.id, item.id, null)
    applyLocalItemUpdate(updatedItem)
    emit('item-updated', updatedItem)
  } catch {
    await restoreWorkspaceAfterFailedAssignment()
  } finally {
    setItemPending(item.id, false)
  }
}

async function restoreWorkspaceAfterFailedAssignment(): Promise<void> {
  try {
    await loadWorkspace(false)
  } catch {
    // Interceptor API wyświetla komunikat o błędzie pobierania aktualnego stanu.
  }
}

function applyLocalItemUpdate(updatedItem: CuttingPalletItemUpdate): void {
  items.value = items.value.map((item) =>
    item.id === updatedItem.id
      ? { ...item, status: updatedItem.status, updatedAt: updatedItem.updatedAt }
      : item,
  )

  pallets.value = pallets.value.map((pallet) => ({
    ...pallet,
    items: pallet.items.map((entry) =>
      entry.orderItemId === updatedItem.id && entry.orderItem
        ? { ...entry, orderItem: { ...entry.orderItem, status: updatedItem.status } }
        : entry,
    ),
  }))
}

function applyLocalAssignment(itemId: number, targetPalletId: number | null): void {
  const item = items.value.find((candidate) => candidate.id === itemId)
  if (!item) return

  pallets.value = pallets.value.map((pallet) => ({
    ...pallet,
    items: pallet.items.filter((entry) => entry.orderItemId !== itemId),
  }))

  if (!targetPalletId) return

  const cuttingPalletItem: CuttingPalletItem = {
    id: -item.id,
    orderItemId: item.id,
    sortOrder: null,
    orderItem: {
      id: item.id,
      quantity: item.quantity,
      sortOrder: item.sortOrder,
      status: item.status,
      product: {
        id: item.product.id,
        skuCode: item.product.skuCode,
        model: item.product.model,
      },
    },
  }

  pallets.value = pallets.value.map((pallet) =>
    pallet.id === targetPalletId
      ? { ...pallet, items: [...pallet.items, cuttingPalletItem] }
      : pallet,
  )
}

function setItemPending(itemId: number, pending: boolean): void {
  const next = new Set(pendingItemIds.value)
  if (pending) next.add(itemId)
  else next.delete(itemId)
  pendingItemIds.value = next
}

function filterItems<TItem extends { product: { skuCode: string; model: string } }>(itemsToFilter: TItem[], query: string): TItem[] {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) return itemsToFilter

  return itemsToFilter.filter((item) =>
    [item.product.skuCode, item.product.model]
      .some((value) => value.toLowerCase().includes(normalizedQuery)),
  )
}

function paginateItems<TItem>(itemsToPaginate: TItem[], first: number): TItem[] {
  return itemsToPaginate.slice(first, first + pageSize)
}

function normalizeFirst(first: number, itemsCount: number): number {
  if (itemsCount === 0) return 0
  return Math.min(first, Math.floor((itemsCount - 1) / pageSize) * pageSize)
}

function handleExternalChange(event: CuttingPalletSocketEvent): void {
  if (!visible.value || event.orderId !== props.order?.id) return

  showSocketRefreshToast({
    title: 'Zmieniono palety cięcia',
    action: 'zmienił palety cięcia',
    actor: event.actor,
    refreshDelayMs: 3_000,
  })
  void loadWorkspace(false)
}

function printActivePallet(): void {
  if (!activePallet.value || palletItems.value.length === 0) {
    toast.warning('Brak pozycji', 'Wybierz niepustą paletę cięcia do wydruku.')
    return
  }

  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    toast.warning('Nie udało się otworzyć wydruku', 'Zezwól przeglądarce na otwieranie nowych kart.')
    return
  }

  const rows = palletItems.value.map((item, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(item.product.skuCode)}</td>
      <td>${escapeHtml(item.product.model)}</td>
      <td>${item.quantity} szt.</td>
    </tr>
  `).join('')
  printWindow.document.write(`<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>${escapeHtml(activePallet.value.name)}</title><style>body{font-family:Arial,sans-serif;color:${readCssColor('--app-print-text')};padding:28px}h1{font-size:22px;margin:0 0 6px}p{color:#5b6475;margin:0 0 24px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px;border-bottom:1px solid #dfe4ec}th{font-size:12px;text-transform:uppercase;color:#5b6475}</style></head><body><h1>${escapeHtml(activePallet.value.name)}</h1><p>${escapeHtml(props.order?.name || `Zamówienie #${props.order?.id ?? ''}`)} · ${palletItems.value.length} pozycji</p><table><thead><tr><th>#</th><th>SKU</th><th>Model</th><th>Ilość</th></tr></thead><tbody>${rows}</tbody></table></body></html>`)
  printWindow.document.close()
  printWindow.focus()
  printWindow.print()
}

</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    class="cutting-pallets-dialog"
    :style="{ width: '100vw', height: '100dvh', maxHeight: '100dvh', margin: '0' }"
  >
    <template #header>
      <div class="cutting-pallets-dialog__header">
        <span><Scissors :size="22" /></span>
        <div>
          <strong>Palety cięcia</strong>
          <small>{{ order?.name || `Zamówienie #${order?.id ?? ''}` }}</small>
        </div>
      </div>
    </template>

    <div class="cutting-pallets-dialog__content">
      <div v-if="isLoading" class="cutting-pallets-dialog__loading">
        <ProgressSpinner />
        <span>Ładuję palety cięcia...</span>
      </div>

      <template v-else-if="order">
        <aside class="cutting-pallets-dialog__sidebar">
          <div class="cutting-pallets-dialog__sidebar-head">
            <div>
              <strong>Palety</strong>
              <small>{{ pallets.length }} {{ pallets.length === 1 ? 'paleta' : 'palet' }}</small>
            </div>
            <Button type="button" rounded severity="secondary" title="Dodaj paletę" aria-label="Dodaj paletę" :disabled="disabled" :loading="isSaving" @click="addPallet">
              <Plus :size="18" />
            </Button>
          </div>

          <div class="cutting-pallets-dialog__pallet-list">
            <button
              v-for="pallet in pallets"
              :key="pallet.id"
              type="button"
              class="cutting-pallets-dialog__pallet"
              :class="{ 'is-active': pallet.id === activePalletId }"
              @click="activePalletId = pallet.id"
            >
              <span>
                <strong>{{ pallet.name }}</strong>
                <small>{{ pallet.items.length }} {{ pallet.items.length === 1 ? 'pozycja' : 'pozycji' }}</small>
              </span>
              <Button
                type="button"
                text
                rounded
                severity="danger"
                title="Usuń paletę"
                aria-label="Usuń paletę"
                :disabled="disabled || pallet.items.length > 0"
                @click.stop="confirmDeletePallet(pallet)"
              >
                <Trash2 :size="16" />
              </Button>
            </button>
            <div v-if="pallets.length === 0" class="cutting-pallets-dialog__empty-side">
              <PackageOpen :size="24" />
              <span>Dodaj pierwszą paletę cięcia.</span>
            </div>
          </div>
        </aside>

        <section v-if="activePallet" class="cutting-pallets-dialog__workspace">
          <header class="cutting-pallets-dialog__workspace-head">
            <div>
              <span>Wybrana paleta</span>
              <h2>{{ activePallet.name }}</h2>
            </div>
            <Button type="button" severity="secondary" outlined label="Drukuj listę" :disabled="palletItems.length === 0" @click="printActivePallet">
              <Printer :size="17" />
            </Button>
          </header>

          <Message v-if="disabled" severity="info">Zamówienie jest zablokowane, dlatego palety cięcia są tylko do podglądu.</Message>

          <label class="cutting-pallets-dialog__search">
            <Search :size="17" />
            <InputText v-model="search" placeholder="Szukaj po SKU lub modelu" />
          </label>

          <div class="cutting-pallets-dialog__lists">
            <section class="cutting-pallets-dialog__list-panel">
              <header>
                <div><strong>Poza paletą</strong><small>{{ availableItems.length }} pozycji</small></div>
                <ArrowRight :size="18" />
              </header>
              <div class="cutting-pallets-dialog__items">
                <article v-for="item in paginatedAvailableItems" :key="item.id" class="cutting-pallets-dialog__item">
                  <div>
                    <strong>{{ item.product.model }}</strong>
                    <span>{{ item.product.skuCode }} · {{ item.quantity }} szt.</span>
                    <small v-if="assignedPalletNameByItemId.get(item.id)">Obecnie: {{ assignedPalletNameByItemId.get(item.id) }}</small>
                  </div>
                  <div class="cutting-pallets-dialog__item-actions">
                    <Tag v-if="item.status" :value="item.status.label" :style="{ background: item.status.color, color: 'var(--color-white)' }" />
                    <Button type="button" rounded :title="!item.laserId ? 'Przed przypisaniem do palety cięcia przypisz laser lub gilotynę' : 'Dodaj do palety'" aria-label="Dodaj do palety" :disabled="!canEdit || !item.laserId || pendingItemIds.has(item.id)" @click="assignItem(item)">
                      <ArrowRight :size="17" />
                    </Button>
                  </div>
                </article>
                <p v-if="filteredAvailableItems.length === 0" class="cutting-pallets-dialog__empty">Brak pozycji poza tą paletą.</p>
              </div>
              <Paginator
                v-if="filteredAvailableItems.length > pageSize"
                v-model:first="availableFirst"
                :rows="pageSize"
                :total-records="filteredAvailableItems.length"
                template="PrevPageLink PageLinks NextPageLink"
              />
            </section>

            <section class="cutting-pallets-dialog__list-panel is-target">
              <header>
                <div><strong>Na palecie</strong><small>{{ palletItems.length }} pozycji</small></div>
                <ArrowLeft :size="18" />
              </header>
              <div class="cutting-pallets-dialog__items">
                <article v-for="item in paginatedPalletItems" :key="item.id" class="cutting-pallets-dialog__item">
                  <div>
                    <strong>{{ item.product.model }}</strong>
                    <span>{{ item.product.skuCode }} · {{ item.quantity }} szt.</span>
                  </div>
                  <div class="cutting-pallets-dialog__item-actions">
                    <Tag v-if="item.status" :value="item.status.label" :style="{ background: item.status.color, color: 'var(--color-white)' }" />
                    <Button type="button" rounded severity="secondary" outlined title="Wyjmij z palety" aria-label="Wyjmij z palety" :disabled="disabled || isSaving || pendingItemIds.has(item.id)" @click="unassignItem(item)">
                      <ArrowLeft :size="17" />
                    </Button>
                  </div>
                </article>
                <p v-if="filteredPalletItems.length === 0" class="cutting-pallets-dialog__empty">Paleta nie zawiera jeszcze pozycji.</p>
              </div>
              <Paginator
                v-if="filteredPalletItems.length > pageSize"
                v-model:first="palletFirst"
                :rows="pageSize"
                :total-records="filteredPalletItems.length"
                template="PrevPageLink PageLinks NextPageLink"
              />
            </section>
          </div>
        </section>

        <section v-else class="cutting-pallets-dialog__blank">
          <Scissors :size="32" />
          <strong>Wybierz lub dodaj paletę cięcia</strong>
          <span>Po dodaniu palety przypiszesz do niej pozycje z zamówienia.</span>
        </section>
      </template>
    </div>
  </Dialog>
</template>

<style scoped>
:global(.cutting-pallets-dialog.p-dialog) { border-radius: 0; }
:global(.cutting-pallets-dialog .p-dialog-header) { padding: 14px 22px; border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent); }
:global(.cutting-pallets-dialog .p-dialog-content) { height: calc(100dvh - 71px); padding: 0; overflow: hidden; background: var(--app-bg); }
.cutting-pallets-dialog__header { display: flex; align-items: center; gap: 10px; }
.cutting-pallets-dialog__header > span { width: 38px; height: 38px; display: grid; place-items: center; border-radius: var(--app-radius-md); color: var(--app-on-primary); background: var(--app-primary); }
.cutting-pallets-dialog__header div { display: grid; gap: 2px; }
.cutting-pallets-dialog__header strong { color: var(--app-text); font-weight: 900; }
.cutting-pallets-dialog__header small, .cutting-pallets-dialog small { color: var(--app-text-muted); font-weight: 700; }
.cutting-pallets-dialog__content { height: 100%; min-width: 0; display: grid; grid-template-columns: 300px minmax(0, 1fr); }
.cutting-pallets-dialog__loading, .cutting-pallets-dialog__blank { grid-column: 1 / -1; display: grid; place-content: center; justify-items: center; gap: 10px; color: var(--app-text-muted); text-align: center; }
.cutting-pallets-dialog__blank strong { color: var(--app-text); font-size: 1.05rem; }
.cutting-pallets-dialog__sidebar { min-height: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); padding: 18px; border-right: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent); background: var(--app-surface); }
.cutting-pallets-dialog__sidebar-head, .cutting-pallets-dialog__workspace-head, .cutting-pallets-dialog__list-panel header, .cutting-pallets-dialog__item, .cutting-pallets-dialog__item-actions { display: flex; align-items: center; }
.cutting-pallets-dialog__sidebar-head, .cutting-pallets-dialog__workspace-head, .cutting-pallets-dialog__list-panel header { justify-content: space-between; gap: 12px; }
.cutting-pallets-dialog__sidebar-head div, .cutting-pallets-dialog__list-panel header div { display: grid; gap: 3px; }
.cutting-pallets-dialog__sidebar-head strong, .cutting-pallets-dialog__list-panel strong { color: var(--app-text); font-weight: 900; }
.cutting-pallets-dialog__pallet-list {
  min-height: 0;
  display: grid;
  align-content: start;
  gap: 8px;
  overflow: auto;
  padding-top: 16px;
  padding-inline-end: 16px;
  scrollbar-gutter: stable;
}
.cutting-pallets-dialog__pallet { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px 8px 11px 12px; border: 1px solid transparent; border-radius: var(--app-radius-md); color: var(--app-text); background: transparent; text-align: left; cursor: pointer; }
.cutting-pallets-dialog__pallet:hover, .cutting-pallets-dialog__pallet.is-active { border-color: color-mix(in srgb, var(--app-primary) 18%, transparent); background: var(--app-primary-bg); }
.cutting-pallets-dialog__pallet > span { min-width: 0; display: grid; gap: 4px; }
.cutting-pallets-dialog__pallet strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .88rem; font-weight: 850; }
.cutting-pallets-dialog__empty-side { display: grid; justify-items: center; gap: 9px; padding: 34px 12px; color: var(--app-text-muted); text-align: center; font-size: .86rem; font-weight: 700; }
.cutting-pallets-dialog__workspace { min-width: 0; display: grid; grid-template-rows: auto auto auto minmax(0, 1fr); gap: 16px; padding: 22px; overflow: hidden; }
.cutting-pallets-dialog__workspace-head > div { display: grid; gap: 3px; }
.cutting-pallets-dialog__workspace-head span { color: var(--app-text-muted); font-size: .78rem; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; }
.cutting-pallets-dialog__workspace-head h2 { margin: 0; color: var(--app-text); font-size: 1.2rem; font-weight: 950; }
.cutting-pallets-dialog__search { width: min(420px, 100%); display: flex; align-items: center; gap: 8px; padding: 0 10px; border: 1px solid color-mix(in srgb, var(--color-neutral-500) 25%, transparent); border-radius: var(--app-radius-md); background: var(--app-surface); color: var(--app-text-muted); }
.cutting-pallets-dialog__search :deep(.p-inputtext) { width: 100%; border: 0; box-shadow: none; }
.cutting-pallets-dialog__lists { min-height: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.cutting-pallets-dialog__list-panel { min-height: 0; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; overflow: hidden; border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent); border-radius: var(--app-radius-lg); background: var(--app-surface); box-shadow: 0 12px 30px color-mix(in srgb, var(--app-primary) 5%, transparent); }
.cutting-pallets-dialog__list-panel header { padding: 14px 16px; border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent); color: var(--app-primary); }
.cutting-pallets-dialog__list-panel.is-target header { color: #16805c; }
.cutting-pallets-dialog__items { min-height: 0; overflow: auto; padding: 8px; }
.cutting-pallets-dialog__item { justify-content: space-between; gap: 12px; padding: 12px 8px; border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 12%, transparent); }
.cutting-pallets-dialog__item:last-child { border-bottom: 0; }
.cutting-pallets-dialog__item > div:first-child { min-width: 0; display: grid; gap: 4px; }
.cutting-pallets-dialog__item strong { overflow: hidden; color: var(--app-text); text-overflow: ellipsis; white-space: nowrap; font-size: .9rem; font-weight: 850; }
.cutting-pallets-dialog__item span { color: var(--app-text-muted); font-size: .8rem; font-weight: 700; }
.cutting-pallets-dialog__item small { color: var(--app-primary); font-size: .73rem; }
.cutting-pallets-dialog__item-actions { flex: none; gap: 8px; }
.cutting-pallets-dialog__item-actions :deep(.p-tag) { max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .68rem; }
.cutting-pallets-dialog__empty { margin: 0; padding: 32px 14px; color: var(--app-text-muted); text-align: center; font-size: .86rem; font-weight: 700; }
.cutting-pallets-dialog__list-panel :deep(.p-paginator) { padding: 8px; border-top: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent); background: transparent; }
@media (max-width: 820px) {
  .cutting-pallets-dialog__content { grid-template-columns: 1fr; grid-template-rows: 190px minmax(0, 1fr); }
  .cutting-pallets-dialog__sidebar { border-right: 0; border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent); }
  .cutting-pallets-dialog__pallet-list {
    grid-auto-flow: column;
    grid-auto-columns: minmax(210px, 1fr);
    grid-template-columns: none;
    padding-bottom: 16px;
  }
  .cutting-pallets-dialog__workspace { padding: 16px; }
}
@media (max-width: 620px) { .cutting-pallets-dialog__lists { grid-template-columns: 1fr; overflow: auto; } .cutting-pallets-dialog__list-panel { min-height: 310px; } .cutting-pallets-dialog__workspace { overflow: auto; } }
</style>
