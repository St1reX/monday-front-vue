<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  CalendarClock,
  ClipboardList,
  CopyCheck,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from '@lucide/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'

import { chatApiClient } from '@/api/chat/ChatApiClient'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { ApiError } from '@/api/errors'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { accessLevels, hasRequiredAccessLevel, type AccessLevel } from '@/constants/accessLevels'
import { allDepartments, type DepartmentSlug } from '@/constants/departments'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import type { ChatUnreadCounts } from '@/types/chat/types/chat.response.types'
import type { DepartmentResponse } from '@/types/departments/types/departments.response.types'
import type { Order, OrderItem } from '@/types/orders/types/orders.response.types'
import type { StatusResponse } from '@/types/statuses/types/statuses.response.types'
import moment from '@/utils/formatDate'
import OrderChatDialog from './components/OrderChatDialog.vue'
import OrderDetailsDialog from './components/OrderDetailsDialog.vue'
import OrderDuplicatesDialog from './components/OrderDuplicatesDialog.vue'
import OrdersMenuTable from './components/OrdersMenuTable.vue'

type OrderForm = {
  id: number | null
  dateTo: Date | null
  notes: string
}

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useAppToast()
const appConfirm = useAppConfirm()
const pageLoader = useLoadSpinner()

const departments = ref<DepartmentResponse[]>([])
const orders = ref<Order[]>([])
const statuses = ref<StatusResponse[]>([])
const itemsByOrder = ref<Record<number, OrderItem[]>>({})
const unreadCounts = ref<ChatUnreadCounts>({})
const search = ref('')
const selectedCompany = ref<string | null>(null)
const selectedStatus = ref<string | null>(null)
const formDialogVisible = ref(false)
const duplicateDialogVisible = ref(false)
const formError = ref<string | null>(null)
const isSavingOrder = ref(false)
const detailsOrder = ref<Order | null>(null)
const detailsVisible = ref(false)
const chatOrder = ref<Order | null>(null)
const chatVisible = ref(false)
const showStatusDetails = ref(false)

const form = reactive<OrderForm>({
  id: null,
  dateTo: null,
  notes: '',
})

const departmentSlug = computed(() => String(route.params.department || '').trim().toLowerCase())
const accessibleDepartments = computed(() =>
  departments.value.filter((department) => canAccessDepartment(department.slug, accessLevels.read)),
)
const currentDepartment = computed(() =>
  accessibleDepartments.value.find((department) => department.slug === departmentSlug.value) ?? null,
)
const requestedDepartmentExists = computed(() =>
  departments.value.some((department) => department.slug === departmentSlug.value),
)
const canUseDepartment = computed(() => Boolean(currentDepartment.value))
const canEditOrders = computed(() =>
  hasScopedModuleAccess(modules.orders, currentDepartment.value?.slug, accessLevels.write),
)
const canDeleteOrders = computed(() =>
  Boolean(currentDepartment.value) &&
  hasScopedModuleAccess(modules.orders, currentDepartment.value?.slug, accessLevels.manage) &&
  canAccessDepartment(currentDepartment.value!.slug, accessLevels.manage),
)
const canUseChat = computed(() => authStore.hasModuleAccess(modules.chat, accessLevels.read))
const isPageLoadingVisible = computed(() => pageLoader.isVisible.value)
const activeOrders = computed(() => orders.value.filter((order) => !order.isArchived))
const companyOptions = computed(() =>
  [...new Set(activeOrders.value.map((order) => order.company).filter(Boolean) as string[])].sort(
    (left, right) => left.localeCompare(right, 'pl'),
  ),
)
const statusOptions = computed(() =>
  statuses.value.map((status) => ({
    label: status.label,
    value: status.code,
  })),
)
const filteredOrders = computed(() => {
  const normalizedSearch = normalizeSearch(search.value)

  return activeOrders.value
    .filter((order) => {
      const items = itemsByOrder.value[order.id] ?? []
      const matchesCompany = !selectedCompany.value || order.company === selectedCompany.value
      const matchesStatus = !selectedStatus.value || order.status?.code === selectedStatus.value
      const matchesSearch =
        !normalizedSearch ||
        normalizeSearch(order.name).includes(normalizedSearch) ||
        normalizeSearch(order.company).includes(normalizedSearch) ||
        normalizeSearch(order.notes).includes(normalizedSearch) ||
        items.some((item) =>
          normalizeSearch(`${item.product.model} ${item.product.skuCode} ${item.notes ?? ''}`).includes(
            normalizedSearch,
          ),
        )

      return matchesCompany && matchesStatus && matchesSearch
    })
    .sort(sortOrders)
})
const totalQuantity = computed(() =>
  activeOrders.value.reduce((sum, order) => sum + getOrderProgress(order).totalQuantity, 0),
)
const finishedQuantity = computed(() =>
  activeOrders.value.reduce((sum, order) => sum + getOrderProgress(order).finishedQuantity, 0),
)
const overallProgressPercent = computed(() =>
  totalQuantity.value ? Math.round((finishedQuantity.value / totalQuantity.value) * 100) : 0,
)
const lateOrdersCount = computed(() =>
  activeOrders.value.filter((order) => getDeadlineSeverity(order) === 'danger').length,
)
const chatTitle = computed(() => chatOrder.value?.name || `Zamówienie #${chatOrder.value?.id ?? ''}`)

watch(
  () => departmentSlug.value,
  () => {
    void loadPageData()
  },
)

onMounted(() => {
  void loadPageData()
})

async function loadPageData(): Promise<void> {
  await pageLoader.run(async () => {
    const departmentRows = await departmentsApiClient.getDepartments()
    departments.value = departmentRows

    const department = departmentRows.find((item) => item.slug === departmentSlug.value)
    if (!department || !canAccessDepartment(department.slug, accessLevels.read)) {
      orders.value = []
      itemsByOrder.value = {}
      return
    }

    const [orderRows, statusRows, unreadRows] = await Promise.all([
      ordersApiClient.getOrders({
        departmentId: department.id,
        type: 'standard',
        isArchived: false,
      }),
      ordersApiClient.getStatuses(),
      canUseChat.value ? chatApiClient.getOrderUnreadCounts() : Promise.resolve({}),
    ])

    orders.value = orderRows
    statuses.value = statusRows
    unreadCounts.value = unreadRows
    await loadOrderItems(orderRows)
  })
}

async function loadOrderItems(orderRows: Order[]): Promise<void> {
  const entries = await Promise.all(
    orderRows.map(async (order) => [order.id, await ordersApiClient.getItems(order.id)] as const),
  )

  itemsByOrder.value = Object.fromEntries(entries)
}

function openEditDialog(order: Order): void {
  formError.value = null
  Object.assign(form, {
    id: order.id,
    dateTo: toDateValue(order.dateTo),
    notes: order.notes ?? '',
  })
  formDialogVisible.value = true
}

async function saveOrder(): Promise<void> {
  formError.value = null

  if (!form.id) {
    formError.value = 'Nie wybrano zamówienia.'
    return
  }

  isSavingOrder.value = true

  try {
    const savedOrder = await ordersApiClient.patchOrderFromMenu(form.id, {
      dateTo: form.dateTo ? moment(form.dateTo).format('YYYY-MM-DD') : null,
      notes: form.notes.trim() || null,
    })

    await upsertOrder(savedOrder)
    formDialogVisible.value = false
    toast.success('Zamówienie zapisane', 'Zmieniono termin lub uwagi.')
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać zamówienia.'
  } finally {
    isSavingOrder.value = false
  }
}

function confirmDeleteOrder(order: Order): void {
  appConfirm.require({
    header: 'Usunąć zamówienie?',
    message: `Czy na pewno chcesz trwale usunąć „${getOrderName(order)}”?`,
    acceptLabel: 'Usuń',
    accept: async () => {
      await deleteOrder(order)
    },
  })
}

async function deleteOrder(order: Order): Promise<void> {
  await ordersApiClient.deleteOrderPermanently(order.id)
  orders.value = orders.value.filter((item) => item.id !== order.id)
  const { [order.id]: _removed, ...restItems } = itemsByOrder.value
  itemsByOrder.value = restItems
  toast.success('Zamówienie usunięte', 'Usunięto zamówienie z systemu.')
}

async function upsertOrder(order: Order): Promise<void> {
  orders.value = orders.value.map((item) => (item.id === order.id ? order : item))
  itemsByOrder.value = {
    ...itemsByOrder.value,
    [order.id]: await ordersApiClient.getItems(order.id),
  }
}

function openChat(order: Order): void {
  chatOrder.value = order
  chatVisible.value = true
}

function openDetails(order: Order): void {
  detailsOrder.value = order
  detailsVisible.value = true
}

function clearUnread(orderId: string): void {
  const { [orderId]: _removed, ...rest } = unreadCounts.value
  unreadCounts.value = rest
}

function getOrderName(order: Order): string {
  return order.name || `Zamówienie #${order.id}`
}

function getOrderProgress(order: Order): {
  totalQuantity: number
  finishedQuantity: number
} {
  const items = itemsByOrder.value[order.id] ?? []

  return {
    totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
    finishedQuantity: items
      .filter((item) => item.finishedAt || item.status?.isTerminal)
      .reduce((sum, item) => sum + item.quantity, 0),
  }
}

function getDeadlineSeverity(order: Order): 'success' | 'warn' | 'danger' | 'secondary' {
  if (!order.dateTo) return 'secondary'

  const today = moment().startOf('day')
  const deadline = moment(order.dateTo).startOf('day')
  const remainingDays = deadline.diff(today, 'days')

  if (remainingDays < 0) return 'danger'
  if (remainingDays <= 2) return 'warn'

  return 'success'
}

function toDateValue(value: string | null): Date | null {
  return value ? moment(value).toDate() : null
}

function sortOrders(left: Order, right: Order): number {
  const readyDiff = Number(isOrderReady(left)) - Number(isOrderReady(right))
  if (readyDiff !== 0) return readyDiff

  const leftDate = left.dateTo ? moment(left.dateTo).valueOf() : Number.MAX_SAFE_INTEGER
  const rightDate = right.dateTo ? moment(right.dateTo).valueOf() : Number.MAX_SAFE_INTEGER
  if (leftDate !== rightDate) return leftDate - rightDate

  return getOrderName(left).localeCompare(getOrderName(right), 'pl')
}

function isOrderReady(order: Order): boolean {
  return order.status?.code === 'SENT_TO_WAREHOUSE' || Boolean(order.status?.isTerminal)
}

function canAccessDepartment(departmentSlugValue: string | null | undefined, level: AccessLevel): boolean {
  if (!departmentSlugValue || !authStore.user) return false
  if (authStore.user.department === allDepartments) return true

  return authStore.user.access.departments.some(
    (access) =>
      access.departmentSlug === departmentSlugValue &&
      hasRequiredAccessLevel(access.accessLevel, level),
  )
}

function hasScopedModuleAccess(
  moduleSlug: string,
  departmentSlugValue: string | null | undefined,
  level: AccessLevel,
): boolean {
  if (!authStore.user) return false
  if (authStore.user.department === allDepartments) return true

  return authStore.user.access.modules.some(
    (access) =>
      access.moduleSlug === moduleSlug &&
      hasRequiredAccessLevel(access.accessLevel, level) &&
      (!access.departmentSlug || access.departmentSlug === departmentSlugValue),
  )
}

function normalizeSearch(value: unknown): string {
  return String(value ?? '').trim().toLowerCase()
}

function goToDepartment(slug: string): void {
  void router.push({ name: 'orders-menu', params: { department: slug } })
}
</script>

<template>
  <main class="orders-menu-page">
    <section class="orders-menu-page__toolbar">
      <div class="orders-menu-page__title">
        <span class="orders-menu-page__title-mark">
          <ClipboardList :size="23" />
        </span>
        <div>
          <Tag value="Zamówienia" />
          <h1>{{ currentDepartment?.name ?? 'Dział' }}</h1>
          <p>Aktywne zamówienia produkcyjne, postęp, terminy i rozmowy zespołu.</p>
        </div>
      </div>

      <div class="orders-menu-page__actions">
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          @click="loadPageData"
        >
          <RefreshCw :size="18" />
        </Button>
        <Button
          type="button"
          severity="secondary"
          outlined
          :class="{ 'is-active': showStatusDetails }"
          label="Detale statusów"
          @click="showStatusDetails = !showStatusDetails"
        >
          <SlidersHorizontal :size="18" />
        </Button>
        <Button type="button" label="Duplikaty" @click="duplicateDialogVisible = true">
          <CopyCheck :size="18" />
        </Button>
      </div>
    </section>

    <Message v-if="!isPageLoadingVisible && !requestedDepartmentExists" severity="error">
      Nie znaleziono działu „{{ departmentSlug }}”.
    </Message>

    <Message v-else-if="!isPageLoadingVisible && !canUseDepartment" severity="warn">
      Nie masz dostępu do tego działu.
    </Message>

    <template v-else>
      <section class="orders-menu-page__departments">
        <button
          v-for="department in accessibleDepartments"
          :key="department.id"
          class="orders-menu-page__department"
          :class="{ 'is-active': department.slug === departmentSlug }"
          type="button"
          @click="goToDepartment(department.slug)"
        >
          <strong>{{ department.shortcut || department.name.charAt(0) }}</strong>
          <span>{{ department.name }}</span>
        </button>
      </section>

      <section class="orders-menu-page__summary" aria-label="Podsumowanie zamówień">
        <div>
          <ClipboardList :size="19" />
          <span>Aktywne</span>
          <strong>{{ activeOrders.length }}</strong>
        </div>
        <div>
          <CopyCheck :size="19" />
          <span>Średni postęp</span>
          <strong>{{ overallProgressPercent }}%</strong>
        </div>
        <div>
          <CalendarClock :size="19" />
          <span>Po terminie</span>
          <strong>{{ lateOrdersCount }}</strong>
        </div>
      </section>

      <section class="orders-menu-page__filters">
        <span class="orders-menu-page__search">
          <Search :size="17" />
          <InputText v-model="search" placeholder="Szukaj po zamówieniu, firmie, SKU lub modelu" />
        </span>

        <Select
          v-model="selectedCompany"
          :options="companyOptions"
          placeholder="Firma"
          :show-clear="Boolean(selectedCompany)"
        />

        <Select
          v-model="selectedStatus"
          :options="statusOptions"
          option-label="label"
          option-value="value"
          placeholder="Status"
          :show-clear="Boolean(selectedStatus)"
        />
      </section>

      <section class="orders-menu-page__table-wrap">
        <div v-if="isPageLoadingVisible" class="orders-menu-page__state">
          <ProgressSpinner />
          <span>Ładuję zamówienia...</span>
        </div>

        <div v-else-if="filteredOrders.length === 0" class="orders-menu-page__state">
          <ClipboardList :size="44" />
          <strong>Brak zamówień</strong>
          <span>Nie ma aktywnych pozycji dla wybranych filtrów.</span>
        </div>

        <OrdersMenuTable
          v-else
          :orders="filteredOrders"
          :items-by-order="itemsByOrder"
          :unread-counts="unreadCounts"
          :can-use-chat="canUseChat"
          :can-edit-orders="canEditOrders"
          :can-delete-orders="canDeleteOrders"
          :show-status-details="showStatusDetails"
          @details="openDetails"
          @edit="openEditDialog"
          @delete="confirmDeleteOrder"
          @chat="openChat"
        />
      </section>
    </template>

    <Dialog
      v-model:visible="formDialogVisible"
      modal
      :draggable="false"
      :style="{ width: 'min(560px, calc(100vw - 24px))' }"
    >
      <template #header>
        <strong>Edytuj termin i uwagi</strong>
      </template>

      <form class="orders-menu-page__form" @submit.prevent="saveOrder">
        <Message v-if="formError" severity="error">{{ formError }}</Message>

        <label>
          <span>Termin</span>
          <DatePicker
            v-model="form.dateTo"
            date-format="dd.mm.yy"
            show-icon
            icon-display="input"
            placeholder="Wybierz termin"
          />
        </label>

        <label>
          <span>Uwagi</span>
          <Textarea v-model="form.notes" rows="4" auto-resize placeholder="Uwagi do zamówienia" />
        </label>

        <div class="orders-menu-page__form-actions">
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            outlined
            @click="formDialogVisible = false"
          />
          <Button type="submit" label="Zapisz" :loading="isSavingOrder" />
        </div>
      </form>
    </Dialog>

    <OrderDuplicatesDialog
      v-model:visible="duplicateDialogVisible"
      :orders="activeOrders"
      :items-by-order="itemsByOrder"
    />

    <OrderDetailsDialog v-model:visible="detailsVisible" :order="detailsOrder" />

    <OrderChatDialog
      v-model:visible="chatVisible"
      :order-id="chatOrder ? String(chatOrder.id) : null"
      :order-name="chatTitle"
      :department-name="currentDepartment?.name ?? ''"
      @read="clearUnread"
    />
  </main>
</template>

<style scoped>
.orders-menu-page {
  display: grid;
  gap: 18px;
}

.orders-menu-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.orders-menu-page__title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 14px;
}

.orders-menu-page__title-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}

.orders-menu-page__title h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  font-weight: 950;
  line-height: 1.05;
}

.orders-menu-page__title p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}

.orders-menu-page__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.orders-menu-page__departments {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.orders-menu-page__department {
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: 0 0 auto;
  padding: 7px 13px 7px 7px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  color: var(--app-text-soft);
  cursor: pointer;
  font-weight: 850;
}

.orders-menu-page__department strong {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: var(--color-neutral-100);
  color: var(--app-primary);
}

.orders-menu-page__department.is-active {
  border-color: rgba(18, 31, 104, 0.24);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.orders-menu-page__summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.orders-menu-page__summary div {
  min-height: 92px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 10px;
  padding: 16px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.orders-menu-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
}

.orders-menu-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 1.35rem;
  font-weight: 950;
}

.orders-menu-page__filters {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(170px, 240px) minmax(170px, 240px);
  gap: 10px;
}

.orders-menu-page__search {
  position: relative;
  display: flex;
  align-items: center;
}

.orders-menu-page__search svg {
  position: absolute;
  left: 12px;
  z-index: 1;
  color: var(--app-text-muted);
}

.orders-menu-page__search :deep(input) {
  width: 100%;
  padding-left: 38px;
}

.orders-menu-page__table-wrap {
  overflow: hidden;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.07);
}

.orders-menu-page__state {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  text-align: center;
}

.orders-menu-page__state strong {
  color: var(--app-text);
  font-weight: 950;
}

.orders-menu-page__form {
  display: grid;
  gap: 14px;
}

.orders-menu-page__form label {
  display: grid;
  gap: 6px;
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}

.orders-menu-page__form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 980px) {
  .orders-menu-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .orders-menu-page__actions {
    justify-content: flex-start;
  }

  .orders-menu-page__filters,
  .orders-menu-page__summary {
    grid-template-columns: 1fr;
  }

  .orders-menu-page__table-wrap {
    overflow-x: auto;
  }

  .orders-menu-page__table-wrap :deep(.orders-table) {
    min-width: 920px;
  }
}

@media (max-width: 640px) {
  .orders-menu-page__title {
    align-items: flex-start;
  }

  .orders-menu-page__title-mark {
    width: 46px;
    height: 46px;
  }
}
</style>
