<script setup lang="ts">
import { Ruler } from '@lucide/vue'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import type { ProductAssignee } from '@/types/products/responses/products.response.types'
import type { ProductCreateForm } from './useProductCreateStepper'
defineProps<{
  form: ProductCreateForm
  currentStock: number | null
  assignees: ProductAssignee[]
}>()
const emit = defineEmits<{ back: []; next: [] }>()
</script>
<template>
  <div class="step-panel">
    <div class="step-heading">
      <Ruler :size="18" />
      <div>
        <h3>Wymiary i magazyn</h3>
        <p>Dane potrzebne do pakowania, stanów i szybkiej identyfikacji.</p>
      </div>
    </div>
    <div class="product-form-grid product-form-grid--four">
      <label
        ><span>Wymiar ręczny</span
        ><InputText v-model="form.manualDimensions" placeholder="np. 120 x 40" /></label
      ><label
        ><span>Waga kg</span
        ><InputNumber
          v-model="form.weightKg"
          :min-fraction-digits="0"
          :max-fraction-digits="3" /></label
      ><label
        ><span>Wysokość cm</span
        ><InputNumber
          v-model="form.heightCm"
          :min-fraction-digits="0"
          :max-fraction-digits="2" /></label
      ><label
        ><span>Długość cm</span
        ><InputNumber
          v-model="form.lengthCm"
          :min-fraction-digits="0"
          :max-fraction-digits="2" /></label
      ><label
        ><span>Szerokość cm</span
        ><InputNumber
          v-model="form.widthCm"
          :min-fraction-digits="0"
          :max-fraction-digits="2" /></label
      ><label
        ><span>MOQ</span><InputNumber v-model="form.moq" :min="0" :use-grouping="false" /></label
      ><label
        ><span>Stan obecny</span
        ><InputNumber
          :model-value="currentStock"
          :use-grouping="false"
          placeholder="—"
          disabled /></label
      ><label
        ><span>Min. stan</span
        ><InputNumber v-model="form.minStock" :min="0" :use-grouping="false" /></label
      ><label
        ><span>Max. stan</span
        ><InputNumber v-model="form.maxStock" :min="0" :use-grouping="false" /></label
      ><label
        ><span>Pozycja magazynowa</span
        ><InputText v-model="form.warehousePosition" placeholder="np. A-12" /></label
      ><label
        ><span>Opiekun</span
        ><Select
          v-model="form.assignedToId"
          :options="[
            { label: 'Bez opiekuna', value: null },
            ...assignees.map((assignee) => ({ label: assignee.username, value: assignee.id })),
          ]"
          option-label="label"
          option-value="value"
      /></label>
    </div>
    <div class="step-actions">
      <Button
        type="button"
        label="Wstecz"
        severity="secondary"
        outlined
        @click="emit('back')"
      /><Button type="button" label="Dalej" @click="emit('next')" />
    </div>
  </div>
</template>
