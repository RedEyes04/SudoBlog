<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { light, panel } from '../composables/world'
import { diaryTitle, diaryUpdateKey, fetchDiary, messenger } from '../data/diary'
import type { DiaryEntry } from '../types/diary'
import DiarySprite from './DiarySprite.vue'

const entries = ref<DiaryEntry[]>([])
const pass = ref(0)
const envelope = ref<HTMLDialogElement>()
const letter = ref<DiaryEntry>()
const current = computed(() => entries.value.length ? entries.value[pass.value % entries.value.length] : undefined)
const kind = computed(() => messenger(current.value, light.value, pass.value))
let request: AbortController | undefined

async function refresh() {
  request?.abort()
  const controller = new AbortController()
  request = controller
  try {
    const recent = await fetchDiary(controller.signal, true)
    if (controller.signal.aborted) return
    if (recent[0]?.id !== entries.value[0]?.id) pass.value = 0
    entries.value = recent
  } catch {
    if (!controller.signal.aborted) entries.value = []
  }
}

function changed(event: StorageEvent) {
  if (event.key === diaryUpdateKey) void refresh()
}
async function open() {
  if (!current.value) return
  letter.value = current.value
  await nextTick()
  envelope.value?.showModal()
}
onMounted(() => {
  void refresh()
  window.addEventListener('focus', refresh)
  window.addEventListener('storage', changed)
})
onUnmounted(() => {
  request?.abort()
  window.removeEventListener('focus', refresh)
  window.removeEventListener('storage', changed)
})
</script>

<template>
  <div class="sky-lane" :class="{ reading: panel || letter }">
    <div class="flight" :class="{ falling: kind === 'star' }" @animationiteration.self="pass++">
      <button v-if="current" :aria-label="'Open envelope · ' + current.date" @click="open">
        <DiarySprite :kind="kind" />
        <span class="letter">
          <svg viewBox="0 0 16 12" shape-rendering="crispEdges" aria-hidden="true">
            <path fill="#ffe0ad" d="M0 0h16v12H0z"/>
            <path stroke="#bf715c" fill="none" d="m0 1 8 6 8-6M0 11l6-6m10 6-6-6"/>
            <path fill="#ff7797" d="M5 4h2v1h2V4h2v3h-1v1H9v1H7V8H6V7H5z"/>
          </svg>
        </span>
      </button>
      <DiarySprite v-else class="passing" :kind="kind" />
    </div>
    <dialog ref="envelope" aria-label="Diary envelope" @click.self="envelope?.close()" @close="letter = undefined">
      <a v-if="letter" :href="'#/diary/' + letter.id" class="envelope" @click="envelope?.close()">
        <span class="paper">
          <time :datetime="letter.date">{{ letter.date }}</time>
          <strong>{{ diaryTitle(letter) }}</strong>
        </span>
        <span class="pocket" aria-hidden="true"></span>
        <span class="seal" aria-hidden="true">♥</span>
        <span class="open-link">Read diary →</span>
      </a>
      <button class="close" aria-label="Close envelope" @click="envelope?.close()">×</button>
    </dialog>
  </div>
</template>

<style scoped>
.sky-lane {
  position:absolute;
  inset:0 0 auto 54%;
  height:43%;
  overflow:hidden;
  z-index:1;
  pointer-events:none;
}
.flight {
  position:absolute;
  top:24%;
  left:27%;
  width:min(180px, 42%);
  animation:crossing 18s linear -4s infinite;
}
.falling { animation-name:shooting }
.flight button {
  display:flex;
  flex-direction:column;
  align-items:center;
  border:none;
  background:none;
  color:var(--fg);
  font:inherit;
  width:100%;
  pointer-events:auto;
  cursor:pointer;
  animation:bob 3.3s ease-in-out infinite;
}
.airmail { width:clamp(62px,5.7vw,94px) }
.passing { margin:auto }
.letter {
  position:relative;
  display:flex;
  align-items:center;
  margin-top:6px;
  max-width:96%;
  padding:2px;
  background:#392644;
  box-shadow:0 2px 0 #14133088;
}
.letter::before {
  content:'';
  position:absolute;
  left:50%;
  bottom:100%;
  height:10px;
  border-left:2px dotted #ffe5c7;
}
.letter svg { width:21px; flex:none }
.flight:has(button:focus-visible), .reading .flight { animation-play-state:paused }
@media (hover:hover) {
  .flight:has(button:hover),button:hover { animation-play-state:paused }
}
button:is(:hover,:focus-visible) .letter { transform:scale(1.2); box-shadow:0 0 14px #ffc696 }
dialog {
  width:min(430px,88vw);
  background:none;
  pointer-events:auto;
  margin:auto;
  border:0;
  padding:44px 10px 18px;
  color:var(--fg);
  overflow:auto;
}
dialog::backdrop { background:#03071bba; backdrop-filter:blur(4px) }
.close {
  position:absolute;
  top:0; right:0;
  background:none;
  color:inherit;
  font:26px var(--font);
  border:none;
  cursor:pointer;
  width:42px; height:42px;
}
.envelope {
  position:relative;
  display:block;
  padding:18px 6% 46px;
  text-align:center;
  color:#30213b;
  text-decoration:none;
  isolation:isolate;
  animation:deliver .38s ease-out;
}
.envelope::before {
  content:'';
  position:absolute;
  inset:0;
  z-index:-1;
  background:linear-gradient(#a35967,#e49a80);
  clip-path:polygon(0 36%,50% 0,100% 36%,100% 100%,0 100%);
}
.paper {
  position:relative;
  display:grid;
  align-content:center;
  gap:12px;
  background:#fff5da;
  padding:24px 16px 100px;
  min-height:216px;
  border-radius:4px;
  box-shadow:0 0 0 2px #d79076;
  animation:slide .52s ease-out;
  transition:transform .24s;
}
.paper::before {
  content:'';
  height:6px;
  position:absolute;
  inset:0 0 auto;
  background:repeating-linear-gradient(120deg,#e9737d 0 12px,transparent 12px 22px,#639ac5 22px 34px,transparent 34px 44px)
}
.paper time { font-size:13px; color:#875568; letter-spacing:2px }
.paper strong { font-size:clamp(18px,4vw,24px); overflow-wrap:anywhere; line-height:1.45 }
.pocket {
  position:absolute;
  inset:auto 0 0;
  height:154px;
  background:linear-gradient(28deg,#ffc896 49.5%,transparent 50%) left/51% 100% no-repeat,
    linear-gradient(-28deg,#ffc896 49.5%,transparent 50%) right/51% 100% no-repeat;
  clip-path:polygon(0 0,50% 46%,100% 0,100% 100%,0 100%);
  background-color:#edaa83;
  border-radius:0 0 5px 5px;
  box-shadow:inset 0 -5px #c57a66;
}
.pocket::before {
  content:'';
  position:absolute;
  inset:32% 0 0;
  background:#ffd2a2;
  clip-path:polygon(0 100%,50% 0,100% 100%);
}
.seal,.open-link { position:absolute; left:50%; translate:-50% 0 }
.seal {
  bottom:58px;
  background:#c94c68; color:#fff0bb;
  width:45px; line-height:39px; font-size:23px;
  border:3px solid #ed7780; border-radius:50%;
  box-shadow:0 3px #91344e, inset 0 0 0 2px #a23452;
}
.open-link { bottom:16px; font-size:14px; font-weight:bold; white-space:nowrap }
.envelope:is(:hover,:focus-visible) .paper { transform:translateY(-7px) }
@keyframes deliver { from { opacity:0; transform:translateY(20px) scale(.88) } }
@keyframes slide { from { transform:translateY(48px) } }
@keyframes crossing {
  0% { left:97%; top:30%; opacity:0 }
  13% { opacity:1 }
  52% { top:15% }
  80% { opacity:1 }
  96%,100% { left:-14%; top:36%; opacity:0; visibility:hidden }
}
@keyframes shooting {
  0% { left:96%; top:0; opacity:0 }
  14% { opacity:1 }
  80% { opacity:1 }
  96%,100% { left:-12%; top:47%; opacity:0; visibility:hidden }
}
@keyframes bob { 50% { transform:translateY(-5px) } }
@media(max-width:760px) {
  .sky-lane { left:0; height:var(--sky-height) }
  .flight { width:40%; animation-duration:15s }
  .airmail { width:58px }
  .letter svg { width:17px }
}
@media(max-height:580px) and (max-width:760px) { .sky-lane { display:none } }
</style>
