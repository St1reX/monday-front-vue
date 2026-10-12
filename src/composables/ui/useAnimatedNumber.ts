import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { uiAnimationDurations } from '@/constants/ui.constants'

export function useAnimatedNumber(
  value: Readonly<Ref<number>>,
  duration: number = uiAnimationDurations.number,
) {
  const displayedValue = ref(0)
  let animationFrame: number | undefined

  function cancelAnimation(): void {
    if (animationFrame !== undefined) {
      window.cancelAnimationFrame(animationFrame)
      animationFrame = undefined
    }
  }

  watch(
    value,
    (target) => {
      cancelAnimation()
      const normalizedTarget = Number.isFinite(target) ? target : 0
      const startedAt = window.performance.now()

      const animate = (now: number) => {
        const progress = Math.min((now - startedAt) / duration, 1)
        const easedProgress = 1 - (1 - progress) ** 3
        displayedValue.value = Math.round(normalizedTarget * easedProgress)

        if (progress < 1) {
          animationFrame = window.requestAnimationFrame(animate)
        }
      }

      animationFrame = window.requestAnimationFrame(animate)
    },
    { immediate: true },
  )

  onBeforeUnmount(cancelAnimation)

  return displayedValue
}
