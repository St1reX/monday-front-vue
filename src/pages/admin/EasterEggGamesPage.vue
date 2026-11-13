<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { GameInstance, GameType } from 'waiting-games/dist/types'
import waitingGamesScriptUrl from 'waiting-games/dist/waiting-games.js?url'

type GameDefinition = {
  id: GameType
  name: string
  year: number
  icon: string
  description: string
  controls: string
  width?: number
  height?: number
}

type WaitingGamesApi = {
  createGame: (
    game: GameType,
    container: HTMLElement,
    config: Record<string, unknown>,
  ) => GameInstance
}

declare global {
  interface Window {
    WaitingGames?: WaitingGamesApi
  }
}

const games: GameDefinition[] = [
  {
    id: 'snake',
    name: 'Snake',
    year: 1976,
    icon: '🐍',
    description: 'Klasyczna wężowa rozgrywka.',
    controls: 'Strzałki lub WASD',
  },
  {
    id: 'pong',
    name: 'Pong',
    year: 1972,
    icon: '🏓',
    description: 'Pojedynek dwóch paletek.',
    controls: 'W/S oraz I/K',
  },
  {
    id: 'breakout',
    name: 'Breakout',
    year: 1976,
    icon: '🧱',
    description: 'Rozbij wszystkie kolorowe cegły.',
    controls: 'A/D lub strzałki',
  },
  {
    id: 'spaceinvaders',
    name: 'Space Invaders',
    year: 1978,
    icon: '👾',
    description: 'Obroń Ziemię przed inwazją.',
    controls: 'A/D i spacja',
  },
  {
    id: 'tetris',
    name: 'Tetris',
    year: 1984,
    icon: '🧩',
    description: 'Układaj spadające klocki.',
    controls: 'Strzałki lub WASD',
    width: 240,
    height: 420,
  },
  {
    id: 'pacman',
    name: 'Pac-Man',
    year: 1980,
    icon: '🟡',
    description: 'Zbieraj punkty i uciekaj przed duchami.',
    controls: 'Strzałki lub WASD',
    width: 392,
    height: 308,
  },
  {
    id: 'asteroids',
    name: 'Asteroids',
    year: 1979,
    icon: '☄️',
    description: 'Przetrwaj wśród kosmicznych skał.',
    controls: 'A/D, W i spacja',
  },
  {
    id: 'frogger',
    name: 'Frogger',
    year: 1981,
    icon: '🐸',
    description: 'Przepraw żabę przez ruchliwą drogę.',
    controls: 'Strzałki lub WASD',
    width: 416,
    height: 448,
  },
  {
    id: 'donkeykong',
    name: 'Donkey Kong',
    year: 1981,
    icon: '🦍',
    description: 'Wspinaj się, unikając beczek.',
    controls: 'A/D i W',
  },
  {
    id: 'qbert',
    name: 'Q*bert',
    year: 1982,
    icon: '🔶',
    description: 'Zmieniaj kolory kostek.',
    controls: 'Strzałki lub WASD',
  },
  {
    id: 'kaboom',
    name: 'Kaboom!',
    year: 1981,
    icon: '💣',
    description: 'Łap spadające bomby.',
    controls: 'A/D lub strzałki',
    height: 500,
  },
  {
    id: 'adventure',
    name: 'Adventure',
    year: 1979,
    icon: '🗝️',
    description: 'Odnajdź kielich i pokonaj smoka.',
    controls: 'Strzałki lub WASD',
  },
  {
    id: 'missilecommand',
    name: 'Missile Command',
    year: 1980,
    icon: '🚀',
    description: 'Chroń miasta przed rakietami.',
    controls: 'WASD i spacja',
    width: 500,
    height: 400,
  },
  {
    id: 'joust',
    name: 'Joust',
    year: 1982,
    icon: '🪶',
    description: 'Wygraj powietrzny pojedynek.',
    controls: 'A/D i W',
  },
  {
    id: 'lunarlander',
    name: 'Lunar Lander',
    year: 1979,
    icon: '🌕',
    description: 'Wyląduj bezpiecznie na Księżycu.',
    controls: 'A/D i W',
  },
  {
    id: 'battlezone',
    name: 'Battlezone',
    year: 1980,
    icon: '🎯',
    description: 'Starcie czołgów w grafice wektorowej.',
    controls: 'WASD i spacja',
  },
  {
    id: 'berzerk',
    name: 'Berzerk',
    year: 1980,
    icon: '🤖',
    description: 'Uciekaj przez labirynt robotów.',
    controls: 'WASD i spacja',
  },
  {
    id: 'circusatari',
    name: 'Circus Atari',
    year: 1977,
    icon: '🎪',
    description: 'Odbijaj klauny, by pękały balony.',
    controls: 'A/D lub strzałki',
  },
  {
    id: 'elevatoraction',
    name: 'Elevator Action',
    year: 1983,
    icon: '🕵️',
    description: 'Zdobądź tajne dokumenty.',
    controls: 'WASD i spacja',
  },
  {
    id: 'digdug',
    name: 'Dig Dug',
    year: 1982,
    icon: '⛏️',
    description: 'Kop tunele i pokonuj przeciwników.',
    controls: 'WASD i spacja',
    width: 512,
    height: 384,
  },
]

let scriptLoadingPromise: Promise<void> | null = null
let currentGame: GameInstance | null = null

const router = useRouter()
const gameContainer = ref<HTMLElement | null>(null)
const selectedGame = ref<GameDefinition | null>(null)
const isStartingGame = ref(false)
const startError = ref('')

function loadWaitingGames(): Promise<void> {
  if (window.WaitingGames) return Promise.resolve()
  if (scriptLoadingPromise) return scriptLoadingPromise

  scriptLoadingPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = waitingGamesScriptUrl
    script.onload = () =>
      window.WaitingGames
        ? resolve()
        : reject(new Error('Nie udało się załadować biblioteki gier.'))
    script.onerror = () => reject(new Error('Nie udało się pobrać biblioteki gier.'))
    document.head.append(script)
  })

  return scriptLoadingPromise
}

async function startGame(game: GameDefinition): Promise<void> {
  if (isStartingGame.value) return

  isStartingGame.value = true
  startError.value = ''
  currentGame?.destroy()
  currentGame = null
  selectedGame.value = game

  try {
    await nextTick()
    await loadWaitingGames()

    if (!gameContainer.value || !window.WaitingGames) {
      throw new Error('Brakuje kontenera gry.')
    }

    currentGame = window.WaitingGames.createGame(game.id, gameContainer.value, {
      useKeyboard: true,
      useMobile: true,
      width: game.width ? game.width * 2 : 800,
      height: game.height ? game.height * 2 : 600,
    })
    currentGame.start()
  } catch {
    startError.value = 'Nie udało się uruchomić gry. Spróbuj ponownie.'
    selectedGame.value = null
  } finally {
    isStartingGame.value = false
  }
}

function returnToGames(): void {
  currentGame?.destroy()
  currentGame = null
  selectedGame.value = null
  startError.value = ''
}

function returnToAdmin(): void {
  void router.push({ name: 'admin-panel' })
}

onBeforeUnmount(() => currentGame?.destroy())
</script>

<template>
  <main class="easter-egg-page">
    <header class="easter-egg-page__header">
      <div>
        <p>Easter Egg</p>
        <h1>Przerwa na grę</h1>
        <span>Wybierz klasyk i daj sobie chwilę oddechu.</span>
      </div>
      <button type="button" class="easter-egg-page__back" @click="returnToAdmin">
        Wróć do panelu
      </button>
    </header>

    <section v-if="selectedGame" class="game-player" aria-live="polite">
      <header class="game-player__header">
        <div>
          <p>{{ selectedGame.year }}</p>
          <h2>{{ selectedGame.name }}</h2>
          <span>{{ selectedGame.controls }}</span>
        </div>
        <button type="button" class="game-player__back" @click="returnToGames">
          Wszystkie gry
        </button>
      </header>
      <div ref="gameContainer" class="game-player__canvas" />
    </section>

    <section v-else aria-labelledby="games-heading">
      <div class="games-heading">
        <h2 id="games-heading">Wybierz grę</h2>
        <span>{{ games.length }} klasyków arcade</span>
      </div>
      <p v-if="startError" class="games-error" role="alert">{{ startError }}</p>
      <ul class="games-grid">
        <li v-for="game in games" :key="game.id">
          <button
            type="button"
            class="game-card"
            :disabled="isStartingGame"
            @click="startGame(game)"
          >
            <span class="game-card__icon" aria-hidden="true">{{ game.icon }}</span>
            <span class="game-card__content">
              <strong>{{ game.name }}</strong>
              <small>{{ game.year }}</small>
              <span>{{ game.description }}</span>
            </span>
            <span class="game-card__controls">{{ game.controls }}</span>
          </button>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.easter-egg-page {
  min-height: 100vh;
  padding: 40px clamp(20px, 5vw, 72px) 64px;
  background: radial-gradient(circle at 8% 0%, #eef6ff 0, transparent 30rem), var(--app-bg);
  color: var(--app-text-heading);
}
.easter-egg-page__header,
.game-player__header,
.games-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}
.easter-egg-page__header {
  max-width: 1240px;
  margin: 0 auto 40px;
}
.easter-egg-page__header p,
.game-player__header p {
  margin: 0 0 5px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.easter-egg-page__header h1 {
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.15rem);
  letter-spacing: -0.05em;
}
.easter-egg-page__header span,
.game-player__header span,
.games-heading span {
  display: block;
  margin-top: 8px;
  color: var(--app-text-muted);
}
.easter-egg-page__back,
.game-player__back {
  border: 1px solid #d9e1ec;
  border-radius: var(--app-radius-sm);
  padding: 10px 14px;
  background: var(--app-surface);
  color: #26364f;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
  white-space: nowrap;
}
.easter-egg-page__back:hover,
.game-player__back:hover {
  border-color: var(--app-primary);
  color: var(--app-primary);
}
.easter-egg-page > section {
  max-width: 1240px;
  margin: 0 auto;
}
.games-heading {
  margin-bottom: 16px;
}
.games-heading h2,
.game-player__header h2 {
  margin: 0;
  font-size: 1.35rem;
  letter-spacing: -0.025em;
}
.games-heading span {
  margin: 0;
  font-size: 0.88rem;
}
.games-error {
  margin: 0 0 16px;
  padding: 12px 14px;
  border-radius: var(--app-radius-sm);
  background: var(--app-danger-bg);
  color: var(--app-danger);
  font-weight: 600;
}
.games-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.game-card {
  width: 100%;
  min-height: 188px;
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 12px;
  padding: 18px;
  border: 1px solid #e0e6ef;
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}
.game-card:hover:not(:disabled),
.game-card:focus-visible {
  border-color: var(--app-primary);
  box-shadow: 0 10px 24px rgba(25, 70, 129, 0.12);
  transform: translateY(-3px);
  outline: 0;
}
.game-card:disabled {
  cursor: wait;
  opacity: 0.62;
}
.game-card__icon {
  font-size: 1.8rem;
  line-height: 1;
}
.game-card__content {
  display: grid;
  align-content: start;
  gap: 4px;
}
.game-card__content strong {
  font-size: 1rem;
}
.game-card__content small {
  color: var(--app-primary);
  font-weight: 700;
}
.game-card__content > span,
.game-card__controls {
  color: var(--app-text-muted);
  font-size: 0.82rem;
  line-height: 1.35;
}
.game-card__controls {
  color: var(--app-text-soft);
  font-weight: 600;
}
.game-player {
  max-width: 1320px !important;
  padding: 24px;
  border: 1px solid #dfe6f0;
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
  box-shadow: 0 18px 42px rgba(25, 70, 129, 0.09);
}
.game-player__header {
  margin-bottom: 22px;
}
.game-player__canvas {
  display: grid;
  justify-content: center;
  overflow: auto;
  min-height: 640px;
  padding: 18px;
  border-radius: var(--app-radius-md);
  background: #0a101b;
}
.game-player__canvas :deep(canvas) {
  display: block;
  max-width: 100%;
  height: auto !important;
}
@media (max-width: 600px) {
  .easter-egg-page {
    padding-top: 24px;
  }
  .easter-egg-page__header,
  .game-player__header {
    align-items: flex-start;
    flex-direction: column;
  }
  .games-grid {
    grid-template-columns: 1fr;
  }
  .game-player {
    padding: 16px;
  }
  .game-player__canvas {
    min-height: 300px;
    padding: 8px;
  }
}
</style>
