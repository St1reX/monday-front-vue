<script setup lang="ts">
import { reactive } from 'vue'

interface AuthShellProps {
  eyebrow: string
  title: string
  subtitle: string
  panelTitle: string
  panelText: string
  metrics: Array<{
    value: string
    label: string
  }>
}

defineProps<AuthShellProps>()

const gradientPosition = reactive({
  x: 50,
  y: 50,
})

function updateGradientPosition(event: MouseEvent): void {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()

  gradientPosition.x = Math.round(((event.clientX - rect.left) / rect.width) * 100)
  gradientPosition.y = Math.round(((event.clientY - rect.top) / rect.height) * 100)
}
</script>

<template>
  <main class="auth-shell">
    <section class="auth-visual" aria-label="System zarządzania produkcją">
      <div class="auth-visual__image" />
      <div class="auth-visual__shade" />

      <div class="auth-visual__content">
        <div class="auth-brand">
          <span class="auth-brand__mark">M</span>
          <span class="auth-brand__name">Monday</span>
        </div>

        <div class="auth-hero">
          <span class="auth-hero__eyebrow">{{ eyebrow }}</span>
          <h1>{{ title }}</h1>
          <p>{{ subtitle }}</p>
        </div>

        <div class="auth-metrics" aria-hidden="true">
          <div v-for="metric in metrics" :key="metric.label" class="auth-metric">
            <strong>{{ metric.value }}</strong>
            <span>{{ metric.label }}</span>
          </div>
        </div>
      </div>

      <div class="warehouse-panel" aria-hidden="true">
        <div class="warehouse-panel__header">
          <span />
          <span />
          <span />
        </div>
        <div class="warehouse-map">
          <span
            v-for="item in 30"
            :key="item"
            :class="{
              active: [4, 11, 18, 24].includes(item),
              route: [7, 8, 9, 15, 21, 27].includes(item),
            }"
          />
        </div>
      </div>
    </section>

    <section
      class="auth-content"
      :style="{
        '--cursor-x': `${gradientPosition.x}%`,
        '--cursor-y': `${gradientPosition.y}%`,
      }"
      @mousemove="updateGradientPosition"
    >
      <div class="auth-card">
        <div class="auth-card__header">
          <p>{{ panelTitle }}</p>
          <h2>{{ panelText }}</h2>
        </div>

        <slot />
      </div>
    </section>
  </main>
</template>

<style scoped>
.auth-shell {
  --cursor-x: 50%;
  --cursor-y: 50%;
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(420px, 0.92fr);
  overflow: hidden;
  background:
    radial-gradient(circle at 12% 12%, rgba(31, 122, 140, 0.16), transparent 30%),
    linear-gradient(135deg, #eef3f7 0%, #f8fafc 48%, #e9eff2 100%);
  color: #14202b;
}

.auth-visual {
  position: relative;
  min-height: 100vh;
  isolation: isolate;
  overflow: hidden;
  color: #ffffff;
}

.auth-visual__image,
.auth-visual__shade {
  position: absolute;
  inset: 0;
}

.auth-visual__image {
  z-index: -3;
  background: url('/assets/auth/reperaturki.png') center / cover no-repeat;
  transform: scale(1.03);
}

.auth-visual__shade {
  z-index: -2;
  background:
    linear-gradient(110deg, rgba(6, 12, 18, 0.88), rgba(13, 30, 42, 0.66) 47%, rgba(15, 23, 42, 0.42)),
    linear-gradient(180deg, rgba(8, 18, 26, 0.16), rgba(5, 10, 16, 0.72));
}

.auth-visual::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.11) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.11) 1px, transparent 1px);
  background-size: 72px 72px;
  mask-image: linear-gradient(90deg, rgba(0, 0, 0, 0.84), transparent 82%);
  opacity: 0.42;
}

.auth-visual__content {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 42px;
}

.auth-brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  width: fit-content;
}

.auth-brand__mark {
  width: 42px;
  height: 42px;
  display: inline-grid;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.14);
  font-weight: 800;
  backdrop-filter: blur(16px);
}

.auth-brand__name {
  font-size: 0.95rem;
  font-weight: 800;
  letter-spacing: 0;
}

.auth-hero {
  max-width: 640px;
  margin: auto 0;
}

.auth-hero__eyebrow {
  display: inline-flex;
  margin-bottom: 18px;
  padding: 8px 11px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.76);
  font-size: 0.76rem;
  font-weight: 800;
  text-transform: uppercase;
}

.auth-hero h1 {
  max-width: 680px;
  margin: 0;
  font-size: clamp(3rem, 6vw, 6.4rem);
  line-height: 0.92;
  letter-spacing: 0;
}

.auth-hero p {
  max-width: 520px;
  margin: 24px 0 0;
  color: rgba(255, 255, 255, 0.74);
  font-size: 1.04rem;
  line-height: 1.7;
}

.auth-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  max-width: 620px;
}

.auth-metric {
  min-height: 84px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(18px);
}

.auth-metric strong {
  display: block;
  font-size: 1.35rem;
  line-height: 1;
}

.auth-metric span {
  display: block;
  margin-top: 8px;
  color: rgba(255, 255, 255, 0.64);
  font-size: 0.78rem;
  line-height: 1.35;
}

.warehouse-panel {
  position: absolute;
  right: 42px;
  bottom: 132px;
  width: 250px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 8px;
  background: rgba(9, 19, 28, 0.54);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.34);
  backdrop-filter: blur(22px);
  transition:
    transform 0.28s ease,
    border-color 0.28s ease,
    box-shadow 0.28s ease;
}

.warehouse-panel::after {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  background: linear-gradient(
    115deg,
    transparent 0%,
    rgba(255, 255, 255, 0.08) 34%,
    rgba(255, 255, 255, 0.36) 48%,
    rgba(66, 173, 47, 0.18) 58%,
    transparent 74%
  );
  opacity: 0;
  transform: translateX(-34%);
  transition:
    opacity 0.28s ease,
    transform 0.64s ease;
  pointer-events: none;
}

.warehouse-panel:hover {
  transform: translateY(-4px);
  border-color: rgba(255, 255, 255, 0.34);
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.42);
}

.warehouse-panel:hover::after {
  opacity: 1;
  transform: translateX(34%);
}

.warehouse-panel__header {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
}

.warehouse-panel__header span {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.42);
}

.warehouse-map {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
}

.warehouse-map span {
  aspect-ratio: 1;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.16);
  transition:
    background 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.warehouse-map span.active {
  background: #42ad2f;
  box-shadow: 0 0 24px rgba(66, 173, 47, 0.58);
}

.warehouse-map span.route {
  background: rgba(158, 177, 201, 0.42);
}

.warehouse-panel:hover .warehouse-map span {
  background: rgba(255, 255, 255, 0.22);
}

.warehouse-panel:hover .warehouse-map span.active {
  transform: scale(1.08);
  background: #78d55e;
  box-shadow: 0 0 28px rgba(120, 213, 94, 0.72);
}

.warehouse-panel:hover .warehouse-map span.route {
  background: rgba(158, 177, 201, 0.66);
}

.auth-content {
  position: relative;
  min-height: 100vh;
  display: grid;
  align-items: center;
  padding: 42px;
  overflow: hidden;
  background:
    radial-gradient(circle at var(--cursor-x) var(--cursor-y), rgba(66, 173, 47, 0.24), transparent 24rem),
    radial-gradient(circle at calc(100% - var(--cursor-x)) calc(100% - var(--cursor-y)), rgba(31, 122, 140, 0.22), transparent 22rem),
    linear-gradient(145deg, #dfe8ef 0%, #eef4f6 42%, #cddce4 100%);
}

.auth-content::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(20, 32, 43, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(20, 32, 43, 0.05) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(circle at var(--cursor-x) var(--cursor-y), black, transparent 68%);
  pointer-events: none;
}

.auth-card {
  position: relative;
  width: min(100%, 460px);
  margin: 0 auto;
  padding: 34px;
  border: 1px solid rgba(255, 255, 255, 0.46);
  border-radius: 8px;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.82), rgba(232, 241, 244, 0.72)),
    radial-gradient(circle at var(--cursor-x) var(--cursor-y), rgba(255, 255, 255, 0.96), transparent 18rem);
  box-shadow:
    0 24px 70px rgba(15, 23, 42, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.76);
  backdrop-filter: blur(24px);
}

.auth-card::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.56), transparent 42%);
  pointer-events: none;
}

.auth-card__header {
  margin-bottom: 28px;
}

.auth-card__header p {
  margin: 0 0 8px;
  color: #1f7a8c;
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
}

.auth-card__header h2 {
  margin: 0;
  color: #111827;
  font-size: 2.1rem;
  line-height: 1.1;
}

@media (max-width: 980px) {
  .auth-shell {
    grid-template-columns: 1fr;
    overflow: auto;
  }

  .auth-visual {
    min-height: 420px;
  }

  .auth-content {
    min-height: auto;
  }

  .warehouse-panel {
    display: none;
  }
}

@media (max-width: 620px) {
  .auth-visual {
    min-height: 320px;
  }

  .auth-visual__content,
  .auth-content {
    padding: 22px;
  }

  .auth-hero h1 {
    font-size: 2.35rem;
  }

  .auth-hero p,
  .auth-metrics {
    display: none;
  }

  .auth-card {
    padding: 24px;
  }
}
</style>
