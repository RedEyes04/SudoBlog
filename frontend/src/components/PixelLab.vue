<script setup lang="ts">
import { ref } from 'vue'
defineProps<{count:number,profile:string,total:number}>()
const mode = ref(0)
const power = ref(true)
const screens = ['Editor','Activity','Signal']
</script>
<template>
  <section class="lab">
    <div class="label">
      <small>GROUND STATION</small>
      <h2>Mission control<span>_</span></h2>
      <p>{{ count }} {{count===1?'project':'projects'}} · {{ screens[mode] }} {{power?'online':'offline'}}</p>
      <a v-if="profile" :href="'https://github.com/'+encodeURIComponent(profile)" target="_blank" rel="noopener">@{{profile}} ↗</a>
    </div>
    <div class="bench">
      <svg viewBox="0 0 220 112" shape-rendering="crispEdges" aria-hidden="true">
        <defs>
          <linearGradient id="wall" x2="0" y2="1"><stop stop-color="#242055"/><stop offset="1" stop-color="#955981"/></linearGradient>
          <linearGradient id="metal" x2="0" y2="1"><stop stop-color="#b2aecf"/><stop offset="1" stop-color="#756ca2"/></linearGradient>
        </defs>
        <path fill="url(#wall)" d="M10 0h210v96H10z"/>
        <path v-for="n in 26" :key="n" :d="'M'+(n*8)+' 0v94'" stroke="#241f4a" opacity=".4"/>
        <path fill="#171733" d="M0 89h220v23H0z"/>
        <path fill="#a86e82" d="M0 91h220v8H0z"/>
        <path fill="#d28b84" d="M0 99h220v2H0z"/>
        <path fill="#15152d" d="M48 55h122v40H48z"/>
        <path fill="#595582" d="M87 75h24v13h12v4H73v-4h14z"/>
        <path fill="#514978" d="M45 18h105v62H45z"/>
        <path fill="url(#metal)" d="M42 15h105v62H42z"/>
        <path fill="#f0d5cb" d="M42 15h105v2H42z"/>
        <path fill="#292348" d="M47 20h95v50H47z"/>
        <path fill="#0a1428" d="M49 22h91v46H49z"/>
        <g v-if="power">
          <g v-if="mode===0">
            <path fill="#80edcd" d="M55 28h19v2H55zm4 7h8v2h-8zm0 6h28v2H59zm4 6h14v2H63z"/>
            <path fill="#fcadab" d="M77 28h12v2H77zm-7 7h20v2H70zm20 6h8v2h-8zM80 47h28v2H80z"/>
            <path fill="#b598fb" d="M93 35h19v2H93zM59 53h7v2h-7z"/>
            <path class="blink" fill="#ffeeaa" d="M55 59h5v3h-5z"/>
          </g>
          <g v-else-if="mode===1">
            <rect v-for="n in 16" :key="n" :x="50+n*5" y="35" width="3" height="26" fill="#7ef2d9" class="meter" :style="{animationDelay:-n*.37+'s'}"/>
          </g>
          <g v-else><path d="M54 45h13l4-6 8 17 8-26 10 29 6-18 6 4h24" stroke-width="2" stroke="#f79eb8" fill="none"/><rect class="scan" x="57" y="25" width="3" height="38" fill="#fff5b3"/></g>
        </g>
        <path :fill="power?'#7affdc':'#ff97aa'" d="M132 72h7v2h-7z"/>
        <path fill="#1b1837" d="M152 32h44v62h-44z"/>
        <g v-for="i in 5" :key="i" :transform="'translate(154 '+(24+i*11)+')'">
          <rect width="39" height="9" fill="#544c78"/><rect x="2" y="2" width="35" height="6" fill="#292548"/>
          <rect x="4" y="4" width="16" height="2" fill="#121429"/>
          <rect v-if="power" x="31" y="4" width="4" height="2" :fill="i%3?'#81fadc':'#ffbd88'" class="blink" :style="{animationDelay:-.42*i+'s'}"/>
        </g>
        <path fill="#574d72" d="M61 91h68v3h5v5H55v-4h6z"/>
        <path fill="#b2a6c5" d="M60 91h67v2h4v3H57v-3h3z"/>
        <path stroke="#65557e" stroke-dasharray="2 2" stroke-width="2" d="M64 93h62"/>
        <path fill="#ffbd9c" d="M22 79h14v14H22zM18 81h4v2h-3v4h3v2h-6v-8z"/>
        <path fill="#bb6d84" d="M22 81h14v2H22zm0 10h14v2H22z"/>
        <path class="steam" d="M27 74v-5h3v-5" fill="none" stroke="#edbfe4" stroke-width="2"/>
      </svg>
      <button class="screen" :aria-label="'Change monitor display · '+screens[mode]" @click="power=true; mode=(mode+1)%3"></button>
      <button class="rack" aria-label="Server power" :aria-pressed="power" @click="power=!power"></button>
    </div>
    <div class="status"><button @click="power=!power">{{power?'● Online':'○ Standby'}}</button>
      <button @click="power=true;mode=(mode+1)%3">{{ screens[mode] }} {{mode===1 && total?'· '+total:''}} ⇄</button></div>
  </section>
</template>
<style scoped>
.lab{position:relative;display:flex;align-items:center;background:#11162e;border:1px solid #343863;overflow:hidden;margin-bottom:1.5rem;border-radius:8px}
.label{flex:1;min-width:0;padding:24px 0 24px 30px;position:relative;z-index:1}
.label small{color:#cbadff;letter-spacing:2px}
h2{font-size:clamp(22px,2.6vw,32px);margin:.15rem 0}
p{font-size:.85em;color:var(--gray);margin-bottom:12px}
a,span,button{color:var(--green);text-decoration:none}
button{border:0;background:transparent;cursor:pointer;font:inherit}
.bench{position:relative;width:min(52%,450px);align-self:flex-end}
svg{display:block;width:100%;mask-image:linear-gradient(90deg,transparent,#000 20%)}
.screen,.rack{position:absolute;top:13%;left:19%;height:56%;width:49%}
.rack{left:69%;top:29%;height:55%;width:21%}
.screen:hover,.rack:hover{outline:2px dashed #82efd5}
.status{position:absolute;bottom:0;right:0;display:flex;justify-content:space-evenly;width:min(52%,450px);background:#161932;font-size:12px}
.status button{padding:4px}
.blink{animation:blink 1.3s steps(1) infinite}
.meter{animation:meter 1.2s alternate steps(7) infinite;transform-origin:0 61px}
.scan{animation:scan 2s steps(38) infinite}
.steam{animation:steam 2s steps(5) infinite}
@keyframes meter{from{transform:scaleY(.16)}}
@keyframes scan{to{transform:translateX(76px)}}
@keyframes blink{70%{opacity:.25}}
@keyframes steam{to{transform:translate(3px,-10px);opacity:0}}
@media(max-width:620px){.lab{display:block}.label,.bench,.status{width:100%}.label{padding:16px 20px}svg{mask-image:none}.status{position:relative}}
</style>
