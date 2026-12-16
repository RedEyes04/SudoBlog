<script setup lang="ts">
import { naps, hearts } from '../composables/world'
</script>
<template>
  <svg viewBox="0 0 32 26" shape-rendering="crispEdges" aria-hidden="true" :class="{ asleep:naps }">
    <g class="kit">
      <path fill="#a29ad8" d="M3 22v-12h2V3h2v2h2v2h3v2h8V7h3V5h2V3h2v7h2v12h-3v2H6v-2z"/>
      <path fill="#17142e" d="M4 21V11h2V6h2v2h2v2h12V8h2V6h2v5h2v10h-3v2H7v-2z"/>
      <path fill="#fa8faa" d="M7 8v3h3V9H8V8zm18 0v3h-3V9h2V8zM14 18h4v1h-1v1h-2v-1h-1z"/>
      <path fill="#ffd891" class="eyes" d="M8 14h4v4H8zm12 0h4v4h-4z"/>
      <path fill="#ad8fbe" d="M0 17h6v1H0zm1 3h6v1H1zm25-3h6v1h-6zm-1 3h6v1h-6z"/>
    </g>
    <path v-if="hearts && !naps" :key="hearts" class="heart" fill="#ff91af" d="M12 1h3v1h2V1h3v3h-1v1h-2v2h-2V5h-2V4h-1z"/>
    <path v-if="naps" fill="#8fffe6" d="M13 1h6v2h-2v1h-2v1h4v1h-6V4h2V3h2V2h-4z"/>
  </svg>
</template>
<style scoped>
.kit{animation:breathe 3s steps(2) infinite}
.eyes{animation:blink 5s steps(1) infinite;transform-origin:50% 64%}
.asleep .eyes{animation:none;transform:scaleY(.25)}
.heart{animation:bop .6s steps(4)}
@keyframes blink{96%{transform:scaleY(.2)}}
@keyframes breathe{50%{transform:translateY(1px)}}
@keyframes bop{0%{transform:translateY(7px)}}
</style>
