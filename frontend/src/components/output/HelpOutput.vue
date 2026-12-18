<script setup lang="ts">
import { ref, nextTick } from 'vue'
import CommandIcon from './CommandIcon.vue'

defineProps<{ compact?: boolean }>()
defineEmits<{ run: [cmd: string], search: [] }>()
const expanded = ref(false)
const more = ref<HTMLElement>()
function toggleExtra() {
  expanded.value = !expanded.value
  if (expanded.value) nextTick(() => more.value?.scrollIntoView({ block: 'nearest' }))
}
const primary = [
  ['posts', 'cd posts', 'Browse posts'],
  ['projects', 'project', 'Explore projects'],
  ['about', 'vim about.md', 'About me'],
  ['friends', 'vim friends.md', 'Friends & links'],
  ['search', 'search', 'Find a post'],
]
const extra = [
  ['diary','Read the diary'],
  ['inbox','Open notifications'],
  ['gear','My desk setup'],
  ['weather','Change the sky'],
  ['music','Cassette player'],
  ['cat','Pet, feed or sleep'],
  ['passport','Travel stamps'],
  ['achievements','Your badges'],
  ['random','Surprise article'],
  ['guestbook','Leave a comment'],
  ['history','Session history'],
  ['neofetch','System info'],
  ['vim 1', 'Read the first post'],
  ['ls', 'List files'],
  ['cd ..', 'Go up one level'],
  [':wq', 'Exit reader'],
  ['clear', 'Clear the screen'],
  ['whoami', 'Show username'],
  ['date', 'Show local time'],
  ['banner', 'Return home'],
]
</script>

<template>
  <section aria-label="Command guide">
    <button v-for="([icon, cmd, desc], i) in primary" :key="cmd" :style="{ '--row': i }"
      @click="cmd === 'search' ? $emit('search') : $emit('run', cmd)">
      <CommandIcon :icon="icon" /><code>{{ cmd }}</code><span>{{ desc }}</span>
    </button>
    <button v-if="compact" class="more" :aria-expanded="expanded" @click="toggleExtra">
      <CommandIcon icon="more" />
      <span>{{ expanded ? 'Fewer commands' : 'More commands' }}</span>
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M1 4h2v2h2v2h2V6h2V4h2v2H9v2H7v2H5V8H3V6H1z" fill="currentColor" />
      </svg>
    </button>
    <div v-if="!compact || expanded" ref="more" class="extra">
      <button v-for="[cmd, desc] in extra" :key="cmd" @click="$emit('run', cmd)">
        <code>{{ cmd }}</code><span>{{ desc }}</span>
      </button>
      <p>Use <code>vim &lt;id&gt;</code> to read a post or <code>echo &lt;text&gt;</code> to print text.</p>
    </div>
    <div class="keys">
      <span><kbd>Tab</kbd> Complete</span>
      <span><kbd>↑</kbd><kbd>↓</kbd> History</span>
      <span><kbd>Ctrl</kbd> + <kbd>K</kbd> Search</span>
    </div>
  </section>
</template>

<style scoped>
section { max-width: 33rem; }
button {
  --row: 5;
  display: grid;
  width: 100%;
  grid-template-columns: 2.25em minmax(16ch, 43%) 1fr;
  align-items: center;
  text-align: left;
  cursor: pointer;
  font: inherit;
  font-size: .947em;
  padding: .56em .25em .56em 0;
  color: var(--gray);
  background: none;
  border: none;
  position: relative;
  transition: color .18s, transform .2s;
}
button:not(.more)::after {
  content: '↗';
  position: absolute;
  right: 0;
  color: var(--green);
  opacity: 0;
  transform: translate(-6px, 6px);
  transition: .2s;
}
button:not(.more):is(:hover, :focus-visible)::after { opacity: 1; transform: none; }
button:is(:hover, :focus-visible) { transform: translateX(.45em); color: white; }
button:is(:hover, :focus-visible) code { color: var(--green); }
button:is(:hover, :focus-visible) > svg:first-child { animation: hop .36s ease-out; }
code { font: inherit; font-weight: bold; color: #e6e6fd; }
.more { grid-template-columns: 2.25em auto 1fr; color: var(--blue); }
.more svg:last-child { margin-left: .6em; transition: transform .25s; }
.more[aria-expanded="true"] svg:last-child { transform: rotate(180deg); }
.extra { animation: row-in .3s both; }
.extra button { padding-block: .36em; }
.extra button code { grid-column: 2; }
.extra p { font-size: .8em; margin: .6rem 0 .6rem 2.6em; color: var(--gray); }
.keys {
  display: flex;
  flex-wrap: wrap;
  gap: .8em 1.8em;
  color: #a1adca;
  font-size: .76em;
  margin-top: 2.1em;
}
.keys span { white-space: nowrap; }
kbd {
  display: inline-block;
  border: 1px solid #96a7e443;
  border-bottom-width: 2px;
  background: #141a30;
  color: #c2cbe9;
  border-radius: 4px;
  font: inherit;
  padding: .07em .43em;
}
kbd + kbd { margin-left: .2em; }
.starting section > button { animation: row-in .36s calc(.65s + var(--row) * .08s) backwards; }
@keyframes row-in { from { opacity: 0; transform: translateX(-.9em); } }
@keyframes hop { 45% { transform: translateY(-3px) rotate(-8deg); } }
@media (max-width: 1000px) {
  button { grid-template-columns: 2.15em 16ch 1fr; }
  button:not(.more)::after { display: none; }
  .keys { gap: .8em 1em; }
}
@media (max-width: 760px) {
  button { font-size: 1em; min-height: 42px; }
  .keys { margin-top: 1em; }
}
@media (max-width: 370px) {
  button { font-size: .9em; }
  .extra p { margin-left: 0; }
}
</style>
