<script setup lang="ts">
import type { Post } from '../../types'

defineProps<{
  posts: Post[]
  selectedIndex: number
  query?: string
}>()
defineEmits<{ open: [slug: string] }>()
</script>

<template>
  <div class="posts-list">
    <div class="header">
      {{ query ? 'Results for “' + query + '”' : 'Posts' }} <span class="count">/ {{ posts.length }}</span>
    </div>
    <p v-if="!posts.length">{{ query ? 'No matches. Type cd posts to see all posts.' : 'No published posts yet.' }}</p>
    <div class="list">
      <button
        v-for="(post, index) in posts"
        :key="post.slug"
        class="post-item"
        :class="{ selected: index === selectedIndex }"
        @click="$emit('open', post.slug)"
      >
        <span class="index">{{ String(index + 1).padStart(2, '0') }}.</span>
        <div class="post-info">
          <span class="title">{{ post.title }}</span>
          <span class="meta">{{ [post.date, post.subtitle, ...(post.tags || []).map(tag => '#' + tag)].filter(Boolean).join(' · ') }}</span>
        </div>
        <span class="pinned-star" v-if="post.pinned">★</span>
        <span class="arrow" v-if="index === selectedIndex">&#x25B6;</span>
      </button>
    </div>
    <div v-if="posts.length" class="footer-hint">
      <span class="hint-key">↑ ↓</span> Select &nbsp;
      <span class="hint-key">Enter</span> Open &nbsp;
      <span class="hint-key">vim {{ selectedIndex + 1 }}</span> Read #{{ selectedIndex + 1 }} &nbsp;
      <span class="hint-key">cd ..</span> Back
    </div>
  </div>
</template>

<style scoped>
.posts-list {
  margin-bottom: 0.75rem;
}

.header {
  color: var(--green);
  font-weight: bold;
  margin-bottom: 0.75rem;
  font-size: 1.05em;
}

.header-icon {
  margin-right: 0.4em;
}

.count {
  color: var(--gray);
  font-weight: normal;
  font-size: 0.9em;
}

.list {
  margin-bottom: 0.5rem;
}

.post-item {
  width: 100%;
  text-align: left;
  font: inherit;
  border: none;
  background: transparent;
  display: flex;
  align-items: center;
  padding: .95em 1em;
  border-radius: 3px;
  cursor: pointer;
  transition: background 0.15s;
  gap: 0.5em;
}

.post-item:hover {
  background: rgba(255, 255, 255, 0.05);
}

.post-item.selected {
  background: rgba(113, 243, 217, 0.12);
  border-left: 3px solid var(--green);
  padding-left: calc(1em - 3px);
}

.index {
  color: var(--gray);
  min-width: 2em;
  text-align: right;
  flex-shrink: 0;
}

.post-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.title {
  color: var(--fg);
  font-weight: 500;
}

.pinned-star {
  color: var(--yellow, #e6a23c);
  flex-shrink: 0;
  margin-left: auto;
}

.meta {
  color: var(--gray);
  font-size: 0.85em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.arrow {
  color: var(--green);
  flex-shrink: 0;
}

.footer-hint {
  color: var(--gray);
  font-size: 0.85em;
  margin-top: 0.5rem;
}

.hint-key {
  color: var(--green);
}
</style>
