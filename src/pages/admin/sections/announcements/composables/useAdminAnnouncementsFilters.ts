import { computed, ref, type Ref } from 'vue'

import type { Announcement } from '@/types/announcements/responses/announcements.response.types'
import { getPlainTextFromHtml } from '@/pages/announcements/utils/announcementUtils'

export const announcementSortOptions: { label: string; value: 'newest' | 'oldest' }[] = [
  { label: 'Najnowsze', value: 'newest' },
  { label: 'Najstarsze', value: 'oldest' },
]

type Sort = (typeof announcementSortOptions)[number]['value']

export function useAdminAnnouncementsFilters(announcements: Ref<Announcement[]>) {
  const search = ref('')
  const sort = ref<Sort>('newest')

  const filteredAnnouncements = computed(() => {
    const query = search.value.trim().toLocaleLowerCase('pl-PL')

    return [...announcements.value]
      .filter((announcement) => {
        const searchableValue =
          `${announcement.title} ${announcement.creatorName ?? ''} ${getPlainTextFromHtml(announcement.content)}`.toLocaleLowerCase(
            'pl-PL',
          )
        return !query || searchableValue.includes(query)
      })
      .sort((first, second) => {
        const difference =
          new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
        return sort.value === 'oldest' ? -difference : difference
      })
  })

  return { filteredAnnouncements, search, sort }
}
