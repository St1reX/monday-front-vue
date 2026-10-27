<script setup lang="ts">
defineProps<{
  index: number
}>()
</script>

<template>
  <article class="admin-metric-card" :style="{ '--admin-metric-delay': `${index * 60}ms` }">
    <slot />
  </article>
</template>

<style scoped>
.admin-metric-card {
  animation: admin-metric-card-enter .42s ease-out both;
  animation-delay: var(--admin-metric-delay);
}

@keyframes admin-metric-card-enter {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}

</style>
