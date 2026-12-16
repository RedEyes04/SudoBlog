<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import { siteConfig } from '../data/config'
import type { TerminalMode } from '../types'

defineProps<{ active: TerminalMode }>()
const emit = defineEmits<{ run: [cmd: string] }>()
const links = [
  { mode: 'home', label: 'Home', cmd: 'banner' },
  { mode: 'posts-list', label: 'Posts', cmd: 'cd posts' },
  { mode: 'projects', label: 'Projects', cmd: 'project' },
  { mode: 'gear', label: 'Gear', cmd: 'gear' },
  { mode: 'friends', label: 'Friends', cmd: 'vim friends.md' },
  { mode: 'about', label: 'About', cmd: 'vim about.md' },
]
const root = ref<HTMLElement>()
const handle = ref<HTMLButtonElement>()
const expanded = ref(false)
let timer: number | undefined

function close(returnFocus = false) {
  clearTimeout(timer)
  expanded.value = false
  if (returnFocus) nextTick(() => handle.value?.focus({ preventScroll: true }))
}
function show(keyboard = false) {
  clearTimeout(timer)
  expanded.value = true
  if (keyboard) nextTick(() => root.value?.querySelector<HTMLButtonElement>('nav button')?.focus())
}
function hover(e: PointerEvent) {
  if (e.pointerType === 'mouse') show()
}
function leave(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  if (root.value?.contains(document.activeElement) && document.activeElement?.matches(':focus-visible')) return
  clearTimeout(timer)
  timer = window.setTimeout(close, 260)
}
function dismiss(e: Event) {
  if (expanded.value && !root.value?.contains(e.target as Node)) close()
}
function escape(e: KeyboardEvent) {
  if (expanded.value && e.key === 'Escape') close(!!root.value?.contains(document.activeElement))
}
function select(cmd: string) {
  close()
  emit('run', cmd)
}
onMounted(() => {
  document.addEventListener('pointerdown', dismiss)
  document.addEventListener('focusin', dismiss)
  document.addEventListener('scroll', dismiss, true)
  document.addEventListener('keydown', escape)
})
onUnmounted(() => {
  clearTimeout(timer)
  document.removeEventListener('pointerdown', dismiss)
  document.removeEventListener('focusin', dismiss)
  document.removeEventListener('scroll', dismiss, true)
  document.removeEventListener('keydown', escape)
})
</script>

<template>
  <header ref="root" class="nav-area" :class="{ expanded }" @pointerenter="hover" @pointerleave="leave">
    <button ref="handle" class="handle" :aria-expanded="expanded" aria-controls="navigation"
      aria-label="Show navigation" title="Show navigation" :tabindex="expanded ? -1 : 0"
      @click="show($event.detail === 0)" @keydown.down.prevent="show(true)">
      <svg aria-hidden="true" width="28" height="30" viewBox="0 0 20 22" shape-rendering="crispEdges">
        <path fill="#86fbe3" d="M7 0h1v3H7zM2 3h2v1H2zM4 4h1v1H4zM12 3h2v1h-2zM11 4h1v1h-1z" />
        <path fill="#090c20" d="M6 4h3v1h1v4h3v1h3v1h2v7h-1v2h-1v2H7v-3H5v-2H3v-2H2v-3h1v-1h2V5h1z"/>
        <path fill="#f3f0ff" d="M6 5h3v8h1v-3h2v3h1v-2h2v3h1v-2h1v5h-1v2H8v-1H6v-2H4v-2H3v-2h2v1h1z"/>
        <path fill="#a699e8" d="M8 6h1v7H8zm7 10h2v1h-1v2H8v-1h7z"/>
        <path fill="#6debd7" d="M8 20h7v2H8z"/>
      </svg>
    </button>
    <div id="navigation" class="bar" :inert="!expanded">
      <button class="brand" @click="select('banner')"><span>&gt;_</span> {{ siteConfig.title }}</button>
      <nav aria-label="Main navigation">
        <button v-for="link in links" :key="link.mode" :aria-current="active === link.mode ? 'page' : undefined"
          @click="select(link.cmd)">{{ link.label }}</button>
      </nav>
      <button class="close" aria-label="Hide navigation" @click="close($event.detail === 0)">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m2 11 6-6 6 6" stroke="currentColor" stroke-width="2" fill="none"/></svg>
      </button>
    </div>
  </header>
</template>

<style scoped>
.nav-area {
  position: absolute;
  inset: 0 0 auto;
  height: 14px;
  z-index: 10;
}
.nav-area.expanded { height: auto; }
button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  cursor: pointer;
  white-space: nowrap;
}
.handle {
  position: absolute;
  top: 0;
  left: 50%;
  translate: -50%;
  width: 76px;
  height: 53px;
  display: grid;
  place-items: center;
  transition: opacity .2s, transform .24s;
}
.handle::before {
  content: '';
  position: absolute;
  top: 3px;
  width: 36px;
  height: 3px;
  border-radius: 3px;
  background: var(--green);
  box-shadow: 0 1px 12px #68ffe581;
}
.handle svg { animation: point 2.8s ease-in-out infinite; filter: drop-shadow(0 2px 5px #101027); }
@keyframes point {
  0%, 46%, 100% { transform: translateY(3px); }
  13%, 33% { transform: translateY(-3px); }
  23% { transform: translateY(1px); }
}
.expanded .handle { opacity: 0; transform: translateY(-16px); pointer-events: none; }
.bar {
  display: grid;
  position: relative;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  padding: 0 var(--gutter);
  font-size: .9rem;
  color: var(--gray);
  background: #0b1025ec;
  backdrop-filter: blur(18px);
  border-bottom: 1px solid var(--dark-gray);
  box-shadow: 0 12px 40px #03061944;
  transform: translateY(-105%);
  visibility: hidden;
  transition: transform .32s cubic-bezier(.2,.75,.3,1), visibility 0s .32s;
}
.expanded .bar {
  transform: none;
  visibility: visible;
  transition-delay: 0s;
}
.brand { font-weight: bold; color: var(--fg); text-align: left; overflow: hidden; text-overflow: ellipsis; }
.brand span { color: var(--green); }
nav { display: flex; gap: clamp(1rem, 3vw, 3rem); }
nav button { padding: 1.25rem 0; position: relative; }
nav button::after {
  content: '';
  position: absolute;
  bottom: 0; left: 0; right: 0; height: 2px;
  background: var(--green);
  transform: scaleX(0);
  transition: transform .2s;
}
button:hover, button[aria-current] { color: var(--green); }
nav button:hover::after, button[aria-current]::after { transform: scaleX(1); }
.close { display: grid; place-content: center; width: 36px; height: 44px; justify-self: end; }
@media (max-width: 760px) {
  .brand { display: none; }
  .bar { display: flex; padding: 0 8px 0 14px; font-size: clamp(10px, 3vw, 14px); }
  nav { justify-content: space-between; flex: 1; gap: 0; }
  .handle svg { width: 22px; height: 25px; }
  .handle { height: 46px; }
}
</style>
