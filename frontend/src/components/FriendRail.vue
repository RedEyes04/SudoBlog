<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { layer, sequence } from '../scene/pixels'

const props = defineProps<{ stop: number }>()
const landscape = ref<HTMLCanvasElement>()
const skies = [
  ['#0a163a', '#435199', '#fd91b3', '#ffdfaa'],
  ['#130e3c', '#694597', '#f47790', '#ffc580'],
  ['#061533', '#185b82', '#56c6bc', '#defadb'],
  ['#090f30', '#344183', '#836aca', '#b0c6ff'],
]

function draw() {
  const seed = sequence(props.stop + 121)
  const [night, blue, pink, sun] = skies[props.stop % skies.length]
  const { canvas, box, line, glow, ellipse, gradient } = layer(480, 120)
  box(0, 0, 480, 120, gradient([[0,night],[.46,blue],[.79,pink],[1,sun]], 82))
  const moon = [300, 138, 225, 366][props.stop % 4]
  for (let i = 0; i < 135; i++) {
    const x = seed()*480, y = seed()*53
    box(x,y,1,1,'#ffefdfaa')
    if (i%13 === 0) {
      glow(x,y,5,'#b8e1ff8c')
      box(x-1,y,3,1,'#dfe7ff')
      box(x,y-1,1,3,'#ffffff')
    }
  }
  glow(moon,36,72,pink+'88')
  glow(moon,36,32,sun+'99')
  ellipse(moon,36,16,16,'#fff3c6')
  ellipse(moon-5,30,4,3,'#ffe4b6')
  ellipse(moon+6,39,3,4,'#ffe4b6')
  for (let i=0;i<30;i++) {
    const x=seed()*480, y=35+seed()*32
    for (let n=0;n<6;n++) box(x+seed()*24,y+seed()*5,seed()*36,1,pink+'60')
  }
  for (let j=0;j<3;j++) {
    let drift=0
    for (let x=0;x<480;x++) {
      drift = drift*.91 + seed()*2-1
      const y=60+j*8+Math.sin(x/39+props.stop+j)*9+Math.sin(x/13+j)*4+drift
      box(x,y,1,85-y,[blue+'bc','#343067','#1a2048'][j])
      if (j===2 && seed()>.68) box(x,80+seed()*4,1,1,sun)
    }
  }
  box(0,84,480,36,gradient([[0,blue],[1,night]],120))
  for(let i=0;i<520;i++) {
    const y=84+seed()*36
    box(seed()*480,y,seed()*15,1,blue+'76')
    if (i<80) box(moon+(seed()-.5)*(y-68),y,seed()*10,1,sun+'66')
  }
  const ink='#090f28'
  for(let x=7;x<480;x+=45) {
    box(x,89,7,31,ink)
    box(x,90,1,30,'#4a3962')
    line([x-10,89],[x+2,102],ink,3)
    line([x+14,89],[x+3,102],ink,3)
  }
  box(0,85,480,6,ink)
  box(0,85,480,1,'#ec90aa')
  box(0,88,480,1,'#403459')
  for(let x=-10;x<490;x+=88) {
    box(x,51,2,34,ink)
    box(x-4,53,12,2,ink)
    line([x,66],[x+10,54],ink)
    line([x,52],[x+88,52],ink,1,6)
    line([x,61],[x+88,61],ink,1,3)
  }
  for(let i=0;i<80;i++){
    const x=seed()*480
    const h=seed()*19+Math.max(0,50-Math.min(x,480-x))
    for(let y=0;y<h;y++) {
      const r=Math.floor((h-y)*(.08+seed()*.14))
      box(x-r,119-y,2*r+1,1,ink)
    }
  }
  landscape.value!.getContext('2d')!.drawImage(canvas,0,0)
}
onMounted(draw)
watch(()=>props.stop,draw)
</script>

<template>
  <div class="rail" aria-hidden="true">
    <canvas ref="landscape" width="480" height="120"/>
    <svg viewBox="0 0 480 120" shape-rendering="crispEdges">
      <g class="train">
        <g v-for="n in 4" :key="n" :transform="`translate(${(n-1)*45} 67)`">
          <path fill="#10132e" d="M0 2H45V16H0zM4 16h8v2H4zm26 0h8v2h-8zM6 0h14v2H6z"/>
          <path fill="#c55477" d="M1 2h42v13H1z"/>
          <path fill="#ffb597" d="M2 1h40v2H2zM1 12h42v1H1z"/>
          <path fill="#4c2b54" d="M3 4h38v7H3z"/>
          <rect v-for="j in 7" :key="j" :x="j*5-1" y="5" width="4" height="5" :fill="(j+n)%4 ? '#ffe39d' : '#ec986e'"/>
          <path fill="#773455" d="M9 4h5v11H9zm21 0h5v11h-5z"/>
          <path fill="#ffcf92" d="M10 5h3v5h-3zm21 0h3v5h-3z"/>
        </g>
        <path fill="#ffe7a2" opacity=".45" d="M178 79l26-5v9z"/>
        <path fill="#fffad6" d="M177 78h3v2h-3z"/>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.rail { position: relative; overflow: hidden; }
canvas,svg { display:block; width:100%; image-rendering:pixelated; }
svg { position:absolute; inset:0; }
.train { transform: translateX(100px); animation: ride 15s linear -6s infinite; }
@keyframes ride { from { transform:translateX(-208px) } to { transform:translateX(485px) } }
@media(max-width:600px){
  canvas,svg {width:150%; margin-left:-25%}
}
</style>
