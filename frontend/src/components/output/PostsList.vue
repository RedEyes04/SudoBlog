<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Post } from '../../types'
import { posts as all } from '../../data/posts'
import { read } from '../../composables/world'

const props = defineProps<{posts:Post[], selectedIndex:number, query?:string}>()
defineEmits<{open:[slug:string],run:[cmd:string]}>()
const tags = computed(() => [...new Set(all.value.flatMap(p => p.tags || []))])
const hover = ref<number>()
const broken = ref(new Set<string>())
const current = computed(() => props.posts[hover.value ?? props.selectedIndex])
const shelf = (p?:Post) => !p ? '' : p.pinned ? '★ Pinned' : p.date.slice(0,4) || 'Undated'
</script>

<template>
  <section class="posts-list">
    <header><h1>Library<span>_</span></h1><a href="/rss.xml" target="_blank">RSS ↗</a></header>
    <nav>
      <button :aria-pressed="!query" @click="$emit('run','cd posts')">All {{all.length}}</button>
      <button v-for="tag in tags" :key="tag" :aria-pressed="query==='#'+tag" @click="$emit('run','search #'+tag)">#{{tag}}</button>
    </nav>
    <p v-if="query">Results for “{{query}}” · {{posts.length}}</p>
    <p v-if="!posts.length">{{query?'No matching articles.':'No published posts yet.'}}</p>
    <div class="library">
      <div @mouseleave="hover=undefined">
        <template v-for="(p,i) in posts" :key="p.slug">
          <h3 v-if="shelf(p)!==shelf(posts[i-1])" :class="{featured:p.pinned}">{{shelf(p)}}</h3>
          <button class="book" :class="{selected:i===selectedIndex,featured:p.pinned}" @click="$emit('open',p.slug)" @mouseenter="hover=i" @focus="hover=i" @blur="hover=undefined">
            <span class="spine" :style="{ '--tone':['#7cead8','#ca9afb','#ffac9a'][i%3] }"></span>
            <span><small><mark v-if="p.pinned">★ PINNED</mark>{{String(i+1).padStart(2,'0')}} / {{p.date}} {{read.includes(p.slug)?' · Read ✓':''}}</small>
              <b>{{p.title}}</b><small>{{p.tags?.map(t=>'#'+t).join(' ')}}</small></span>
            <span>↗</span>
          </button>
        </template>
      </div>
      <aside v-if="current" :class="{featured:current.pinned}">
        <button @click="$emit('open',current.slug)">
          <img v-if="current.cover && !broken.has(current.cover)" :src="current.cover" alt="" @error="broken.add(current.cover)"/>
          <div v-else class="art" aria-hidden="true">
            <div v-for="j in 2" :key="j"><i v-for="n in 21" :key="n" :style="{height:32+(n*j*17)%28+'px',background:['#599eac','#bc86af','#66579e','#d18d73','#445984'][(n*j)%5]}"/></div>
          </div>
          <strong><mark v-if="current.pinned">★ PINNED</mark>{{current.title}}</strong>
          <p v-if="current.summary || current.subtitle">{{current.summary||current.subtitle}}</p>
          <span>Open article →</span>
        </button>
      </aside>
    </div>
    <small v-if="posts.length">↑ ↓ Select &nbsp; ↵ Read &nbsp; Ctrl K Search</small>
  </section>
</template>

<style scoped>
section{cursor:default}
header,h3,nav,.book,.art div{display:flex;align-items:center;gap:.8em}
header{justify-content:space-between}
a,span,h3{color:var(--green);text-decoration:none}
h1{font-size:clamp(28px,4vw,45px)}
h3{font-size:1em;margin:1.5em 0 .8em}
h3:after{content:'';height:1px;flex:1;background:var(--dark-gray)}
nav{flex-wrap:wrap;margin:1em 0;gap:.6em}
button{cursor:pointer;color:inherit;background:none;font:inherit;text-align:left;border:none;overflow-wrap:anywhere}
nav button{font-size:.86em;padding:.3em .8em;border:1px solid var(--dark-gray);border-radius:5px}
nav button:hover,nav button[aria-pressed=true]{background:#18323e;color:var(--green)}
.library{display:grid;grid-template-columns:1.5fr 1fr;gap:6%;align-items:start;margin-bottom:1rem}
.book{width:100%;padding:1em .75em;transition:background .2s;background:#10142899;margin-bottom:8px;border:1px solid transparent}
.book.selected,.book:hover{border-color:#4d6187;background:#192240}
.book b,strong{display:block;color:var(--fg);margin:.3em 0}
.book span:last-child{margin-left:auto}
.spine{align-self:stretch;width:13px;flex:none;background:linear-gradient(90deg,var(--tone) 78%,#0002);border-block:7px double var(--tone);box-shadow:3px 0 #080b19}
small,p{font-size:.85em;color:var(--gray)}
aside{position:sticky;top:1em;padding:1rem;border:1px solid #394364;background:#10162c;box-shadow:6px 6px #050717}
aside button{width:100%}
aside span{display:block;margin-top:1em;font-size:.85em}
aside p{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
img,.art{width:100%;aspect-ratio:1.95;object-fit:cover;background:#070c20}
.art{display:grid;overflow:hidden;padding:12px;gap:6px;align-content:center}
.art div{gap:2px;border-bottom:6px solid #71527f;align-items:end}
i{flex:1;box-shadow:inset 0 4px #ffffff38,inset 0 -10px #12173250}
@media(max-width:740px){.library{display:flex;flex-direction:column;gap:20px}.library>div,aside{width:100%}aside{position:static}aside img,.art{max-height:165px}}
h3.featured{color:#ffda88;letter-spacing:.08em;text-transform:uppercase}
h3.featured::after{background:linear-gradient(90deg,#efb362,transparent)}
.book.featured,aside.featured{border-color:#aa7845;background:linear-gradient(110deg,#382938,#14182e)}
.book.featured .spine{--tone:#ffce77!important}
.book.featured.selected,.book.featured:hover{border-color:#ffda88;box-shadow:inset 4px 0 #ffda88;background:linear-gradient(115deg,#503337,#202440)}
mark{display:inline-block;background:#ffda88;color:#311c29;font:bold 12px/1.6 var(--font);padding:1px 7px;margin:0 .8em .35em 0;letter-spacing:.07em;border-radius:3px}
</style>
