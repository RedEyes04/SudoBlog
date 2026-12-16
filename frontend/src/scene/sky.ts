import { layer, sequence, type Layer } from './pixels'

function cloudBank(target: Layer, x: number, y: number, width: number, height: number, seed: number) {
  const random = sequence(seed)
  const { box } = target
  // Terraced upper edges catch the light. Broken horizontal strips trail below.
  const bands = ['#ffc0cf', '#dc8ac0', '#a16bbd', '#7556ac', '#574996']
  const profile = Array.from({ length: 12 }, () => random())
  let top = 0
  for (let dx = 0; dx < width; dx += 2) {
    const t = dx / width
    const n = t * (profile.length - 1)
    const i = Math.floor(n)
    const wave = profile[i] + (profile[i + 1] - profile[i]) * (n - i)
    const slope = Math.sin(t * Math.PI)
    top = Math.round(.35 * top + .65 * height * slope * (.14 + .7 * wave + random() * .15))
    if (!top) continue
    const lit = dx < width / 2
    box(x + dx, y - top, 2, top, bands[lit ? 1 : 2])
    if (top > 3) box(x + dx, y - top + 1, 2, top - 1, bands[lit ? 2 : 3])
    if (top > 4) box(x + dx, y - top + 3, 2, top - 3, bands[4])
  }
  for (let i = 0; i < 26; i++) {
    box(x + random() * width * 1.1 - width / 8, y + random() * 7, random() * width / 4, 1, bands[i % 5])
  }
}

function moon(surface: Layer, x: number, y: number, r: number) {
  const { glow, ellipse } = surface
  glow(x, y, r * 3.6, '#ffb4c639')
  glow(x, y, r * 1.9, '#ffc6bc4a')
  glow(x, y, r * 1.25, '#fff2bc79')
  ellipse(x, y, r, r, '#fff7cc')
  ellipse(x, y + .05 * r, r * .97, r * .94, '#ffe6bd')
  ellipse(x - .11 * r, y - .13 * r, r * .86, r * .83, '#fff5ce')
  // Small clusters of lunar maria.
  for (const [cx, cy, size] of [
    [-.53, -.41, .16], [-.33, -.34, .12], [-.68, -.21, .09],
    [-.39, -.19, .06], [.33, -.6, .09], [.42, -.52, .06],
    [.49, .2, .25], [.28, .33, .15], [.23, .54, .09],
    [.55, -.03, .14], [.72, .13, .08], [-.44, .39, .11], [-.27, .48, .06],
  ]) ellipse(x + cx * r, y + cy * r, r * size, r * size * .8, '#ffd99f91')
}

export function createSky(w: number, h: number, compact: boolean, period = 'night') {
  const sky = layer(w, h)
  const { box, gradient, glow } = sky
  const rng = sequence(733)
  const mx = Math.round(w * (compact ? .65 : .76))
  const my = Math.round(h * (compact ? .28 : .265))
  const r = Math.round(Math.min(w * .067, h * .107))

  box(0, 0, w, h, gradient([
    [0, '#080d21'], [.19, '#161c45'], [.37, '#34367b'], [.50, '#7954ac'],
    [.61, '#cf78ae'], [.68, '#ffa890'], [.85, '#4d4887'], [1, '#12152f'],
  ]))
  glow(mx, h * .61, w * .26, '#ff94966e')
  if (period === 'night') moon(sky, mx, my, r)
  else {
    const day = period === 'day'
    const dawn = period === 'dawn'
    box(0,0,w,h, gradient([
      [0, day ? '#22519a' : dawn ? '#383374' : '#301855'],
      [.34, day ? '#65c5eb' : dawn ? '#c484bc' : '#b44186'],
      [.58, day ? '#ffe7c2' : dawn ? '#ffbf9d' : '#ff9863'],[1,'#383270'],
    ]))
    const sy = day ? my : Math.round(h*.39)
    glow(mx,sy,r*3.5,'#ffdc9888')
    sky.ellipse(mx,sy,r,r,day ? '#fffbd6' : '#ffedb5')
  }
  const stars = Array.from({ length: Math.floor(w * h / 680) }, () => ({
    x: Math.floor(rng() * w), y: Math.floor(rng() * h * .49), phase: rng() * 6.28,
    bright: rng() > .9, speed: 1.4 + rng() * 1.8,
  })).filter(s => Math.hypot(s.x - mx, s.y - my) > r + 3)

  const clouds = layer(w + 40, h)
  for (const [x, y, length, depth, opacity] of [
    [.42, .26, .19, .039, .27], [.91, .24, .14, .025, .32],
    [.53, .36, .16, .032, .54], [.83, .387, .28, .075, .67],
    [.26, .474, .39, .071, .62], [.57, .512, .25, .063, .78],
    [.87, .533, .25, .066, .84], [.42, .584, .38, .064, .66],
    [-.11, .44, .36, .073, .55],
  ]) {
    clouds.ctx.globalAlpha = opacity
    cloudBank(clouds, x * w + 20, y * h, length * w, depth * h, Math.round(x * 1000))
  }
  // A few distant streaks pass across the moon.
  for (let i = 0; i < 8; i++) {
    clouds.box(mx + r * (rng() * 2 - .8) + 20, my + r * (.56 + rng() * .46),
      r * (.3 + rng() * 1.9), 1, i % 2 ? '#ffb4d2aa' : '#ffc9b993')
  }

  return (screen: Layer, t: number) => {
    const { ctx, box, glow } = screen
    ctx.drawImage(sky.canvas, 0, 0)
    if (period === 'night') for (const s of stars) {
      const strength = .55 + .43 * Math.sin(t * s.speed + s.phase)
      ctx.globalAlpha = strength
      if (s.bright) {
        glow(s.x, s.y, 4, '#78c8ff6b')
        box(s.x - 1, s.y, 3, 1, '#b3dcff9c')
        box(s.x, s.y - 1, 1, 3, '#b3dcff9c')
      }
      box(s.x, s.y, 1, 1, s.bright ? '#fff7d6' : '#dbdafe')
    }
    const flight = (t + 6) % 9
    if (period === 'night' && flight < 1.1) {
      for (let i = 0; i < 29; i++) {
        const progress = flight - i * .012
        if (progress <= 0 || progress > .8) continue
        ctx.globalAlpha = Math.sin(Math.PI * progress / .8) * (1 - i / 29)
        box(w * (.72 - .245 * progress), h * (.035 + .265 * progress), 2, 1, '#affffa')
      }
    }
    ctx.globalAlpha = 1
    ctx.drawImage(clouds.canvas, -20 + Math.round(16 * Math.sin(t * .076)), 0)
  }
}
