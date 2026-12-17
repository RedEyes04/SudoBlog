<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { light } from '../composables/world'
import { paintPostOffice, type Sky } from '../scene/skyPost'
import DiarySprite from './DiarySprite.vue'
import PixelCat from './PixelCat.vue'

defineProps<{ reading: boolean }>()
const canvas = ref<HTMLCanvasElement>()
const cycle: Sky[] = ['dawn','day','dusk','night']
const preview = ref<Sky>()
const peek = ref(false)
const sky = computed(() => preview.value ?? light.value)
const next = computed(() => cycle[(cycle.indexOf(sky.value)+1)%cycle.length])
function paint() {
  if (canvas.value) paintPostOffice(canvas.value, sky.value)
}
let observer: ResizeObserver
onMounted(() => {
  observer = new ResizeObserver(paint)
  observer.observe(canvas.value!)
  paint()
})
watch(sky, paint)
onUnmounted(() => observer.disconnect())
</script>

<template>
  <header class="sky" :class="{ compact:reading }">
    <canvas ref="canvas" aria-hidden="true" />
    <div class="breeze" aria-hidden="true">
      <i v-for="n in 12" :key="n" :style="{ left:(n*61%100)+'%', top:(n*37%57+5)+'%', animationDelay: -n*.37+'s' }"></i>
      <DiarySprite class="plane" kind="plane" />
      <b v-for="n in 9" :key="'petal-'+n" :style="{ animationDelay:-n*1.73+'s', right:(n*7%9)+'%', animationDuration:(7+n*.5)+'s' }"></b>
    </div>
    <button class="sun" :aria-label="'Change sky to ' + next" :title="'Change sky to ' + next" @click="preview=next"></button>
    <button class="postbox" aria-label="Peek inside the postbox" title="Knock knock…" :aria-pressed="peek" @click="peek=!peek">
      <PixelCat v-if="peek" />
      <span v-if="peek" aria-hidden="true">♥</span>
    </button>
    <div class="sign">
      <div class="brand">
        <svg viewBox="0 0 38 16" shape-rendering="crispEdges" aria-hidden="true">
          <path fill="#dbdeff" d="M0 2h8v3H2V4H0zm3 5h5v2H4V8H3zm3 4h2v2H6zM30 2h8v2h-2v1h-6zm0 5h5v1h-1v1h-4zm0 4h2v2h-2z"/>
          <path fill="#ffda9e" d="M10 1h18v14H10z"/>
          <path fill="none" stroke="#d16a6a" d="m10 2 9 7 9-7m-18 12 6-7m12 7-6-7"/>
          <path fill="#fb6074" d="M16 6h2v1h2V6h2v3h-1v1h-1v1h-2v-1h-1V9h-1z"/>
        </svg>
        SKY POST
      </div>
      <div class="wordmark" :role="reading ? 'img' : 'heading'" :aria-level="reading ? undefined : 1" aria-label="Diary">
        <svg viewBox="0 0 49 14" shape-rendering="crispEdges" aria-hidden="true">
          <defs>
            <linearGradient id="diary-ink" x2="1" y2=".25">
              <stop stop-color="#88ffde"/><stop offset=".5" stop-color="#86d6ff"/><stop offset="1" stop-color="#dcb0ff"/>
            </linearGradient>
            <path id="diary-letters" fill-rule="evenodd" d="M0 0h7v1h2v2h1v5H9v2H7v1H0zm3 2v7h3V8h1V3H6V2zM12 0h3v2h-3zm0 3h3v8h-3zM18 3h6v1h1v7h-7v-1h-1V7h1V6h4V5h-4zm2 5v1h2V8zM27 3h3v1h1V3h3v2h-3v1h-1v5h-3zM35 3h3v6h2V3h3v10h-1v1h-6v-2h4v-1h-4v-1h-1z"/>
          </defs>
          <use href="#diary-letters" fill="#312858" y=".85" stroke="#161433" stroke-width=".6"/>
          <use href="#diary-letters" fill="#5960b1" y=".45"/>
          <use href="#diary-letters" fill="url(#diary-ink)"/>
          <path class="cursor" fill="#80ffe1" d="M45 9h5v2h-5z"/>
        </svg>
      </div>
      <slot />
    </div>
  </header>
</template>

<style scoped>
.sky { height:clamp(285px,41vh,420px); container-type:size; position:relative; isolation:isolate; overflow:hidden; background:#121738 }
.compact { height:clamp(204px,27vh,275px) }
.compact .sign { gap:10px; padding-top:6px }
.compact .wordmark { width:min(230px,27vw,106cqh) }
canvas,.sky::after,.breeze { position:absolute; inset:0; width:100%; height:100%; pointer-events:none }
canvas { image-rendering:pixelated }
.sky::after {
  content:'';
  background:linear-gradient(90deg,#080e27ed,#0a1230ca 19%,#10153973 34%,transparent 50%),
    linear-gradient(0deg,#0a0f25 0%,transparent 18%);
}
.sign {
  position:relative;
  z-index:1;
  display:flex; flex-direction:column; align-items:flex-start; justify-content:center;
  gap:clamp(12px,2.1vh,22px);
  width:var(--diary-width);
  height:100%;
  margin:auto;
  padding-top:14px;
  pointer-events:none;
}
.sign :slotted(*) { pointer-events:auto }
.brand { display:flex; align-items:center; gap:12px; font-weight:bold; font-size:14px; letter-spacing:.24em; color:#ffe3af }
.brand svg { width:47px }
.wordmark { width:min(315px,29vw,38vh); filter:drop-shadow(0 5px #100f2db0) }
.wordmark svg { display:block; width:100%; overflow:visible }
.cursor { animation:blink 1.2s steps(1) infinite }
.sun {
  position:absolute; z-index:1; top:30%; left:53.2%;
  height:25%; aspect-ratio:1; border:none; border-radius:50%; cursor:pointer;
  transform:translate(-50%,-50%); background:none; transition:box-shadow .25s;
}
.sun:hover { box-shadow:0 0 28px #fffac799,inset 0 0 15px #fffac759 }
.breeze i {
  position:absolute; height:3px; width:9px; background:#fff3c7; box-shadow:0 0 8px #ffdaa3;
  animation:glitter 4s steps(5) infinite;
}
.breeze i::before { content:''; position:absolute; left:3px; top:-3px; width:3px; height:9px; background:inherit }
.plane { position:absolute; left:60%; top:8%; width:clamp(52px,6vw,24cqh); animation:fly 24s linear infinite -6s }
.breeze b { position:absolute; top:20%; width:5px; height:4px; background:#ff98b7; opacity:0; animation:drift linear infinite }
.postbox {
  position:absolute; left:calc(75% - 29.5cqh); top:67%; transform:translate(-50%,-50%);
  width:max(44px,13cqh); height:max(44px,18cqh); background:none; border:none; cursor:pointer;
}
.postbox:hover { background:radial-gradient(#ffd68670,transparent 68%) }
.postbox svg { position:absolute; width:13cqh; bottom:calc(50% + 6cqh); left:50%; translate:-50%; animation:peek .36s steps(6) }
.postbox span { position:absolute; color:#ff7196; font: bold 6cqh var(--font); left:50%; translate:-50%; bottom:calc(50% + 14cqh); animation:beat 1.8s steps(4) infinite }
@keyframes peek { from { transform:translateY(7px) scale(.4) } }
@keyframes beat { 50% { transform:translateY(-3px) } }
@keyframes drift {
  10%,75% { opacity:.94 }
  35% { transform:translate(-22px,28cqh) rotate(140deg) }
  65% { transform:translate(-84px,46cqh) rotate(340deg) }
  to { transform:translate(-135px,68cqh) rotate(500deg) }
}
@keyframes blink { 55% { opacity:0 } }
@keyframes glitter { 0%,60%,100% { opacity:0 } 80% { opacity:1 } }
@keyframes fly {
  from { transform:translate(26vw,0); opacity:0 }
  10%,58% { opacity:1 }
  36% { transform:translate(-5vw,0) }
  54% { transform:translate(-19vw,19cqh) }
  78%,100% { transform:translate(-38vw,26cqh); opacity:0 }
}
@media(max-width:760px) {
  .sky { height:clamp(212px,55vw,275px) }
  .sky::after { background:linear-gradient(90deg,#090e29eb, #0c123293 33%,transparent 54%),linear-gradient(0deg,#0a0f25,transparent 20%) }
  .brand { font-size:11px; gap:7px }
  .brand svg { width:31px }
  .wordmark,.compact .wordmark { width:37vw }
  .sign { gap:14px }
  .plane { width:46px; top:5% }
  .compact { height:clamp(185px,48vw,232px) }
}
</style>
