<script setup lang="ts">
import PixelLab from '../PixelLab.vue'
import { useComments } from '../../composables/useComments'
import { onMounted, ref, computed } from 'vue'
import type { Project } from '../../types'
import { githubUsername } from '../../data/projects'

const props = defineProps<{
  projects: Project[]
  twikooEnvId?: string
}>()

const visible = ref(false)
const repos = ref<Record<string,{stars:number,language:string}>>({})
async function repoInfo(project:Project) {
  const name = project.githubRepo
  if (!name || !/^[\w-]+\/[\w.-]+$/.test(name)) return
  try {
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

onMounted(() => {
  requestAnimationFrame(() => { visible.value = true })
  props.projects.forEach(repoInfo)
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

useComments(props.twikooEnvId, '#tcomment-projects', '/projects')

</script>

<template>
  <div class="projects-page" :class="{ visible }">
    <div class="projects-content">

      <PixelLab :count="projects.length" :profile="githubUsername" :total="totalContributions" />

      <h2 v-if="projects.length" class="pin-heading" :class="{ ordinary: !projects[0].pinned }">{{ projects[0].pinned ? '★ Pinned projects' : 'All projects' }}</h2>
      <div v-for="(project,index) in projects" :key="project.id || project.name" class="project-row" :class="{ featured:project.pinned }">
        <h2 v-if="!project.pinned && projects[index-1]?.pinned" class="pin-heading">Other projects</h2>
        <a :href="project.link" target="_blank" rel="noopener" class="row-inner">
          <!-- Text content (left) -->
          <div class="row-info">
            <span class="project-name"><mark v-if="project.pinned">★ PINNED</mark>{{ project.name }}</span>
            <small v-if="project.githubRepo" class="repo">{{project.githubRepo}} · ★ {{repos[project.githubRepo]?.stars ?? project.stars ?? '—'}} {{repos[project.githubRepo]?.language || project.language}}</small>
            <p class="project-desc">{{ project.description }}</p>
            <div class="tech-tags">
              <span v-for="t in project.tech" :key="t" class="tag">{{ t }}</span>
            </div>
          </div>

          <!-- Image (right) with blur gradient on left edge -->
          <div v-if="project.image && !failedImages.has(project.image)" class="row-image">
            <img :src="project.image" :alt="project.name" @error="failedImages.add(project.image)" />
          </div>
          <div v-else class="row-image row-image-empty">
            <span class="image-placeholder">{{ project.name[0] }}</span>
          </div>
        </a>
      </div>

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

      <div id="tcomment-projects" class="comment-section" />
    </div>
  </div>
</template>

<style scoped>
.repo{color:var(--yellow)}
h2{font-size:1.1em;margin-bottom:1rem;color:var(--green)}
@media(max-width:600px){.projects-page.visible{padding:1rem}}

/* ── Page entrance ── */
.projects-page {
  height: 100%;
  padding: 2.5rem 2rem 2rem;
  opacity: 0;
  transform: translateY(16px);
  transition: opacity 0.5s ease-out, transform 0.5s ease-out;
}
.projects-page.visible {
  opacity: 1;
  transform: translateY(0);
}

.projects-content {
  max-width: 800px;
  margin: 0 auto;
  padding-bottom: 2rem;
}

/* ── Project row ── */
.project-row {
  margin-bottom: 0.75rem;
}

.row-inner {
  display: flex;
  align-items: stretch;
  border: 1px solid var(--dark-gray);
  border-radius: 6px;
  text-decoration: none;
  color: inherit;
  transition: border-color 0.2s, background 0.2s, transform .25s;
  background: rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.row-inner:hover {
  transform: translateY(-3px);
  border-color: var(--green);
  background: rgba(113, 243, 217, 0.04);
}

/* ── Text content (left) ── */
.row-info {
  flex: 1;
  padding: 1em 1.2em;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.project-name {
  color: var(--gray);
  font-size: 0.95em;
  font-weight: 600;
  margin-bottom: 0.3em;
}

.project-desc {
  color: var(--gray);
  font-size: 0.82em;
  line-height: 1.55;
  margin: 0 0 0.6em;
}

.tech-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35em;
}

.tag {
  display: inline-block;
  padding: 0.1em 0.5em;
  background: rgba(113, 243, 217, 0.12);
  color: var(--green);
  border-radius: 3px;
  font-size: 0.7em;
  font-family: var(--font);
}

/* ── Image (right) with blur gradient ── */
.row-image {
  width: 200px;
  min-width: 200px;
  position: relative;
  overflow: hidden;
}

.row-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  /* Gaussian blur gradient on left edge via mask-image */
  mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 8%, rgba(0,0,0,0.7) 20%, black 40%);
  -webkit-mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 8%, rgba(0,0,0,0.7) 20%, black 40%);
}

.row-image-empty {
  width: 120px;
  min-width: 120px;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

.image-placeholder {
  color: var(--green);
  font-size: 2em;
  font-weight: 700;
  font-family: var(--font);
  opacity: 0.5;
}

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

@media (max-width: 640px) {
  .projects-page { padding: 1rem; }
  .row-image { width: 100px; min-width: 100px; }
}
.pin-heading {display:flex;align-items:center;gap:1em;margin:1.8rem 0 1rem;letter-spacing:.06em}
h2.pin-heading {color:#ffda88}
.project-row h2.pin-heading, h2.pin-heading.ordinary {color:var(--gray)}
.pin-heading::after {content:'';height:1px;flex:1;background:linear-gradient(90deg,currentColor,transparent);opacity:.45}
.featured .row-inner {border-color:#b78a54;box-shadow:inset 4px 0 #ffd984;background:linear-gradient(110deg,#382735,#14182e)}
.featured .row-inner:hover,.featured .row-inner:focus-visible {border-color:#ffe6a4;box-shadow:inset 4px 0 #ffe499,0 5px 25px #ffb75218}
mark {display:inline-block;background:#ffda88;color:#311c29;font:bold 12px/1.6 var(--font);padding:1px 7px;margin-right:.8em;letter-spacing:.07em;border-radius:3px}
</style>
