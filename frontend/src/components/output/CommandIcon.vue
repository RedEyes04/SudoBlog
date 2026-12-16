<script setup lang="ts">
defineProps<{ icon: string }>()
</script>

<template>
  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" shape-rendering="crispEdges">
    <g v-if="icon === 'posts'">
      <path fill="#e68f71" d="M1 4h2V3h5v1h2v1h7v1h2v10H1z"/>
      <path fill="#ffe4b1" d="M3 6h13v6H3z"/>
      <path fill="#ffbc80" d="M1 8h18v8h-1v1H2v-1H1z"/>
      <path fill="#ffdb9b" d="M1 8h18v2H1z"/>
    </g>
    <g v-else-if="icon === 'projects'">
      <path fill="#c3a2ff" d="M3 2h5v2H5v2H3v3H1v2h2v3h2v2h3v2H3v-2H1v-4H0V8h1V4h2zm9 0h5v2h2v4h1v4h-1v4h-2v2h-5v-2h3v-2h2v-3h2V9h-2V6h-2V4h-3z" />
      <path fill="#edd2ff" d="M7 9h2v2H7zm4 0h2v2h-2z"/>
    </g>
    <g v-else-if="icon === 'about'">
      <path fill="#64e8d1" d="M8 2h4v1h2v6h-2v1H8V9H6V3h2zM5 12h10v2h2v4H3v-4h2z" />
      <path fill="#befff4" d="M8 2h4v1H8zM6 3h2v3H6zM5 12h6v1H5zM3 14h2v2H3z" />
      <path fill="#3eacb6" d="M12 7h2v2h-2zM3 17h14v1H3z"/>
    </g>
    <g v-else-if="icon === 'friends'">
      <path fill="#ff91b2" d="M3 4h2V3h3v1h2v2h1V4h2V3h3v1h2v2h1v5h-2v2h-2v2h-2v2h-2v1H9v-1H8v-2H6v-2H4v-2H2V6h1z"/>
      <path fill="#ffc2d7" d="M4 6h2V5h2v2H6v2H4z"/>
      <path fill="#d9639d" d="M17 9h2v2h-2v2h-2v2h-2v2h-2v1H9v-2h2v-2h2v-2h2v-2h2z"/>
    </g>
    <g v-else-if="icon === 'search'">
      <path fill="#89c8ff" fill-rule="evenodd" d="M5 2h7v2h2v2h1v5h-2v2h-2v1H5v-1H3v-2H2V5h1V4h2zm1 2v1H4v6h2v1h5v-2h2V6h-2V4z" />
      <path fill="#c6e8ff" d="M6 6h3v1H7v2H6zM12 12h3v2h2v2h2v3h-3v-2h-2v-2h-2z"/>
    </g>
    <path v-else d="M3 9h3v3H3zm6 0h3v3H9zm6 0h3v3h-3z" />
  </svg>
</template>
