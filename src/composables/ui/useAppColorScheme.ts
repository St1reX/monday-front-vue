import { onBeforeUnmount, onMounted, ref, readonly } from 'vue'

export function useAppColorScheme() {
  const root = document.documentElement
  const colorScheme = ref(root.classList.contains('app-dark') ? 'dark' : 'light')
  function updateColorScheme() {
    colorScheme.value = root.classList.contains('app-dark') ? 'dark' : 'light'
  }
  const observer = new MutationObserver(updateColorScheme)

  onMounted(() => {
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    updateColorScheme()
  })
  onBeforeUnmount(() => observer.disconnect())

  return readonly(colorScheme)
}
