import { layer, type Layer } from './pixels'

// Left-facing cat, drawn from the lit edge of its ears to its paws.
// Each row is [left edge, right edge, width of the shadow at the back].
const outline = [
  [7, 7, 0], [6, 8, 0], [6, 9, 0], [6, 10, 1], [6, 11, 1],
  [6, 14, 2], [5, 18, 5], [4, 20, 5], [3, 21, 5], [3, 22, 6],
  [3, 22, 6], [3, 23, 7], [3, 23, 7], [3, 23, 8], [2, 23, 8],
  [1, 22, 7], [2, 22, 8], [2, 21, 7], [3, 21, 7], [5, 20, 8],
  [8, 20, 8], [9, 21, 9], [9, 22, 10], [8, 23, 10], [8, 24, 10],
  [7, 24, 11], [7, 25, 12], [7, 26, 12], [7, 26, 13], [6, 27, 13],
  [7, 27, 14], [7, 28, 14], [8, 29, 15], [8, 30, 16], [9, 30, 16],
  [9, 31, 16], [10, 31, 16], [10, 32, 16], [10, 32, 16], [10, 32, 16],
  [10, 32, 17], [10, 32, 17], [10, 32, 17], [10, 31, 16], [9, 31, 17],
  [7, 30, 15], [6, 29, 15], [6, 28, 16],
]

function catSprite() {
  const cat = layer(36, outline.length)
  const { box, line } = cat
  const fur = '#15142f'
  outline.forEach(([l, r, shadow], y) => {
    box(l, y, r - l + 1, 1, fur)
    box(r - shadow, y, shadow + 1, 1, '#080a1c')
    box(r, y, 1, 1, '#2d2753')
    box(l, y, 1, 1, y < 25 ? '#ffc7be' : '#a785c6')
    if (shadow > 2) box(l + 1, y, 1, 1, '#624578')
  })
  for (let i = 0; i < 10; i++) {
    box(20 - i, i, i + 2, 1, '#10112a')
    box(20 - i, i, 1, 1, '#ffc5c1')
    box(20, i, 1, 1, '#4f3a6d')
  }
  box(8, 6, 5, 1, '#b27bb1')
  box(6, 12, 3, 3, '#07091a')
  box(6, 12, 2, 2, '#ffe09b')
  box(5, 12, 1, 1, '#ffb997')
  line([8, 21], [20, 19], '#d35086', 2)
  line([8, 21], [17, 20], '#ff9b95')
  box(8, 22, 3, 3, '#ffc683')
  box(8, 22, 1, 2, '#fff9cf')
  line([16, 44], [15, 39], '#312951')
  line([15, 39], [20, 35], '#312951', 1, -1)
  line([13, 46], [12, 37], '#080a1c')
  box(7, 46, 3, 1, '#564379')
  box(13, 46, 3, 1, '#564379')
  return cat.canvas
}

export function createRooftop(w: number, h: number, compact: boolean) {
  const scale = Math.min(h / 276, w / (compact ? 270 : 408))
  const x = Math.round(w * (compact ? .733 : .784) - 16 * scale)
  const y = Math.floor(h * .826)
  return createCat(x, y, scale)
}

export function createCat(x: number, y: number, scale: number) {
  const cat = catSprite()
  const height = Math.round(cat.height * scale)

  return (screen: Layer, t: number, asleep = false) => {
    if (asleep) t = 0
    const { ctx, ellipse, box } = screen
    ellipse(x + 23 * scale, y, 22 * scale, 1, '#090a20')
    // A loose S curve. The root stays planted and the wave travels to the tip.
    for (let i = 0; i <= 64; i++) {
      const p = i / 64
      const dx = 26 + 24 * Math.sin(p * 2.4) + p * p * 5 * Math.sin(2.4 * t - p * 3)
      const dy = -3 + 29 * p * p - 3 * Math.sin(p * 5) + p * p * Math.cos(2.4 * t - p) * 3
      const radius = Math.max(1, (3.4 - p) * scale)
      ellipse(x + dx * scale, y + dy * scale, radius, radius, '#080a1b')
      box(x + dx * scale, y + dy * scale - radius, 1, 1, '#292047')
    }
    ctx.drawImage(cat, x, y - height, Math.round(cat.width * scale), height)
    if (asleep) {
      ctx.fillStyle = '#ffe6a5'
      ctx.font = Math.round(scale * 9) + 'px monospace'
      ctx.fillText('zz', x + 12*scale, y-height-4)
    }
    if (asleep || t % 5.3 > 5.08) box(x + 5 * scale, y - height + 12 * scale, 4 * scale, 2.2 * scale, '#15142f')
  }
}
