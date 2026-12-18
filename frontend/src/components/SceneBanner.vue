<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ title:'Posts'|'Projects' }>()
const library = computed(() => props.title === 'Posts')
const letters = {
  P:[10,'M0 0h8v1h1v1h1v4H9v1H3v4H0zM3 2v3h4V2z'],
  r:[7,'M0 3h3v1h1V3h3v2H4v1H3v5H0z'],
  o:[9,'M1 3h7v1h1v6H8v1H1v-1H0V4h1zm2 2v4h3V5z'],
  j:[5,'M2 0h3v2H2zm0 3h3v10H4v1H0v-2h2z'],
  e:[9,'M1 3h7v1h1v4H3v1h5v2H1v-1H0V4h1zm2 2v1h3V5z'],
  c:[8,'M1 3h7v2H3v4h5v2H1v-1H0V4h1z'],
  t:[7,'M1 1h3v2h3v2H4v4h3v2H2v-1H1V5H0V3h1z'],
  s:[8,'M1 3h7v2H3v1h4v1h1v3H7v1H0V9h5V8H1V7H0V4h1z'],
} as const
const word = computed(() => {
  let x=0
  const glyphs=Array.from(props.title, letter => {
    const [width,path] = letters[letter as keyof typeof letters]
    const item={x,path}
    x+=width+1.5
    return item
  })
  return { glyphs, width:x+5 }
})
</script>

<template>
  <header class="vista" :class="{warm:library}">
    <slot name="scene" />
    <div class="lettering">
      <div class="brand">
        <svg v-if="library" viewBox="0 0 25 19" shape-rendering="crispEdges" aria-hidden="true">
          <path fill="#e87567" d="M0 4h25v14H14v1h-3v-1H0z"/>
          <path fill="#ffe7b4" d="M2 1h8v1h2v14h-2v-1H2zm21 0h-8v1h-2v14h2v-1h8z"/>
          <path fill="#d28a65" d="M4 5h6v1H4zm0 3h6v1H4zm0 3h4v1H4zm11-6h6v1h-6zm0 3h6v1h-6z"/>
        </svg>
        <svg v-else viewBox="0 0 24 18" shape-rendering="crispEdges" aria-hidden="true">
          <path fill="#80e6f5" d="M0 0h9v6H0zm15 12h9v6h-9z"/>
          <path fill="#7877dc" d="M1 1h3v4H1zm4 0h3v4H5zm11 12h3v4h-3zm4 0h3v4h-3z"/>
          <path fill="#ffbd80" d="M8 6h8v6H8zM6 4h2v4H6zm10 7h2v3h-2z"/>
          <path fill="#fff1cf" d="M14 1h2v2h2v2h2v2h-6zm5 0h2v2h-2zM8 11v3H5v-3z"/>
        </svg>
        {{ library ? 'Night library' : 'Orbital lab' }}
      </div>
      <h1 :aria-label="title">
        <svg :viewBox="'0 0 '+word.width+' 14'" shape-rendering="crispEdges" aria-hidden="true">
          <defs>
            <linearGradient id="heading-ink" x2="1" y2=".25">
              <stop :stop-color="library?'#fff0b7':'#86ffe4'"/><stop offset=".56" :stop-color="library?'#ffb28e':'#78c7ff'"/>
              <stop offset="1" :stop-color="library?'#ff93b0':'#c8a2ff'"/>
            </linearGradient>
            <g id="heading-word" fill-rule="evenodd">
              <path v-for="g in word.glyphs" :key="g.x" :d="g.path" :transform="'translate('+g.x+' 0)'"/>
            </g>
          </defs>
          <use href="#heading-word" y="1" fill="#15162e" stroke="#14102d" stroke-width=".6"/>
          <use href="#heading-word" y=".55" :fill="library?'#a75a70':'#555ca7'"/>
          <use href="#heading-word" fill="url(#heading-ink)"/>
          <rect class="caret" :x="word.width-5" y="9" width="5" height="2" :fill="library?'#ffd78a':'#71f3d9'"/>
        </svg>
      </h1>
      <div class="controls"><slot /></div>
    </div>
  </header>
</template>

<style scoped>
.vista {
  height:clamp(284px,39vh,398px); position:relative; isolation:isolate; overflow:hidden;
  container-type:size; background:#0c142c; cursor:default;
}
.vista::after {
  content:''; pointer-events:none; position:absolute; inset:0;
  background:linear-gradient(90deg,#090e29f5,#0a1330ca 19%,#0f153266 36%,transparent 51%),
    linear-gradient(0deg,#0b1024,transparent 15%);
}
.warm::after {
  background:linear-gradient(90deg,#0c0c20fa,#141023d9 20%,#1a112880 36%,transparent 54%),
    linear-gradient(0deg,#100f20,transparent 15%);
}
.lettering {
  width:min(1060px,87%); position:absolute; top:52%; left:50%; transform:translate(-50%,-50%); z-index:1;
  pointer-events:none; display:grid; justify-items:start; gap:clamp(14px,5.4cqh,22px);
}
.brand { color:#bbd9ff; display:flex; align-items:center; gap:12px; text-transform:uppercase;
  font-size:14px; font-weight:bold; letter-spacing:.22em; text-shadow:1px 2px #10122d }
.warm .brand { color:#ffe2b5 }
.brand svg { width:31px }
h1 { width:min(37vw,412px,126cqh); filter:drop-shadow(0 5px #100f2db0) }
.warm h1 { width:min(30vw,304px,94cqh) }
h1 svg { width:100%; display:block; overflow:visible }
.caret { animation:blink 1.2s steps(1) infinite }
@keyframes blink { 55% { opacity:0 } }
.controls { pointer-events:auto; display:flex; align-items:center; gap:18px; font-size:14px }
.controls :slotted(button),.controls :slotted(a) {
  min-height:42px; background:var(--green); border:none; font:inherit; color:#101833;
  padding:0 16px; font-weight:bold; gap:10px; display:inline-flex; align-items:center;
  text-decoration:none; box-shadow:inset 0 3px #b0ffef,inset 0 -4px #38979f,0 4px #121634;
  border-radius:5px; cursor:pointer; transition:transform .2s;
}
.warm .controls :slotted(button) { background:#ffcf8f; box-shadow:inset 0 3px #ffe9ad,inset 0 -4px #ca7663,0 4px #241932 }
.controls :slotted(.minor) { color:#e4e3ff; text-shadow:1px 2px #10122d; box-shadow:none; background:none; padding:0 3px; font-weight:normal }
.controls :slotted(:is(button,a):hover) { transform:translateY(-2px); filter:brightness(1.12) }
@media(max-width:1000px){.lettering { width:91% }}
@media(max-width:760px){
  .vista { height:clamp(215px,56vw,280px) }
  .brand { font-size:11px; gap:7px; letter-spacing:.13em }
  .brand svg { width:23px }
  h1 { width:min(48vw,300px) }
  .warm h1 { width:38vw }
  .controls { font-size:12px; gap:9px }
  .controls :slotted(button),.controls :slotted(a) { min-height:38px; padding:0 12px; gap:6px }
}
@media(max-width:380px) {
  .warm .controls :slotted(.minor) { position:absolute; top:calc(100% + 3px); left:0; min-height:26px }
}
</style>
