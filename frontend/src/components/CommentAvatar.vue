<script setup lang="ts">
import { computed, ref } from 'vue'
const props = defineProps<{ name: string, src?: string }>()
const failed = ref('')
const sprite = computed(() => Array.from(props.name).reduce((n,c) => (n*31+c.charCodeAt(0))%5,0))
</script>

<template>
  <img v-if="src && failed !== src" class="portrait" loading="lazy" :src="src" alt="" referrerpolicy="no-referrer" @error="failed = src || ''"/>
  <svg v-else class="portrait" viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">
    <rect width="20" height="20" :fill="['#463566','#284a58','#57394e','#374072','#354a40'][sprite]"/>
    <path fill="#fff8" d="M2 6h1v1H2zM15 2h1v1h-1zM17 12h1v1h-1z"/>
    <g v-if="sprite === 0">
      <path fill="#ffbb87" d="M4 5h2v2h2v1h4V7h2V5h2v11h-2v1H6v-1H4z"/>
      <path fill="#ffeacb" d="M7 13h6v4H7z"/>
      <path fill="#ba694d" d="M8 8h1v2H8zm3 0h1v2h-1z"/>
    </g>
    <g v-else-if="sprite === 1">
      <path fill="#73efdf" d="M9 4h2v4h4v1h2v7h-2v1H5v-1H3V9h2V8h4z"/>
      <path fill="#183046" d="M5 10h10v5H5z"/>
      <path fill="#ffce72" d="M8 3h4v3H8z"/>
    </g>
    <g v-else-if="sprite === 2">
      <path fill="#fff1fc" d="M5 3h3v5h4V3h3v6h1v7h-2v1H6v-1H4V9h1z"/>
      <path fill="#ef95b4" d="M6 4h1v4H6zm7 0h1v4h-1zM5 13h2v1H5zm8 0h2v1h-2z"/>
    </g>
    <g v-else-if="sprite === 3">
      <path fill="#a9b7ff" d="M7 4h6v1h2v2h1v9h-2v-2h-2v2H8v-2H6v2H4V7h1V5h2z"/>
      <path fill="#fff" d="M6 7h2v1H6z"/>
    </g>
    <g v-else>
      <path fill="#ff8d92" d="M6 4h8v2h2v2h2v5H2V8h2V6h2z"/>
      <path fill="#fff2d4" d="M5 8h2v2H5zm5-3h3v2h-3zm4 4h2v2h-2zM6 11h8v6H6z"/>
    </g>
    <path :fill="sprite === 1 ? '#82fff0' : '#161629'" :transform="sprite === 3 ? 'translate(0 -2)' : sprite === 4 ? 'translate(0 1)' : ''" d="M7 11h1v2H7zm5 0h1v2h-1zm-3 2h2v1H9z"/>
  </svg>
</template>

<style scoped>
.portrait { width: 40px; height: 40px; flex: none; border-radius: 10px; object-fit: cover; }
</style>
