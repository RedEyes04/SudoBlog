import { ref, watch } from 'vue'
import { track, volume, weather, toast } from './world'

export const tapes = [
  { title:'Rooftop FM', tempo:84, bass:[45,41,48,43], riff:[0,7,12,14,15,14,12,7] },
  { title:'Last train', tempo:104, bass:[38,43,41,45], riff:[12,19,17,0,7,10,12,17] },
  { title:'Paper moon', tempo:68, bass:[41,48,45,43], riff:[7,12,14,19,14,12,7,0] },
]
export const playing = ref(false)
export const ambient = ref(false)
let ctx: AudioContext, output: GainNode
let source: AudioBufferSourceNode | undefined
let beat = 0, next = 0, timer = 0
function unlock() {
  try {
    if (!ctx) {
      ctx = new AudioContext()
      output = ctx.createGain()
      output.gain.value = volume.value / 100
      output.connect(ctx.destination)
    }
    void ctx.resume()
    return true
  } catch { toast('Audio unavailable in this browser'); return false }
}
watch(volume, v => output?.gain.setTargetAtTime(v / 100,ctx.currentTime,.03))

function note(key:number, at:number, duration:number, bass = false) {
  const osc = ctx.createOscillator()
  const envelope = ctx.createGain()
  osc.type = bass ? 'sine' : 'triangle'
  osc.frequency.value = 440 * 2 ** ((key - 69) / 12)
  envelope.gain.setValueAtTime(0,at)
  envelope.gain.linearRampToValueAtTime(bass ? .28 : .12,at+.024)
  envelope.gain.exponentialRampToValueAtTime(.0001,at+duration)
  osc.connect(envelope).connect(output)
  osc.start(at)
  osc.stop(at+duration)
}
function schedule() {
  const tape = tapes[track.value] || tapes[0]
  if (next < ctx.currentTime) next = ctx.currentTime + .02
  while (next < ctx.currentTime + .25) {
    const root = tape.bass[Math.floor(beat/8)%4]
    if (beat%4 === 0) note(root,next,1.3,true)
    if (beat%8 !== 7) note(root+12+tape.riff[beat%8],next,.7)
    beat++
    next += 30/tape.tempo
  }
}
export function toggleMusic() {
  if (!unlock()) return
  playing.value = !playing.value
  clearInterval(timer)
  if (playing.value) {
    next = ctx.currentTime+.025
    schedule()
    timer = window.setInterval(schedule,100)
  }
}
export function changeTrack(step:number) {
  track.value = (track.value + step + tapes.length)%tapes.length
  beat = 0
  if (!playing.value) toggleMusic()
}
function atmosphere() {
  source?.stop()
  source = undefined
  if (!ambient.value) return
  const buffer = ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i=0;i<samples.length;i++) samples[i]=(Math.random()-.5)*.42
  source = ctx.createBufferSource()
  source.loop = true
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = { clear:350, snow:700, rain:4700, meteor:1400 }[weather.value]
  source.connect(filter).connect(output)
  source.start()
}
watch(weather,atmosphere)
export function toggleAmbient() {
  if (!unlock()) return
  ambient.value = !ambient.value
  atmosphere()
}
export function dispose() {
  clearInterval(timer)
  if (ctx) void ctx.close()
}
