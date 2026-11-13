<script setup lang="ts">
import { computed } from 'vue'

import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import { uiAnimationDurations } from '@/constants/ui.constants'

const props = withDefaults(
  defineProps<{
    value: number
    color?: string
    backgroundColor?: string
    height?: string
    duration?: number
    ariaLabel?: string
    rounded?: boolean
  }>(),
  {
    color: 'var(--app-primary)',
    backgroundColor: '#e9edf5',
    height: '10px',
    duration: uiAnimationDurations.number,
    ariaLabel: 'Postęp',
    rounded: true,
  },
)

const normalizedValue = computed(() => Math.min(100, Math.max(0, Number.isFinite(props.value) ? props.value : 0)))
const animatedValue = useAnimatedNumber(normalizedValue, props.duration)
</script>

<template>
  <div
    class="animated-progress-bar"
    :class="{ 'animated-progress-bar--rounded': rounded }"
    role="progressbar"
    :aria-label="ariaLabel"
    :aria-valuenow="animatedValue"
    aria-valuemin="0"
    aria-valuemax="100"
    :style="{ '--progress-background': backgroundColor, '--progress-color': color, '--progress-height': height }"
  >
    <span :style="{ width: `${animatedValue}%` }" />
  </div>
</template>

<style scoped>
.animated-progress-bar {
  height: var(--progress-height);
  overflow: hidden;
  background: var(--progress-background);
}

.animated-progress-bar > span {
  display: block;
  height: 100%;
  background: var(--progress-color);
}

.animated-progress-bar--rounded,
.animated-progress-bar--rounded > span {
  border-radius: var(--app-radius-pill);
}
</style>
