import { ref, unref, watch, type MaybeRef, type Ref } from 'vue'

function cloneDefaultValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function useLocalStorageState<T>(
  key: MaybeRef<string>,
  defaultValue: T,
): Ref<T> {
  const state = ref(cloneDefaultValue(defaultValue)) as Ref<T>

  function replaceState(value: T): void {
    const currentValue = state.value

    if (Array.isArray(currentValue) && Array.isArray(value)) {
      currentValue.splice(0, currentValue.length, ...value)
      return
    }

    if (isRecord(currentValue) && isRecord(value)) {
      Object.keys(currentValue).forEach((property) => delete currentValue[property])
      Object.assign(currentValue, value)
      return
    }

    state.value = value
  }

  function loadState(): void {
    if (typeof window === 'undefined') return

    try {
      const storedValue = window.localStorage.getItem(unref(key))
      if (storedValue === null) {
        replaceState(cloneDefaultValue(defaultValue))
        return
      }

      const parsedValue: unknown = JSON.parse(storedValue)
      replaceState(
        isStorageValueCompatible(parsedValue, defaultValue)
          ? parsedValue as T
          : cloneDefaultValue(defaultValue),
      )
    } catch {
      replaceState(cloneDefaultValue(defaultValue))
    }
  }

  watch(
    () => unref(key),
    loadState,
    { immediate: true },
  )

  watch(
    state,
    (value) => {
      if (typeof window === 'undefined') return

      try {
        window.localStorage.setItem(
          unref(key),
          JSON.stringify(value),
        )
      } catch {
        // Local storage is unavailable or full. The page should remain usable without persistence.
      }
    },
    { deep: true },
  )

  return state
}

function isStorageValueCompatible<T>(value: unknown, defaultValue: T): value is T {
  if (Array.isArray(defaultValue)) return Array.isArray(value)

  return isRecord(defaultValue) ? isRecord(value) : typeof value === typeof defaultValue
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
