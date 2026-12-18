<script setup lang="ts">
import { onMounted, onUnmounted, ref, watchEffect } from 'vue'
import { layer, type Layer } from '../scene/pixels'

const props = withDefaults(defineProps<{ paint: (s:Layer) => void, height?: number }>(), { height:132 })
const canvas = ref<HTMLCanvasElement>()
const ratio = ref(0)
let observer: ResizeObserver
onMounted(() => {
  const el = canvas.value!
  observer = new ResizeObserver(() => {
    ratio.value = el.clientHeight ? el.clientWidth/el.clientHeight : 0
  })
  observer.observe(el)
})
watchEffect(() => {
  if (!canvas.value || !ratio.value) return
  const w = Math.round(props.height * ratio.value)
  const surface = layer(w, props.height)
  props.paint(surface)
  canvas.value.width = w
  canvas.value.height = props.height
  canvas.value.getContext('2d')!.drawImage(surface.canvas,0,0)
})
onUnmounted(() => observer.disconnect())
</script>
<template>
  <canvas ref="canvas" aria-hidden="true" />
</template>
<style scoped>
canvas { display:block; width:100%; height:100%; image-rendering:pixelated; pointer-events:none }
</style>
