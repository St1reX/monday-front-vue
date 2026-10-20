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
    fit?: 'cover' | 'contain' | 'fill'
    fallbackText?: string | null
  }>(),
  {
    imagePath: null,
    thumbnailPath: null,
    source: null,
    variant: 'thumbnail',
    fallbackText: null,
  },
)

const failed = ref(false)
const emit = defineEmits<{
  error: [sourcePath: string | null]
}>()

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
  emit('error', sourcePath.value)
}
</script>

<template>
  <img
    v-if="imageUrl"
    v-bind="$attrs"
    :src="imageUrl"
    :alt="alt"
    :style="fit ? { objectFit: fit } : undefined"
    @error="handleError"
  />
  <span
    v-else
    v-bind="$attrs"
    class="app-image__placeholder"
    :class="{ 'app-image__placeholder--text': fallbackText?.trim() }"
    role="img"
    :aria-label="alt"
  >
    <slot name="fallback">
      <span v-if="fallbackText?.trim()" aria-hidden="true">{{ fallbackText.trim() }}</span>
      <ImageOff v-else :size="18" aria-hidden="true" />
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

.app-image__placeholder--text {
  background: var(--app-image-fallback-background, var(--app-primary));
  color: var(--app-image-fallback-color, var(--color-white));
  font-size: 0.72rem;
  font-weight: 900;
}
</style>
