<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import Button from 'primevue/button'

import ErrorIllustration from '@/pages/errors/components/ErrorIllustration.vue'

type ErrorStatus = 403 | 404 | 500

type ErrorViewContent = {
  eyebrow: string
  title: string
  message: string
  actionLabel: string
  actionTo: string
}

const route = useRoute()

const fallbackStatus: ErrorStatus = 404

const contentByStatus: Record<ErrorStatus, ErrorViewContent> = {
  403: {
    eyebrow: 'Błąd 403',
    title: 'Brak dostępu',
    message:
      'Nie masz uprawnień do tej części systemu. Jeśli to pomyłka, zgłoś to administratorowi.',
    actionLabel: 'Wróć do panelu',
    actionTo: '/',
  },
  404: {
    eyebrow: 'Błąd 404',
    title: 'Nie znaleziono strony',
    message: 'Ten adres nie prowadzi do żadnego widoku albo strona została przeniesiona.',
    actionLabel: 'Przejdź do startu',
    actionTo: '/',
  },
  500: {
    eyebrow: 'Błąd 500',
    title: 'Coś poszło nie tak',
    message: 'System nie mógł zakończyć operacji. Spróbuj ponownie za chwilę.',
    actionLabel: 'Odśwież widok',
    actionTo: route.fullPath,
  },
}

const errorContent = computed(() => {
  const status = route.meta.errorStatus

  return contentByStatus[status ?? fallbackStatus]
})
</script>

<template>
  <main class="error-page">
    <section class="error-card">
      <div class="error-card__copy">
        <p>{{ errorContent.eyebrow }}</p>
        <h1>{{ errorContent.title }}</h1>
        <span>{{ errorContent.message }}</span>

        <RouterLink :to="errorContent.actionTo" class="error-card__action">
          <Button :label="errorContent.actionLabel" />
        </RouterLink>
      </div>

      <ErrorIllustration />
    </section>
  </main>
</template>

<style scoped>
.error-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 32px;
  overflow: hidden;
  background:
    radial-gradient(circle at 18% 18%, color-mix(in srgb, var(--color-primary-900) 18%, transparent), transparent 28rem),
    radial-gradient(circle at 82% 76%, color-mix(in srgb, var(--color-danger-500) 12%, transparent), transparent 24rem),
    linear-gradient(
      135deg,
      var(--color-neutral-100) 0%,
      var(--app-bg) 48%,
      var(--color-neutral-200) 100%
    );
  color: var(--app-text);
}

.error-card {
  width: min(100%, 1080px);
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(320px, 1fr);
  align-items: center;
  gap: 40px;
  padding: 44px;
  border: 1px solid color-mix(in srgb, var(--app-surface) 58%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--app-surface) 74%, transparent);
  box-shadow: 0 28px 80px rgba(15, 23, 42, 0.14);
  backdrop-filter: blur(22px);
}

.error-card__copy {
  max-width: 480px;
}

.error-card__copy p {
  margin: 0 0 12px;
  color: var(--app-primary);
  font-size: 0.82rem;
  font-weight: 900;
  text-transform: uppercase;
}

.error-card__copy h1 {
  margin: 0;
  color: var(--app-text);
  font-size: clamp(2.6rem, 6vw, 5rem);
  line-height: 0.98;
  letter-spacing: 0;
}

.error-card__copy span {
  display: block;
  margin-top: 20px;
  color: var(--app-text-muted);
  font-size: 1rem;
  line-height: 1.7;
}

.error-card__action {
  display: inline-flex;
  margin-top: 30px;
  text-decoration: none;
}

.error-card__action :deep(.p-button) {
  min-height: 48px;
  border: 0;
  border-radius: var(--app-radius-md);
  background: linear-gradient(
    135deg,
    var(--color-primary-950),
    var(--color-primary-900) 58%,
    var(--color-danger-500)
  );
  color: var(--color-white);
  font-weight: 900;
  box-shadow: 0 16px 34px color-mix(in srgb, var(--color-primary-900) 24%, transparent);
}

@media (max-width: 820px) {
  .error-card {
    grid-template-columns: 1fr;
    padding: 28px;
  }
}
</style>
