<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useTerminal } from '../composables/useTerminal'
import { friends } from '../data/friends'
import { aboutData, siteConfig } from '../data/config'
import { projects } from '../data/projects'
import TerminalHistory from './TerminalHistory.vue'
import TerminalInput from './TerminalInput.vue'
import TerminalNav from './TerminalNav.vue'
import { hour, award, panel, light } from '../composables/world'
import WeatherLayer from './WeatherLayer.vue'
import WorldDock from './WorldDock.vue'
import NotificationCenter from './NotificationCenter.vue'
import PixelCat from './PixelCat.vue'
import NightScene from './NightScene.vue'
import DiaryFlight from './DiaryFlight.vue'
import DiaryReader from './DiaryReader.vue'
import PostDetail from './output/PostDetail.vue'
import AboutView from './output/AboutView.vue'
import FriendsList from './output/FriendsList.vue'
import GearView from './output/GearView.vue'
import ProjectsView from './output/ProjectsView.vue'

const {
  history, command, mode, cwd, selected, results, currentPost, diaryId, diaryPageTitle, tabHints, loading,
  executeCommand, openPost, back, recallHistory, handleTabComplete, clearHistory,
} = useTerminal()

const terminal = ref<HTMLElement>()
const input = ref<InstanceType<typeof TerminalInput>>()
const fullscreen = computed(() => mode.value !== 'home' && mode.value !== 'posts-list')
const illustrated = computed(() => ['about','friends','projects','gear','guestbook','diary','posts-list','post-detail'].includes(mode.value))
const active = computed(() => mode.value === 'post-detail' ? 'posts-list' : mode.value)
const landing = computed(() => mode.value === 'home' && history.value[0]?.type === 'banner')
const reading = computed(() => currentPost.value ? '/posts/' + currentPost.value.slug : diaryId.value ? '/diary/' + diaryId.value : '')
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const paused = ref(reducedMotion.matches || localStorage.getItem('sudoblog-motion') === 'off')
const starting = ref(!paused.value && !window.location.hash)
const clock = ref('')
let minuteTimer: number | undefined
let introTimer: number | undefined

function updateClock() {
  const now = new Date()
  hour.value = now.getHours()
  if (hour.value < 5) award('owl')
  clock.value = now.toTimeString().slice(0, 5)
  minuteTimer = window.setTimeout(updateClock, (60 - now.getSeconds()) * 1000)
}

function skipIntro() {
  starting.value = false
  clearTimeout(introTimer)
  window.removeEventListener('keydown', skipIntro)
  window.removeEventListener('pointerdown', skipIntro)
}

function toggleMotion() {
  paused.value = !paused.value
  localStorage.setItem('sudoblog-motion', paused.value ? 'off' : 'on')
}
function followMotion(e: MediaQueryListEvent) {
  if (e.matches) skipIntro()
  paused.value = e.matches || localStorage.getItem('sudoblog-motion') === 'off'
}
onMounted(() => {
  updateClock()
  reducedMotion.addEventListener('change', followMotion)
  if (starting.value) {
    window.addEventListener('keydown', skipIntro)
    window.addEventListener('pointerdown', skipIntro)
    introTimer = window.setTimeout(skipIntro, 1800)
  }
})
onUnmounted(() => {
  skipIntro()
  clearTimeout(minuteTimer)
  reducedMotion.removeEventListener('change', followMotion)
})

watch(() => history.value[history.value.length - 1]?.id, (_, prev) => {
  const el = terminal.value
  if (!el) return
  const initial = landing.value && history.value.length === 2
  el.scrollTop = !initial && prev && history.value.length > 1 ? el.scrollHeight : 0
  if (mode.value === 'posts-list' && selected.value > 0) scrollToSelection()
}, { flush: 'post' })

function focusTerminal(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (target.closest('input, textarea, button, a, [contenteditable]') || window.getSelection()?.toString()) return
  if (window.matchMedia('(pointer: fine)').matches) input.value?.focusInput()
}

function run(cmd: string) {
  executeCommand(cmd)
  if (window.matchMedia('(pointer: fine)').matches) nextTick(() => input.value?.focusInput())
}

function startSearch() {
  panel.value = 'search'
}

function scrollToSelection() {
  terminal.value?.querySelector('.posts-list .selected')?.scrollIntoView({ block: 'nearest' })
}

function moveSelection(direction: 'up' | 'down') {
  const index = selected.value + (direction === 'up' ? -1 : 1)
  if (!results.value[index]) return
  selected.value = index
  nextTick(scrollToSelection)
}
</script>

<template>
  <div class="terminal-shell" :data-light="light" :class="{ paused, starting, fullscreen, landing }">
    <TerminalNav :active="active" @run="run" />
    <div v-if="loading" class="loading" role="status">Loading…</div>
    <template v-else>
      <div class="stage">
        <NightScene v-if="!illustrated" :paused="paused || fullscreen" />
        <WeatherLayer />
        <button v-if="landing" aria-label="Meet the rooftop cat" class="rooftop" @click="panel='cat'"></button>
        <main v-if="fullscreen" :key="currentPost?.slug || mode" class="fullscreen-content" :class="{ studio: illustrated, panoramic: ['diary','projects','post-detail'].includes(mode) }">
          <PostDetail v-if="currentPost" :post="currentPost" @back="back" />
          <DiaryReader v-else-if="mode === 'diary'" :id="diaryId" @title="diaryPageTitle = $event" />
          <AboutView v-else-if="mode === 'about'" :about="aboutData" :paused="paused" />
          <FriendsList v-else-if="mode === 'friends' || mode === 'guestbook'" :guestbook="mode === 'guestbook'" :friends="friends" />
          <div v-else-if="mode === 'lost'" class="lost">
            <button @click="panel='cat'" aria-label="Lost cat">4<PixelCat/>4</button>
            <h2>Lost on the rooftops</h2><p>This path leads nowhere.</p>
            <button @click="run('cd ~')">$ cd ~ &nbsp; ↵</button>
          </div>
          <GearView v-else-if="mode === 'gear'" :paused="paused" />
          <ProjectsView v-else :projects="projects" />
        </main>
        <div v-show="history.length || !fullscreen" ref="terminal" class="terminal-body"
          :class="{ inline: fullscreen }" @click="focusTerminal">
          <DiaryFlight v-if="landing" />
          <div class="transcript">
            <TerminalHistory :history="history" :selected="selected" :library="mode === 'posts-list'" @run="run" @open="openPost" @search="startSearch" />
          </div>
        </div>
      </div>
      <footer>
        <button v-if="mode !== 'home'" class="back" @click="back">← {{ currentPost ? 'Posts' : diaryId ? 'Diary' : 'Back' }}</button>
        <TerminalInput ref="input" :command="command" :cwd="cwd" :mode="mode" :tab-hints="tabHints"
          @update:command="command = $event; tabHints = []" @execute="run(command)" @navigate-post-list="moveSelection"
          @clear="clearHistory" @tab-complete="handleTabComplete" @recall-history="recallHistory" />
        <a v-if="siteConfig.beian && !/x{3}/i.test(siteConfig.beian)" class="beian" href="https://beian.miit.gov.cn/#/Integrated/index"
          target="_blank" rel="noopener">{{ siteConfig.beian }}</a>
        <div class="controls">
          <WorldDock @run="run" @open="openPost" />
          <NotificationCenter :landing="landing" :starting="starting" :reading="reading" />
          <button class="motion" :aria-label="paused ? 'Play motion' : 'Pause motion'"
            :title="paused ? 'Play motion' : 'Pause motion'" @click="toggleMotion">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path v-if="paused" d="M3 2v12l10-6z" />
              <path v-else d="M3 2h3v12H3zm7 0h3v12h-3z" />
            </svg>
          </button>
          <time title="Local time">{{ clock }}</time>
        </div>
      </footer>
    </template>
  </div>
</template>

<style scoped>
.terminal-body:has(.posts-list) { padding:0; background:#100f20 }
.terminal-body:has(.posts-list) .transcript { width:100% }
.terminal-shell[data-light=day] .studio{background-color:#10243b}
.terminal-shell[data-light=dusk] .studio{background-color:#21182b}
.terminal-shell[data-light=dawn] .studio{background-color:#221e39}
button.rooftop{position:absolute;left:74%;bottom:15%;width:12%;height:24%;z-index:1}
@media(max-width:760px){button.rooftop{left:67%;top:calc(var(--sky-height)*.5);height:calc(var(--sky-height)*.35);width:22%}}
.lost{display:grid;justify-items:center;align-content:center;gap:1rem;min-height:90%;text-align:center}
.lost button:first-child{display:flex;font-size:clamp(70px,13vw,160px);font-weight:bold;color:var(--blue);text-shadow:5px 5px #42397b}
.lost svg{width:1em}
.lost button:last-child{color:var(--green);padding:12px 24px;border:1px solid}
@media(max-width:970px){.controls time{display:none}}
@media(max-width:480px){.controls .motion{width:30px}}
.terminal-shell {
  --gutter: clamp(2rem, 6.8vw, 9rem);
  --sky-height: clamp(164px, 52vw, 285px);
  display: flex;
  flex-direction: column;
  position: relative;
  height: 100vh;
  height: 100dvh;
  background: var(--bg);
  overflow: hidden;
  font-size: clamp(15px, 1.2vw, 18px);
  color-scheme: dark;
}
.stage {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}
.night-scene { z-index: -1; transition: opacity .6s; }
.fullscreen .night-scene { opacity: .075; }
.terminal-body, .fullscreen-content { flex: 1; overflow: auto; min-height: 0; }
.fullscreen-content { padding-top: 2rem; animation: arrive .38s ease-out; }
.fullscreen-content.panoramic { padding-top:0 }
.studio {
  background:
    radial-gradient(ellipse at 78% 23%, #28235366, transparent 53%),
    radial-gradient(ellipse at 6% 40%, #102b474d, transparent 47%);
}
.terminal-body {
  display: flex;
  flex-direction: column;
  padding: clamp(3.6rem, 9vh, 7rem) var(--gutter) 2rem;
  cursor: text;
  overflow-wrap: anywhere;
}
.transcript { width: min(47vw, 46rem); margin-block: auto; }
.terminal-shell:not(.landing) .transcript { margin-block: 0; }
.inline {
  flex: 0 1 auto;
  max-height: 35vh;
  padding-block: 1rem;
  border-top: 1px solid var(--dark-gray);
  background: var(--bg);
}
.inline .transcript { width: min(100%, 42rem); margin: 0; }
.loading { margin: auto; color: var(--green); }
footer {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: .68rem var(--gutter) calc(.68rem + env(safe-area-inset-bottom));
  background: #0b1021;
  border-top: 1px solid #aab9ff26;
}
button {
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--gray);
  font: inherit;
  white-space: nowrap;
}
.controls { display: flex; flex-shrink:0; align-items: center; color: var(--gray); font-size: .85em; }
.motion { width: 40px; height: 40px; transition: color .2s, transform .2s; }
.motion:hover { transform: scale(1.15); }
time { padding-left: 1.2em; margin-left: .65em; border-left: 1px solid var(--dark-gray); }
.back { font-size: .9em; padding-right: 1em; border-right: 1px solid var(--dark-gray); }
.beian { font-size: max(.72em, 12px); white-space: nowrap; text-decoration: none; color: var(--gray); }
button:hover, .beian:hover { color: var(--green); }

.starting .stage { animation: power-on .78s cubic-bezier(.23,.84,.27,1) both; }
.starting::after {
  content: '';
  pointer-events: none;
  position: absolute;
  top: calc(50% - 2rem);
  width: 100%;
  border-top: 2px solid var(--green);
  box-shadow: 0 0 20px var(--green);
  animation: beam .7s ease-out both;
}
.starting footer { animation: arrive .48s .52s both; }
.starting .night-scene { animation: dawn 1.6s ease-out both; }
@keyframes beam {
  from { transform: scaleX(.002); opacity: .3; }
  55% { transform: scaleX(1); opacity: 1; }
  to { opacity: 0; }
}
@keyframes power-on {
  0%, 36% { clip-path: inset(50% 0); }
  to { clip-path: inset(0); }
}
@keyframes dawn {
  from { opacity: .2; transform: scale(1.06); }
  to { opacity: 1; transform: none; }
}
@keyframes arrive {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: none; }
}
@media (max-width: 760px) {
  .terminal-shell { --gutter: clamp(1.1rem, 6vw, 2.6rem); font-size: 14px; }
  time { display: none; }
  footer:has(.beian) { flex-wrap: wrap; row-gap: 0; }
  .beian { order: 1; flex-basis: 100%; text-align: center; }
  .transcript { width: 100%; margin: 0; }
  .landing .terminal-body { position:relative; padding-top: var(--sky-height); }
  .landing .transcript { box-shadow: 0 0 18px 15px var(--bg); background: var(--bg); padding-top: 1rem; }
  .terminal-shell:not(.landing) .night-scene { opacity: .16; }
  footer { gap: .6rem; padding-block-start: .45rem; padding-block-end: calc(.45rem + env(safe-area-inset-bottom)); }
  .back { padding-right: .6em; }
}
@media (max-height: 580px) and (max-width: 760px) {
  .landing .terminal-body { padding-top: 3rem; }
  .landing .night-scene { opacity: .16; }
  .landing .transcript { box-shadow: none; background: none; }
}
</style>
