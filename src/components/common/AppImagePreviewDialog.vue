<script setup lang="ts">
import { computed, ref } from 'vue'
import Dialog from 'primevue/dialog'

import AppImage from './AppImage.vue'

defineProps<{
  imageUrl?: string
  title: string
}>()

const visible = defineModel<boolean>('visible', { required: true })
const isMaximized = ref(false)
const contentStyle = computed(() => ({
  display: 'grid',
  placeItems: 'center',
  height: isMaximized.value ? 'calc(100vh - 96px)' : 'min(68vh, 620px)',
  overflow: 'hidden',
}))
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    maximizable
    :draggable="false"
    :header="title"
    :style="{ width: 'min(860px, calc(100vw - 24px))' }"
    :content-style="contentStyle"
    @hide="isMaximized = false"
    @maximize="isMaximized = true"
    @unmaximize="isMaximized = false"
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
  min-width: 0;
  min-height: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.app-image-preview-dialog__content :deep(img) {
  display: block;
  min-width: 0;
  min-height: 0;
  width: auto !important;
  height: auto !important;
  max-width: 100% !important;
  max-height: 100% !important;
  border-radius: var(--app-radius-md);
}

.app-image-preview-dialog__content :deep(.app-image__placeholder) {
  width: 100%;
  height: 100%;
  border-radius: var(--app-radius-md);
}
</style>
