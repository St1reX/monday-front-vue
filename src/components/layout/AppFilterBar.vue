<script setup lang="ts">
withDefaults(
  defineProps<{
    ariaLabel?: string
  }>(),
  {
    ariaLabel: 'Filtry',
  },
)
</script>

<template>
  <section class="app-filter-bar" :aria-label="ariaLabel">
    <span class="app-filter-bar__search">
      <slot name="search" />
    </span>

    <div class="app-filter-bar__controls">
      <slot />
    </div>

    <div v-if="$slots.actions" class="app-filter-bar__actions">
      <slot name="actions" />
    </div>
  </section>
</template>

<style scoped>
.app-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.app-filter-bar__search {
  position: relative;
  display: flex;
  flex: 1 1 280px;
  align-items: center;
  height: 38px;
  min-width: 0;
}

.app-filter-bar__search :deep(svg) {
  position: absolute;
  left: 12px;
  z-index: 1;
  color: var(--app-text-muted);
}

.app-filter-bar__search :deep(.p-inputtext) {
  width: 100%;
  height: 38px;
  min-height: 38px;
  padding-left: 38px;
  line-height: 1;
}

.app-filter-bar__controls {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 10px;
}

.app-filter-bar__controls :slotted(*) {
  flex: 1 1 150px;
  min-width: 0;
}

.app-filter-bar__controls :deep(.p-select),
.app-filter-bar__controls :deep(.p-datepicker) {
  min-height: 38px;
  height: 38px;
}

.app-filter-bar__controls :deep(.p-select-label),
.app-filter-bar__controls :deep(.p-inputtext) {
  line-height: 1;
}

.app-filter-bar__controls :deep(.p-select-label) {
  display: flex;
  align-items: center;
  padding-top: 0;
  padding-bottom: 0;
}

.app-filter-bar__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
}

.app-filter-bar__actions :deep(.p-button) {
  width: 38px;
  min-height: 38px;
  height: 38px;
  padding-inline: 0;
}

.app-filter-bar__actions :deep(.p-button-label) {
  line-height: 1;
}

@media (max-width: 720px) {
  .app-filter-bar,
  .app-filter-bar__controls {
    display: grid;
    grid-template-columns: 1fr;
  }

  .app-filter-bar__actions {
    justify-content: stretch;
  }

  .app-filter-bar__actions :deep(.p-button) {
    width: 100%;
  }
}
</style>
