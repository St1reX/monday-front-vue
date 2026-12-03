<script setup lang="ts">
import { computed, ref } from 'vue'
import Dialog from 'primevue/dialog'

import { dailyMemeSocketEvents } from '@/sockets/daily-memes/dailyMemesSocketEvents.const'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { useAuthStore } from '@/stores/auth.store'
import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'
import type { DailyMemeEvent } from '@/types/daily-memes/responses/dailyMemes.response.types'

const authStore = useAuthStore()
const visible = ref(false)
const meme = ref<DailyMemeEvent | null>(null)
const imageFailed = ref(false)
const imageUrl = computed(() => resolveBackendAssetUrl(meme.value?.filePath))

useSocketEvent<DailyMemeEvent>(dailyMemeSocketEvents.broadcast, (event) => {
  if (!authStore.user || meme.value?.date === event.date) return

  const storageKey = `monday:daily-meme:seen:${authStore.user.id}`
  try {
    if (localStorage.getItem(storageKey) === event.date) return
    // Remember receipt as well as dismissal: refreshing never replays the meme.
    localStorage.setItem(storageKey, event.date)
  } catch {
    // The in-memory date still prevents duplicates when storage is unavailable.
  }

  meme.value = event
  imageFailed.value = false
  visible.value = true
})
</script>

<template>
  <Dialog
    v-model:visible="visible"
    header="Daily meme"
    modal
    block-scroll
    :draggable="false"
    :dismissable-mask="false"
    :base-z-index="10000"
    class="daily-meme-overlay"
    :style="{ width: 'min(1000px, 96vw)' }"
  >
    <div class="daily-meme-overlay__content">
      <p v-if="imageFailed" role="status">
        Nie udało się załadować obrazka. Możesz zamknąć to okno przyciskiem X.
      </p>
      <img
        v-else-if="imageUrl"
        :src="imageUrl"
        alt="Dzisiejszy daily meme"
        class="daily-meme-overlay__image"
        @error="imageFailed = true"
      />
    </div>
  </Dialog>
</template>

<style scoped>
.daily-meme-overlay__content {
  display: grid;
  place-items: center;
  min-height: 120px;
}
.daily-meme-overlay__image {
  display: block;
  width: 100%;
  max-height: 75dvh;
  object-fit: contain;
}
</style>
