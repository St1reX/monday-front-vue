<script setup lang="ts">
import moment from '@/utils/date/formatDate'

const currentYear = moment().year()
</script>

<template>
  <footer class="app-footer">
    <div class="app-footer__inner">
      <span>Monday</span>
      <small>System zarządzania produkcją · {{ currentYear }}</small>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  border-top: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  background: color-mix(in srgb, var(--color-white) 58%, transparent);
  backdrop-filter: blur(18px);
}

.app-footer__inner {
  width: min(100% - 32px, 1440px);
  min-height: 58px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 0 auto;
  color: var(--app-text-muted);
}

.app-footer__inner span {
  color: var(--app-primary);
  font-size: 0.86rem;
  font-weight: 900;
}

.app-footer__inner small {
  font-size: 0.78rem;
  font-weight: 650;
}

@media (max-width: 620px) {
  .app-footer__inner {
    min-height: 70px;
    flex-direction: column;
    justify-content: center;
    text-align: center;
  }
}
</style>
