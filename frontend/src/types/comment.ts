export type CommentMode = 'open' | 'review' | 'closed'
export interface CommentEntry {
  id: string
  page: string
  parent: string
  name: string
  website: string
  text: string
  created: string
  owner: boolean
  status: 'pending' | 'published' | 'hidden'
  qqAvatar?: boolean
}
