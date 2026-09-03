<script setup lang="ts">
import ChatWidget from '@/components/common/chatWidget/ChatWidget.vue'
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
    <ChatWidget />
  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: grid;
  grid-template-rows: auto 1fr auto;
  background:
    radial-gradient(circle at 8% 8%, rgba(18, 31, 104, 0.08), transparent 24rem),
    linear-gradient(135deg, var(--app-bg), var(--color-neutral-100));
}

.app-layout__content {
  width: min(100% - 32px, 1440px);
  margin: 0 auto;
  padding: 28px 0 44px;
}
</style>
