<script setup lang="ts">
import { Box } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'
import type { ProductAssignee } from '@/types/products/responses/products.response.types'
import type { ProductCreateForm } from './useProductCreateStepper'

defineProps<{
  form: ProductCreateForm
  departments: DepartmentResponse[]
  assignees: ProductAssignee[]
  canContinue: boolean
}>()
const emit = defineEmits<{ next: []; close: [] }>()
</script>
<template>
  <div class="step-panel">
    <div class="step-heading">
      <Box :size="18" />
      <div>
        <h3>Podstawowe dane</h3>
        <p>SKU, nazwa modelu i dział produktu.</p>
      </div>
    </div>
    <div class="product-form-grid">
      <label
        ><span>Dział</span
        ><Select
          v-model="form.departmentId"
          :options="
            departments.map((department) => ({
              label: department.shortcut
                ? `${department.name} (${department.shortcut})`
                : department.name,
              value: department.id,
            }))
          "
          option-label="label"
          option-value="value"
          placeholder="Wybierz dział" /></label
      ><label><span>SKU</span><InputText v-model="form.skuCode" placeholder="np. PRG-001" /></label
      ><label class="product-form-grid__wide"
        ><span>Model</span><InputText v-model="form.model" placeholder="Nazwa produktu" /></label
      ><label class="product-form-grid__wide"
        ><span>Opis wykonania</span><Textarea v-model="form.manufacturing" rows="4" auto-resize
      /></label>
    </div>
    <div class="step-actions">
      <Button
        type="button"
        label="Anuluj"
        severity="secondary"
        outlined
        @click="emit('close')"
      /><Button type="button" label="Dalej" :disabled="!canContinue" @click="emit('next')" />
    </div>
  </div>
</template>
