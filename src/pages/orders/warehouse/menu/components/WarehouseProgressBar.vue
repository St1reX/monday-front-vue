<script setup lang="ts">
import { computed, toRef } from 'vue'

import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'

const props = defineProps<{
  value: number
  color: string
}>()

const targetValue = computed(() => Math.min(100, Math.max(0, props.value)))
const animatedValue = useAnimatedNumber(targetValue, 1000)
const value = toRef(animatedValue)
</script>

<template>
  <div
    class="warehouse-progress-bar"
    role="progressbar"
    aria-label="Postęp zamówienia"
    :aria-valuenow="value"
    aria-valuemin="0"
    aria-valuemax="100"
  >
    <i :style="{ width: `${value}%`, backgroundColor: color }" />
  </div>
</template>

<style scoped>
.warehouse-progress-bar {
  height: 10px;
  overflow: hidden;
  border-radius: 999px;
  background: #e9edf5;
}

.warehouse-progress-bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
}
</style>
