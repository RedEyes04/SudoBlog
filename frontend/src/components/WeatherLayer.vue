<script setup lang="ts">
import { weather } from '../composables/world'
</script>
<template>
  <div v-if="weather !== 'clear'" class="weather" :class="weather" aria-hidden="true">
    <i v-for="n in weather === 'meteor' ? 7 : 72" :key="n"
      :style="{left: (n*73%111)+'%', animationDelay: -(n*1.79)+'s', '--speed': (1+n%7*.13), '--height': n*47%100+'%',opacity:.28+.1*(n%6)}"/>
  </div>
</template>
<style scoped>
.weather{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2;mask-image:linear-gradient(100deg,#0003 35%,#000 90%)}
i{position:absolute;width:3px;height:3px;background:#deebff;animation:fall calc(7s * var(--speed)) linear infinite;top:-18px}
.rain i{width:1px;height:16px;animation-duration:calc(.69s * var(--speed));background:#a2ceff}
.meteor i{height:110px;width:2px;background:linear-gradient(transparent,#a0fff1);animation:shoot calc(3s * var(--speed)) linear infinite}
:global(.terminal-shell.paused .weather i){top:var(--height)}
:global(.terminal-shell.paused .meteor i){transform:rotate(50deg)}
@keyframes fall{from{transform:translate(0,0) rotate(10deg)}to{transform:translate(-18vh,110vh) rotate(10deg)}}
@keyframes shoot{0%{transform:rotate(50deg);opacity:0}8%{opacity:.9}30%,100%{transform:translate(-46vh,38vh) rotate(50deg);opacity:0}}
</style>
