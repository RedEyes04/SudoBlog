<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import PixelCanvas from './PixelCanvas.vue'
import SceneBanner from './SceneBanner.vue'
import { spaceport } from '../scene/spaceport'

defineProps<{ profile:string }>()
const phase = ref<'Ready'|'3'|'2'|'1'|'Liftoff'|'In orbit'>('Ready')
let timer: number
function launch() {
  if(phase.value!=='Ready') return
  const instant = document.querySelector('.terminal-shell.paused')
  const steps = instant ? ['In orbit','Ready'] as const : ['3','2','1','Liftoff','In orbit','Ready'] as const
  let i=0
  function next() {
    phase.value=steps[i++]
    if(phase.value!=='Ready') timer=window.setTimeout(next,phase.value==='Liftoff'?2100:phase.value==='In orbit'?1500:540)
  }
  next()
}
onUnmounted(()=>window.clearTimeout(timer))
</script>

<template>
  <SceneBanner title="Projects">
    <template #scene>
      <PixelCanvas :paint="spaceport"/>
      <div class="shoot" aria-hidden="true"></div>
      <div class="beacon" aria-hidden="true"></div>
      <button class="rocket" :class="{launching:phase==='Liftoff',away:phase==='In orbit'}"
        :disabled="phase!=='Ready'" aria-label="Launch rocket" title="Launch rocket" @click="launch">
        <svg viewBox="0 0 50 94" shape-rendering="crispEdges" aria-hidden="true">
          <g class="fire">
            <path fill="#ec515e" d="M13 86h24v15h-4v12h-4v12h-8v-12h-4v-12h-4z"/>
            <path fill="#ffc056" d="M16 85h18v16h-4v9h-3v6h-4v-6h-3v-9h-4z"/>
            <path fill="#fffabe" d="M19 86h12v10h-3v6h-6v-6h-3z"/>
          </g>
          <path fill="#121631" d="M24 0h2v4h3v5h3v6h3v9h2v23h3v5h3v5h2v8h3v25h-9v-6h-6v3h3v7H14v-7h3v-3h-6v6H2V65h3v-8h2v-5h3v-5h3V24h2v-9h3V9h3V4h3z"/>
          <path fill="#ff624c" d="M13 51v26H9v7H4V66h3v-8h2v-4h2v-3zm24 0v26h4v7h5V66h-3v-8h-2v-4h-2v-3z"/>
          <path fill="#ffab72" d="M5 66h2v16H5zm3-8h2v8H8zm30-5h2v19h-2z"/>
          <path fill="#8792cd" d="M15 24h20v56H15z"/>
          <path fill="#e8e4f5" d="M15 24h16v56H15z"/>
          <path fill="#fcf9e6" d="M17 24h5v56h-5z"/>
          <path fill="#ff684d" d="M15 24v-3h2v-6h3V9h3V4h4v5h3v6h3v6h2v3zM15 51h20v7H15zM15 74h20v5H15z"/>
          <path fill="#b23254" d="M31 51h4v7h-4zm0 23h4v5h-4zm-4-62h2v4h2v4h2v4h-4v-5h-2z"/>
          <path fill="#ffb876" d="M22 11h2v5h-2zm-3 6h3v6h-3zM17 51h5v7h-5z"/>
          <path fill="#25294e" d="M21 30h8v2h3v3h1v6h-2v3h-3v2h-6v-2h-3v-3h-2v-6h2v-3h2z"/>
          <path fill="#3288cf" d="M22 33h6v2h2v6h-2v2h-6v-2h-2v-6h2z"/>
          <path fill="#73f4f6" d="M22 33h6v2h-2v2h-2v2h-4v-4h2z"/>
          <path fill="#fff" d="M22 34h3v2h-3z"/>
          <path fill="#f26751" d="M21 63h2v2h-2zm2 2h2v2h-2zm-2 2h2v2h-2zm4 0h5v2h-5z"/>
          <path fill="#626eab" d="M17 80h16v3H17zm2 4h12v3H19zm-2 4h16v2H17z"/>
          <path fill="#ede0c3" d="M16 91h18v1H16z"/>
        </svg>
      </button>
      <div v-if="phase==='Liftoff'" class="exhaust" aria-hidden="true">
        <i v-for="n in 15" :key="n" :style="{ '--dx':(n%2?1:-1)*(16+n*2)+'cqh','--up':-n%5*4+'cqh',animationDelay:n*.045+'s' }"></i>
      </div>
    </template>
    <button class="launch" :disabled="phase!=='Ready'" aria-live="polite" @click="launch">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 1v14h2v-1h2v-1h2v-1h2v-1h2V10h2V9h2V7h-2V6h-2V5h-2V4H8V3H6V2H4V1z"/></svg>
      {{phase==='Ready'?'Launch':phase}}
    </button>
    <a v-if="profile" class="minor" :href="'https://github.com/'+encodeURIComponent(profile)" target="_blank" rel="noopener">GitHub ↗</a>
  </SceneBanner>
</template>

<style scoped>
.launch { justify-content:center; min-width:118px }
.rocket {
  position:absolute; top:12%; left:75.5%; translate:-50%; width:37.5cqh; border:none;
  background:none; cursor:pointer; transition:filter .25s; padding:0;
}
.rocket svg { display:block; width:100%; overflow:visible }
.rocket:hover { filter:drop-shadow(0 0 9px #ffaa9780) }
.rocket.away { opacity:0; pointer-events:none }
.rocket.launching { animation:liftoff 2.1s cubic-bezier(.66,0,.83,.4) forwards }
.fire { opacity:0; transform-origin:50% 90% }
.launching .fire { opacity:1; animation:burn .19s steps(3) infinite alternate }
.exhaust { position:absolute; left:75.5%; top:81%; pointer-events:none }
.exhaust i {
  position:absolute; background:#ffdcb6; width:12cqh; height:7cqh; opacity:0;
  box-shadow:0 -2cqh #ffedc9,3cqh 0 #fdc1aa,-3cqh 0 #ffefce; animation:smoke 1.3s ease-out forwards;
}
.shoot {
  position:absolute; top:5%; left:71%; width:20cqh; height:2px;
  background:linear-gradient(90deg,#d2fffb,transparent); opacity:0; animation:shoot 9s linear infinite -4s;
}
.beacon { position:absolute; top:6%; left:calc(75.5% + 26cqh); width:4px; height:4px; background:#ffa998; box-shadow:0 0 12px 4px #ff625e; animation:signal 1.8s steps(2) infinite }
@keyframes signal { 50% { opacity:.1 } }
@keyframes shoot { 0% { transform:rotate(-18deg) } 5% { opacity:.9 } 18%,100% { transform:translate(-40vw,12vw) rotate(-18deg); opacity:0 } }
@keyframes liftoff { 0% { transform:none } 100% { transform:translateY(-138%) } }
@keyframes burn { to { transform:scaleY(.73) } }
@keyframes smoke { 0% { opacity:0; transform:scale(.15) } 27% { opacity:.89 } 100% { opacity:0; transform:translate(var(--dx),var(--up)) scale(1.4) } }
@media(max-width:760px){ .launch{min-width:94px} }
</style>
