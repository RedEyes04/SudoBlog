<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { createDesk, height, width, weatherOptions, type Weather } from '../scene/desk'
import { layer } from '../scene/pixels'
import type { Tool } from '../scene/tools'

const props = defineProps<{ paused: boolean, tool?: Tool }>()
const canvas = ref<HTMLCanvasElement>()
const weather = ref<Weather>('Clear')
const hearts = ref(0)
let heartTimer: number | undefined
let observer: IntersectionObserver
let visible = false
let timer: number | undefined
let time = 0
let paint: (() => void) | undefined

function petCat() {
  clearTimeout(heartTimer)
  hearts.value++
  heartTimer = window.setTimeout(() => { hearts.value = 0 }, 1500)
}

function playback() {
  clearInterval(timer)
  if (visible && !props.paused && !document.hidden) {
    timer = window.setInterval(() => {
      time += 1 / 16
      paint?.()
    }, 1000 / 16)
  }
}

onMounted(() => {
  const surface = layer(width, height)
  const draw = createDesk()
  const ctx = canvas.value!.getContext('2d')!
  paint = () => {
    draw(surface, time, weather.value, props.tool)
    ctx.drawImage(surface.canvas, 0, 0)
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
// Changing a setting should also refresh the still image when motion is paused.
watch([weather, () => props.tool], () => paint?.())
onUnmounted(() => {
  observer.disconnect()
  clearInterval(timer)
  clearTimeout(heartTimer)
  document.removeEventListener('visibilitychange', playback)
})
</script>

<template>
  <figure>
    <div class="art">
      <canvas ref="canvas" :width="width" :height="height" role="img"
        :aria-label="`A cat at a desk overlooking the city. Weather: ${weather}. Monitor: ${tool?.name || 'terminal'}.`" />
      <button type="button" class="cat" aria-label="Pet the cat" @click="petCat">
        <svg v-if="hearts" :key="hearts" viewBox="0 0 27 13" aria-hidden="true" shape-rendering="crispEdges">
          <path fill="#ff80a8" d="M10 0h3v1h2V0h3v1h1v4h-1v1h-1v1h-1v1h-1v1h-2V8h-1V7h-1V6h-1V5H9V1h1z"/>
          <path fill="#ffe1eb" d="M10 2h2v1h-1v1h-1z"/>
          <path fill="#ffa9bd" d="M0 7h2v1h1V7h2v3H4v1H3v1H2v-1H1v-1H0zm22-2h2v1h1V5h2v3h-1v1h-1v1h-1V9h-1V8h-1z"/>
        </svg>
      </button>
    </div>
    <figcaption role="group" aria-label="Window weather">
      <button v-for="option in weatherOptions" :key="option" type="button"
        :aria-pressed="weather === option" @click="weather = option">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor" shape-rendering="crispEdges">
          <path v-if="option === 'Clear'" d="M5 1h3v1H6v5h1v2h2v1h5V8h1v3h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2zM12 1h1v2h2v1h-2v2h-1V4h-2V3h2z" />
          <path v-else-if="option === 'Rain'" d="M5 1h6v2h2v2h2v4H1V5h2V3h2zM3 10h2v2H4v2H2v-2h1zm5 1h2v2H9v2H7v-2h1zm5-1h2v2h-1v2h-2v-2h1z" />
          <path v-else d="M7 0h2v3h2v2H9v2h2V5h2V3h2v3h-2v1h3v2h-3v1h2v3h-2v-2h-2V9H9v2h2v2H9v3H7v-3H5v-2h2V9H5v2H3v2H1v-3h2V9H0V7h3V6H1V3h2v2h2v2h2V5H5V3h2z"/>
        </svg>
        {{ option }}
      </button>
    </figcaption>
  </figure>
</template>

<style scoped>
figure { position: relative; min-width: 0; }
.art { position: relative; }
.cat {
  position: absolute;
  left: 68%;
  top: 54%;
  width: 17%;
  height: 31%;
  cursor: grab;
  background: transparent;
  border: none;
}
.cat:active { cursor: grabbing; }
.cat svg {
  position: absolute;
  bottom: 94%;
  left: -18%;
  width: 82%;
  animation: hearts 1.5s ease-out both;
}
@keyframes hearts {
  0% { opacity: 0; transform: translateY(10px) scale(.4); }
  20%, 65% { opacity: 1; }
  100% { opacity: 0; transform: translateY(-22px); }
}
figure::before {
  content: '';
  position: absolute;
  inset: -10% -4% 0;
  background: radial-gradient(ellipse, #8d75ff45, transparent 70%);
  pointer-events: none;
}
canvas {
  position: relative;
  display: block;
  image-rendering: pixelated;
  width: 100%;
  clip-path: polygon(0 8px, 8px 8px, 8px 0, calc(100% - 8px) 0,
    calc(100% - 8px) 8px, 100% 8px, 100% calc(100% - 8px),
    calc(100% - 8px) calc(100% - 8px), calc(100% - 8px) 100%,
    8px 100%, 8px calc(100% - 8px), 0 calc(100% - 8px));
}
figcaption {
  display: flex;
  justify-content: center;
  gap: 1.25em;
  margin-top: .5em;
}
figcaption button {
  display: flex;
  align-items: center;
  gap: .6em;
  padding: 0 .3em;
  min-height: 40px;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--gray);
  font: 500 max(.82em, 13px) var(--font);
  transition: color .2s;
}
button[aria-pressed="true"], figcaption button:hover { color: var(--green); }
button[aria-pressed="true"] svg { color: var(--yellow); filter: drop-shadow(0 0 6px #ffd1855c); }
figcaption button:hover svg { transform: translateY(-2px); }
</style>
