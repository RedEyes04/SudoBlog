<script setup lang="ts">
import { computed, ref } from 'vue'
import { useComments } from '../../composables/useComments'
import { siteConfig } from '../../data/config'
import { tools, type Tool } from '../../scene/tools'
import type { AboutData } from '../../types'
import DeskScene from '../DeskScene.vue'

const props = defineProps<{
  about: AboutData
  twikooEnvId?: string
  paused: boolean
}>()

const avatarFailed = ref(false)
const showOriginal = ref(false)
const name = computed(() => props.about.name || siteConfig.value.githubUsername || siteConfig.value.title)
const original = computed(() => props.about.bio.trim())
const english = computed(() => props.about.bioEn?.trim())
const bio = computed(() => (showOriginal.value ? original.value : english.value || original.value).split(/\n+/).filter(Boolean))
const originalLabel = computed(() => /[\u4e00-\u9fff]/.test(original.value) ? '中文' : 'Original')
const guestbook = ref<HTMLElement>()
const selected = ref<Tool>()
const preview = ref<Tool>()
const active = computed(() => preview.value || selected.value)

function choose(tool: Tool) {
  preview.value = undefined
  selected.value = selected.value?.name === tool.name ? undefined : tool
}

function openGuestbook() {
  guestbook.value?.focus({ preventScroll: true })
  guestbook.value?.scrollIntoView({ behavior: props.paused ? 'instant' : 'smooth' })
}

useComments(props.twikooEnvId, '#tcomment-about', '/about')
</script>

<template>
  <article class="about">
    <div class="intro">
      <section class="profile">
        <header>
          <div class="portrait">
            <img v-if="about.avatar && !avatarFailed" :src="about.avatar" alt="" @error="avatarFailed = true" />
            <span v-else aria-hidden="true">&gt;_</span>
          </div>
          <div class="identity">
            <div class="kicker"><b>$</b> whoami</div>
            <h1>Hi, I'm <span>{{ name }}</span><i aria-hidden="true">_</i></h1>
          </div>
        </header>

        <div class="roles">
          <span>Developer</span><span>Runner</span><span>Security explorer</span>
        </div>

        <div v-if="bio.length" class="copy" :lang="!showOriginal && english ? 'en' : originalLabel === '中文' ? 'zh' : undefined">
          <p v-for="(line, i) in bio" :key="i">{{ line }}</p>
        </div>

        <div class="actions">
          <a v-if="siteConfig.githubUsername" :href="'https://github.com/' + encodeURIComponent(siteConfig.githubUsername)"
            target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M6 1h8v1h2v2h2v2h1v8h-1v2h-2v1h-2v1h-1v-4h-1v-1h2v-1h1v-2h1V7h-1V4h-2v1H7V4H5v3H4v3h1v2h1v1h2v1H7v1H5v-1H4v-1H3v2h1v1h3v2H6v-1H4v-1H2v-2H1V6h1V4h2V2h2z" />
            </svg>
            GitHub <span aria-hidden="true">↗</span>
          </a>
          <button v-if="twikooEnvId" @click="openGuestbook">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path fill-rule="evenodd" d="M1 3h18v13H1zM3 6v8h14V6l-7 6zm2-1 5 4 5-4z" />
            </svg>
            Guestbook
          </button>
          <div v-if="original && english" class="language" role="group" aria-label="Bio language">
            <button :aria-pressed="!showOriginal" @click="showOriginal = false">EN</button>
            <span>/</span>
            <button :aria-pressed="showOriginal" @click="showOriginal = true">{{ originalLabel }}</button>
          </div>
        </div>
      </section>
      <DeskScene class="scene" :paused="paused" :tool="active" />
    </div>

    <section class="toolbox" aria-labelledby="stack-title">
      <div class="heading">
        <h2 id="stack-title">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path fill-rule="evenodd" d="M7 2h6v2h2v2h3v2h2v9H0V8h2V6h3V4h2zM7 4v2h6V4zM2 8v3h6v-1h4v1h6V8zm0 5v2h16v-2h-6v1H8v-1z"/>
          </svg>
          Tech stack
        </h2>
        <span class="rule"></span>
        <p aria-live="polite">{{ active?.info || 'Pick a tool for the monitor' }}</p>
      </div>
      <div class="tools">
        <button v-for="tool in tools" :key="tool.name" class="tool"
          :aria-pressed="selected?.name === tool.name" :class="{ active: active?.name === tool.name }"
          @pointerenter="$event.pointerType === 'mouse' && (preview = tool)" @pointerleave="preview = undefined"
          @focus="preview = tool"
          @blur="preview = undefined" @click="choose(tool)">
          <svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">
            <rect v-for="(block, i) in tool.blocks" :key="i" :x="block.x" :y="block.y"
              :width="block.width" height="1" :fill="block.color" />
          </svg>
          {{ tool.name }}
        </button>
      </div>
    </section>

    <section v-if="twikooEnvId" class="guestbook">
      <div class="heading">
        <h2 ref="guestbook" tabindex="-1">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 2h6v2h2V2h6v2h2v6h-2v2h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3v-2H1V4h2z"/>
            <path fill="#ffcfdd" d="M4 5h3v2H6v2H4z"/>
          </svg>
          Guestbook
        </h2>
        <span class="rule"></span>
      </div>
      <div id="tcomment-about" />
    </section>
  </article>
</template>

<style scoped>
.about {
  width: min(88%, 1110px);
  margin-inline: auto;
  padding: clamp(2.7rem, 7vh, 6rem) 0 4rem;
  --muted: #9ca9c8;
  --line: #303451;
  overflow-wrap: anywhere;
}
.intro {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
  align-items: center;
  gap: clamp(2.2rem, 5vw, 5rem);
}
header { display: flex; align-items: center; gap: 1.3em; }
.portrait {
  flex: none;
  width: clamp(64px, 6.2vw, 84px);
  aspect-ratio: 1;
  border: 3px solid var(--bg);
  position: relative;
  display: grid;
  place-items: center;
  color: var(--green);
  background: var(--bg-input);
}
.portrait::before, .portrait::after {
  content: '';
  position: absolute;
  inset: -6px;
  background:
    linear-gradient(currentColor 0 0) top left / 15px 3px,
    linear-gradient(currentColor 0 0) top left / 3px 15px,
    linear-gradient(currentColor 0 0) bottom right / 15px 3px,
    linear-gradient(currentColor 0 0) bottom right / 3px 15px;
  background-repeat: no-repeat;
  pointer-events: none;
}
.portrait::after { color: var(--blue); transform: rotate(90deg); }
.portrait img { width: 100%; height: 100%; object-fit: cover; position: absolute; inset: 0; }
.kicker { font-size: .87em; color: var(--muted); margin-bottom: .22em; }
.kicker b { color: var(--yellow); }
h1 {
  font-size: clamp(27px, 3.15vw, 44px);
  line-height: 1.15;
  color: #f6f4ff;
  letter-spacing: -.05em;
}
h1 span, h1 i { color: var(--green); }
h1 i { font-style: normal; animation: blink 1.15s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.roles {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin: 1.7em 0 1.3em;
  font-size: .88em;
  color: #c7baff;
}
.roles span + span::before { content: '/'; color: #626c94; margin: 0 .85em; }
.copy {
  font: 400 clamp(15px, 1.18vw, 17px)/1.72 system-ui, sans-serif;
  color: #c5cee5;
  text-wrap: pretty;
}
.copy p + p { margin-top: .8em; }
.copy:lang(zh) { line-height: 1.9; }
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .5rem clamp(1rem, 2vw, 2rem);
  margin-top: 1.45em;
  font-size: max(.88em, 13px);
}
button, .actions a {
  padding: 0;
  color: inherit;
  font: inherit;
  background: none;
  text-decoration: none;
  border: 0;
  cursor: pointer;
  transition: color .2s;
}
.actions a, .actions button, h2 {
  display: inline-flex;
  align-items: center;
  gap: .55em;
  min-height: 42px;
}
.actions svg, h2 svg {
  width: 1.4em;
  height: 1.4em;
  fill: currentColor;
  shape-rendering: crispEdges;
}
.actions a { color: var(--green); }
.actions a span { margin-left: -.25em; }
.actions > button { color: #ffadc3; }
.actions a:hover, .actions button:hover { color: white; }
.language { display: flex; align-items: center; gap: .5em; margin-left: auto; color: var(--muted); }
.language button { font-size: 13px; min-width: 28px; }
.language span { color: #4d5677; }
.language button[aria-pressed=true] { color: var(--green); font-weight: bold; }
.heading { display: flex; align-items: center; gap: 1.2em; }
h2 { color: var(--fg); font-size: 1.08em; white-space: nowrap; }
h2 svg { color: var(--yellow); }
.rule { flex: 1; height: 1px; background: var(--line); }
.heading p { color: var(--muted); font-size: max(.78em, 12px); }
.toolbox, .guestbook { margin-top: clamp(2rem, 5.4vh, 4rem); }
.tools {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  margin-top: 1rem;
  gap: 1rem;
}
.tool {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  gap: .8em;
  color: #ced4ed;
  padding: .95em 0;
  font-size: max(.86em, 13px);
  position: relative;
}
.tool::after {
  content: '';
  position: absolute;
  bottom: 0;
  width: 1.5em;
  height: 2px;
  background: var(--green);
  transform: scaleX(0);
  transition: transform .2s;
}
.tool svg { width: 2.5em; height: 2.5em; transition: transform .2s; }
.tool.active { color: var(--green); }
.tool.active svg { transform: translateY(-4px) scale(1.12); }
.tool[aria-pressed=true]::after { transform: scaleX(1); }
.guestbook h2 { scroll-margin-top: 3.2rem; }
.guestbook svg { color: var(--red); }
#tcomment-about { margin-top: 1.4rem; min-height: 12rem; }
.guestbook :deep(.tk-submit) { color: #c5cee5; }
.guestbook :deep(.el-input-group__prepend) { background-color: #191e36; color: #c7cdf2; }
.guestbook :deep(.el-input__inner), .guestbook :deep(.el-textarea__inner) {
  color: var(--fg);
  background-color: #0e1326;
  border-color: var(--line);
}
.profile, .scene, .toolbox, .guestbook { animation: appear .55s ease-out both; }
.scene { animation-delay: .07s; }
.toolbox { animation-delay: .16s; }
.guestbook { animation-delay: .22s; }
@keyframes appear { from { opacity: 0; transform: translateY(10px); } }
@media (max-width: 1000px) {
  .about { width: 91%; }
  .intro { gap: 1.8rem; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .roles span + span::before { margin: 0 .56em; }
  .roles { font-size: 13px; }
}
@media (min-width: 801px) and (max-height: 780px) {
  .about { max-width: 1040px; padding-top: 2rem; }
  .toolbox { margin-top: 1rem; }
  .tools { margin-top: .5rem; }
}
@media (max-width: 800px) {
  .about { width: min(88%, 540px); padding-top: 2.5rem; }
  .intro { grid-template-columns: 100%; gap: 1.75rem; }
  .tools { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .5rem; }
  .heading { gap: .7em; }
  .heading p { width: 21ch; min-height: 3.2em; text-align: right; align-content: center; }
}
@media (max-width: 420px) {
  header { gap: 1em; }
  .portrait { width: 54px; }
  h1 { font-size: clamp(20px, 6.5vw, 27px); }
  .roles { font-size: 12px; }
  .roles span + span::before { margin-inline: .45em; }
  .copy { font-size: 14px; }
  .actions { gap: .35rem .8rem; }
  .language { gap: .2em; }
  .tool { font-size: 12px; }
}
@media (max-width: 360px) {
  .actions { font-size: 12px; column-gap: .45rem; }
  .actions a, .actions button { gap: .3em; }
}
</style>
