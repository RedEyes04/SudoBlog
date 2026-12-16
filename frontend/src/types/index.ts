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

export interface SiteConfig {
  title: string
  username: string
  hostname: string
  avatar: string
  bio: string
  bioEn?: string
  name: string
  beian?: string
  twikooEnvId?: string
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

export type TerminalMode = 'gear' | 'home' | 'posts-list' | 'post-detail' | 'about' | 'friends' | 'projects' | 'lost' | 'guestbook'

export interface HistoryEntry {
  id: number
  cwd: string
  command: string
  type: 'text' | 'help' | 'banner' | 'posts'
  text?: string
  posts?: Post[]
  query?: string
}
