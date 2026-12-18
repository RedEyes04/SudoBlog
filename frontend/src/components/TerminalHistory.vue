<script setup lang="ts">
import type { HistoryEntry } from '../types'
import { asciiBanner, siteConfig } from '../data/config'
import TerminalPrompt from './TerminalPrompt.vue'
import WelcomeBanner from './output/WelcomeBanner.vue'
import PostsList from './output/PostsList.vue'
import HelpOutput from './output/HelpOutput.vue'

defineProps<{ history: HistoryEntry[], selected: number, library:boolean }>()
defineEmits<{ run: [cmd: string], open: [slug: string], search: [] }>()
</script>

<template>
  <div v-for="(entry, i) in history" :key="entry.id" class="history-entry">
    <div v-if="entry.type !== 'banner' && !(library && !i && entry.posts)" class="command-line"><TerminalPrompt :cwd="entry.cwd" />{{ entry.command }}</div>
    <div v-if="entry.type === 'text'" class="output">{{ entry.text }}</div>
    <WelcomeBanner v-else-if="entry.type === 'banner'" :banner="asciiBanner" :config="siteConfig" />
    <HelpOutput v-else-if="entry.type === 'help'" :compact="i === 1 && history[0]?.type === 'banner'" @run="$emit('run', $event)" @search="$emit('search')" />
    <PostsList v-else-if="entry.posts && library && !i" :posts="entry.posts" :selected-index="selected"
      :query="entry.query" @run="$emit('run',$event)" @open="$emit('open', $event)" />
    <div v-else-if="entry.posts" class="files">
      <a v-for="(p,n) in entry.posts" :key="p.slug" :href="'#/posts/'+encodeURIComponent(p.slug)">{{n+1}} · {{p.title}}</a>
    </div>
  </div>
</template>

<style scoped>
.history-entry { animation: enter .32s ease-out both; }
.history-entry + .history-entry { margin-top: 1.6em; }
.history-entry:has(.welcome) { animation: none; }
.history-entry:has(.posts-list) ~ .history-entry { padding:0 var(--gutter) 1em }
.files { display:grid; gap:.5em }
@keyframes enter {
  from { opacity: 0; transform: translateY(.5em); }
  to { opacity: 1; transform: none; }
}
.output { white-space: pre-wrap; color: var(--gray); }
.command-line { margin-bottom: 1em; color: var(--fg); }
</style>
