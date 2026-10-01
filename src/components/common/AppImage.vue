<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ImageOff } from '@lucide/vue'

import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    alt: string
    imagePath?: string | null
    thumbnailPath?: string | null
    source?: string | null
    variant?: 'thumbnail' | 'full'
  }>(),
  {
    imagePath: null,
    thumbnailPath: null,
    source: null,
    variant: 'thumbnail',
  },
)

const failed = ref(false)

const sourcePath = computed(() => {
  if (props.source) return props.source

  return props.variant === 'full'
    ? props.imagePath || props.thumbnailPath
    : props.thumbnailPath || props.imagePath
})

const imageUrl = computed(() => (failed.value ? undefined : resolveBackendAssetUrl(sourcePath.value)))

watch(sourcePath, () => {
  failed.value = false
})

function handleError(): void {
  failed.value = true
}
</script>

<template>
  <img v-if="imageUrl" v-bind="$attrs" :src="imageUrl" :alt="alt" @error="handleError" />
  <span v-else v-bind="$attrs" class="app-image__placeholder" role="img" :aria-label="alt">
    <slot name="fallback">
      <ImageOff :size="18" aria-hidden="true" />
    </slot>
  </span>
</template>

<style scoped>
.app-image__placeholder {
  display: grid;
  place-items: center;
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
}
</style>
