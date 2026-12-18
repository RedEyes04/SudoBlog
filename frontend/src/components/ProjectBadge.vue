<script setup lang="ts">
import { computed } from 'vue'
import PixelCanvas from './PixelCanvas.vue'
import { planet } from '../scene/spaceport'
import { type Layer, sequence } from '../scene/pixels'
const props = defineProps<{ name:string }>()
const seed = computed(() => Array.from(props.name).reduce((n,c)=>Math.imul(31,n)+c.charCodeAt(0),0)>>>0)
function preview(s:Layer) {
  const {canvas,box,glow,ellipse,gradient,line}=s
  const w=canvas.width
  const rand=sequence(seed.value)
  const colors=[
    ['#081a44','#443c9f','#8de5ed'],
    ['#211441','#9b457b','#ffbe8e'],
    ['#10143b','#51489b','#d1bafc'],
  ][seed.value%3]
  box(0,0,w,80,gradient([[0,colors[0]],[.62,colors[1]],[1,colors[2]]]))
  for(let i=0;i<w*.75;i++){
    const x=rand()*w,y=rand()*65
    box(x,y,1,1,'#fff7cd')
    if (i%11===0) glow(x,y,4,'#8ce1ffab')
  }
  const x=w*.5
  const shape=Math.min(Math.floor(w*.17),17)
  const subject=(seed.value>>>7)&3
  if(subject===0) planet(s,x,32,shape,seed.value%3)
  else if(subject===3) {
    // A solar-powered satellite, tilted over the mountains.
    const panel=Math.min(17,Math.floor(w*.22))
    const center=Math.round(x)
    const y=(dx:number)=>Math.round(32-dx*.32)
    glow(center,32,36,colors[2]+'70')
    line([center-12,y(-12)],[center+12,y(12)],'#fdd892',3)
    for(const side of [-1,1]) {
      for(let i=0;i<panel;i++){
        const dx=side*(i+10)
        box(center+dx,y(dx)-7,1,15,'#b2e6ff')
        if(i%5 && i<panel-1) {
          box(center+dx,y(dx)-6,1,6,'#4460ba')
          box(center+dx,y(dx)+1,1,6,'#394cac')
        }
      }
    }
    ellipse(x,32,8,8,'#f29b52')
    box(x-6,25,12,10,'#ffe9bc')
    box(x-3,27,6,6,'#404670')
    line([x,26],[x-3,20],'#ffe7b2',2)
    line([x-9,22],[x+2,18],'#ffffff',2)
    box(x-7,16,3,3,'#ff978b')
  } else if(subject===2) {
    for(let i=0;i<23;i++) box(x-4-i*.57,35+i,8+i*1.14,1,'#95ffe874')
    ellipse(x,28,10,10,'#4a3568')
    ellipse(x,28,8,8,'#81eff5')
    box(x-5,23,4,2,'#edfffe')
    ellipse(x,32,19,6,'#2b2c64')
    ellipse(x,30,17,3,'#ffe3ae')
    for(let j=-2;j<=2;j++) box(x-1+j*6,32,3,2,'#ff8a80')
  } else {
    glow(x,32,34,colors[2]+'83')
    ellipse(x,32,shape,shape,colors[2])
    ellipse(x-2,30,shape-2,shape-2,colors[1])
    ellipse(x+6,26,4,3,colors[2]+'83')
    ellipse(x-2,37,2,2,colors[2]+'67')
    line([x-25,30],[x-9,10],'#fff4bb')
    box(x-24,28,2,2,'#fff8ce')
  }
  for(let j=0;j<3;j++){
    for(let i=0;i<w;i++){
      const h=56+j*8+Math.sin(i/11+j*2)*5+Math.sin(i/5+j)*2+rand()*2
      box(i,h,1,80-h,['#34285e','#1d2142','#10152e'][j])
      if(!j&&rand()>.4) box(i,h,1,1,colors[2])
    }
  }
}
</script>
<template>
  <PixelCanvas :paint="preview" :height="80"/>
</template>
