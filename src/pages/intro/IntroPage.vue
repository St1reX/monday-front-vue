<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AnimatePresence, motion } from 'motion-v'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import { Boxes, CheckCircle2, Layers3, RadioTower, Sparkles, type LucideIcon } from '@lucide/vue'

type IntroScene = {
  eyebrow: string
  title: string
  text: string
  icon: LucideIcon
}

const route = useRoute()
const router = useRouter()
const activeSceneIndex = ref(0)
const isLeaving = ref(false)
const sceneDurationMs = 6_000

const scenes: [IntroScene, IntroScene, IntroScene] = [
  {
    eyebrow: 'Środowisko gotowe',
    title: 'Witamy w systemie Monday',
    text: 'Nowy panel łączy produkcję, magazyn i komunikację w jednym spójnym obszarze pracy.',
    icon: Boxes,
  },
  {
    eyebrow: 'Dostęp zweryfikowany',
    title: 'Uprawnienia zostały zsynchronizowane',
    text: 'Widoki i akcje są dobierane na podstawie działów, modułów oraz poziomów dostępu użytkownika.',
    icon: Layers3,
  },
  {
    eyebrow: 'Warstwa realtime',
    title: 'System jest gotowy do pracy',
    text: 'Zdarzenia, statusy i obecność użytkowników będą obsługiwane w tle, bez obciążania codziennych widoków.',
    icon: RadioTower,
  },
]

const activeScene = computed(() => scenes[activeSceneIndex.value] ?? scenes[0])
const targetPath = computed(() =>
  typeof route.query.redirect === 'string' ? route.query.redirect : '/',
)

let sceneTimeout: ReturnType<typeof window.setTimeout> | undefined

onMounted(() => {
  scheduleNextScene()
})

onBeforeUnmount(() => {
  if (sceneTimeout) {
    window.clearTimeout(sceneTimeout)
  }
})

async function finishIntroduction(): Promise<void> {
  if (isLeaving.value) {
    return
  }

  isLeaving.value = true

  if (sceneTimeout) {
    window.clearTimeout(sceneTimeout)
  }

  await new Promise((resolve) => window.setTimeout(resolve, 760))
  await router.replace(targetPath.value)
}

function scheduleNextScene(): void {
  sceneTimeout = window.setTimeout(() => {
    if (activeSceneIndex.value < scenes.length - 1) {
      activeSceneIndex.value += 1
      scheduleNextScene()
      return
    }

    void finishIntroduction()
  }, sceneDurationMs)
}
</script>

<template>
  <motion.main
    class="intro-page"
    :animate="
      isLeaving
        ? { opacity: 0, x: '-9vw', scale: 1.035, filter: 'blur(10px)' }
        : { opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }
    "
    :transition="{ duration: 0.68, ease: [0.76, 0, 0.24, 1] }"
  >
    <AnimatePresence>
      <motion.div
        v-if="isLeaving"
        class="intro-page__handoff"
        aria-hidden="true"
        :initial="{ opacity: 0, scaleX: 0 }"
        :animate="{ opacity: [0, 1, 0], scaleX: [0, 1, 1.2] }"
        :exit="{ opacity: 0 }"
        :transition="{ duration: 0.62, ease: [0.76, 0, 0.24, 1] }"
      >
        <motion.span
          :initial="{ x: '-20vw', opacity: 0 }"
          :animate="{ x: '70vw', opacity: [0, 1, 0] }"
          :transition="{ duration: 0.58, ease: 'easeInOut' }"
        />
        <motion.span
          :initial="{ x: '-10vw', opacity: 0 }"
          :animate="{ x: '76vw', opacity: [0, 0.85, 0] }"
          :transition="{ duration: 0.54, delay: 0.06, ease: 'easeInOut' }"
        />
        <motion.span
          :initial="{ x: '-28vw', opacity: 0 }"
          :animate="{ x: '64vw', opacity: [0, 0.65, 0] }"
          :transition="{ duration: 0.62, delay: 0.1, ease: 'easeInOut' }"
        />
      </motion.div>
    </AnimatePresence>

    <div class="intro-page__ambient" aria-hidden="true">
      <motion.span
        :animate="{ opacity: [0.32, 0.72, 0.38], scale: [0.96, 1.05, 1], rotate: [0, 9, 0] }"
        :transition="{ duration: 6, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }"
      />
      <motion.span
        :animate="{ opacity: [0.2, 0.58, 0.3], scale: [1, 1.08, 0.98], rotate: [0, -7, 0] }"
        :transition="{
          duration: 7.2,
          repeat: Infinity,
          repeatType: 'reverse',
          ease: 'easeInOut',
          delay: 0.4,
        }"
      />
      <motion.span
        :animate="{ opacity: [0.18, 0.52, 0.26], scale: [0.94, 1.03, 1], rotate: [0, 12, 0] }"
        :transition="{
          duration: 5.8,
          repeat: Infinity,
          repeatType: 'reverse',
          ease: 'easeInOut',
          delay: 0.8,
        }"
      />
    </div>

    <section class="intro-page__stage">
      <motion.div
        class="intro-page__panel"
        :initial="{ opacity: 0, y: 26, scale: 0.98 }"
        :animate="{ opacity: 1, y: 0, scale: 1 }"
        :transition="{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }"
      >
        <Tag class="intro-page__tag" value="Monday" />

        <div class="intro-page__scene-frame">
          <AnimatePresence mode="wait">
            <motion.div
              :key="activeSceneIndex"
              class="intro-page__scene"
              :initial="{ opacity: 0, y: 28, scale: 0.985, filter: 'blur(12px)' }"
              :animate="{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }"
              :exit="{ opacity: 0, y: -22, scale: 1.015, filter: 'blur(10px)' }"
              :transition="{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }"
            >
              <motion.div
                class="intro-page__icon"
                :initial="{ rotate: -8, scale: 0.9 }"
                :animate="{ rotate: 0, scale: 1 }"
                :transition="{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }"
              >
                <component :is="activeScene.icon" :size="30" />
              </motion.div>

              <motion.p
                :initial="{ opacity: 0, x: -12 }"
                :animate="{ opacity: 1, x: 0 }"
                :transition="{ duration: 0.34, delay: 0.08 }"
              >
                {{ activeScene.eyebrow }}
              </motion.p>
              <motion.h1
                :initial="{ opacity: 0, y: 16 }"
                :animate="{ opacity: 1, y: 0 }"
                :transition="{ duration: 0.42, delay: 0.14, ease: [0.16, 1, 0.3, 1] }"
              >
                {{ activeScene.title }}
              </motion.h1>
              <motion.span
                :initial="{ opacity: 0, y: 12 }"
                :animate="{ opacity: 1, y: 0 }"
                :transition="{ duration: 0.4, delay: 0.22, ease: [0.16, 1, 0.3, 1] }"
              >
                {{ activeScene.text }}
              </motion.span>
            </motion.div>
          </AnimatePresence>
        </div>

        <div class="intro-page__footer">
          <div class="intro-page__steps" aria-label="Postęp wprowadzenia">
            <span v-for="(_, index) in scenes" :key="index" class="intro-page__step">
              <motion.span
                class="intro-page__step-fill"
                :key="`${activeSceneIndex}-${index}`"
                :initial="{ width: index < activeSceneIndex ? '100%' : '0%' }"
                :animate="{ width: index <= activeSceneIndex ? '100%' : '0%' }"
                :transition="{
                  duration: index === activeSceneIndex ? sceneDurationMs / 1000 : 0.18,
                  ease: 'linear',
                }"
              />
            </span>
          </div>
        </div>
      </motion.div>

      <motion.aside
        class="intro-page__console"
        aria-label="Status systemu"
        :initial="{ opacity: 0, x: 28 }"
        :animate="{ opacity: 1, x: 0 }"
        :transition="{ duration: 0.72, delay: 0.16, ease: [0.16, 1, 0.3, 1] }"
      >
        <div class="intro-page__console-header">
          <Sparkles :size="18" />
          <strong>Nowy interfejs</strong>
        </div>

        <div class="intro-page__status-list">
          <div>
            <CheckCircle2 :size="18" />
            <span>Sesja użytkownika aktywna</span>
          </div>
          <div>
            <CheckCircle2 :size="18" />
            <span>API client gotowy</span>
          </div>
          <div>
            <CheckCircle2 :size="18" />
            <span>Routing zabezpieczony</span>
          </div>
        </div>

        <motion.div
          :while-hover="{ scale: 1.025, y: -2 }"
          :while-tap="{ scale: 0.98 }"
          :transition="{ duration: 0.18 }"
        >
          <Button label="Przejdź od razu" severity="secondary" text @click="finishIntroduction" />
        </motion.div>
      </motion.aside>
    </section>
  </motion.main>
</template>

<style scoped>
.intro-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  overflow: hidden;
  padding: 32px;
  background:
    radial-gradient(circle at 12% 15%, color-mix(in srgb, var(--color-danger-500) 20%, transparent), transparent 26rem),
    radial-gradient(circle at 86% 18%, color-mix(in srgb, var(--color-primary-900) 28%, transparent), transparent 30rem),
    linear-gradient(135deg, var(--color-primary-950), var(--color-primary-800) 54%, #161a2f);
  color: var(--color-white);
}

.intro-page__ambient {
  position: fixed;
  inset: 0;
  pointer-events: none;
}

.intro-page__handoff {
  position: fixed;
  inset: -20%;
  z-index: 5;
  display: grid;
  align-items: center;
  pointer-events: none;
  transform-origin: right center;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--color-white) 90%, transparent), transparent);
  mix-blend-mode: screen;
}

.intro-page__handoff span {
  position: absolute;
  left: 10%;
  right: 8%;
  height: 2px;
  border-radius: var(--app-radius-pill);
  background: color-mix(in srgb, var(--color-white) 76%, transparent);
  box-shadow: 0 0 28px color-mix(in srgb, var(--color-white) 86%, transparent);
}

.intro-page__handoff span:nth-child(1) {
  top: 38%;
}

.intro-page__handoff span:nth-child(2) {
  top: 50%;
}

.intro-page__handoff span:nth-child(3) {
  top: 62%;
}

.intro-page__ambient span {
  position: absolute;
  display: block;
  border: 1px solid color-mix(in srgb, var(--color-white) 14%, transparent);
  border-radius: var(--app-radius-pill);
}

.intro-page__ambient span:nth-child(1) {
  width: 360px;
  height: 360px;
  left: 8%;
  top: 18%;
}

.intro-page__ambient span:nth-child(2) {
  width: 520px;
  height: 520px;
  right: -120px;
  top: 8%;
  animation-delay: -2s;
}

.intro-page__ambient span:nth-child(3) {
  width: 260px;
  height: 260px;
  right: 22%;
  bottom: 8%;
  animation-delay: -4s;
}

.intro-page__stage {
  position: relative;
  z-index: 1;
  width: min(100%, 1060px);
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  align-items: stretch;
  gap: 18px;
}

.intro-page__panel,
.intro-page__console {
  border: 1px solid color-mix(in srgb, var(--color-white) 16%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--color-white) 8%, transparent);
  box-shadow: 0 28px 70px rgba(0, 0, 0, 0.32);
  backdrop-filter: blur(24px);
}

.intro-page__panel {
  height: 540px;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  align-content: space-between;
  gap: 36px;
  padding: clamp(28px, 4vw, 46px);
}

.intro-page__tag {
  width: max-content;
  border: 1px solid color-mix(in srgb, var(--color-white) 20%, transparent);
  background: color-mix(in srgb, var(--color-white) 12%, transparent);
  color: var(--color-white);
}

.intro-page__scene-frame {
  min-height: 340px;
  display: grid;
  align-items: center;
  overflow: hidden;
}

.intro-page__scene {
  max-width: 700px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.intro-page__icon {
  width: 62px;
  height: 62px;
  display: grid;
  place-items: center;
  margin-bottom: 26px;
  border-radius: var(--app-radius-md);
  background: linear-gradient(135deg, var(--color-danger-500), color-mix(in srgb, var(--color-white) 18%, transparent));
  box-shadow: 0 20px 48px color-mix(in srgb, var(--color-danger-500) 24%, transparent);
}

.intro-page__scene p {
  margin: 0 0 16px;
  color: color-mix(in srgb, var(--color-white) 68%, transparent);
  font-size: 0.78rem;
  font-weight: 900;
  letter-spacing: 0;
  text-transform: uppercase;
}

.intro-page__scene h1 {
  max-width: 660px;
  margin: 0;
  font-size: clamp(1.9rem, 3.5vw, 3rem);
  font-weight: 950;
  line-height: 1.08;
}

.intro-page__scene span {
  display: block;
  max-width: 560px;
  margin-top: 22px;
  color: color-mix(in srgb, var(--color-white) 74%, transparent);
  font-size: 0.95rem;
  font-weight: 650;
  line-height: 1.65;
}

.intro-page__footer {
  display: grid;
  gap: 0;
}

.intro-page__steps {
  display: flex;
  gap: 10px;
}

.intro-page__step {
  position: relative;
  width: 72px;
  height: 6px;
  overflow: hidden;
  border-radius: var(--app-radius-pill);
  background: color-mix(in srgb, var(--color-white) 22%, transparent);
}

.intro-page__step-fill {
  position: absolute;
  inset: 0 auto 0 0;
  display: block;
  width: 0%;
  border-radius: inherit;
  background: var(--color-danger-500);
}

.intro-page__console {
  display: grid;
  align-content: space-between;
  gap: 28px;
  padding: 24px;
}

.intro-page__console-header,
.intro-page__status-list div {
  display: flex;
  align-items: center;
  gap: 10px;
}

.intro-page__console-header {
  color: color-mix(in srgb, var(--color-white) 88%, transparent);
  font-size: 0.95rem;
}

.intro-page__status-list {
  display: grid;
  gap: 14px;
}

.intro-page__status-list div {
  min-height: 58px;
  padding: 12px 14px;
  border: 1px solid color-mix(in srgb, var(--color-white) 12%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--color-white) 8%, transparent);
  color: color-mix(in srgb, var(--color-white) 78%, transparent);
  font-size: 0.9rem;
  font-weight: 750;
  line-height: 1.45;
}

@media (max-width: 880px) {
  .intro-page {
    padding: 18px;
  }

  .intro-page__stage {
    grid-template-columns: 1fr;
  }

  .intro-page__panel {
    height: 600px;
  }
}
</style>
