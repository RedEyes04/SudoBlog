<script setup lang="ts">
import ProjectBadge from '../ProjectBadge.vue'
import LaunchSite from '../LaunchSite.vue'
import PixelLab from '../PixelLab.vue'
import CommentBoard from '../CommentBoard.vue'
import { onMounted, ref, computed, watch } from 'vue'
import type { Project } from '../../types'
import { githubUsername } from '../../data/projects'

const props = defineProps<{
  projects: Project[]
}>()

const technology = ref('')
const technologies = computed(() => [...new Set(props.projects.flatMap(project => project.tech || []))].sort())
const matches = computed(() => props.projects.filter(p => !technology.value || p.tech?.includes(technology.value)))
const activity = ref<HTMLElement>()
function showActivity() {
  activity.value?.focus({preventScroll:true})
  activity.value?.scrollIntoView({behavior:document.querySelector('.terminal-shell.paused')?'auto':'smooth'})
}
const requested = new Set<string>()
const repos = ref<Record<string,{stars:number,language:string}>>({})
async function repoInfo(project:Project) {
  const name = project.githubRepo
  if (!name || requested.has(name) || !/^[\w-]+\/[\w.-]+$/.test(name)) return
  try {
    requested.add(name)
    const response = await fetch('https://api.github.com/repos/'+name,{signal:AbortSignal.timeout(7000)})
    if (!response.ok) return
    const info = await response.json()
    repos.value[name] = {stars:info.stargazers_count,language:info.language}
  } catch { /* Keep the saved repository details */ }
}
const failedImages = ref(new Set<string>())

// ── Global GitHub heatmap ──
const startDate = ref('')
const contributions = ref<number[][]>([])
const totalContributions = ref(0)
const loadingContributions = ref(false)
const contribError = ref('')
const contribUsername = ref('')

watch(() => props.projects, projects => {
  if (!technologies.value.includes(technology.value)) technology.value = ''
  projects.forEach(repoInfo)
}, { immediate:true })

onMounted(() => {
  if (githubUsername.value) {
    fetchContributions(githubUsername.value)
  }
})


async function fetchContributions(username: string) {
  loadingContributions.value = true
  contribError.value = ''
  contribUsername.value = username
  try {
    const resp = await fetch(`/api/github/contributions?username=${encodeURIComponent(username)}`)
    if (!resp.ok) throw new Error('Failed')
    const data = await resp.json()
    startDate.value = data.startDate
    contributions.value = data.contributions
    totalContributions.value = data.totalContributions || 0
  } catch {
    contribError.value = 'GitHub activity is unavailable.'
  } finally {
    loadingContributions.value = false
  }
}

// ── Heatmap helpers ──
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const monthLabels = computed(() => {
  const labels: { col: number; label: string }[] = []
  const current = new Date(startDate.value)
  let lastMonth = current.getUTCMonth()
  for (let w = 0; w < (contributions.value[0]?.length || 0); w++) {
    const month = current.getUTCMonth()
    if (month !== lastMonth || w === 0) {
      labels.push({ col: w, label: MONTHS[month] })
      lastMonth = month
    }
    current.setUTCDate(current.getUTCDate() + 7)
  }
  return labels
})

function cellLabel(day: number, week: number, level: number) {
  const date = new Date(startDate.value)
  date.setUTCDate(date.getUTCDate() + 7 * week + day)
  return date.toISOString().slice(0, 10) + ' · Activity level ' + level + '/4'
}

function cellClass(level: number): string {
  if (level <= 0) return 'cell-0'
  if (level <= 1) return 'cell-1'
  if (level <= 2) return 'cell-2'
  if (level <= 3) return 'cell-3'
  return 'cell-4'
}


</script>

<template>
  <div class="projects-page">
    <LaunchSite :profile="githubUsername" />
    <div class="projects-content">
      <div class="fleet">
        <h2>
          <svg viewBox="0 0 26 22" shape-rendering="crispEdges" aria-hidden="true">
            <path fill="#739be1" d="M1 1h9v2h14v17H1z"/>
            <path fill="#71efda" d="M0 5h26v15H0z"/>
            <path fill="#adffef" d="M1 5h24v2H1z"/>
            <path fill="#255682" d="M9 9h2v2H9v1H7v2h2v1h2v2H9v-1H7v-1H5v-4h2v-1h2zm8 0h-2v2h2v1h2v2h-2v1h-2v2h2v-1h2v-1h2v-4h-2v-1h-2z"/>
          </svg>
          Projects <small>{{String(matches.length).padStart(2,'0')}}</small>
        </h2>
        <select v-if="technologies.length" v-model="technology" aria-label="Filter by technology">
          <option value="">All tech</option>
          <option v-for="tech in technologies" :key="tech">{{ tech }}</option>
        </select>
        <button type="button" @click="showActivity">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M1 11h4l3-8 5 14 3-6h3"/>
          </svg> Activity ↓
        </button>
      </div>

      <div v-if="matches.length" class="projects">
        <a v-for="project in matches" :key="project.id || project.name"
          :href="project.link" target="_blank" rel="noopener noreferrer" class="module" :class="{pinned:project.pinned}">
          <div class="porthole">
            <ProjectBadge :name="project.name" />
            <img v-if="project.image && !failedImages.has(project.image)" :src="project.image" :alt="project.name"
              loading="lazy" @error="failedImages.add(project.image)" />
          </div>
          <div class="info">
            <div class="name">
              <h3>{{ project.name }}</h3>
              <mark v-if="project.pinned">★ PINNED</mark>
              <span class="arrow">↗</span>
            </div>
            <small v-if="project.githubRepo || project.language" class="repo">
              <span>{{project.githubRepo}}</span>
              <span v-if="project.githubRepo">★ {{repos[project.githubRepo]?.stars ?? project.stars ?? '—'}}</span>
              <span>{{repos[project.githubRepo || '']?.language || project.language}}</span>
            </small>
            <p>{{project.description}}</p>
            <div v-if="project.tech?.length" class="tags">
              <span v-for="t in project.tech" :key="t">{{t}}</span>
            </div>
          </div>
        </a>
      </div>
      <p v-else class="empty">No projects in orbit yet.</p>

      <section ref="activity" class="control" tabindex="-1" aria-label="Mission control">
        <PixelLab :count="projects.length" :profile="githubUsername" :total="totalContributions"/>
      </section>

      <!-- Global GitHub heatmap -->
      <div class="heatmap-section">
        <h2>GitHub activity</h2>
        <div v-if="!githubUsername && !contribUsername" class="heatmap-placeholder">
          <p>No GitHub profile connected.</p>
        </div>

        <div v-else-if="loadingContributions" class="heatmap-loading">
          <p>Loading activity for {{ contribUsername }}…</p>
        </div>

        <div v-else-if="contribError" class="heatmap-error">
          {{ contribError }}
          <button type="button" @click="fetchContributions(githubUsername)">Retry</button>
        </div>
        <div v-else class="heatmap-wrapper">

          <p class="contrib-total">@{{ contribUsername }} · {{ totalContributions.toLocaleString() }} contributions in the last year</p>
          <div class="heatmap-scroll">
            <div class="heatmap-grid-wrapper">
              <div class="month-row">
                <span class="day-label-spacer" />
                <div class="month-labels" :style="{ gridTemplateColumns: 'repeat(' + contributions[0]?.length + ', minmax(0,1fr))' }">
                  <span
                    v-for="m in monthLabels"
                    :key="m.col"
                    class="month-label"
                    :style="{ gridColumn: m.col + 1 }"
                  >{{ m.label }}</span>
                </div>
              </div>

              <div class="heatmap-body">
                <div class="day-labels">
                  <span v-for="(_, d) in 7" :key="d" class="day-label">
                    {{ ['', 'Mon', '', 'Wed', '', 'Fri', ''][d] }}
                  </span>
                </div>
                <div class="heatmap-grid">
                  <div v-for="(row, d) in contributions" :key="d" class="heatmap-row">
                    <div
                      v-for="(count, w) in row"
                      :key="w"
                      :class="['cell', cellClass(count)]"
                      :title="cellLabel(d, w, count)"
                    />
                  </div>
                </div>
              </div>

              <div class="legend">
                <span class="legend-label">Less</span>
                <span class="cell cell-0 legend-cell" />
                <span class="cell cell-1 legend-cell" />
                <span class="cell cell-2 legend-cell" />
                <span class="cell cell-3 legend-cell" />
                <span class="cell cell-4 legend-cell" />
                <span class="legend-label">More</span>
              </div>


            </div>
          </div>
        </div>
      </div>

      <hr class="divider" />

      <CommentBoard page="/projects" class="comment-section" />
    </div>
  </div>
</template>

<style scoped>
.projects-page { min-height:100%; background:radial-gradient(ellipse at 80% 30%,#17285266,transparent 50%),#0b1024; overflow-wrap:anywhere }
.projects-content { width:min(1060px,87%); margin:auto; padding:26px 0 44px }
.fleet,.fleet h2,.fleet button,.name,.repo,.tags { display:flex; align-items:center; gap:12px }
.fleet { margin-bottom:22px; gap:20px }
h2 { font-size:clamp(19px,2vw,24px) }
.fleet h2 { margin-right:auto }
.fleet h2 svg { width:31px }
.fleet small { font-size:13px; color:#90f5e2; padding:1px 8px; background:#1b3545; border-radius:4px }
.fleet button,.fleet select { min-height:38px; font:14px var(--font); color:#c9d7f8; background:none; border:none; cursor:pointer }
.fleet select { padding:0 12px; max-width:30%; background:#161e39; border:1px solid #3c4e76; border-radius:5px; text-overflow:ellipsis }
.fleet button { gap:7px }
.fleet button:hover { color:var(--green) }
.fleet button svg { width:20px; color:var(--green) }
.projects { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px }
.module {
  --accent:#8aefd9;
  display:grid; grid-template-columns:30% minmax(0,1fr); overflow:hidden; position:relative;
  color:var(--fg); border:1px solid #384d78; background:linear-gradient(115deg,#1b2d50,#131a36);
  text-decoration:none; border-radius:7px; box-shadow:0 4px #070b19; transition:transform .22s, border-color .22s;
}
.module.pinned,.module:only-child { grid-column:1/-1; grid-template-columns:27% minmax(0,1fr) }
.module.pinned { --accent:#ffcc7d; background:linear-gradient(110deg,#4a2c46,#252039 74%); border-color:#a17851 }
.porthole { position:relative; min-height:155px; overflow:hidden; background:#1a1e3e }
.porthole > * { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; transition:transform .4s }
.porthole::after { content:''; pointer-events:none; position:absolute; inset:0; background:repeating-linear-gradient(#0c102511 0 1px,transparent 1px 4px) }
.module:hover { transform:translateY(-4px); border-color:var(--accent) }
.module:hover .porthole > * { transform:scale(1.06) }
.info { padding:20px; align-self:center }
.name { flex-wrap:wrap; gap:9px }
h3 { min-width:0; font-size:clamp(18px,1.6vw,22px); line-height:1.3 }
mark { padding:3px 7px; font:bold 11px var(--font); background:#ffcf80; color:#321e32; border-radius:3px; letter-spacing:.08em }
.arrow { color:var(--accent); font-size:20px; margin-left:auto }
.repo { font-size:12px; color:#a5b4da; flex-wrap:wrap; gap:4px 11px; margin-top:3px }
.repo span:nth-child(2) { color:#ffcf87 }
.info p,.empty { color:#cbd2ee; font-size:14px; line-height:1.65; margin-top:9px }
.tags { margin-top:12px; gap:6px; flex-wrap:wrap }
.tags span { font-size:12px; background:#9bafef13; color:#c3d9ff; padding:2px 8px; border-radius:4px }
.control { scroll-margin-top:30px; margin-top:34px }
.heatmap-section h2 { font-size:18px; margin:20px 0 14px }
@media(max-width:1000px){
  .projects-content { width:91% }
  .projects { grid-template-columns:1fr }
  .module { grid-template-columns:27% minmax(0,1fr) }
}
@media(max-width:760px) {
  .projects-content { padding:18px 0 38px }
  .fleet { gap:10px; margin-bottom:14px }
  .fleet h2 { font-size:16px; gap:7px }
  .fleet h2 svg { width:23px }
  .fleet small { font-size:11px; padding:1px 5px }
  .fleet select,.fleet button { font-size:12px; padding:0 2px }
  .fleet button svg { display:none }
  .module,.module.pinned,.module:only-child { grid-template-columns:1fr }
  .porthole { min-height:0; height:125px }
  .info { padding:14px 16px 18px }
  .repo { font-size:11px }
  .tags { margin-top:9px }
}
@media(max-width:355px){.fleet h2 svg { display:none }}
/* ── Heatmap section ── */
.heatmap-section {
  margin-top: 2rem;
}

.heatmap-placeholder, .heatmap-loading {
  text-align: center;
  padding: 1.5rem 1rem;
  color: var(--gray);
  border: 1px dashed var(--dark-gray);
  border-radius: 4px;
}

.heatmap-placeholder p { margin: 0.3em 0; }

.heatmap-error button {
  background: transparent;
  color: var(--green);
  margin-left: 1em;
  border: 0;
  cursor: pointer;
  font: inherit;
}

.heatmap-error {
  text-align: center;
  color: var(--red);
  font-size: 0.85em;
  margin-bottom: 0.5em;
}

.heatmap-scroll {
  overflow-x: auto;
  padding-bottom: 0.5rem;
}

.heatmap-grid-wrapper {
  display: block;
}

.month-row {
  display: flex;
  align-items: flex-end;
  margin-bottom: 2px;
}

.day-label-spacer {
  width: 32px;
  flex-shrink: 0;
}

.month-labels {
  flex:1;
  min-width:0;
  display: grid;
  gap: 3px;
  font-size: 0.65em;
  color: #acbad0;
}

.month-label:last-child{display:none}
.month-label {
  grid-row: 1;
  white-space: nowrap;
  min-width:0;
  font-family: var(--font);
}

.heatmap-body {
  display: flex;
  gap: 4px;
}

.day-labels {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 28px;
  flex-shrink: 0;
}

.day-label {
  height: 12px;
  line-height: 12px;
  font-size: 0.6em;
  color: #acbad0;
  font-family: var(--font);
}

.heatmap-grid {
  flex:1;
  min-width:0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.heatmap-row {
  display: flex;
  gap: 3px;
}

.heatmap-row .cell{flex:1;width:auto}
@media(max-width:650px){.heatmap-row,.month-labels{gap:1px}.month-label:nth-child(even){visibility:hidden}.heatmap-row .cell{border-radius:0}}
.cell {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.cell-0 { background: rgba(255, 255, 255, 0.04); }
.cell-1 { background: rgba(113, 243, 217, 0.2); }
.cell-2 { background: rgba(113, 243, 217, 0.4); }
.cell-3 { background: rgba(113, 243, 217, 0.65); }
.cell-4 { background: rgba(113, 243, 217, 0.9); }

.legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  margin-top: 6px;
  padding-left: 32px;
}

.legend-label {
  font-size: 0.6em;
  color: #acbad0;
  margin: 0 2px;
  font-family: var(--font);
}

.legend-cell {
  cursor: default;
}

.contrib-total {
  text-align: left;
  font-size: .9em;
  color: var(--gray);
  margin-bottom: 1em;
}

/* ── Divider ── */
.divider {
  border: none;
  border-top: 1px solid var(--dark-gray);
  margin: 2rem 0 1rem;
}

.comment-section { width: 100%; }


</style>
