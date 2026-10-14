<script setup lang="ts">
import { computed } from 'vue'

import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'

const props = defineProps<{
  value: string | number
}>()

const parsedValue = computed(() => {
  if (typeof props.value === 'number') {
    return { isNumeric: true, number: props.value, suffix: '' }
  }

  const match = /^(-?\d+)(%)?$/.exec(props.value.trim())
  if (!match) {
    return { isNumeric: false, number: 0, suffix: '' }
  }

  return { isNumeric: true, number: Number(match[1]), suffix: match[2] ?? '' }
})
const animatedValue = useAnimatedNumber(computed(() => parsedValue.value.number))
const displayedValue = computed(() =>
  parsedValue.value.isNumeric ? `${animatedValue.value}${parsedValue.value.suffix}` : props.value,
)
</script>

<template>
  <strong>{{ displayedValue }}</strong>
</template>
