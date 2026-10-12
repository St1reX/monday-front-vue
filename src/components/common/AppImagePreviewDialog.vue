<script setup lang="ts">
import Dialog from 'primevue/dialog'

import AppImage from './AppImage.vue'

defineProps<{
  imageUrl?: string
  title: string
}>()

const visible = defineModel<boolean>('visible', { required: true })
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    :header="title"
    :style="{ width: 'min(860px, calc(100vw - 24px))' }"
    :content-style="{
      display: 'grid',
      placeItems: 'center',
      height: 'min(68vh, 620px)',
      overflow: 'hidden',
    }"
  >
    <div class="app-image-preview-dialog__content">
      <AppImage
        v-if="imageUrl"
        :source="imageUrl"
        :alt="title"
        variant="full"
        fit="contain"
      />
    </div>
  </Dialog>
</template>

<style scoped>
.app-image-preview-dialog__content {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.app-image-preview-dialog__content :deep(img) {
  display: block;
  width: auto !important;
  height: auto !important;
  max-width: 100% !important;
  max-height: 100% !important;
  border-radius: 8px;
}

.app-image-preview-dialog__content :deep(.app-image__placeholder) {
  width: 100%;
  height: 100%;
  border-radius: 8px;
}
</style>
