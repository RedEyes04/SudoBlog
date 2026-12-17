<script setup lang="ts">
import type { Carrier } from '../types/diary'
defineProps<{ kind: Carrier }>()
</script>

<template>
  <svg class="airmail" viewBox="0 0 44 24" aria-hidden="true" shape-rendering="crispEdges">
    <g v-if="kind === 'plane'">
      <path d="M32 13h9m-7 2h5m-2-4h7" stroke="#ffefda" opacity=".6"/>
      <path fill="#252044" d="M6 10h6V7h5V5h5v2h2v4h5V9h2V7h5v8h-4v1h-9v3h-8v-2H8v-1H6z"/>
      <path fill="#ff797e" d="M7 11h16v1h7v-2h2V8h3v6H7z"/>
      <path fill="#ffcf89" d="M8 14h23v1H8zM32 9h3v1h-3z"/>
      <path fill="#b6fcff" d="M13 10h5V6h-1v2h-4zm6-4h2v2h2v2h-4z"/>
      <path fill="#f45872" d="M14 13h7v2h2v3h-6v-2h-3z"/>
      <path fill="#fff1de" d="M7 11h4v5H8v-2H7zm9 2h6v1h-6z"/>
      <path class="prop" fill="#ffdfaa" d="M4 6h2v13H4z"/>
      <path fill="#f95663" d="M2 12h4v2H2z"/>
    </g>
    <g v-else-if="kind === 'bird'">
      <path fill="#c7c5fe" d="M17 13V7h-2V4h-2V2h5v2h3v3h2v6z"/>
      <path fill="#292046" d="M3 14v-2h4V9h3V8h5v2h2v1h9v1h4v-2h5v2h-2v2h2v2h-8v2H14v-1H9v-2z"/>
      <path fill="#fff7e8" d="M8 13v-3h3V9h3v2h2v1h9v1h6v2h-5v2H15v-1h-5v-2H8z"/>
      <path fill="#ffb266" d="M3 13h6v2H3z"/>
      <path fill="#242145" d="M10 11h2v2h-2z"/>
      <path fill="#f78794" d="M13 14h8v1h-8zm7 1h5v2h-5z"/>
      <g class="wing">
        <path fill="#c5c7fa" d="M16 13V9h3V6h3V4h4V2h8v2h-2v3h-3v3h-3v2h-3v2z"/>
        <path fill="#fffdf8" d="M16 13v-3h4V7h3V5h4V3h6v1h-3v2h-4v2h-2v2h-2v2h-2v1z"/>
      </g>
    </g>
    <g v-else>
      <path fill="#7976ed" d="M15 11h5V9h5V7h5V5h6V3h7v2h-4v2h-4v2h-4v3h-5v3h-6v2h-5z"/>
      <path fill="#ff9ab8" d="M15 12h5v-2h6V8h5V6h5v2h-3v2h-4v2h-4v2h-5v2h-5z"/>
      <path fill="#fff2aa" d="M15 12h7v-1h5v1h-4v2h-8z"/>
      <path fill="#ffae6b" d="M10 4h4v3h2v3h5v4h-3v2h-2v6h-3v-2h-3v2H6v-6H4v-2H2v-4h6V7h2z"/>
      <path fill="#fff6bb" d="M11 5h2v3h2v3h5v2h-3v2h-2v5h-1v-2H9v2H7v-5H5v-2H3v-2h6V8h2z"/>
      <path fill="#fff" d="M10 10h2v3h-2v1H7v-2h3z"/>
      <path class="spark" stroke="#ffe3ff" d="M29 15v5m-2-3h5M19 1v5m-2-3h5m17 9v3m-1-2h3"/>
    </g>
  </svg>
</template>

<style scoped>
.airmail { display:block; width:100%; filter:drop-shadow(0 2px 1px #17133066) }
.wing { transform-origin: 17px 13px; animation:beat .86s steps(5) infinite }
.prop { transform-origin: 5px 13px; animation:spin .16s steps(3) infinite alternate }
.spark { animation:shine .8s steps(3) infinite alternate }
@keyframes beat { 0%,100% { transform:rotate(-8deg) } 48% { transform:rotate(53deg) } }
@keyframes spin { to { transform:scaleY(.2) } }
@keyframes shine { to { opacity:.15 } }
@media (prefers-reduced-motion: reduce) { .wing,.prop,.spark { animation:none } }
</style>
