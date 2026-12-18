<script setup lang="ts">
defineProps<{ kind?:'post'|'diary'|'reply' }>()
</script>
<template>
  <svg aria-hidden="true" viewBox="0 0 24 20" shape-rendering="crispEdges">
    <g v-if="kind==='post'">
      <path fill="#b96855" d="M4 1h15v13h-1v4h1v1H4V18H3V2h1z"/>
      <path fill="#ffbc80" d="M5 1h13v12H5z"/>
      <path fill="#fff1c7" d="M5 14h13v3H5zM9 4h7v2H9z"/>
      <path fill="#ed6c88" d="M13 14h3v6h-1v-1h-1v1h-1z"/>
      <path fill="#f29762" d="M6 1h1v12H6z"/>
    </g>
    <g v-else-if="kind==='diary'">
      <path fill="#8064c2" d="M2 4h20v14H2z"/>
      <path fill="#bdabff" d="M2 4h20v12H2z"/>
      <path stroke="#8166bd" stroke-width="2" d="m2 16 10-8 10 8M2 5l10 8L22 5"/>
      <path fill="#eeeaff" d="M2 4h20l-10 8z"/>
      <path fill="#f26c96" d="M9 9h2v1h2V9h2v3h-1v1h-1v1h-2v-1h-1v-1H9z"/>
    </g>
    <g v-else-if="kind==='reply'">
      <path fill="#368891" d="M2 4h20v13H9v2H6v1H4v-4H2z"/>
      <path fill="#76f5d4" d="M3 2h18v1h1v11h-1v1H9v1H7v1H5v-2H3v-1H2V3h1z"/>
      <path fill="#154861" d="M7 8h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"/>
    </g>
    <g v-else>
      <path fill="#ae94e5" d="M2 6h7V5h2V4h2V3h2V2h2v15h-2v-1h-2v-1h-2v-1H8v2h1v3H5v-3H4v-3H2z"/>
      <path fill="#fa91a7" d="M4 12h3v4h1v2H6v-2H5zM1 7h3v5H1z"/>
      <path fill="#fff1cf" d="M4 6h5V5h2V4h2V3h2v11h-2v-1h-2v-1H9v-1H4z"/>
      <path fill="#ffac83" d="M4 6h5v6H4zM15 1h2v15h-2z"/>
      <path class="waves" fill="#81f1dd" d="M19 8h4v2h-4zm0-4h1V3h2v2h-1v1h-2zm0 8h2v1h1v2h-2v-1h-1z"/>
    </g>
  </svg>
</template>
