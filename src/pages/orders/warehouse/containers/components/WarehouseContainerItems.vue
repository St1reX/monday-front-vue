<script setup lang="ts">
import { Plus, Search, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'

import type { WarehouseContainerItem, WarehousePackage, WarehousePallet } from '@/types/warehouse/responses/warehouse.response.types'
import { warehouseItemStatusCodes, warehouseOrderStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import { palletItemSourceTypes } from '@/constants/pallets/pallets.const'

const search = defineModel<string>('search', { required: true })
const props = defineProps<{
  canManage: boolean
  isPackages: boolean
  isSaving: boolean
  orderStatusCode: string | undefined
  selected: WarehousePallet | WarehousePackage
}>()
const emit = defineEmits<{ move: [item: WarehouseContainerItem, add: boolean] }>()

function itemLabel(item: WarehouseContainerItem): string {
  return item.product?.skuCode ?? item.skuCode ?? `Pozycja #${item.id}`
}

function isLocked(item: WarehouseContainerItem): boolean {
  return !props.isPackages && props.orderStatusCode === warehouseOrderStatusCodes.inProductionShortages && item.sourceType === palletItemSourceTypes.warehouse && item.status?.code === warehouseItemStatusCodes.collected
}

function filterItems(items: WarehouseContainerItem[]): WarehouseContainerItem[] {
  const query = search.value.trim().toLowerCase()
  if (!query) return items

  return items.filter((item) =>
    [item.product?.skuCode, item.skuCode, item.product?.model, item.model]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(query)),
  )
}
</script>

<template>
  <div class="warehouse-container-items">
    <div class="warehouse-container-items__filterbar">
      <label><Search :size="18" /><InputText v-model="search" placeholder="Filtruj SKU lub model" /></label>
      <span>{{ selected.items.length }} przypisanych pozycji</span>
    </div>
    <div class="warehouse-container-items__sections">
      <section>
        <header>
          <div>
            <h3>Produkty w {{ isPackages ? 'paczce' : 'palecie' }}</h3>
            <p>Pozycje przypisane do wybranego kontenera.</p>
          </div>
          <span>{{ filterItems(selected.items).length }}</span>
        </header>
        <div v-if="filterItems(selected.items).length" class="warehouse-container-items__table-wrap">
          <table>
            <thead><tr><th>Produkt</th><th>Ilość</th><th>Waga</th><th>Akcje</th></tr></thead>
            <tbody>
              <tr v-for="item in filterItems(selected.items)" :key="`${item.sourceType}:${item.id}`">
                <td>
                  <strong>{{ itemLabel(item) }}</strong><small>{{ item.product?.model ?? item.model ?? '-' }}</small>
                  <small v-if="item.sourceType === palletItemSourceTypes.order">Pozycja produkcyjna</small>
                  <small v-if="isLocked(item)" class="warehouse-container-items__locked">Nie można zdjąć — zebrana w magazynie.</small>
                </td>
                <td>{{ item.quantity }}</td>
                <td>{{ (item.totalWeightKg ?? 0).toFixed(2) }} kg</td>
                <td><Button text rounded severity="danger" label="Usuń" :disabled="isSaving || !canManage || isLocked(item)" @click="emit('move', item, false)"><Trash2 :size="16" /></Button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else>Brak produktów pasujących do filtra.</p>
      </section>
      <section v-if="canManage">
        <header>
          <div>
            <h3>Produkty możliwe do dodania</h3>
            <p>Pozycje dostępne do przypisania do tego kontenera.</p>
          </div>
          <span>{{ filterItems(selected.availableItems).length }}</span>
        </header>
        <div v-if="filterItems(selected.availableItems).length" class="warehouse-container-items__table-wrap">
          <table>
            <thead><tr><th>Produkt</th><th>Ilość</th><th>Waga</th><th>Obecny kontener</th><th>Akcje</th></tr></thead>
            <tbody>
              <tr v-for="item in filterItems(selected.availableItems)" :key="`${item.sourceType}:${item.id}`">
                <td><strong>{{ itemLabel(item) }}</strong><small>{{ item.product?.model ?? item.model ?? '-' }}</small></td>
                <td>{{ item.quantity }}</td>
                <td>{{ (item.totalWeightKg ?? 0).toFixed(2) }} kg</td>
                <td>-</td>
                <td><Button text rounded severity="success" label="Dodaj" :disabled="isSaving || !canManage" @click="emit('move', item, true)"><Plus :size="16" /></Button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else>Brak produktów możliwych do dodania.</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.warehouse-container-items__filterbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0 1.1rem 1rem;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  padding: 0.65rem;
  background: var(--app-bg);
}
.warehouse-container-items__filterbar label {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 0 10px;
  background: var(--app-surface);
  color: var(--app-text-muted);
}
.warehouse-container-items__filterbar :deep(.p-inputtext) {
  width: 100%;
  border: 0;
  box-shadow: none;
  background: transparent;
}
.warehouse-container-items__filterbar > span {
  flex: 0 0 auto;
  color: var(--app-text-muted);
  font-size: 0.74rem;
  font-weight: 800;
  white-space: nowrap;
}
.warehouse-container-items__sections {
  display: grid;
  gap: 1rem;
  padding: 0 1.1rem 1.1rem;
}
.warehouse-container-items__sections > section {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
}
.warehouse-container-items__sections header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0.85rem;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-bg);
}
.warehouse-container-items__sections h3,
.warehouse-container-items__sections header p {
  margin: 0;
}
.warehouse-container-items__sections h3 {
  color: var(--app-text);
  font-size: 0.9rem;
}
.warehouse-container-items__sections header p,
.warehouse-container-items__sections > section > p {
  margin-top: 0.2rem;
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 650;
}
.warehouse-container-items__sections header > span {
  display: grid;
  min-width: 28px;
  height: 28px;
  place-items: center;
  border-radius: var(--app-radius-pill);
  padding-inline: 0.35rem;
  background: var(--app-primary-bg);
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 850;
}
.warehouse-container-items__table-wrap { overflow: auto; }
.warehouse-container-items__table-wrap table { width: 100%; min-width: 680px; border-collapse: collapse; }
.warehouse-container-items__table-wrap th,
.warehouse-container-items__table-wrap td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--app-border);
  text-align: left;
  vertical-align: middle;
}
.warehouse-container-items__table-wrap th {
  background: var(--app-bg);
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
}
.warehouse-container-items__table-wrap tr:last-child td { border-bottom: 0; }
.warehouse-container-items__table-wrap strong,
.warehouse-container-items__table-wrap small { display: block; }
.warehouse-container-items__table-wrap small { color: var(--app-text-muted); font-size: 0.75rem; }
.warehouse-container-items__locked {
  display: inline-flex;
  margin-top: 0.3rem;
  border-radius: var(--app-radius-pill);
  padding: 0.16rem 0.42rem;
  background: var(--app-border);
  color: var(--app-text-soft) !important;
  font-size: 0.66rem !important;
  font-weight: 800;
}
.warehouse-container-items__sections > section > p { padding: 0.8rem; }
@media (max-width: 600px) {
  .warehouse-container-items__filterbar { align-items: stretch; flex-direction: column; }
  .warehouse-container-items__filterbar > span { white-space: normal; }
}
</style>
