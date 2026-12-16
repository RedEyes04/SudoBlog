import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { HistoryEntry, Post, TerminalMode } from '../types'
import { posts, loadPosts, loadPost, postsError } from '../data/posts'
import { loadFriends } from '../data/friends'
import { siteConfig, adminConfig } from '../data/config'
import { loadProjects } from '../data/projects'

const pages = {
  'about.md': 'about',
  'friends.md': 'friends',
  'projects.md': 'projects',
} as const
const commands = ['banner', 'cd', 'clear', 'date', 'echo', 'help', 'ls', 'project', 'search', 'vim', 'whoami']

export function useTerminal() {
  const history = ref<HistoryEntry[]>([])
  const command = ref('')
  const commandHistory: string[] = []
  let historyIndex = -1
  let draft = ''
  let nextId = 1
  let navigation = 0
  const selected = ref(0)
  const currentPost = ref<Post | null>(null)
  const tabHints = ref<string[]>([])
  const loading = ref(true)
  const mode = ref<TerminalMode>('home')
  const query = ref('')
  const cwd = computed(() => {
    if (mode.value === 'home') return '~'
    if (mode.value === 'post-detail' || mode.value === 'posts-list') return '~/posts'
    return '~/' + mode.value
  })
  const results = computed(() => {
    const term = query.value.toLowerCase()
    if (!term) return posts.value
    return posts.value.filter(p =>
      [p.title, p.subtitle, p.summary, p.slug, ...(p.tags || [])]
        .some(value => String(value).toLowerCase().includes(term)))
  })
  const listHash = computed(() => '#/posts' + (query.value ? '?q=' + encodeURIComponent(query.value) : ''))

  function output(cmd: string, text: string, type: HistoryEntry['type'] = 'text') {
    history.value.push({
      id: nextId++, cwd: cwd.value, command: cmd, type, text,
      ...(type === 'posts' ? { posts: results.value, query: query.value } : {}),
    })
    if (history.value.length > 100) history.value.shift()
  }

  function navigate(next: TerminalMode, hash: string, replace = false) {
    navigation++
    if (hash !== window.location.hash) {
      const url = window.location.pathname + window.location.search + hash
      if (replace) window.history.replaceState(null, '', url)
      else window.history.pushState(null, '', url)
    }
    history.value = []
    currentPost.value = null
    mode.value = next
    command.value = ''
    tabHints.value = []
    historyIndex = -1
    document.title = siteConfig.value.title
  }

  function home() {
    navigate('home', '')
    query.value = ''
    output('banner', '', 'banner')
    output('help', '', 'help')
  }

  async function list(term = '', index = 0, replace = false) {
    query.value = term
    navigate('posts-list', listHash.value, replace)
    const id = navigation
    if (postsError.value) await loadPosts()
    if (id !== navigation) return
    selected.value = Math.max(0, Math.min(index, results.value.length - 1))
    const cmd = term ? 'search ' + term : 'cd posts'
    if (postsError.value) output(cmd, 'Could not load posts. Try cd posts again.')
    else output(cmd, '', 'posts')
  }

  async function openPost(slug: string, fromHash = false) {
    const id = ++navigation
    const post = await loadPost(slug)
    if (id !== navigation) return
    if (!post) {
      if (fromHash) {
        const pending = list('', 0, true)
        const listId = navigation
        await pending
        if (navigation !== listId) return
      }
      output('vim ' + slug, 'Post unavailable.')
      return
    }
    selected.value = Math.max(0, results.value.findIndex(p => p.slug === slug))
    navigate('post-detail', '#/posts/' + encodeURIComponent(post.slug), fromHash)
    currentPost.value = post
    document.title = post.title + ' · ' + siteConfig.value.title
  }

  function back() {
    if (mode.value === 'home') return output('cd ..', 'Already at the root.')
    if (mode.value === 'post-detail') void list(query.value, selected.value)
    else home()
  }

  async function restore() {
    const hash = window.location.hash
    if (hash.startsWith('#/posts/')) {
      const raw = hash.slice(8)
      let slug = ''
      try { slug = decodeURIComponent(raw) } catch { /* malformed link */ }
      if (slug && !/[\\/]/.test(slug) && !slug.includes('..')) return openPost(slug, true)
      return list('', 0, true)
    }
    if (hash === '#/posts' || hash.startsWith('#/posts?')) {
      const term = new URLSearchParams(hash.split('?')[1]).get('q') || ''
      return list(term, term === query.value ? selected.value : 0, true)
    }
    for (const page of Object.values(pages)) {
      if (hash === '#/' + page) return navigate(page, hash)
    }
    home()
  }

  function openByArgument(cmd: string, arg: string) {
    if (Object.prototype.hasOwnProperty.call(pages, arg)) {
      const page = pages[arg as keyof typeof pages]
      navigate(page, '#/' + page)
      return
    }
    const post = /^\d+$/.test(arg)
      ? results.value[Number(arg) - 1]
      : posts.value.find(p => p.slug === arg)
    if (post) void openPost(post.slug)
    else output(cmd, arg ? 'Post not found — ' + arg : 'Use vim with a post number or filename.')
  }

  function clearHistory() {
    history.value = []
    tabHints.value = []
    if (mode.value === 'posts-list') output('ls', '', 'posts')
  }

  function executeCommand(input: string) {
    const cmd = input.trim()
    command.value = ''
    tabHints.value = []
    historyIndex = -1
    if (!cmd) {
      const post = results.value[selected.value]
      if (mode.value === 'posts-list' && post) void openPost(post.slug)
      return
    }
    if (commandHistory[commandHistory.length - 1] !== cmd) commandHistory.push(cmd)
    const name = cmd.split(/\s+/, 1)[0].toLowerCase()
    const arg = cmd.slice(name.length).trim()
    if (mode.value === 'posts-list' && /^\d+$/.test(cmd)) return openByArgument(cmd, cmd)
    switch (name) {
      case 'cd': {
        const path = arg.replace(/\/$/, '')
        if (arg === '/' || path === '~') home()
        else if (path === '..') back()
        else if (path === 'posts' || path === '/posts') void list()
        else if (path === 'projects' || path === '/projects') navigate('projects', '#/projects')
        else output(cmd, arg ? 'No directory named ' + arg + '. Try ls.' : cwd.value)
        break
      }
      case ':q': case ':q!': case ':wq':
        if (mode.value === 'home') output(cmd, 'Nothing to close.')
        else back()
        break
      case 'project': navigate('projects', '#/projects'); break
      case 'vim': openByArgument(cmd, arg); break
      case 'search': void list(arg); break
      case 'help': output(cmd, '', 'help'); break
      case 'clear': clearHistory(); break
      case 'banner': home(); break
      case 'whoami': output(cmd, siteConfig.value.username); break
      case 'date': output(cmd, new Date().toString()); break
      case 'echo': output(cmd, arg); break
      case 'ls':
        if (mode.value === 'posts-list' || mode.value === 'post-detail') output(cmd, '', 'posts')
        else output(cmd, 'posts/  projects/  about.md  friends.md  projects.md')
        break
      default:
        if (name === adminConfig.command.toLowerCase()) window.location.assign(adminConfig.path + '/login')
        else output(cmd, 'Unknown command “' + name + '”. Type help to see available commands.')
    }
  }

  function recallHistory(direction: 'up' | 'down') {
    if (!commandHistory.length) return
    if (historyIndex === -1) {
      if (direction === 'down') return
      draft = command.value
    }
    const step = direction === 'up' ? 1 : -1
    historyIndex = Math.max(-1, Math.min(commandHistory.length - 1, historyIndex + step))
    command.value = historyIndex === -1 ? draft : commandHistory[commandHistory.length - 1 - historyIndex]
    tabHints.value = []
  }

  function handleTabComplete() {
    const input = command.value.trimStart().replace(/\s+/, ' ').toLowerCase()
    const options = input.startsWith('cd ') ? ['cd posts', 'cd projects', 'cd ..']
      : input.startsWith('vim ') ? [...Object.keys(pages), ...posts.value.map(p => p.slug)].map(a => 'vim ' + a)
      : commands
    const matches = options.filter(option => option.toLowerCase().startsWith(input))
    tabHints.value = matches.length > 1 ? matches : []
    if (matches.length === 1) command.value = matches[0] + (options === commands ? ' ' : '')
  }

  watch(mode, next => {
    if (next !== 'post-detail' && next !== 'posts-list') query.value = ''
  })

  onMounted(async () => {
    await Promise.all([loadPosts(), loadFriends(), loadProjects()])
    window.addEventListener('hashchange', restore)
    await restore()
    loading.value = false
  })
  onUnmounted(() => window.removeEventListener('hashchange', restore))

  return {
    history, command, mode, cwd, selected, results, currentPost, tabHints, loading,
    executeCommand, openPost, back, recallHistory, handleTabComplete, clearHistory,
  }
}
