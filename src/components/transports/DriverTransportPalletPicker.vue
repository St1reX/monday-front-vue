<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronRight, Package, Layers } from '@lucide/vue'
import Checkbox from 'primevue/checkbox'
import InputText from 'primevue/inputtext'
import { formatDate } from '@/utils/date/formatDate'
import { formatWeight } from '@/utils/formatting/numberUtils'
import type {
  DriverCargoOrder,
  DriverTransportCargo,
} from '@/types/drivers/responses/driverTransportCargo.response.types'

const props = defineProps<{ orders: DriverCargoOrder[]; disabled?: boolean; loading?: boolean }>()
const palletIds = defineModel<number[]>('palletIds', { required: true })
const search = ref('')
const selectedIds = computed(() => new Set(palletIds.value))

type DepartmentGroup = { id: number; name: string; pallets: Map<number, DriverTransportCargo> }
type OrderGroup = {
  key: string
  name: string
  label: string
  departments: Map<number, DepartmentGroup>
}

const groups = computed(() => {
  const grouped = new Map<string, OrderGroup>()
  for (const order of props.orders) {
    const parent = order.warehouseOrder
    const key = parent ? `warehouse:${parent.id}` : `order:${order.id}`
    let group = grouped.get(key)
    if (!group) {
      const company = parent?.company ?? order.company ?? 'Bez kontrahenta'
      const name = parent?.orderNumber ?? order.name ?? 'Zamówienie bez nazwy'
      const date = parent?.dateTo ?? order.dateTo
      group = {
        key,
        name: `${company} – ${name}`,
        label: `${company} – ${name} (${date ? formatDate(date) : 'bez terminu'})`,
        departments: new Map(),
      }
      grouped.set(key, group)
    }
    let department = group.departments.get(order.department.id)
    if (!department) {
      department = { ...order.department, pallets: new Map() }
      group.departments.set(department.id, department)
    }
    for (const pallet of order.pallets) department.pallets.set(pallet.id, pallet)
  }
  const query = search.value.trim().toLocaleLowerCase('pl')
  return [...grouped.values()]
    .filter((group) => group.name.toLocaleLowerCase('pl').includes(query))
    .map((group) => {
      const departments = [...group.departments.values()].map((department) => ({
        id: department.id,
        name: department.name,
        pallets: [...department.pallets.values()],
      }))
      const count = new Set(
        departments.flatMap((department) => department.pallets.map((pallet) => pallet.id)),
      ).size
      return { key: group.key, label: group.label, departments, count }
    })
})

function selectPallet(id: number, checked: boolean): void {
  const selected = new Set(palletIds.value)
  if (checked) selected.add(id)
  else selected.delete(id)
  palletIds.value = [...selected]
}
</script>

<template>
  <section class="pallet-picker" aria-label="Wybór palet i skrzyń" :aria-busy="loading">
    <div class="pallet-picker__search">
      <InputText
        v-model="search"
        placeholder="Szukaj po nazwie zamówienia"
        aria-label="Szukaj po nazwie zamówienia"
        :disabled="disabled"
        fluid
      />
    </div>
    <p v-if="loading" class="pallet-picker__empty" role="status">Odświeżanie dostępnych palet…</p>
    <p v-else-if="!groups.length" class="pallet-picker__empty">
      Brak dostępnych palet i skrzyń{{ search.trim() ? ' dla podanej frazy' : '' }}.
    </p>
    <div class="pallet-picker__list">
      <details
        v-for="group in groups"
        :key="group.key"
        class="pallet-picker__order"
        :open="search.trim() ? true : undefined"
      >
        <summary>
          <ChevronRight :size="16" class="pallet-picker__chevron" /><Package :size="17" /><strong>{{
            group.label
          }}</strong
          ><small>{{ group.count }} szt.</small>
        </summary>
        <div class="pallet-picker__departments">
          <details
            v-for="department in group.departments"
            :key="department.id"
            class="pallet-picker__department"
            open
          >
            <summary>
              <ChevronRight :size="15" class="pallet-picker__chevron" /><Layers
                :size="16"
              /><strong>{{ department.name }}</strong
              ><small>{{ department.pallets.length }} szt.</small>
            </summary>
            <ul>
              <li v-for="pallet in department.pallets" :key="pallet.id">
                <label>
                  <Checkbox
                    :model-value="selectedIds.has(pallet.id)"
                    binary
                    :disabled="disabled || loading"
                    @update:model-value="selectPallet(pallet.id, $event)"
                  />
                  <span
                    ><strong>{{ pallet.name ?? 'Paleta / skrzynia bez nazwy' }}</strong
                    ><small v-if="pallet.weightKg !== null">{{
                      formatWeight(pallet.weightKg, { unit: 'kg' })
                    }}</small></span
                  >
                </label>
              </li>
            </ul>
          </details>
        </div>
      </details>
    </div>
  </section>
</template>

<style scoped>
.pallet-picker {
  display: grid;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.pallet-picker__search {
  padding: 12px;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-surface-tinted);
}
.pallet-picker__list {
  display: grid;
  max-height: 400px;
  overflow: auto;
}
.pallet-picker__empty {
  margin: 0;
  padding: 12px;
  color: var(--app-text-muted);
  font-size: 0.76rem;
  line-height: 1.5;
}
.pallet-picker__order + .pallet-picker__order {
  border-top: 1px solid var(--app-border);
}
.pallet-picker summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  cursor: pointer;
  list-style: none;
  color: var(--app-text-heading);
  font-size: 0.82rem;
}
.pallet-picker summary::-webkit-details-marker {
  display: none;
}
.pallet-picker summary strong {
  min-width: 0;
  flex: 1;
  overflow-wrap: anywhere;
}
.pallet-picker summary small {
  flex-shrink: 0;
  color: var(--app-text-muted);
  font-size: 0.72rem;
}
.pallet-picker summary svg {
  flex-shrink: 0;
  color: var(--app-text-muted);
}
details[open] > summary > .pallet-picker__chevron {
  transform: rotate(90deg);
}
.pallet-picker__departments {
  padding: 0 12px 10px 24px;
}
.pallet-picker__department {
  border-top: 1px solid var(--app-border);
}
.pallet-picker__department summary {
  padding: 10px 0;
}
.pallet-picker ul {
  list-style: none;
  margin: 0;
  padding: 0 0 4px 22px;
}
.pallet-picker li + li {
  border-top: 1px solid var(--app-border);
}
.pallet-picker li label {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  cursor: pointer;
}
.pallet-picker li strong {
  display: block;
  color: var(--app-text);
  font-size: 0.82rem;
  font-weight: 600;
}
.pallet-picker li small {
  display: block;
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.72rem;
}
@media (max-width: 520px) {
  .pallet-picker__departments {
    padding-left: 14px;
  }
  .pallet-picker ul {
    padding-left: 14px;
  }
}
</style>
