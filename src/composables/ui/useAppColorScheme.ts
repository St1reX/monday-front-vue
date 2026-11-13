import { computed, watch } from 'vue'

import { useLocalStorageState } from '@/composables/browser/useLocalStorageState'

const darkMode = useLocalStorageState('monday:appearance:dark-mode', false)
const colorScheme = computed(() => (darkMode.value ? 'dark' : 'light'))

export function initAppColorScheme(): void {
  watch(
    darkMode,
    (enabled) => document.documentElement.classList.toggle('app-dark', enabled),
    { immediate: true, flush: 'sync' },
  )
}

export function useAppColorScheme() {
  return colorScheme
}

export function toggleAppColorScheme(): void {
  darkMode.value = !darkMode.value
}
