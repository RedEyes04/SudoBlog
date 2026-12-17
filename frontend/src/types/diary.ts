export type Carrier = 'bird' | 'plane' | 'star'

export interface DiaryEntry {
  id: string
  date: string
  title?: string
  text: string
  carrier: Carrier | 'auto'
  published: boolean
}
