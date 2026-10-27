<script setup lang="ts">
import { Image, UserRound } from '@lucide/vue'
import Button from 'primevue/button'
import AppImage from '@/components/common/AppImage.vue'
import type { ProductCreateForm } from './useProductCreateStepper'
defineProps<{
  form: ProductCreateForm
  fileCount: number
  imageUrl: string | null
  imageTitle: string
  submitLabel: string
  saving: boolean
  canSave: boolean
}>()
const emit = defineEmits<{ back: []; save: [] }>()
</script>
<template>
  <div class="step-panel">
    <div class="step-heading">
      <UserRound :size="18" />
      <div>
        <h3>Gotowe do zapisu</h3>
        <p>Sprawdź najważniejsze dane przed dodaniem produktu.</p>
      </div>
    </div>
    <dl class="summary-list">
      <div>
        <dt>Produkt</dt>
        <dd>{{ form.model || '-' }}</dd>
      </div>
      <div>
        <dt>SKU</dt>
        <dd>{{ form.skuCode || '-' }}</dd>
      </div>
      <div>
        <dt>Załączniki</dt>
        <dd>{{ fileCount }}</dd>
      </div>
    </dl>
    <figure class="summary-image">
      <figcaption>Zdjęcie produktu</figcaption>
      <div class="summary-image__preview">
        <AppImage
          class="summary-image__preview-image"
          :source="imageUrl"
          :alt="imageTitle"
          fit="contain"
          ><template #fallback><Image :size="42" /></template
        ></AppImage>
      </div>
    </figure>
    <div class="step-actions">
      <Button
        type="button"
        label="Wstecz"
        severity="secondary"
        outlined
        @click="emit('back')"
      /><Button
        type="button"
        :label="submitLabel"
        :loading="saving"
        :disabled="!canSave"
        @click="emit('save')"
      />
    </div>
  </div>
</template>
