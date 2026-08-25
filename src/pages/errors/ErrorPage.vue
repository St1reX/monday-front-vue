<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import Button from 'primevue/button'

import ErrorIllustration from '@/components/errors/ErrorIllustration.vue'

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
    message: 'Nie masz uprawnień do tej części systemu. Jeśli to pomyłka, zgłoś to administratorowi.',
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
    radial-gradient(circle at 18% 18%, rgba(31, 122, 140, 0.2), transparent 28rem),
    radial-gradient(circle at 82% 76%, rgba(66, 173, 47, 0.2), transparent 24rem),
    linear-gradient(135deg, #eef4f6 0%, #f8fafc 48%, #dfe9ee 100%);
  color: #14202b;
}

.error-card {
  width: min(100%, 1080px);
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(320px, 1fr);
  align-items: center;
  gap: 40px;
  padding: 44px;
  border: 1px solid rgba(255, 255, 255, 0.58);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.74);
  box-shadow: 0 28px 80px rgba(15, 23, 42, 0.14);
  backdrop-filter: blur(22px);
}

.error-card__copy {
  max-width: 480px;
}

.error-card__copy p {
  margin: 0 0 12px;
  color: #1f7a8c;
  font-size: 0.82rem;
  font-weight: 900;
  text-transform: uppercase;
}

.error-card__copy h1 {
  margin: 0;
  color: #111827;
  font-size: clamp(2.6rem, 6vw, 5rem);
  line-height: 0.98;
  letter-spacing: 0;
}

.error-card__copy span {
  display: block;
  margin-top: 20px;
  color: #526173;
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
  border-radius: 8px;
  background: linear-gradient(135deg, #17324d, #1f7a8c 58%, #42ad2f);
  font-weight: 900;
  box-shadow: 0 16px 34px rgba(31, 122, 140, 0.24);
}

@media (max-width: 820px) {
  .error-card {
    grid-template-columns: 1fr;
    padding: 28px;
  }
}
</style>
