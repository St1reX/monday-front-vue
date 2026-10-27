<script setup lang="ts">
defineProps<{
  eyebrow: string
  title: string
  description: string
}>()
</script>

<template>
  <section class="admin-section-header">
    <header class="admin-section-header__content">
      <div>
        <p>{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <span>{{ description }}</span>
      </div>
      <div v-if="$slots.actions" class="admin-section-header__actions">
        <slot name="actions" />
      </div>
    </header>
    <div v-if="$slots.metrics" class="admin-section-header__metrics">
      <slot name="metrics" />
    </div>
  </section>
</template>

<style scoped>
.admin-section-header { display: grid; gap: 20px; }
.admin-section-header__content {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  animation: admin-section-enter .42s ease-out both;
}
.admin-section-header__content p { margin: 0 0 4px; color: var(--app-primary); font-size: .75rem; font-weight: 750; letter-spacing: .04em; text-transform: uppercase; }
.admin-section-header__content h1 { margin: 0; color: var(--app-text-heading); font-size: 1.7rem; letter-spacing: -.035em; }
.admin-section-header__content span { display: block; margin-top: 7px; color: var(--app-text-muted); font-size: .9rem; }
.admin-section-header__actions { display: flex; align-items: center; gap: 10px; }
@keyframes admin-section-enter {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (max-width: 760px) { .admin-section-header__content { align-items: stretch; flex-direction: column; } }
</style>
