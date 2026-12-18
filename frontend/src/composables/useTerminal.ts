import { tabTitle } from '../data/navigation'
import { watchEffect, computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { HistoryEntry, Post, TerminalMode } from '../types'
import { award, panel, pet, record, weather, weathers } from './world'
import { playing, toggleMusic, changeTrack } from './radio'
import { posts, searchPosts, loadPosts, loadPost, postsError } from '../data/posts'
import { loadFriends } from '../data/friends'
import { siteConfig, adminConfig } from '../data/config'
import { loadProjects } from '../data/projects'
import { inboxOpen } from './notifications'

const pages = {
  'diary.md': 'diary',
  'gear.md': 'gear',
  'about.md': 'about',
  'friends.md': 'friends',
  'projects.md': 'projects',
  'guestbook.md': 'guestbook',
} as const
const commands = ['gear','diary','inbox','weather','music','cat','neofetch','history','random','guestbook','achievements','passport','banner', 'cd', 'clear', 'date', 'echo', 'help', 'ls', 'project', 'search', 'vim', 'whoami']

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
  const diaryId = ref('')
  const diaryPageTitle = ref('')
  const tabHints = ref<string[]>([])
  const loading = ref(true)
  const mode = ref<TerminalMode>('home')
  watchEffect(() => {
    const site = siteConfig.value
    const page = mode.value
    const label = diaryPageTitle.value || site.navItems.find(item => item.mode === page)?.label.trim()
    const name = page === 'home' ? undefined : page === 'post-detail' ? currentPost.value?.title :
      label || (page === 'lost' ? '404' : page === 'posts-list' ? 'Library' : page[0].toUpperCase() + page.slice(1))
    document.title = tabTitle(site, name)
  })
  const query = ref('')
  const cwd = computed(() => {
    if (mode.value === 'home') return '~'
    if (mode.value === 'post-detail' || mode.value === 'posts-list') return '~/posts'
    return '~/' + mode.value
  })
  const matches = ref<Post[]>([])
  const results = computed(() => query.value ? matches.value : posts.value)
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
    if (next === 'projects' && !loading.value) void loadProjects()
    if (next !== 'post-detail') void record()
    if (next === 'lost') award('lost')
    history.value = []
    currentPost.value = null
    diaryId.value = next === 'diary' ? hash.split('/')[2] || '' : ''
    diaryPageTitle.value = ''
    mode.value = next
    command.value = ''
    tabHints.value = []
    historyIndex = -1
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
    if (term) {
      matches.value = []
      try {
        const found = await searchPosts(term)
        if (id !== navigation) return
        matches.value = found
      } catch {
        if (id === navigation) output('search ' + term, 'Search unavailable. Please try again.')
        return
      }
    }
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
      if (fromHash) return navigate('lost',location.hash)
      output('vim ' + slug, 'Post unavailable.')
      return
    }
    selected.value = Math.max(0, results.value.findIndex(p => p.slug === slug))
    navigate('post-detail', '#/posts/' + encodeURIComponent(post.slug), fromHash)
    currentPost.value = post
    void record(post.slug)
  }

  function back() {
    if (mode.value === 'home') return output('cd ..', 'Already at the root.')
    if (mode.value === 'post-detail') void list(query.value, selected.value)
    else if (diaryId.value) navigate('diary', '#/diary')
    else home()
  }

  async function restore() {
    const hash = window.location.hash
    if (/^#\/diary\/[a-f0-9-]{36}$/.test(hash)) return navigate('diary', hash)
    if (hash.startsWith('#/posts/')) {
      const raw = hash.slice(8)
      let slug = ''
      try { slug = decodeURIComponent(raw) } catch { /* malformed link */ }
      if (slug && !/[\\/]/.test(slug) && !slug.includes('..')) return openPost(slug, true)
      return navigate('lost',hash)
    }
    if (hash === '#/posts' || hash.startsWith('#/posts?')) {
      const term = new URLSearchParams(hash.split('?')[1]).get('q') || ''
      return list(term, term === query.value ? selected.value : 0, true)
    }
    for (const page of Object.values(pages)) {
      if (hash === '#/' + page) return navigate(page, hash)
    }
    if (hash && hash !== '#/' && hash !== '#') return navigate('lost',hash)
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
      case 'inbox': inboxOpen.value = true; break
      case 'weather': {
        const choice = weathers.find(w => w === arg)
        if (choice) weather.value = choice
        else panel.value = 'weather'
        break
      }
      case 'music':
        if (arg === 'next') changeTrack(1)
        else if (arg === 'play' || arg === 'pause') {
          if (playing.value !== (arg === 'play')) toggleMusic()
        } else panel.value = 'music'
        break
      case 'cat':
        if (['feed','pet','sleep','wake'].includes(arg)) pet(arg)
        else panel.value = 'cat'
        break
      case 'diary': navigate('diary', '#/diary'); break
      case 'passport': case 'achievements': panel.value = name; break
      case 'history': output(cmd,commandHistory.map((s,i) => (i+1)+'  '+s).join('\n')); break
      case 'neofetch':
        output(cmd, [' /\\_/\\    ' + siteConfig.value.title,
          '( o.o )   ' + posts.value.length + ' posts · ' + navigator.language,
          ' > ^ <    ' + innerWidth + '×' + innerHeight + ' · ' + weather.value].join('\n'))
        break
      case 'random': {
        const post = posts.value[Math.floor(Math.random()*posts.value.length)]
        if (post) void openPost(post.slug)
        else output(cmd,'No published posts yet.')
        break
      }
      case 'guestbook': navigate('guestbook','#/guestbook'); break
      case 'cd': {
        const path = arg.replace(/\/$/, '')
        if (arg === '/' || path === '~') home()
        else if (path === '..') back()
        else if (path === 'posts' || path === '/posts') void list()
        else if (path === 'gear' || path === '/gear') navigate('gear','#/gear')
        else if (path === 'diary' || path === '/diary') navigate('diary','#/diary')
        else if (path === 'projects' || path === '/projects') navigate('projects', '#/projects')
        else output(cmd, arg ? 'No directory named ' + arg + '. Try ls.' : cwd.value)
        break
      }
      case ':q': case ':q!': case ':wq':
        if (mode.value === 'home') output(cmd, 'Nothing to close.')
        else back()
        break
      case 'gear': navigate('gear','#/gear'); break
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
        else output(cmd, 'posts/  diary/  projects/  gear/  about.md  friends.md  projects.md')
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
    const options = input.startsWith('cd ') ? ['cd posts', 'cd diary', 'cd projects', 'cd gear', 'cd ..']
      : input.startsWith('vim ') ? [...Object.keys(pages), ...posts.value.map(p => p.slug)].map(a => 'vim ' + a)
      : commands
    const matches = options.filter(option => option.toLowerCase().startsWith(input))
    tabHints.value = matches.length > 1 ? matches : []
    if (matches.length === 1) command.value = matches[0] + (options === commands ? ' ' : '')
  }

  watch(mode, next => {
    if (next !== 'post-detail' && next !== 'posts-list') query.value = ''
  })

  async function refreshLibrary() {
    if (loading.value) return
    if (mode.value === 'projects') void loadProjects()
    const id = navigation
    await loadPosts()
    if (navigation !== id || mode.value !== 'posts-list' || postsError.value) return
    if (query.value) {
      try {
        const found = await searchPosts(query.value)
        if (navigation !== id) return
        matches.value = found
      } catch { return }
    }
    selected.value = Math.min(selected.value,Math.max(0,results.value.length - 1))
    for (const entry of history.value) {
      if (entry.type === 'posts') entry.posts = results.value
    }
  }
  function onStorage(event: StorageEvent) {
    if (event.key === 'sudo-projects-updated') void loadProjects()
    if (event.key === 'sudo-posts-updated') void refreshLibrary()
  }

  onMounted(async () => {
    window.addEventListener('storage',onStorage)
    window.addEventListener('focus',refreshLibrary)
    await Promise.all([loadPosts(), loadFriends(), loadProjects()])
    window.addEventListener('hashchange', restore)
    await restore()
    loading.value = false
  })
  onUnmounted(() => {
    window.removeEventListener('storage',onStorage)
    window.removeEventListener('focus',refreshLibrary)
    window.removeEventListener('hashchange', restore)
  })

  return {
    history, command, mode, cwd, selected, results, currentPost, diaryId, diaryPageTitle, tabHints, loading,
    executeCommand, openPost, back, recallHistory, handleTabComplete, clearHistory,
  }
}
