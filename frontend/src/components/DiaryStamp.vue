<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import { layer, sequence } from '../scene/pixels'

const props = defineProps<{ id: string }>()
const canvas = ref<HTMLCanvasElement>()

// Reopening a letter always shows the same miniature print, even after sorting.
watchEffect(() => {
  if (!canvas.value) return
  const seed = parseInt(props.id.slice(0,8),16)
  const rand = sequence(seed)
  const print = seed % 4
  const s = layer(60,48)
  const { box, line, ellipse, glow, gradient } = s
  const [top, mid, light, hills, ink] = [
    ['#593b96','#ff7188','#ffd784','#b05076','#342955'],
    ['#1f5fab','#35c3d9','#fff6c7','#458db2','#18336b'],
    ['#37267d','#ca75df','#ffbc99','#744a9e','#221d58'],
    ['#13134b','#4144b0','#ff99c9','#4b418d','#151940'],
  ][print]
  const x = print===0 ? 41 : 20
  box(0,0,60,48,gradient([[0,top],[.42,mid],[.72,light],[1,ink]]))
  for(let i=0;i<36;i++) box(rand()*60,rand()*21,1,1,'#fffdcf')
  glow(x,16,15,light+'a6')
  ellipse(x,16,8,8,'#fff3ae')
  if(print===3) ellipse(x+3,13,7,7,'#393997')
  for(let i=0;i<16;i++) box(rand()*60,18+rand()*10,rand()*13,1,'#ffd9df86')
  for(let i=0;i<60;i++) {
    const y=29+Math.cos(i/7+print)*3+rand()*2
    box(i,y,1,37-y,hills)
    if (i%2===0) box(x+(rand()-.5)*22,35+rand()*12,rand()*5,1,'#ffebae')
  }
  if (print===0) {
    for(let i=0;i<20;i++) box(13-i*.13,16+i,5+i*.26,1,i%9<4?'#ffedc4':'#fe5e5a')
    box(12,13,7,5,ink)
    box(13,14,5,3,'#ffe99c')
    box(10,17,11,1,ink)
    box(14,11,3,2,ink)
    line([0,32],[23,35],ink,4)
    line([0,34],[38,46],ink,8)
  } else if (print===1) {
    ellipse(40,17,8,9,'#db4d66')
    ellipse(40,17,5,9,'#ffe796')
    ellipse(40,17,2,9,'#ff675d')
    box(38,27,5,3,ink)
  } else {
    line([31,10],[52,2],'#ffc0aa')
    line([31,11],[47,6],'#ffefb3')
    box(29,10,4,3,'#fffade')
    box(30,8,1,7,'#fffade')
  }
  for(let i=0;i<60;i++) {
    const h=3+6*Math.abs(i-28)/28+rand()*3
    box(i,48-h,1,h,ink)
    if (i>38 && rand()>.65) {
      const height=h+rand()*16
      for(let j=0;j<height;j++) box(i-j*.19,48-height+j,1+j*.38,1,ink)
    }
  }
  canvas.value.getContext('2d')!.drawImage(s.canvas,0,0)
})
</script>

<template>
  <div class="postage" aria-hidden="true">
    <canvas ref="canvas" width="60" height="48" />
    <svg viewBox="0 0 62 24" fill="none" stroke="currentColor" stroke-width="1.6">
      <path v-for="n in 4" :key="n" :transform="'translate(0 '+(n-1)*5+')'" d="M0 5q8-7 16 0t16 0t16 0t16 0" />
    </svg>
  </div>
</template>

<style scoped>
.postage { position:absolute; right:var(--inset); top:var(--inset); width:var(--stamp); pointer-events:none }
canvas {
  width:100%; display:block; transform:rotate(7deg); transition:transform .3s;
  padding:8%; background:#fff0cd; image-rendering:pixelated;
  mask:radial-gradient(circle at 50% 0,transparent 1.6px,black 2px) 0 0/10% 100%,
    radial-gradient(circle at 50% 100%,transparent 1.6px,black 2px) 0 0/10% 100%,
    radial-gradient(circle at 0 50%,transparent 1.6px,black 2px) 0 0/100% 12.5%,
    radial-gradient(circle at 100% 50%,transparent 1.6px,black 2px) 0 0/100% 12.5%;
  mask-composite:intersect;
}
svg { position:absolute; top:20%; right:71%; width:60%; color:#aba7e699; transform:rotate(-9deg) }
a:hover canvas { transform:translateY(-4px) rotate(1deg) }
</style>
