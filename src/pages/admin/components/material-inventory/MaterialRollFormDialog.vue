<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'

import type { MaterialRollCreatePayload } from '@/types/material-inventory/requests/materialInventory.request.types'
import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'
import type { Laser } from '@/types/lasers/responses/lasers.response.types'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{
  roll: MaterialRoll | null
  lasers: Laser[]
  saving: boolean
}>()
const emit = defineEmits<{
  save: [payload: MaterialRollCreatePayload]
}>()

const form = reactive<MaterialRollCreatePayload>({
  number: '',
  receivedDate: new Date().toISOString().slice(0, 10),
  weight: 0,
  width: 0,
  thickness: 0,
  grade: null,
  hardness: 0,
  laserId: 0,
})

const title = computed(() => (props.roll ? 'Edytuj wałek' : 'Dodaj wałek'))
const laserOptions = computed(() => props.lasers.filter((laser) => laser.active))

watch(
  () => [visible.value, props.roll, laserOptions.value.length] as const,
  ([isVisible, roll]) => {
    if (!isVisible) return

    form.number = roll?.number ?? ''
    form.receivedDate = (roll?.receivedDate ?? new Date().toISOString()).slice(0, 10)
    form.weight = roll?.weight ?? 0
    form.width = roll?.width ?? 0
    form.thickness = roll?.thickness ?? 0
    form.grade = roll?.grade ?? null
    form.hardness = roll?.hardness ?? 0
    form.laserId = roll?.laserId ?? laserOptions.value[0]?.id ?? 0
  },
  { immediate: true },
)

function submit(): void {
  emit('save', {
    ...form,
    number: form.number.trim(),
    grade: form.grade?.trim() || null,
  })
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    :style="{ width: 'min(660px, calc(100vw - 24px))' }"
  >
    <template #header><strong>{{ title }}</strong></template>

    <form class="roll-form" @submit.prevent="submit">
      <div class="roll-form__grid">
        <label>
          <span>Numer wałka</span>
          <InputText v-model="form.number" required autocomplete="off" placeholder="np. 2026/001" />
        </label>
        <label>
          <span>Data przyjęcia</span>
          <InputText v-model="form.receivedDate" type="date" required />
        </label>
        <label>
          <span>Waga (t)</span>
          <InputNumber v-model="form.weight" :min="0.01" :min-fraction-digits="0" :max-fraction-digits="2" suffix=" t" />
        </label>
        <label>
          <span>Szerokość (mm)</span>
          <InputNumber v-model="form.width" :min="0.01" :min-fraction-digits="0" :max-fraction-digits="2" suffix=" mm" />
        </label>
        <label>
          <span>Grubość (mm)</span>
          <InputNumber v-model="form.thickness" :min="0.01" :min-fraction-digits="1" :max-fraction-digits="2" suffix=" mm" />
        </label>
        <label>
          <span>Twardość</span>
          <InputNumber v-model="form.hardness" :min="0.01" :max-fraction-digits="2" />
        </label>
        <label>
          <span>Gatunek</span>
          <InputText v-model="form.grade" autocomplete="off" placeholder="np. DX51D" />
        </label>
        <label>
          <span>Laser</span>
          <Select
            v-model="form.laserId"
            :options="laserOptions"
            option-label="name"
            option-value="id"
            placeholder="Wybierz laser"
            required
          />
        </label>
      </div>

      <footer class="roll-form__actions">
        <Button type="button" label="Anuluj" severity="secondary" outlined @click="visible = false" />
        <Button type="submit" label="Zapisz" :loading="saving" />
      </footer>
    </form>
  </Dialog>
</template>

<style scoped>
.roll-form { display: grid; gap: 24px; }
.roll-form__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.roll-form label { display: grid; gap: 7px; color: #46566d; font-size: .78rem; font-weight: 750; }
.roll-form :deep(.p-inputnumber), .roll-form :deep(.p-select) { width: 100%; }
.roll-form__actions { display: flex; justify-content: flex-end; gap: 10px; }
@media (max-width: 560px) { .roll-form__grid { grid-template-columns: 1fr; } }
</style>
