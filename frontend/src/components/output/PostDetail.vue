<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import type { Post } from '../../types'
import { views, read, award } from '../../composables/world'
import { posts } from '../../data/posts'
import { useComments } from '../../composables/useComments'

const props = defineProps<{ post: Post, twikooEnvId?: string }>()
useComments(props.twikooEnvId, '#tcomment', window.location.hash || '/')

// The parent keys this component by slug. Build the rendered article once per visit.
const rendered = marked.parse(props.post.content, { async: false, breaks: true, gfm: true })
const html = DOMPurify.sanitize(rendered, {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ['style', 'form', 'button'],
  FORBID_ATTR: ['style', 'name'],
})
const minutes = Math.max(1, Math.ceil((html.replace(/<[^>]*>/g,'').match(/[\u3400-\u9fff]|[a-z0-9]+/gi)?.length || 0)/250))
const related = posts.value.filter(p => p.slug !== props.post.slug)
  .map(p => ({...p,score:p.tags?.filter(t=>props.post.tags?.includes(t)).length || 0}))
  .sort((a,b) => b.score-a.score).slice(0,3)
const progress = ref(0)
const storageKey = 'sudo-page-' + props.post.slug
let scroller: HTMLElement | null = null
let size: ResizeObserver | undefined
interface Position { top:number; index:number; offset:number }
let restore:Position | undefined
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null')
  if (saved?.top > 0 && Number.isFinite(saved.offset)) restore = saved
} catch { /* No saved position */ }
let finish: number | undefined
function updateProgress(event?:Event) {
  if (!scroller || !body.value) return
  const el = scroller
  // Keep the same paragraph in view as images above it finish loading.
  if (restore && !event) {
    const anchor = body.value.children[restore.index]
    const target = anchor ? el.scrollTop + anchor.getBoundingClientRect().top - el.getBoundingClientRect().top - restore.offset : restore.top
    if (Math.abs(target - el.scrollTop) > 1) el.scrollTop = Math.max(0,target)
  }
  const end = body.value.getBoundingClientRect().bottom - el.getBoundingClientRect().top + el.scrollTop - el.clientHeight
  progress.value = end <= 0 ? 100 : Math.min(100, Math.round(el.scrollTop/end*100))
  if (progress.value < 100) { clearTimeout(finish); finish = undefined }
  else if (!finish && !read.value.includes(props.post.slug)) {
    finish = window.setTimeout(() => {
      read.value.push(props.post.slug)
      award('first')
      if (read.value.length >= 10) award('books')
    },1300)
  }
}
function remember() {
  if (!scroller || !body.value) return
  const top = Math.round(scroller.scrollTop)
  const y = scroller.getBoundingClientRect().top
  const elements = Array.from(body.value.children)
  const index = elements.findIndex(child => child.getBoundingClientRect().bottom >= y)
  const offset = index < 0 ? 0 : Math.round(elements[index].getBoundingClientRect().top - y)
  try { localStorage.setItem(storageKey,JSON.stringify({top,index,offset})) } catch { /* Session only */ }
}
function cancelRestore(){ restore = undefined }
const body = ref<HTMLElement>()
const tocItems = ref<{ id: string, text: string, level: number }[]>([])
const activeId = ref('')
let observer: IntersectionObserver | undefined

function scrollToHeading(id: string) {
  cancelRestore()
  document.getElementById(id)?.scrollIntoView({ behavior: document.querySelector('.terminal-shell.paused') ? 'auto' : 'smooth', block: 'start' })
  activeId.value = id
}

async function copyCode(button: HTMLButtonElement, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    button.textContent = 'Copied'
  } catch {
    button.textContent = 'Select and copy'
  }
  setTimeout(() => { button.textContent = 'Copy' }, 2000)
}

onMounted(() => {
  const el = body.value
  if (!el) return
  scroller = el.closest('.fullscreen-content')
  scroller?.addEventListener('scroll',updateProgress,{passive:true})
  scroller?.addEventListener('wheel',cancelRestore,{passive:true})
  scroller?.addEventListener('pointerdown',cancelRestore)
  scroller?.addEventListener('keydown',cancelRestore)
  window.addEventListener('pagehide',remember)
  size = new ResizeObserver(() => updateProgress())
  size.observe(el)
  if (scroller) size.observe(scroller)
  observer = new IntersectionObserver(entries => {
    const visible = entries.find(entry => entry.isIntersecting)
    if (visible) activeId.value = visible.target.id
  }, { root: el.closest('.fullscreen-content'), rootMargin: '0px 0px -60% 0px' })

  // Derive the TOC from actual headings, including mixed Markdown and TipTap HTML.
  el.querySelectorAll('h1, h2').forEach((heading, index) => {
    const text = heading.textContent?.trim()
    if (!text) return
    heading.id = 'article-heading-' + index
    tocItems.value.push({ id: heading.id, text, level: heading.tagName === 'H1' ? 1 : 2 })
    observer?.observe(heading)
  })

  el.querySelectorAll('img').forEach(img => {
    function showFallback() {
      const link = document.createElement('a')
      if (!/^https?:/i.test(img.src)) {
        img.replaceWith(document.createTextNode(img.alt || 'Image unavailable'))
        return
      }
      link.href = img.src
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.textContent = 'Image unavailable · ' + (img.alt || 'View original') + ' ↗'
      img.replaceWith(link)
    }
    img.loading = 'lazy'
    if (img.complete && !img.naturalWidth) showFallback()
    else img.addEventListener('error', showFallback, { once: true })
    img.alt = img.alt.replace(/\|\d+$/, '')
  })
  el.querySelectorAll('pre').forEach(pre => {
    const code = pre.querySelector('code') || pre
    const wrapper = document.createElement('div')
    wrapper.className = 'code-block-wrapper'
    const header = document.createElement('div')
    header.className = 'code-block-header'
    const language = document.createElement('span')
    language.className = 'code-lang-label'
    language.textContent = code.className.match(/language-(\S+)/)?.[1] || 'code'
    const button = document.createElement('button')
    button.className = 'copy-btn'
    button.textContent = 'Copy'
    button.onclick = () => copyCode(button, code.textContent || '')
    header.append(language, button)
    pre.replaceWith(wrapper)
    wrapper.append(header, pre)
  })
})

onBeforeUnmount(() => {
  remember()
  clearTimeout(finish)
  observer?.disconnect()
  size?.disconnect()
  scroller?.removeEventListener('scroll',updateProgress)
  scroller?.removeEventListener('wheel',cancelRestore)
  scroller?.removeEventListener('pointerdown',cancelRestore)
  scroller?.removeEventListener('keydown',cancelRestore)
  window.removeEventListener('pagehide',remember)
})
</script>

<template>
  <div class="post-page">
    <div role="progressbar" aria-label="Reading progress" :aria-valuenow="progress" class="progress" :style="{width:progress+'%'}"/>
    <!-- Main content -->
    <div class="post-content">
      <!-- Header -->
      <div class="post-header">
        <h1 class="post-title">{{ post.title }}</h1>
        <p v-if="post.subtitle" class="post-subtitle">{{ post.subtitle }}</p>
        <p class="post-date">{{ post.date }} · {{minutes}} min read <span v-if="views !== undefined"> · {{views}} {{views===1?'view':'views'}}</span></p>
        <div class="tags"><a v-for="tag in post.tags" :key="tag" :href="'#/posts?q='+encodeURIComponent('#'+tag)">#{{tag}}</a></div>
      </div>

      <!-- Summary -->
      <div v-if="post.summary" class="post-summary">
        <span class="summary-label">Summary · </span>{{ post.summary }}
      </div>

      <hr class="divider" />

      <!-- Markdown body -->
      <div ref="body" class="markdown-body" v-html="html" />

      <hr class="divider" />

      <section v-if="related.length" class="related">
        <h3>Read next</h3>
        <a v-for="p in related" :key="p.slug" :href="'#/posts/'+encodeURIComponent(p.slug)">{{p.title}} →</a>
      </section>
      <button class="top" @click="cancelRestore();scroller?.scrollTo(0,0)">↑ Back to top</button>
      <!-- Comments -->
      <div id="tcomment" class="comment-section" />
    </div>

    <!-- TOC floating sidebar (right side) -->
    <nav v-if="tocItems.length > 0" class="toc-sidebar">
      <div class="toc-title">Contents</div>
      <ul class="toc-list">
        <li
          v-for="item in tocItems"
          :key="item.id"
          class="toc-item"
          :class="{
            'toc-h1': item.level === 1,
            'toc-h2': item.level === 2,
            active: activeId === item.id,
          }"
          role="button" tabindex="0" @keydown.enter="scrollToHeading(item.id)"
          @click="scrollToHeading(item.id)"
        >
          {{ item.text }}
        </li>
      </ul>
    </nav>
  </div>
</template>

<style scoped>
.progress{position:fixed;top:0;left:0;height:3px;z-index:20;background:linear-gradient(90deg,#78eedc,#bf97ff);pointer-events:none}
.top,.tags a,.related a{font:inherit;font-size:.9em;text-decoration:none;background:none;border:none;color:var(--green);cursor:pointer;margin-right:1em}
.related a{display:block;margin:1rem 0}
.tags{margin-top:.6rem}
.top{margin:1rem 0}
.post-page .post-content{min-width:0}

.post-page {
  min-height: 100%;
  padding: 2rem;
  display: flex;
  gap: 2rem;
  justify-content: center;
  cursor: default;
}

.markdown-body {
  cursor: auto;
  overflow-wrap: anywhere;
  font-size: max(16px, 1em);
  line-height: 1.8;
}

/* ── TOC floating sidebar (right side) ── */
.toc-sidebar {
  position: sticky;
  align-self: flex-start;
  top: 2rem;
  flex-shrink: 0;
  width: 220px;
  max-height: calc(100vh - 14rem);
  overflow-y: auto;
  padding: 0.8rem 1rem;
  background: var(--bg-input);
  backdrop-filter: blur(6px);
  border: 1px solid var(--dark-gray);
  border-left: 3px solid var(--green);
  border-radius: 6px;
  z-index: 10;
  transition: opacity 0.3s;
}

.toc-title {
  color: var(--green);
  font-weight: bold;
  font-size: 0.95em;
  margin-bottom: 0.75rem;
  padding-bottom: 0.4rem;
  border-bottom: 1px solid var(--dark-gray);
}

.toc-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.toc-item {
  color: var(--gray);
  font-size: 0.82em;
  line-height: 1.5;
  padding: 0.25em 0;
  cursor: pointer;
  transition: color 0.15s, padding-left 0.15s;
  border-radius: 2px;
  word-break: break-word;
}

.toc-item:hover {
  color: var(--fg);
}

.toc-item.active {
  color: var(--green);
  font-weight: bold;
}

.toc-h1 {
  /* top-level: no indent */
}

.toc-h2 {
  padding-left: 1.2em;
}

/* ── Main content ── */
.post-content {
  max-width: 860px;
  min-width: 0;
  flex: 1;
  padding-bottom: 1rem;
  padding-right: 0;
}

.post-header {
  margin-bottom: 1.5rem;
}

.post-title {
  color: var(--green);
  font-size: 1.6em;
  margin-bottom: 0.2em;
}

.post-subtitle {
  color: var(--yellow);
  font-size: 1.1em;
  margin-bottom: 0.2em;
}

.post-date {
  color: var(--gray);
  font-size: 0.85em;
}

.post-summary {
  background: rgba(113, 243, 217, 0.08);
  border-left: 3px solid var(--green);
  padding: 0.6em 0.8em;
  margin-bottom: 1rem;
  border-radius: 3px;
  color: var(--fg);
  line-height: 1.5;
}

.summary-label {
  color: var(--green);
  font-weight: bold;
}

.divider {
  border: none;
  border-top: 1px solid var(--dark-gray);
  margin: 1.2em 0;
}

/* ── Code block wrapper ── */
.post-content :deep(.code-block-wrapper) {
  margin: 1em 0;
  border: 1px solid var(--dark-gray);
  border-radius: 6px;
  overflow: hidden;
}

.post-content :deep(.code-block-header) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.4em 0.9em;
  background: rgba(76, 86, 106, 0.3);
  border-bottom: 1px solid var(--dark-gray);
}

.post-content :deep(.code-lang-label) {
  color: var(--blue);
  font-size: 0.8em;
  font-family: var(--font);
  text-transform: lowercase;
}

.post-content :deep(.copy-btn) {
  background: transparent;
  border: 1px solid var(--dark-gray);
  color: var(--gray);
  padding: 0.15em 0.7em;
  border-radius: 3px;
  cursor: pointer;
  font-size: 0.8em;
  font-family: inherit;
  transition: border-color 0.2s, color 0.2s;
}

.post-content :deep(.copy-btn:hover) {
  border-color: var(--green);
  color: var(--green);
}

.post-content :deep(.code-block-wrapper pre) {
  margin: 0;
  padding: 0.9em;
  background: rgba(0, 0, 0, 0.2);
  overflow-x: auto;
  border-radius: 0;
}

.post-content :deep(.code-block-wrapper code) {
  background: transparent;
  padding: 0;
  font-size: 0.85em;
}

/* ── Twikoo comments ── */
.comment-section {
  margin-top: 1rem;
  width: 100%;
}

/* ── Responsive: hide TOC on narrow screens ── */
@media (max-width: 1200px) {
  .toc-sidebar {
    display: none;
  }
}

@media (max-width: 768px) {
  .post-page {
    padding: 1rem;
  }
}
</style>
