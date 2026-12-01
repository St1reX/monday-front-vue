<script setup lang="ts">
import { computed } from 'vue'
import { MessageCircle, Pencil, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Tag from 'primevue/tag'

import AnimatedProgressBar from '@/components/common/AnimatedProgressBar.vue'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { ordersAccess } from '@/constants/access'
import type { ChatOrderMessageCounts } from '@/types/chat/responses/chat.response.types'
import type { Order, OrderItem } from '@/types/orders/responses/orders.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import { orderStatusCodes } from '@/constants/orders/orders.const'
import {
  warehouseOrderTypeLabel,
  warehouseOrderTypes,
} from '@/constants/warehouse/warehouseWorkflow.const'
import moment, { formatLocalizedDate } from '@/utils/date/formatDate'
import { getStatusStyle } from '@/utils/styles/statusUtils'
import { getOrderContractorName, getOrderName } from '../../utils/orderUtils'

export type OrderProgressSummary = {
  totalQuantity: number
  finishedQuantity: number
  percent: number
  statusCounts: Array<{
    code: string
    label: string
    color: string | null
    quantity: number
    percent: number
  }>
}

const props = defineProps<{
  orders: Order[]
  itemsByOrder: Record<number, OrderItem[]>
  chatCounts: ChatOrderMessageCounts
  canUseChat: boolean
  canEditOrders: boolean
  canDeleteOrders: boolean
  showStatusDetails: boolean
}>()

const { canAccess } = useRequireAccess()
const canManageOrders = computed(() => canAccess(ordersAccess.manage))

const expandedRows = computed<Record<number, boolean>>(() =>
  props.showStatusDetails ? Object.fromEntries(props.orders.map((order) => [order.id, true])) : {},
)
const orderProgressById = computed(
  () =>
    new Map(
      props.orders.map((order) => [
        order.id,
        buildOrderProgress(props.itemsByOrder[order.id] ?? []),
      ]),
    ),
)

const emit = defineEmits<{
  edit: [order: Order]
  delete: [order: Order]
  chat: [order: Order]
}>()

function getWarehouseOrderLabel(order: Order): string | null {
  return order.sourceWarehouseOrderType
    ? warehouseOrderTypeLabel(order.sourceWarehouseOrderType)
    : null
}

function getWarehouseOrderBadgeClass(order: Order): string | null {
  if (order.sourceWarehouseOrderType === warehouseOrderTypes.bulk) {
    return 'orders-table__source-badge--bulk'
  }

  if (order.sourceWarehouseOrderType === warehouseOrderTypes.small) {
    return 'orders-table__source-badge--small'
  }

  if (order.sourceWarehouseOrderType === warehouseOrderTypes.internal) {
    return 'orders-table__source-badge--internal'
  }

  return null
}

function getOrderDetailsLocation(order: Order): {
  name: string
  params: { department: string; id: number }
} {
  return {
    name: 'orders-details',
    params: {
      department: order.department.slug,
      id: order.id,
    },
  }
}

function buildOrderProgress(items: OrderItem[]): OrderProgressSummary {
  let totalQuantity = 0
  let finishedQuantity = 0
  const statuses = new Map<
    string,
    {
      status: StatusResponse | null
      quantity: number
    }
  >()

  for (const item of items) {
    totalQuantity += item.quantity
    if (item.finishedAt || item.status?.isTerminal) {
      finishedQuantity += item.quantity
    }

    const code = item.status?.code ?? 'NO_STATUS'
    const current = statuses.get(code)

    statuses.set(code, {
      status: item.status,
      quantity: (current?.quantity ?? 0) + item.quantity,
    })
  }

  return {
    totalQuantity,
    finishedQuantity,
    percent: totalQuantity ? Math.round((finishedQuantity / totalQuantity) * 100) : 0,
    statusCounts: [...statuses.entries()].map(([code, value]) => ({
      code,
      label: value.status?.label ?? 'Bez statusu',
      color: value.status?.color ?? null,
      quantity: value.quantity,
      percent: totalQuantity ? Math.round((value.quantity / totalQuantity) * 100) : 0,
    })),
  }
}

function getOrderProgress(order: Order): OrderProgressSummary {
  return orderProgressById.value.get(order.id)!
}

function hasUnassignedLaser(order: Order): boolean {
  return (props.itemsByOrder[order.id] ?? []).some((item) => item.laserId === null)
}

function getDeadlineState(order: Order): {
  date: string
  label: string
  severity: 'success' | 'warn' | 'danger' | 'secondary'
} {
  if (!order.dateTo) {
    return { date: '-', label: 'Bez terminu', severity: 'secondary' }
  }

  const remainingDays = moment(order.dateTo).startOf('day').diff(moment().startOf('day'), 'days')
  const date = formatLocalizedDate(order.dateTo, 'DD.MM.YYYY')

  if (remainingDays < 0)
    return { date, label: `${Math.abs(remainingDays)} dni po terminie`, severity: 'danger' }
  if (remainingDays === 0) return { date, label: 'Dzisiaj', severity: 'warn' }
  if (remainingDays <= 2) return { date, label: `${remainingDays} dni`, severity: 'warn' }

  return { date, label: `${remainingDays} dni`, severity: 'success' }
}

function getStatusSegmentStyle(
  status: OrderProgressSummary['statusCounts'][number],
): Record<string, string> {
  return {
    width: `${status.percent}%`,
    background: status.color || 'var(--color-neutral-300)',
  }
}

function isOrderReady(order: Order): boolean {
  return (
    order.status?.code === orderStatusCodes.sentToWarehouse || Boolean(order.status?.isTerminal)
  )
}
</script>

<template>
  <DataTable class="orders-table" :value="orders" data-key="id" :expanded-rows="expandedRows">
    <Column header="Status">
      <template #body="{ data: order }">
        <div class="orders-table__status">
          <Tag
            :value="order.status?.label ?? '-'"
            :severity="isOrderReady(order) ? 'success' : 'warn'"
            :style="getStatusStyle(order.status)"
          />
          <span
            v-if="canManageOrders && hasUnassignedLaser(order)"
            class="orders-table__unplanned-badge"
            title="Co najmniej jedna pozycja nie ma przypisanego lasera"
          >
            <span class="orders-table__unplanned-dot" aria-hidden="true" />
            Do rozpisania
          </span>
        </div>
      </template>
    </Column>

    <Column header="Zamówienie">
      <template #body="{ data: order }">
        <div class="orders-table__order">
          <RouterLink :to="getOrderDetailsLocation(order)">
            {{ getOrderContractorName(order) }}
          </RouterLink>
          <div class="orders-table__order-meta">
            <Tag
              v-if="getWarehouseOrderLabel(order)"
              :value="getWarehouseOrderLabel(order)!"
              class="orders-table__source-badge"
              :class="getWarehouseOrderBadgeClass(order)"
            />
            <span class="orders-table__order-name">{{ getOrderName(order) }}</span>
          </div>
        </div>
      </template>
    </Column>

    <Column header="Postęp">
      <template #body="{ data: order }">
        <div class="orders-table__progress">
          <strong>{{ getOrderProgress(order).percent }}%</strong>
          <AnimatedProgressBar
            :value="getOrderProgress(order).percent"
            height="16px"
            aria-label="Postęp zamówienia"
          />
          <span class="orders-table__progress-quantity">
            {{ getOrderProgress(order).finishedQuantity }} / {{ getOrderProgress(order).totalQuantity }} szt.
          </span>
        </div>
      </template>
    </Column>

    <Column header="Termin">
      <template #body="{ data: order }">
        <div
          data-tour="orders-deadline"
          class="orders-table__deadline"
          :class="`is-${getDeadlineState(order).severity}`"
        >
          <strong>{{ getDeadlineState(order).date }}</strong>
          <span>{{ getDeadlineState(order).label }}</span>
        </div>
      </template>
    </Column>

    <Column header="Uwagi">
      <template #body="{ data: order }">
        <span class="orders-table__notes">{{ order.notes || '-' }}</span>
      </template>
    </Column>

    <Column header="Akcje">
      <template #body="{ data: order }">
        <div class="orders-table__actions">
          <span v-if="canUseChat" class="orders-table__chat-wrap">
            <Button
              data-tour="orders-chat"
              class="orders-table__chat"
              type="button"
              text
              rounded
              title="Czat zamówienia"
              :aria-label="`Czat zamówienia. Wiadomości: ${chatCounts.total[order.id] ?? 0}, nieodczytane: ${chatCounts.unread[order.id] ?? 0}.`"
              @click="emit('chat', order)"
            >
              <MessageCircle :size="17" />
            </Button>
            <span
              v-if="chatCounts.total[order.id]"
              class="orders-table__badge orders-table__badge--total"
              title="Wszystkie wiadomości"
              aria-hidden="true"
            >
              {{ chatCounts.total[order.id] }}
            </span>
            <span
              v-if="chatCounts.unread[order.id]"
              class="orders-table__badge orders-table__badge--unread"
              title="Nieodczytane wiadomości"
              aria-hidden="true"
            >
              {{ chatCounts.unread[order.id] }}
            </span>
          </span>

          <Button
            v-if="canEditOrders"
            data-tour="orders-edit"
            type="button"
            text
            rounded
            title="Edytuj termin i uwagi"
            aria-label="Edytuj termin i uwagi"
            @click="emit('edit', order)"
          >
            <Pencil :size="17" />
          </Button>

          <Button
            v-if="canDeleteOrders"
            type="button"
            text
            rounded
            severity="danger"
            title="Usuń zamówienie"
            aria-label="Usuń zamówienie"
            @click="emit('delete', order)"
          >
            <Trash2 :size="17" />
          </Button>
        </div>
      </template>
    </Column>

    <template #expansion="{ data: order }">
      <div class="orders-table__details">
        <div class="orders-table__details-head">
          <div>
            <strong>{{ getOrderProgress(order).percent }}%</strong>
            <span>postępu statusów</span>
          </div>
          <small>{{ getOrderName(order) }}</small>
        </div>

        <div class="orders-table__segments" aria-hidden="true">
          <span
            v-for="status in getOrderProgress(order).statusCounts"
            :key="status.code"
            :style="getStatusSegmentStyle(status)"
          />
        </div>

        <div class="orders-table__status-grid">
          <article
            v-for="status in getOrderProgress(order).statusCounts"
            :key="status.code"
          >
            <i :style="{ background: status.color || 'var(--color-neutral-300)' }" />
            <div>
              <strong>{{ status.percent }}%</strong>
              <span>{{ status.label }}</span>
            </div>
            <small>{{ status.quantity }} szt.</small>
          </article>
        </div>
      </div>
    </template>
  </DataTable>
</template>

<style scoped>
.orders-table {
  width: 100%;
}

.orders-table :deep(.p-datatable-header-cell) {
  padding: 13px 14px;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-bg);
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 950;
  text-align: left;
  text-transform: uppercase;
}

.orders-table :deep(.p-datatable-tbody > tr > td) {
  padding: 14px;
  border-bottom: 1px solid var(--color-neutral-100);
  vertical-align: middle;
}

.orders-table :deep(.p-datatable-tbody > tr > td:last-child) {
  overflow: visible;
}

.orders-table :deep(.p-datatable-tbody > tr:last-child > td) {
  border-bottom: 0;
}

.orders-table :deep(.p-datatable-row-expansion > td) {
  padding-top: 0;
  background: var(--app-bg);
}

.orders-table__order,
.orders-table__deadline,
.orders-table__progress {
  display: grid;
  gap: 7px;
}

.orders-table__order a {
  width: max-content;
  max-width: 280px;
  overflow: hidden;
  color: var(--app-text);
  font-size: 1.12rem;
  font-weight: 950;
  line-height: 1.1;
  text-align: left;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.18s ease;
}

.orders-table__order a:hover {
  color: var(--app-primary);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.orders-table__order-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  color: var(--app-text-muted);
}

.orders-table__order-name {
  overflow-wrap: anywhere;
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 750;
}

.orders-table__status {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 7px;
}

.orders-table__unplanned-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  border: 1px solid var(--app-danger-border);
  border-radius: var(--app-radius-pill);
  background: var(--app-danger-bg);
  color: var(--app-danger-strong);
  font-size: 0.625rem;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  animation: unplanned-order-pulse 2.4s ease-in-out infinite;
}

.orders-table__unplanned-dot {
  width: 5px;
  height: 5px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--app-danger);
}

@keyframes unplanned-order-pulse {
  0%, 100% {
    box-shadow: 0 0 0 0 transparent;
  }
  50% {
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--app-danger) 18%, transparent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .orders-table__unplanned-badge {
    animation: none;
  }
}

.orders-table__order .orders-table__source-badge {
  padding: 3px 8px;
  border: 1px solid transparent;
  border-radius: var(--app-radius-pill);
  font-size: 0.68rem;
  font-weight: 950;
  letter-spacing: 0.02em;
  line-height: 1;
  text-transform: uppercase;
  vertical-align: middle;
}

.orders-table__order .orders-table__source-badge--small {
  border-color: #60a5fa;
  background: #dbeafe;
  color: #1d4ed8;
}

.orders-table__order .orders-table__source-badge--bulk {
  border-color: #94a3b8;
  background: #f1f5f9;
  color: #475569;
}

.orders-table__order .orders-table__source-badge--internal {
  border-color: #f59e0b;
  background: #fef3c7;
  color: #92400e;
}

.orders-table__notes {
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}

.orders-table__deadline {
  width: max-content;
  min-width: 132px;
  gap: 4px;
  padding: 9px 11px;
  border: 1px solid var(--app-border);
  border-left: 4px solid var(--color-neutral-300);
  border-radius: var(--app-radius);
  background: var(--app-surface);
}

.orders-table__deadline strong {
  color: var(--app-text);
  font-size: 0.96rem;
  font-weight: 950;
  line-height: 1.05;
}

.orders-table__deadline span {
  color: var(--app-text-muted);
  font-size: 0.74rem;
  font-weight: 850;
  line-height: 1.1;
}

.orders-table__deadline.is-success {
  border-left-color: var(--app-success);
  background: var(--app-success-bg);
}

.orders-table__deadline.is-success span {
  color: var(--app-success-strong);
}

.orders-table__deadline.is-warn {
  border-left-color: #f59e0b;
  background: var(--app-warning-bg);
}

.orders-table__deadline.is-warn span {
  color: var(--app-warning);
}

.orders-table__deadline.is-danger {
  border-left-color: var(--app-danger);
  background: var(--app-danger-bg);
}

.orders-table__deadline.is-danger span {
  color: var(--app-danger-strong);
}

.orders-table__deadline.is-secondary {
  background: var(--app-bg);
}

.orders-table__progress {
  min-width: 190px;
  grid-template-columns: auto minmax(120px, 1fr);
  align-items: center;
  gap: 4px 12px;
}

.orders-table__progress strong {
  width: 4.5ch;
  color: var(--app-primary);
  font-size: 1.32rem;
  font-variant-numeric: tabular-nums;
  font-weight: 950;
  line-height: 1;
}

.orders-table__progress-quantity {
  grid-column: 2;
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.orders-table__notes {
  display: -webkit-box;
  max-width: 300px;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.orders-table__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: visible;
}

.orders-table__chat-wrap {
  position: relative;
  display: inline-flex;
  overflow: visible;
}

.orders-table__badge {
  position: absolute;
  top: -7px;
  z-index: 2;
  min-width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  padding: 0 5px;
  border: 2px solid var(--color-white);
  border-radius: var(--app-radius-pill);
  font-size: 0.64rem;
  font-weight: 950;
}

.orders-table__badge--total {
  left: -5px;
  background: var(--color-neutral-600);
  color: var(--color-white);
}

.orders-table__badge--unread {
  right: -7px;
  background: var(--app-danger);
  color: var(--app-on-danger);
}

.orders-table__details {
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--app-surface);
  box-shadow: inset 3px 0 0 var(--color-primary-300);
}

.orders-table__details-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.orders-table__details-head div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.orders-table__details-head strong {
  color: var(--app-primary);
  font-size: 1.22rem;
  font-weight: 950;
}

.orders-table__details-head span,
.orders-table__details-head small {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 850;
}

.orders-table__details-head small {
  overflow: hidden;
  max-width: 360px;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.orders-table__segments {
  height: 16px;
  display: flex;
  overflow: hidden;
  border-radius: var(--app-radius-pill);
  background: var(--app-surface-muted);
}

.orders-table__segments span {
  min-width: 3px;
}

.orders-table__status-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
}

.orders-table__status-grid article {
  min-height: 58px;
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--app-bg);
}

.orders-table__status-grid i {
  width: 8px;
  height: 36px;
  flex: 0 0 auto;
  border-radius: var(--app-radius-pill);
}

.orders-table__status-grid div {
  min-width: 0;
  display: grid;
  gap: 2px;
}

.orders-table__status-grid strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
}

.orders-table__status-grid span,
.orders-table__status-grid small {
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
