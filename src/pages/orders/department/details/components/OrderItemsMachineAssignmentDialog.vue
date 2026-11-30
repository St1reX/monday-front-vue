<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Select from 'primevue/select'

import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import type { Machine } from '@/types/machines/responses/machines.response.types'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{
  orderId: number
  machines: Machine[]
  unassignedCount: number
  saving: boolean
}>()
const emit = defineEmits<{ assign: [machineId: number] }>()
const confirm = useAppConfirm()
const selectedMachineId = ref<number | null>(null)
const activeMachines = computed(() => props.machines.filter((machine) => machine.active))
const selectedMachine = computed(() => activeMachines.value.find((machine) => machine.id === selectedMachineId.value))

watch(visible, (isVisible) => {
  if (isVisible) selectedMachineId.value = null
})

function submit(): void {
  const machine = selectedMachine.value
  const orderId = props.orderId
  if (!machine || props.saving || props.unassignedCount === 0) return

  confirm.require({
    header: 'Potwierdź seryjne przypisanie',
    message: `Przypisać maszynę „${machine.name}” do wszystkich pozycji zamówienia #${orderId} bez przypisanej maszyny? Obecnie takich pozycji jest ${props.unassignedCount}. Istniejące przypisania pozostaną bez zmian.`,
    acceptLabel: 'Przypisz',
    rejectLabel: 'Anuluj',
    accept: () => {
      if (visible.value && props.orderId === orderId && !props.saving) emit('assign', machine.id)
    },
  })
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    header="Seryjne przypisanie lasera / gilotyny"
    :closable="!saving"
    :close-on-escape="!saving"
    :style="{ width: 'min(540px, calc(100vw - 32px))' }"
  >
    <form class="machine-assignment" @submit.prevent="submit">
      <p>
        Przypisanie obejmie wszystkie pozycje tego zamówienia bez maszyny ({{ unassignedCount }}),
        niezależnie od filtrów tabeli.
      </p>
      <label>
        <span>Laser / gilotyna</span>
        <Select
          v-model="selectedMachineId"
          :options="activeMachines"
          option-label="name"
          option-value="id"
          placeholder="Wybierz maszynę"
          :disabled="saving"
          fluid
        />
      </label>
      <small v-if="activeMachines.length === 0">Brak aktywnych laserów i gilotyn do przypisania.</small>
      <footer>
        <Button type="button" label="Anuluj" severity="secondary" outlined :disabled="saving" @click="visible = false" />
        <Button type="submit" label="Przypisz" :disabled="!selectedMachine || unassignedCount === 0 || saving" :loading="saving" />
      </footer>
    </form>
  </Dialog>
</template>

<style scoped>
.machine-assignment { display: grid; gap: 18px; }
.machine-assignment p { margin: 0; color: var(--app-text-muted); }
.machine-assignment label { display: grid; gap: 8px; color: var(--app-text-heading); }
.machine-assignment small { color: var(--app-text-muted); }
.machine-assignment footer { display: flex; justify-content: flex-end; gap: 10px; }
</style>
