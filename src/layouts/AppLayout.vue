<script setup lang="ts">
import AppFooter from '@/components/layout/footer/AppFooter.vue'
import AppHeader from '@/components/layout/header/AppHeader.vue'
</script>

<template>
  <div class="app-layout">
    <AppHeader />

    <main class="app-layout__content">
      <slot />
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr auto;
  background: var(--app-bg);
}

.app-layout__content {
  width: min(100% - 32px, 1440px);
  margin: 0 auto;
  padding: 28px 0 44px;
}
</style>
