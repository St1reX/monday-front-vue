<script setup lang="ts">
import { Archive, FileWarning } from '@lucide/vue'
import AppSourcePicker from '@/components/layout/AppSourcePicker.vue'

export type ArchiveSource = 'warehouse' | 'shortages'

defineProps<{ source: ArchiveSource; disabled?: boolean }>()
const emit = defineEmits<{ select: [source: ArchiveSource] }>()
const sources = [
  {
    label: 'Hurt',
    value: 'warehouse' as const,
    description: 'Zamówienia magazynowe',
    icon: Archive,
  },
  {
    label: 'Braki',
    value: 'shortages' as const,
    description: 'Zakończone braki produkcyjne',
    icon: FileWarning,
  },
]
</script>

<template>
  <!-- @vue-generic {ArchiveSource} -->
  <AppSourcePicker
    :source="source"
    :options="sources"
    :disabled="disabled"
    label="Źródło archiwum"
    select-label="Wybierz źródło archiwum"
    @select="emit('select', $event)"
  />
</template>
