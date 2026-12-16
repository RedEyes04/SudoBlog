<script setup lang="ts">
import { siteConfig } from '../data/config'
defineProps<{ cwd?: string }>()
</script>

<template>
  <span class="prompt">
    <span class="prompt-user">{{ siteConfig.username }}</span><span class="prompt-at">@</span><span class="prompt-host">{{ siteConfig.hostname }}</span><span class="prompt-path">{{ cwd || '~' }}</span><span class="prompt-char">$</span>
  </span>
</template>

<style scoped>
.prompt { font-weight: 600; white-space: nowrap; }
.prompt-user, .prompt-host { color: var(--green); }
.prompt-at { color: #59c9bf; }
.prompt-path { color: var(--blue); padding-left: .67em; }
.prompt-char { color: var(--yellow); padding-inline: .65em; }
@media (max-width: 760px) {
  .input-line .prompt-path { padding-left: 0; }
}
</style>
