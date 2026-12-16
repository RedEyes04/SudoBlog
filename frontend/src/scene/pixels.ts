export type Pixel = string | CanvasGradient
export type Point = [number, number]

// Draw on a low-resolution grid. All edges, even curves, land on whole pixels.
export function layer(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  const round = Math.round

  function box(x: number, y: number, w: number, h: number, fill: Pixel) {
    ctx.fillStyle = fill
    ctx.fillRect(round(x), round(y), round(w), round(h))
  }

  function line([x, y]: Point, [endX, endY]: Point, color: string, weight = 1, sag = 0) {
    const steps = Math.ceil(Math.max(Math.abs(endX - x), Math.abs(endY - y)) + 4 * Math.abs(sag)) || 1
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      box(x + (endX - x) * t, y + (endY - y) * t + 4 * sag * t * (1 - t), weight, weight, color)
    }
  }

  function ellipse(cx: number, cy: number, rx: number, ry: number, fill: Pixel) {
    const radius = Math.max(1, round(ry))
    for (let dy = -radius; dy <= radius; dy++) {
      const dx = round(rx * Math.sqrt(1 - (dy / (radius + .25)) ** 2))
      box(cx - dx, cy + dy, 2 * dx + 1, 1, fill)
    }
  }

  function glow(x: number, y: number, radius: number, color: string) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius)
    light.addColorStop(0, color)
    light.addColorStop(1, color.slice(0, 7) + '00')
    box(x - radius, y - radius, 2 * radius, 2 * radius, light)
  }

  function gradient(stops: [number, string][], end = height) {
    const fill = ctx.createLinearGradient(0, 0, 0, end)
    for (const [offset, color] of stops) fill.addColorStop(offset, color)
    return fill
  }

  return { canvas, ctx, box, line, ellipse, glow, gradient }
}
export type Layer = ReturnType<typeof layer>

// Seed each scene independently so changes to one layer don't move the others.
export function sequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
