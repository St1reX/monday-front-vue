<script setup lang="ts">
import { computed, type Component } from 'vue'

import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'

type Statistic = {
  icon: Component
  label: string
  value: string | number
  attention?: boolean
}

const props = defineProps<{
  items: Statistic[]
}>()

const displayedValues = props.items.map((_, index) => {
  const parsedValue = computed(() => parseStatisticValue(props.items[index]?.value))
  const animatedValue = useAnimatedNumber(computed(() => parsedValue.value.number))

  return computed(() =>
    parsedValue.value.isNumeric
      ? `${animatedValue.value}${parsedValue.value.suffix}`
      : props.items[index]?.value ?? '',
  )
})

function parseStatisticValue(value: Statistic['value'] | undefined): {
  isNumeric: boolean
  number: number
  suffix: string
} {
  if (typeof value === 'number') {
    return { isNumeric: true, number: value, suffix: '' }
  }

  const match = /^(-?\d+)(%)?$/.exec(value?.trim() ?? '')
  if (!match) {
    return { isNumeric: false, number: 0, suffix: '' }
  }

  return { isNumeric: true, number: Number(match[1]), suffix: match[2] ?? '' }
}
</script>

<template>
  <section class="app-statistics">
    <article v-for="(statistic, index) in items" :key="statistic.label" :class="{ 'is-attention': statistic.attention }">
      <span><component :is="statistic.icon" :size="19" /></span>
      <div><small>{{ statistic.label }}</small><strong>{{ displayedValues[index] }}</strong></div>
    </article>
  </section>
</template>

<style scoped>
.app-statistics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.app-statistics article {
  min-height: 82px;
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 0.75rem;
  align-items: center;
  padding: 0.85rem 0.95rem;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--color-white);
  box-shadow: 0 4px 12px rgb(15 23 42 / 3%);
  animation: app-statistics-enter .42s ease-out both;
}
.app-statistics article:nth-child(2) { animation-delay: .06s; }
.app-statistics article:nth-child(3) { animation-delay: .12s; }
.app-statistics article:nth-child(4) { animation-delay: .18s; }
.app-statistics article > span {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--color-primary-50);
  color: var(--app-primary);
}
.app-statistics small,
.app-statistics strong { display: block; }
.app-statistics small {
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 750;
}
.app-statistics strong {
  margin-top: 0.15rem;
  color: var(--app-text);
  font-size: 1.4rem;
  line-height: 1;
}
.app-statistics article.is-attention > span {
  background: #fff1f2;
  color: #be123c;
}
.app-statistics article.is-attention strong { color: #be123c; }
@keyframes app-statistics-enter {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (max-width: 560px) {
  .app-statistics { grid-template-columns: 1fr; }
}
</style>
