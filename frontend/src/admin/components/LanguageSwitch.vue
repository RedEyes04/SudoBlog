<script setup lang="ts">
import { chinese, switchLanguage } from '../i18n'
</script>
<template>
  <button type="button" :aria-label="chinese ? '切换至英文' : 'Switch to Chinese'" @click="switchLanguage">
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <circle cx="10" cy="10" r="8"/><ellipse cx="10" cy="10" rx="3.5" ry="8"/><path d="M2 10h16"/>
    </svg>
    {{ chinese ? 'English' : '中文' }}
  </button>
</template>
<style scoped>
button{display:flex;align-items:center;gap:7px;margin-left:auto;background:#141f37;border:1px solid #334666;color:#83ebd5;border-radius:6px;padding:6px 12px;cursor:pointer;font:14px/1.4 system-ui}
button:hover{border-color:currentColor}
</style>
