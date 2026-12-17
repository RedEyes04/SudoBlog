import type { Carrier, DiaryEntry } from '../types/diary'

export const diaryUpdateKey = 'sudoblog-diary-updated'

export function diaryTitle(entry: DiaryEntry) {
  if (entry.title?.trim()) return entry.title.trim()
  const firstLine = Array.from(entry.text.trim().split('\n')[0] || entry.date)
  return firstLine.length > 36 ? firstLine.slice(0, 36).join('') + '…' : firstLine.join('')
}

export function messenger(entry: DiaryEntry | undefined, period: string, pass = 0): Carrier {
  if (entry && entry.carrier !== 'auto') return entry.carrier
  if (period === 'night') return 'star'
  if (period === 'day') return pass % 2 ? 'bird' : 'plane'
  return pass % 2 ? 'plane' : 'bird'
}

export async function fetchDiary(signal: AbortSignal, recent = false): Promise<DiaryEntry[]> {
  const response = await fetch(recent ? '/api/diary?recent=1' : '/api/diary', { signal, cache: 'no-store' })
  if (!response.ok) throw new Error('Diary unavailable')
  return response.json()
}
