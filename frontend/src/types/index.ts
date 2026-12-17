import type { DisplaySettings } from '../data/navigation'
export interface Post {
  slug: string
  title: string
  subtitle: string
  summary: string
  date: string
  content: string // markdown
  tags?: string[]
  cover?: string
  status?: 'publish' | 'draft'
  pinned?: boolean
}

export interface Project {
  pinned?: boolean
  id?: string
  name: string
  description: string
  tech: string[]
  link: string
  image?: string
  githubRepo?: string
  stars?: number
  language?: string
}

export interface Friend {
  id: string
  name: string
  avatar: string
  description: string
  url: string
  thumbnail: string
  status?: 'pending' | 'approved' | 'rejected'
}

export interface SiteConfig extends DisplaySettings {
  title: string
  username: string
  hostname: string
  avatar: string
  thumbnail?: string
  bio: string
  bioEn?: string
  name: string
  beian?: string
  githubUsername?: string
}

export interface AdminConfig {
  path: string
  command: string
}

export interface AboutData {
  avatar: string
  name: string
  bio: string
  bioEn?: string
}

export interface GearItem {
  category: 'electronics' | 'sports' | 'dev' | 'other'
  link: string
  name: string
  specs: string
  notes: string
  image: string
}

export type TerminalMode = 'gear' | 'home' | 'posts-list' | 'post-detail' | 'about' | 'friends' | 'projects' | 'lost' | 'guestbook' | 'diary'

export interface HistoryEntry {
  id: number
  cwd: string
  command: string
  type: 'text' | 'help' | 'banner' | 'posts'
  text?: string
  posts?: Post[]
  query?: string
}
