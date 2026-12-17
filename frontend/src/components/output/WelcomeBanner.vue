<script setup lang="ts">
import { computed, useId } from 'vue'
import type { SiteConfig } from '../../types'

const props = defineProps<{ banner: string, config: SiteConfig }>()
const gradient = useId()
// Size the SVG in Hack NF character cells, then scale the entire grid with the viewport.
const fontSize = 17
const cellWidth = fontSize * 0.602
const rowHeight = fontSize * 1.1
const art = computed(() => {
  const text = props.banner.replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, '')
  if (!text) return null
  const lines = text.split('\n')
  const columns = Math.max(...lines.map(line => line.length))
  return { lines, width: columns * cellWidth, height: lines.length * rowHeight }
})
</script>

<template>
  <div class="welcome">
    <h1 :aria-label="config.title">
      <svg v-if="art" aria-hidden="true" :width="art.width" :viewBox="`0 0 ${art.width} ${art.height}`">
        <defs>
          <linearGradient :id="gradient" gradientUnits="userSpaceOnUse" x2="100%" y2="50%">
            <stop offset="6%" stop-color="#82ffe4" />
            <stop offset="43%" stop-color="#77d8fc" />
            <stop offset="74%" stop-color="#b4a5ff" />
            <stop offset="98%" stop-color="#eda6ff" />
          </linearGradient>
        </defs>
        <g :font-size="fontSize" :fill="`url(#${gradient})`">
          <text v-for="(line, i) in art.lines" :key="i" :y="i * rowHeight + fontSize * 0.9">{{ line }}</text>
        </g>
      </svg>
      <span v-else>{{ config.title }}</span>
    </h1>
    <p class="credit">
      <span>Powered by <a href="https://github.com/RedEyes04/SudoBlog" target="_blank" rel="noopener noreferrer">SudoBlog</a></span>
      <svg viewBox="0 0 11 9" width="14" height="12" aria-hidden="true">
        <path fill="#ff88ab" d="M1 0h3v1h1v1h1V1h1V0h3v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V4H0V1h1z"/>
        <path fill="#ffdfdf" d="M2 1h2v1H3v1H2z"/>
      </svg>
      <span>Built by <a class="author" href="https://github.com/RedEyes04" target="_blank" rel="noopener noreferrer">REDEYES<span aria-hidden="true"> ↗</span></a></span>
    </p>
  </div>
</template>

<style scoped>
h1 { color: var(--green); margin: 0 0 1.05rem; line-height: 1; }
h1 svg {
  display: block;
  max-width: 98.5%;
  height: auto;
  overflow: visible;
  filter: drop-shadow(0 2px 10px #8199ff24);
}
text {
  font-family: 'Hack NF', monospace;
  font-weight: normal;
  white-space: pre;
  text-rendering: geometricPrecision;
}
h1 span {
  font-size: 1.65em;
  font-weight: bold;
  background: linear-gradient(115deg, #82ffe4 6%, #77d8fc 43%, #b4a5ff 74%, #eda6ff 98%);
  color: transparent;
  background-clip: text;
  filter: drop-shadow(0 .15em .65em #8199ff24);
}
.credit { display:flex; align-items:center; flex-wrap:wrap; gap:.3em .8em; color:#b6c2df; font-size:clamp(12px,1.22vw,16px); }
.credit a { color:var(--green); font-weight:bold; text-decoration:none; }
.credit .author { color:#d3afff; }
.credit a:hover, .credit a:focus-visible { color:white; text-decoration:underline; text-underline-offset:4px; }
.credit svg { shape-rendering:crispEdges; animation:beat 3s steps(2) infinite; }
@keyframes beat { 8%,24% { transform:scale(1.18); } 16%,32% { transform:none; } }
@media(max-width:420px) { .credit { gap:.45em; font-size:clamp(10px,3vw,12px); } }
.starting .welcome h1 { animation: reveal .58s .37s steps(18) both; }
.starting .welcome p { animation: reveal .68s .64s steps(26) both; }
@keyframes reveal {
  from { clip-path: inset(0 100% -20px 0); }
  to { clip-path: inset(0 0 -20px 0); }
}
</style>
