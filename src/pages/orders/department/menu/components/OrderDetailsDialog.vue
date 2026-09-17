<script setup lang="ts">
import { computed } from 'vue'
import { Building2, CalendarDays, ClipboardList, FileText, UserRound } from '@lucide/vue'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

import type { Order } from '@/types/orders/responses/orders.response.types'
import type { StatusResponse } from '@/types/statuses/responses/statuses.response.types'
import moment from '@/utils/formatDate'

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  order: Order | null
}>()

const detailGroups = computed(() => {
  const order = props.order
  if (!order) return []

  return [
    {
      title: 'Zamówienie',
      icon: ClipboardList,
      items: [
        { label: 'Nazwa', value: order.name || '-' },
        { label: 'Typ', value: order.type || '-' },
        { label: 'ID', value: `#${order.id}` },
        {
          label: 'Z magazynu',
          value: order.sourceWarehouseOrderId ? `#${order.sourceWarehouseOrderId}` : '-',
        },
      ],
    },
    {
      title: 'Kontrahent',
      icon: Building2,
      items: [
        { label: 'Firma', value: getContractorName(order) },
        { label: 'Email', value: order.contractor?.email || '-' },
        { label: 'Telefon', value: order.contractor?.phone || '-' },
        { label: 'Kurier', value: order.contractor?.preferredCourier || '-' },
      ],
    },
    {
      title: 'Plan',
      icon: CalendarDays,
      items: [
        { label: 'Od', value: formatDate(order.dateFrom) },
        { label: 'Do', value: formatDate(order.dateTo) },
        { label: 'Utworzono', value: formatDateTime(order.createdAt) },
        { label: 'Aktualizacja', value: formatDateTime(order.updatedAt) },
      ],
    },
    {
      title: 'Organizacja',
      icon: UserRound,
      items: [
        { label: 'Dział', value: order.department.name },
        { label: 'Skrót', value: order.department.shortcut || '-' },
        { label: 'Pozycji', value: String(order.itemsCount) },
      ],
    },
  ]
})

function getContractorName(order: Order): string {
  return order.company || order.contractor?.name || 'Bez kontrahenta'
}

function formatDate(value: string | null): string {
  return value ? moment(value).format('DD.MM.YYYY') : '-'
}

function formatDateTime(value: string | null): string {
  return value ? moment(value).format('DD.MM.YYYY HH:mm') : '-'
}

function getStatusStyle(status: StatusResponse | null): Record<string, string> {
  if (!status?.color) return {}

  return {
    background: `${status.color}1f`,
    color: status.color,
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    class="order-details-dialog"
    :style="{ width: 'min(900px, calc(100vw - 24px))' }"
  >
    <template #header>
      <div class="order-details-dialog__header">
        <span>
          <FileText :size="20" />
        </span>
        <div>
          <strong>{{ order ? getContractorName(order) : 'Szczegóły' }}</strong>
          <small>{{ order?.name || `Zamówienie #${order?.id ?? ''}` }}</small>
        </div>
      </div>
    </template>

    <div v-if="order" class="order-details-dialog__content">
      <section class="order-details-dialog__status">
        <div>
          <span>Status</span>
          <Tag
            :value="order.status?.label ?? '-'"
            :severity="order.status?.isTerminal ? 'success' : 'warn'"
            :style="getStatusStyle(order.status)"
          />
        </div>
        <p>{{ order.notes || 'Brak uwag do zamówienia.' }}</p>
      </section>

      <section class="order-details-dialog__grid">
        <article
          v-for="group in detailGroups"
          :key="group.title"
          class="order-details-dialog__group"
        >
          <header>
            <component :is="group.icon" :size="18" />
            <strong>{{ group.title }}</strong>
          </header>

          <dl>
            <div v-for="item in group.items" :key="item.label">
              <dt>{{ item.label }}</dt>
              <dd>{{ item.value }}</dd>
            </div>
          </dl>
        </article>
      </section>
    </div>
  </Dialog>
</template>

<style scoped>
.order-details-dialog__header {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.order-details-dialog__header > span {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.order-details-dialog__header div {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.order-details-dialog__header strong,
.order-details-dialog__header small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-details-dialog__header strong {
  color: var(--app-text);
  font-size: 1.02rem;
  font-weight: 950;
}

.order-details-dialog__header small {
  color: var(--app-text-muted);
  font-weight: 750;
}

.order-details-dialog__content {
  display: grid;
  gap: 14px;
}

.order-details-dialog__status {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
}

.order-details-dialog__status div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.order-details-dialog__status span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-details-dialog__status p {
  margin: 0;
  color: var(--app-text-soft);
  font-weight: 700;
  line-height: 1.55;
  white-space: pre-wrap;
}

.order-details-dialog__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.order-details-dialog__group {
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.order-details-dialog__group header {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--app-primary);
}

.order-details-dialog__group header strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-details-dialog__group dl {
  display: grid;
  gap: 9px;
  margin: 0;
}

.order-details-dialog__group dl div {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr);
  gap: 12px;
}

.order-details-dialog__group dt,
.order-details-dialog__group dd {
  min-width: 0;
  margin: 0;
}

.order-details-dialog__group dt {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 850;
}

.order-details-dialog__group dd {
  overflow: hidden;
  color: var(--app-text);
  font-weight: 850;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 720px) {
  .order-details-dialog__grid {
    grid-template-columns: 1fr;
  }

  .order-details-dialog__group dl div {
    grid-template-columns: 1fr;
    gap: 3px;
  }
}
</style>
