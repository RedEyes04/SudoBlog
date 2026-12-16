<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { naps, panel, pet, hearts } from '../composables/world'
import { playing } from '../composables/radio'
import { layer } from '../scene/pixels'
import { createGearRoom, roomWidth, roomHeight } from '../scene/gearRoom'

const props = defineProps<{ paused: boolean, name: string, image: string, pixel: boolean }>()
const emit = defineEmits<{ photo: [], failed: [] }>()
const canvas = ref<HTMLCanvasElement>()
const affection = ref(false)
let animation: number | undefined
let reactionTimer: number | undefined
let observer: IntersectionObserver
let visible = false
let paint: (() => void) | undefined

function playback() {
  clearInterval(animation)
  if (props.paused || !visible || document.hidden) return
  animation = window.setInterval(paint!, 1000 / 16)
}

function strokeCat() {
  pet('pet')
  affection.value = true
  clearTimeout(reactionTimer)
  reactionTimer = window.setTimeout(() => { affection.value = false }, 1200)
}

onMounted(() => {
  const room = createGearRoom()
  const surface = layer(roomWidth, roomHeight)
  const ctx = canvas.value!.getContext('2d')!
  let time = 0
  paint = () => {
    room(surface, time, naps.value)
    ctx.drawImage(surface.canvas, 0, 0)
    time += 1 / 16
  }
  paint()
  observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    playback()
  })
  observer.observe(canvas.value!)
  document.addEventListener('visibilitychange', playback)
})
watch(() => props.paused, playback)
watch(naps, () => paint?.())
onBeforeUnmount(() => {
  clearInterval(animation)
  clearTimeout(reactionTimer)
  observer.disconnect()
  document.removeEventListener('visibilitychange', playback)
})
</script>

<template>
  <div class="room">
    <canvas ref="canvas" :width="roomWidth" :height="roomHeight" aria-hidden="true"/>
    <button class="stand" :aria-label="'Inspect ' + name" @click="emit('photo')">
      <span :key="name + image">
        <img v-if="image" :src="image" :class="{pixel}" alt="" @error="emit('failed')" />
        <b v-else>{{ name[0] }}</b>
      </span>
    </button>
    <button class="cat" title="Pet Miso" aria-label="Pet Miso" @click="strokeCat">
      <svg :class="{ affection }" :key="hearts" viewBox="0 0 11 9" aria-hidden="true">
        <path fill="#ff89b6" d="M0 1h1V0h3v1h1v1h1V1h1V0h3v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V4H0z"/>
        <path fill="#ffe3ce" d="M2 1h2v1H3v1H2z"/>
      </svg>
    </button>
    <button class="radio" title="Cassette player" aria-label="Cassette player" @click="panel='music'">
      <span :class="{ playing }" aria-hidden="true">♫</span>
    </button>
  </div>
</template>

<style scoped>
.room { position:relative; isolation:isolate; }
canvas { display:block; width:100%; height:auto; image-rendering:pixelated; }
button { position:absolute; background:none; border:0; color:var(--green); cursor:pointer; font:inherit; }
.stand { left:32%; top:14%; width:36%; height:56%; cursor:zoom-in; }
.stand span { display:grid; place-items:center; width:100%; height:100%; animation:materialize .32s steps(6); }
.stand b { font-size:3em; }
img { width:94%; height:100%; min-height:0; object-fit:contain; animation:levitate 4s ease-in-out infinite; transition:scale .2s; filter:drop-shadow(0 3px 6px #15163888); }
img.pixel { image-rendering:pixelated; }
.stand:hover img { scale:1.07; }
.cat { left:9%; top:48%; width:15%; height:30%; cursor:grab; }
.cat svg { position:absolute; bottom:100%; right:17%; width:35%; }
.cat svg:not(.affection), .radio span:not(.playing) { opacity:0; transition:opacity .18s; }
.cat:is(:hover,:focus-visible) svg, .radio:is(:hover,:focus-visible) span { opacity:1; }
.cat svg.affection { animation:float 1.2s steps(7) forwards; }
.radio { left:75%; width:18%; top:35%; height:15%; }
.radio span { position:absolute; bottom:100%; left:30%; }
.radio span.playing { animation:float 1.8s infinite; }
@keyframes materialize {
  from { clip-path:inset(100% 0 0); filter:brightness(3); }
  to { clip-path:inset(0); filter:none; }
}
@keyframes levitate { 50% { transform:translateY(-4%); } }
@keyframes float { to { transform:translate(20%,-80%); opacity:0; } }
</style>
