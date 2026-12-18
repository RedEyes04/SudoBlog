<script setup lang="ts">
import { ref } from 'vue'
import PixelCanvas from './PixelCanvas.vue'
import SceneBanner from './SceneBanner.vue'
import { readingRoom } from '../scene/library'
import { naps, pet } from '../composables/world'

const lit = ref(true)
</script>

<template>
  <SceneBanner title="Posts">
    <template #scene>
      <PixelCanvas :paint="s => readingRoom(s,lit)" />
      <div class="steam" aria-hidden="true"><i></i><i></i></div>
      <button class="lamp" :aria-pressed="lit" aria-label="Reading lamp" title="Switch the reading lamp" @click="lit=!lit"></button>
      <button class="cat" :aria-label="naps ? 'Wake the cat' : 'Let the cat sleep'" :title="naps ? 'Wake up' : 'Nap time'" @click="pet(naps?'wake':'sleep')">
        <svg viewBox="0 0 45 29" shape-rendering="crispEdges" aria-hidden="true">
          <path fill="#241429" d="M1 25h42v3H1z"/>
          <g class="breath">
            <path fill="#101127" d="M3 24V11h2V5h2v2h2v2h8V7h2V5h2v6h6V9h9v2h3v3h2v10h-3v2H5v-2z"/>
            <path fill="#705175" d="M5 5h2v6H5zm14 0h2v6h-2zm8 4h9v1h-9zm-4 3h5v1h-5zM3 11h1v10H3z"/>
            <path fill="#ed9186" d="M6 8h1v1h1v2H6zm13 0h1v3h-2v-1h1zM12 19h2v1h-2z"/>
            <path v-if="naps" fill="#e9a878" d="M7 17h4v1H7zm9 0h4v1h-4z"/>
            <path v-else class="eyes" fill="#ffe690" d="M7 14h4v4H7zm9 0h4v4h-4z"/>
            <path fill="#bc9094" d="M0 18h5v1H0zm1 3h5v1H1zm20-3h5v1h-5zm0 3h4v1h-4z"/>
          </g>
          <path fill="#56375e" d="M6 23h5v3H6zm9 0h5v3h-5zm23-4h3v6H27v-3h11z"/>
          <path fill="#efc1a9" d="M6 24h4v2H6zm9 0h4v2h-4z"/>
        </svg>
        <span v-if="naps">zZ</span>
      </button>
    </template>
    <slot />
  </SceneBanner>
</template>

<style scoped>
.lamp,.cat { position:absolute; z-index:1; cursor:pointer; background:none; border:none; translate:-50% 0 }
.lamp { width:26cqh; height:36%; left:calc(73.3% - 32cqh); top:44%; border-radius:45% }
.lamp:hover { background:radial-gradient(#ffe19857,transparent 72%) }
.cat { width:34cqh; left:calc(73.3% + 34cqh); top:61%; color:#ffe9a6; transition:translate .2s }
.cat:hover { translate:-50% -2px }
.cat span { position:absolute; right:10%; bottom:90%; font:bold 6cqh var(--font); animation:fog 2.6s infinite }
.cat svg { display:block; width:100% }
.breath { animation:snooze 3s steps(3) infinite }
.eyes { animation:blink 4s steps(1) infinite; transform-origin:50% 56% }
.steam { position:absolute; top:67%; left:calc(73.3% - 16cqh) }
.steam i { position:absolute; height:8px; width:4px; background:#ffe3c8; opacity:.45; animation:fog 2.6s steps(10) infinite }
.steam i + i { left:6px; animation-delay:-1.4s }
@keyframes blink { 95% { transform:scaleY(.25) } }
@keyframes snooze { 50% { transform:translateY(1px) } }
@keyframes fog { 0% { transform:translateY(8px); opacity:0 } 40% { opacity:.7 } 100% { transform:translate(-4px,-14px); opacity:0 } }
@media(max-width:760px) { .cat { left:min(87%,calc(73.3% + 33cqh)) } }
</style>
