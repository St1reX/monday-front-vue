import { computed, readonly, ref } from 'vue'

type LoadSpinnerOptions = {
  delayMs?: number
}

const defaultDelayMs = 160

export function useLoadSpinner(options: LoadSpinnerOptions = {}) {
  const delayMs = options.delayMs ?? defaultDelayMs
  const pendingTasks = ref(0)
  const isVisible = ref(false)
  let showTimeout: ReturnType<typeof window.setTimeout> | undefined

  const isLoading = computed(() => pendingTasks.value > 0)

  async function run<T>(task: Promise<T> | (() => Promise<T>)): Promise<T> {
    start()

    try {
      return await (typeof task === 'function' ? task() : task)
    } finally {
      stop()
    }
  }

  function start(): void {
    pendingTasks.value += 1

    if (isVisible.value || showTimeout) {
      return
    }

    showTimeout = window.setTimeout(() => {
      showTimeout = undefined
      isVisible.value = pendingTasks.value > 0
    }, delayMs)
  }

  function stop(): void {
    pendingTasks.value = Math.max(0, pendingTasks.value - 1)

    if (pendingTasks.value > 0) {
      return
    }

    clearShowTimeout()
    isVisible.value = false
  }

  function clearShowTimeout(): void {
    if (!showTimeout) {
      return
    }

    window.clearTimeout(showTimeout)
    showTimeout = undefined
  }

  return {
    isLoading,
    isVisible: readonly(isVisible),
    run,
    start,
    stop,
  }
}
