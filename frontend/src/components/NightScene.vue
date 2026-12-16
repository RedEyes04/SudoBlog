<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { light, naps } from '../composables/world'
import { layer } from '../scene/pixels'
import { createSky } from '../scene/sky'
import { createCity } from '../scene/city'
import { createRooftop } from '../scene/rooftop'

const props = defineProps<{ paused: boolean }>()
const canvas = ref<HTMLCanvasElement>()
let observer: ResizeObserver
let frame = 0
let elapsed = 0
let previous = 0
let paint: ((t: number) => void) | undefined

function resize() {
  const el = canvas.value!
  if (!el.clientWidth || !el.clientHeight) return
  const compact = window.matchMedia('(max-width: 760px)').matches
  const w = compact ? 296 : Math.round(Math.min(720, Math.max(380, el.clientWidth / 2.55)))
  const h = Math.round(w * el.clientHeight / el.clientWidth)
  if (el.width === w && el.height === h && paint) return
  el.width = w
  el.height = h
  const ctx = el.getContext('2d')!
  const screen = layer(w, h)
  const sky = createSky(w, h, compact, light.value)
  const city = createCity(w, h, compact)
  const roof = createRooftop(w, h, compact)
  paint = (t: number) => {
    sky(screen, t)
    city(screen, t)
    roof(screen, t, naps.value)
    ctx.drawImage(screen.canvas, 0, 0)
  }
  paint(elapsed)
}

function tick(now: number) {
  if (now - previous >= 1000 / 16) {
    elapsed += Math.min(now - previous, 100) / 1000
    previous = now
    paint?.(elapsed)
  }
  frame = requestAnimationFrame(tick)
}

function playback() {
  cancelAnimationFrame(frame)
  if (!props.paused && !document.hidden) {
    previous = performance.now()
    frame = requestAnimationFrame(tick)
  }
}
watch(light, () => { paint = undefined; resize() })
watch(naps, () => paint?.(elapsed))
watch(() => props.paused, playback)
onMounted(() => {
  observer = new ResizeObserver(resize)
  observer.observe(canvas.value!)
  document.addEventListener('visibilitychange', playback)
  playback()
})
onUnmounted(() => {
  observer.disconnect()
  cancelAnimationFrame(frame)
  document.removeEventListener('visibilitychange', playback)
})
</script>

<template>
  <div class="night-scene" aria-hidden="true">
    <canvas ref="canvas" />
  </div>
</template>

<style scoped>
.night-scene {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
canvas {
  display: block;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}
.night-scene::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, #080b19 0%, #080b19f7 23%, #080b19ee 37%, #080b19df 47%, #080b19a3 53%, #080b1920 63%, transparent 72%);
}
@media (max-width: 760px) {
  .night-scene { height: var(--sky-height); }
  .night-scene::after { background: linear-gradient(0deg, var(--bg), transparent 16%); }
}
</style>
