<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Boxes, CheckCircle2, Pencil, Printer, Share2, Trash2, UserRound } from '@lucide/vue'
import Button from 'primevue/button'
import Tag from 'primevue/tag'

import {
  getPalletConstructionWeight,
  palletStatusCodes,
} from '@/constants/pallets/pallets.const'
import type { Pallet } from '@/types/orders/responses/orders.response.types'
import { formatDateTime } from '@/utils/date/formatDate'
import { getStatusStyle } from '@/utils/styles/statusUtils'

const props = defineProps<{
  canManagePallets: boolean
  canWritePallets: boolean
  departmentId: number
  isOrderLocked: boolean
  pallets: Pallet[]
}>()

const emit = defineEmits<{
  delete: [pallet: Pallet]
  edit: [pallet: Pallet]
  documents: [pallet: Pallet]
  ready: [pallet: Pallet]
}>()

const selectedPalletId = ref<number | null>(null)

const selectedPallet = computed(() =>
  props.pallets.find((pallet) => pallet.id === selectedPalletId.value) ?? null,
)

watch(
  () => props.pallets,
  (pallets) => {
    if (!pallets.some((pallet) => pallet.id === selectedPalletId.value)) {
      selectedPalletId.value = pallets[0]?.id ?? null
    }
  },
  { immediate: true },
)

function getReadyButtonTitle(pallet: Pallet): string {
  if (pallet.status.code !== palletStatusCodes.inProgress) return 'Paleta jest już zatwierdzona'

  return 'Zatwierdź paletę do odbioru'
}

function isPalletOwner(pallet: Pallet): boolean {
  return pallet.ownerDepartmentId === props.departmentId
}
</script>

<template>
  <section class="order-pallets-workspace" data-tour="order-pallets-table">
    <div v-if="pallets.length === 0" class="order-pallets-workspace__empty">
      <Boxes :size="42" />
      <strong>Brak palet</strong>
      <span>Dodaj pierwszą paletę dla tego zamówienia, żeby rozpocząć pakowanie.</span>
    </div>

    <div v-else class="order-pallets-workspace__layout">
      <aside class="order-pallets-workspace__panel order-pallets-workspace__list-panel">
        <header>
          <div>
            <h2>Palety</h2>
            <p>Wybierz paletę, aby zobaczyć jej szczegóły.</p>
          </div>
          <span>{{ pallets.length }}</span>
        </header>

        <div class="order-pallets-workspace__list">
          <button
            v-for="pallet in pallets"
            :key="pallet.id"
            type="button"
            :class="{ 'is-active': selectedPalletId === pallet.id }"
            @click="selectedPalletId = pallet.id"
          >
            <span class="order-pallets-workspace__pallet-icon"><Boxes :size="18" /></span>
            <span class="order-pallets-workspace__pallet-info">
              <strong>{{ pallet.name }}</strong>
              <small>{{ pallet.summary.quantity }} szt. · {{ pallet.summary.totalWeightKg.toFixed(2) }} kg</small>
              <small v-if="!isPalletOwner(pallet)" class="order-pallets-workspace__shared-badge">
                <Share2 :size="12" /> Współdzielona
              </small>
            </span>
            <Tag :value="pallet.status.label" :style="getStatusStyle(pallet.status)" />
          </button>
        </div>
      </aside>

      <section v-if="selectedPallet" class="order-pallets-workspace__panel order-pallets-workspace__details">
        <header>
          <div>
            <span class="order-pallets-workspace__eyebrow">{{ selectedPallet.type || 'Paleta' }}</span>
            <h2>{{ selectedPallet.name }}</h2>
            <p>Zatwierdzona produkcyjnie: {{ formatDateTime(selectedPallet.finishedAt) }}</p>
            <span class="order-pallets-workspace__owner">
              <UserRound :size="14" />
              Właściciel: {{ selectedPallet.ownerUser?.username || 'Brak właściciela' }}
            </span>
          </div>
          <div class="order-pallets-workspace__actions">
            <Button
              type="button"
              severity="secondary"
              outlined
              label="Dokumenty"
              :data-tour="selectedPallet.id === props.pallets[0]?.id ? 'order-pallets-documents' : undefined"
              title="Drukuj dokumenty palety"
              @click="emit('documents', selectedPallet)"
            >
              <Printer :size="16" />
            </Button>
            <Button
              v-if="canWritePallets && !isOrderLocked && isPalletOwner(selectedPallet)"
              type="button"
              label="Edytuj paletę"
              :data-tour="selectedPallet.id === props.pallets[0]?.id ? 'order-pallets-workspace' : undefined"
              @click="emit('edit', selectedPallet)"
            >
              <Pencil :size="16" />
            </Button>
            <Button
              v-if="canWritePallets && !isOrderLocked && isPalletOwner(selectedPallet)"
              type="button"
              text
              rounded
              severity="success"
              :data-tour="selectedPallet.id === props.pallets[0]?.id ? 'order-pallets-ready' : undefined"
              :title="getReadyButtonTitle(selectedPallet)"
              aria-label="Zatwierdź paletę do odbioru"
              :disabled="selectedPallet.status.code !== palletStatusCodes.inProgress"
              @click="emit('ready', selectedPallet)"
            >
              <CheckCircle2 :size="16" />
            </Button>
            <Button
              v-if="canManagePallets && !isOrderLocked && isPalletOwner(selectedPallet)"
              type="button"
              text
              rounded
              severity="danger"
              title="Usuń"
              aria-label="Usuń"
              :disabled="selectedPallet.status.code !== palletStatusCodes.inProgress || selectedPallet.summary.itemCount > 0"
              @click="emit('delete', selectedPallet)"
            >
              <Trash2 :size="16" />
            </Button>
          </div>
        </header>

        <div class="order-pallets-workspace__stats">
          <article><strong>{{ selectedPallet.summary.itemCount }}</strong><span>Pozycje</span></article>
          <article><strong>{{ selectedPallet.summary.quantity }}</strong><span>Sztuki</span></article>
          <article><strong>{{ getPalletConstructionWeight(selectedPallet.type).toFixed(2) }} kg</strong><span>Waga konstrukcji</span></article>
          <article><strong>{{ selectedPallet.summary.productsWeightKg.toFixed(2) }} kg</strong><span>Waga produktów</span></article>
          <article><strong>{{ selectedPallet.summary.totalWeightKg.toFixed(2) }} kg</strong><span>Waga całkowita</span></article>
        </div>

        <section class="order-pallets-workspace__contents">
          <header><div><h3>Zawartość palety</h3><p>{{ selectedPallet.items.length }} pozycji przypisanych do palety.</p></div><Tag :value="selectedPallet.status.label" :style="getStatusStyle(selectedPallet.status)" /></header>
          <div :key="selectedPallet.id" class="order-pallets-workspace__items">
            <div v-for="item in selectedPallet.items" :key="item.id">
              <span><strong>{{ item.skuCode || '-' }}</strong><small>{{ item.model || '-' }}</small></span>
              <span>{{ item.quantity }} szt.</span>
              <span>{{ item.totalWeightKg.toFixed(2) }} kg</span>
            </div>
            <p v-if="selectedPallet.items.length === 0" class="order-pallets-workspace__empty-contents">
              Paleta nie ma jeszcze przypisanych pozycji.
            </p>
          </div>
        </section>
      </section>
    </div>
  </section>
</template>

<style scoped>
.order-pallets-workspace__layout {
  --pallet-list-max-height: 620px;
  display: grid;
  grid-template-columns: minmax(290px, 350px) minmax(0, 1fr);
  gap: 16px;
}

.order-pallets-workspace__list-panel,
.order-pallets-workspace__details,
.order-pallets-workspace__contents {
  display: flex;
  flex-direction: column;
}

.order-pallets-workspace__panel {
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px color-mix(in srgb, var(--color-primary-900) 7%, transparent);
}

.order-pallets-workspace__panel > header,
.order-pallets-workspace__contents > header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid var(--color-neutral-100);
}

.order-pallets-workspace h2,
.order-pallets-workspace h3,
.order-pallets-workspace p {
  margin: 0;
}

.order-pallets-workspace h2,
.order-pallets-workspace h3 {
  color: var(--app-text);
  font-weight: 950;
}

.order-pallets-workspace h2 { font-size: 1.05rem; }
.order-pallets-workspace h3 { font-size: 0.92rem; }

.order-pallets-workspace__panel > header p,
.order-pallets-workspace__contents > header p {
  margin-top: 4px;
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 700;
}

.order-pallets-workspace__list-panel > header > span {
  display: grid;
  min-width: 30px;
  height: 30px;
  place-items: center;
  border-radius: var(--app-radius-pill);
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-size: 0.8rem;
  font-weight: 900;
}

.order-pallets-workspace__list {
  flex: 1;
  display: grid;
  align-content: start;
  gap: 8px;
  max-height: var(--pallet-list-max-height);
  overflow-y: auto;
  padding: 10px;
  padding-inline-end: 24px;
  scrollbar-gutter: stable;
}

.order-pallets-workspace__list button {
  width: 100%;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 11px;
  border: 1px solid transparent;
  border-radius: var(--app-radius-md);
  background: transparent;
  color: var(--app-text);
  text-align: left;
  cursor: pointer;
}

.order-pallets-workspace__list button:hover,
.order-pallets-workspace__list button.is-active {
  border-color: color-mix(in srgb, var(--app-primary) 25%, transparent);
  background: var(--color-primary-50);
}

.order-pallets-workspace__pallet-icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-100);
  color: var(--app-text-muted);
}

.order-pallets-workspace__list button.is-active .order-pallets-workspace__pallet-icon {
  background: var(--app-primary);
  color: var(--color-white);
}

.order-pallets-workspace__pallet-info {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.order-pallets-workspace__pallet-info strong,
.order-pallets-workspace__pallet-info small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-pallets-workspace__pallet-info small {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 700;
}

.order-pallets-workspace__shared-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--app-primary);
}

.order-pallets-workspace__eyebrow {
  display: block;
  margin-bottom: 4px;
  color: var(--app-primary);
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.order-pallets-workspace__owner {
  width: fit-content;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 8px;
  padding: 4px 8px;
  border: 1px solid color-mix(in srgb, var(--app-primary) 18%, transparent);
  border-radius: var(--app-radius-pill);
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-size: 0.72rem;
  font-weight: 850;
}

.order-pallets-workspace__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 6px;
}

.order-pallets-workspace__stats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 1px;
  border-bottom: 1px solid var(--color-neutral-100);
  background: var(--color-neutral-100);
}

.order-pallets-workspace__stats article {
  display: grid;
  gap: 4px;
  padding: 15px;
  background: var(--color-white);
}

.order-pallets-workspace__stats strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
}

.order-pallets-workspace__stats span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 850;
  text-transform: uppercase;
}

.order-pallets-workspace__contents {
  flex: 1;
  padding: 16px;
}
.order-pallets-workspace__contents > header { padding: 0 0 12px; }

.order-pallets-workspace__items {
  flex: 1;
  display: grid;
  grid-auto-rows: max-content;
  min-height: 220px;
  max-height: var(--pallet-list-max-height);
  contain: size;
  overflow: auto;
  padding-inline-end: 16px;
  scrollbar-gutter: stable;
}

.order-pallets-workspace__items:has(> .order-pallets-workspace__empty-contents) {
  grid-auto-rows: 1fr;
}

.order-pallets-workspace__items > div {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 16px;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-neutral-100);
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 750;
}

.order-pallets-workspace__items > div > span:first-child {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.order-pallets-workspace__items strong {
  overflow: hidden;
  color: var(--app-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-pallets-workspace__items small { color: var(--app-text-muted); }

.order-pallets-workspace__empty,
.order-pallets-workspace__empty-contents {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}

.order-pallets-workspace__empty { min-height: 320px; }
.order-pallets-workspace__empty-contents { text-align: center; }

.order-pallets-workspace__empty strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
}

.order-pallets-workspace__empty span {
  max-width: 360px;
  line-height: 1.45;
}

@media (max-width: 980px) {
  .order-pallets-workspace__layout {
    --pallet-list-max-height: 300px;
    grid-template-columns: 1fr;
  }
  .order-pallets-workspace__items { flex-basis: var(--pallet-list-max-height); }
}

@media (max-width: 640px) {
  .order-pallets-workspace__panel > header { padding: 13px; }
  .order-pallets-workspace__stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .order-pallets-workspace__stats article { padding: 12px; }
  .order-pallets-workspace__actions { width: 100%; justify-content: flex-start; }
  .order-pallets-workspace__items > div { grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
  .order-pallets-workspace__items > div > span:last-child { grid-column: 2; }
  .order-pallets-workspace__list button { grid-template-columns: auto minmax(0, 1fr); }
  .order-pallets-workspace__list button :deep(.p-tag) { grid-column: 2; width: fit-content; }
  .order-pallets-workspace__contents { padding: 13px; }
}
</style>
