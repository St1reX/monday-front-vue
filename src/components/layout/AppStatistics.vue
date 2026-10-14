<script setup lang="ts">
import type { Component } from 'vue'

import AppStatisticValue from './AppStatisticValue.vue'

type Statistic = {
  icon: Component
  label: string
  value: string | number
  attention?: boolean
}

defineProps<{
  items: Statistic[]
}>()
</script>

<template>
  <section class="app-statistics">
    <article v-for="statistic in items" :key="statistic.label" :class="{ 'is-attention': statistic.attention }">
      <span><component :is="statistic.icon" :size="19" /></span>
      <div><small>{{ statistic.label }}</small><AppStatisticValue :value="statistic.value" /></div>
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
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 4px 12px rgb(15 23 42 / 3%);
}
.app-statistics article > span {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 10px;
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
@media (max-width: 560px) {
  .app-statistics { grid-template-columns: 1fr; }
}
</style>
