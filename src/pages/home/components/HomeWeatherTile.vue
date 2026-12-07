<script setup lang="ts">
import { ref } from 'vue'
import { ArrowRight, CloudSun, LocateFixed } from '@lucide/vue'
import Button from 'primevue/button'

const forecast = ref<{ embedUrl: string; windyUrl: string } | null>(null)
const isLocating = ref(false)
const locationError = ref('')

function locateWeather(): void {
  if (!navigator.geolocation) {
    locationError.value = 'Przeglądarka nie udostępnia lokalizacji.'
    return
  }

  locationError.value = ''
  isLocating.value = true

  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      const latitude = coords.latitude.toFixed(2)
      const longitude = coords.longitude.toFixed(2)
      const params = new URLSearchParams({
        type: 'forecast',
        location: 'coordinates',
        detail: 'true',
        detailLat: latitude,
        detailLon: longitude,
        metricTemp: 'default',
        metricRain: 'default',
        metricWind: 'default',
      })
      forecast.value = {
        embedUrl: `https://embed.windy.com/embed.html?${params}`,
        windyUrl: `https://www.windy.com/?${latitude},${longitude},9`,
      }
      isLocating.value = false
    },
    ({ code }) => {
      locationError.value = code === 1
        ? 'Zezwól na dostęp do lokalizacji w ustawieniach przeglądarki.'
        : 'Nie udało się ustalić lokalizacji. Spróbuj ponownie.'
      isLocating.value = false
    },
    { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
  )
}
</script>

<template>
  <section class="home-weather" aria-labelledby="home-weather-heading">
    <header class="home-weather__header">
      <span class="home-weather__icon"><CloudSun :size="22" aria-hidden="true" /></span>
      <h2 id="home-weather-heading">Pogoda obecnie</h2>
      <Button
        v-if="forecast"
        type="button"
        aria-label="Odśwież lokalizację"
        title="Odśwież lokalizację"
        size="small"
        severity="secondary"
        text
        :loading="isLocating"
        @click="locateWeather"
      >
        <template #icon><LocateFixed :size="18" aria-hidden="true" /></template>
      </Button>
    </header>

    <template v-if="forecast">
      <iframe
        :src="forecast.embedUrl"
        title="Prognoza pogody w Twojej okolicy"
        height="187"
      ></iframe>
      <a class="home-weather__source" :href="forecast.windyUrl" target="_blank" rel="noopener noreferrer">
        Otwórz prognozę w Windy
      </a>
    </template>
    <Button
      v-else
      class="home-weather__locate"
      type="button"
      :loading="isLocating"
      @click="locateWeather"
    >
      <LocateFixed :size="20" aria-hidden="true" />
      <span>{{ isLocating ? 'Ustalam lokalizację…' : 'Pokaż pogodę w mojej okolicy' }}</span>
      <ArrowRight v-if="!isLocating" class="home-weather__locate-arrow" :size="18" aria-hidden="true" />
    </Button>
    <small v-if="locationError" role="status">{{ locationError }}</small>
  </section>
</template>

<style scoped>
.home-weather {
  display: grid;
  gap: 14px;
  min-width: 0;
}

.home-weather__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.home-weather__icon {
  display: grid;
  flex: 0 0 42px;
  height: 42px;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-info-bg);
  color: var(--app-info);
}

.home-weather h2 {
  flex: 1;
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1rem;
}

.home-weather__locate {
  justify-content: flex-start;
  gap: 12px;
  min-height: 48px;
  border-color: var(--app-border);
  background: var(--app-surface-tinted);
  color: var(--app-primary);
  text-align: start;
}

.home-weather__locate:not(:disabled):hover {
  border-color: var(--app-border-strong);
  background: var(--app-primary-bg);
  color: var(--app-primary-hover);
}

.home-weather__locate svg {
  flex-shrink: 0;
}

.home-weather__locate-arrow {
  margin-inline-start: auto;
}

.home-weather small {
  color: var(--app-text-soft);
}

.home-weather iframe {
  width: 100%;
  border: 0;
  border-radius: var(--app-radius-md);
}

.home-weather__source {
  justify-self: end;
  color: var(--app-text-muted);
  font-size: 0.8rem;
}
</style>
