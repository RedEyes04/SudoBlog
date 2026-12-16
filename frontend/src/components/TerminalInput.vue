<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import type { TerminalMode } from '../types'
import TerminalPrompt from './TerminalPrompt.vue'

const props = defineProps<{
  command: string
  mode: TerminalMode
  cwd?: string
  tabHints?: string[]
}>()

const emit = defineEmits<{
  'update:command': [value: string]
  execute: []
  navigatePostList: [direction: 'up' | 'down']
  clear: []
  tabComplete: []
  recallHistory: [direction: 'up' | 'down']
}>()

const inputRef = ref<HTMLInputElement | null>(null)

onMounted(() => {
  if (window.matchMedia('(pointer: fine)').matches) focusInput()
})

function focusInput() {
  inputRef.value?.focus()
}

defineExpose({ focusInput })

function handleKeydown(e: KeyboardEvent) {
  if (e.isComposing || e.keyCode === 229) return
  if (e.key === 'l' && e.ctrlKey) {
    e.preventDefault()
    emit('clear')
    return
  }

  if (e.key === 'c' && e.ctrlKey) {
    if (inputRef.value?.selectionStart !== inputRef.value?.selectionEnd || window.getSelection()?.toString()) return
    e.preventDefault()
    emit('update:command', '')
    return
  }

  if (e.key === 'Tab' && !e.shiftKey && props.command) {
    e.preventDefault()
    emit('tabComplete')
    return
  }

  if (e.key === 'Enter') {
    e.preventDefault()
    emit('execute')
    nextTick(() => inputRef.value?.focus())
    return
  }

  if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (props.mode === 'posts-list' && props.command === '') {
      emit('navigatePostList', 'up')
    } else {
      emit('recallHistory', 'up')
    }
    return
  }

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (props.mode === 'posts-list' && props.command === '') {
      emit('navigatePostList', 'down')
    } else {
      emit('recallHistory', 'down')
    }
    return
  }
}
</script>

<template>
  <div class="input-wrapper">
    <div class="input-line" @click="focusInput">
      <TerminalPrompt :cwd="props.cwd" />
      <input
        ref="inputRef"
        :value="props.command"
        type="text"
        class="terminal-input"
        autocomplete="off"
        spellcheck="false"
        aria-label="Terminal command"
        :placeholder="props.mode === 'posts-list' ? 'Post number or command' : 'Type a command…'"
        autocapitalize="off"
        autocorrect="off"
        enterkeyhint="go"
        @input="emit('update:command', ($event.target as HTMLInputElement).value)"
        @keydown="handleKeydown"
      />
    </div>
    <div v-if="props.tabHints && props.tabHints.length > 1" class="tab-hints">
      <span v-for="hint in props.tabHints" :key="hint" class="hint">{{ hint }}</span>
    </div>
  </div>
</template>

<style scoped>
.input-wrapper {
  flex: 1;
  min-width: 0;
}

.input-line {
  display: flex;
  align-items: baseline;
  cursor: text;
}

.terminal-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: var(--fg);
  font-family: var(--font);
  font-size: inherit;
  font-weight: 500;
  line-height: inherit;
  padding: 0;
  margin: 0;
  min-width: 0;
  caret-color: var(--yellow);
  padding-left: .16em;
}

.tab-hints {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5em 1em;
  margin-top: 0.3em;
  max-height: 20vh;
  overflow: auto;
  padding-left: 0.2em;
}

.hint {
  color: var(--gray);
  font-size: 0.9em;
}
.terminal-input::placeholder { color: #8693b5; font-size: .86em; }
@media(max-width:540px){.input-line :deep(.prompt-path){display:none}}
@media (max-width: 920px) {
  .input-line { align-items: center; }
  .input-line :deep(.prompt-host), .input-line :deep(.prompt-at), .input-line :deep(.prompt-user) { display: none; }
  .terminal-input { display: block; width: 100%; font-size: 16px; }
}
</style>
