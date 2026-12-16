import { layer, sequence, type Layer, type Point } from './pixels'

function tower(city: Layer, x: number, top: number, height: number) {
  const { line, box, glow } = city
  const unit = height / 100
  const ink = '#312554'
  const light = '#ff9c93'
  const bright = '#ffdf9e'
  const at = (dx: number, dy: number): Point => [x + dx * unit, top + dy * unit]
  const segments = [[1, 24], [2, 44], [3, 58], [5, 70], [9, 84], [16, 100]]
  for (let i = 1; i < segments.length; i++) {
    const [a, start] = segments[i - 1]
    const [b, end] = segments[i]
    for (const sign of [-1, 1]) {
      line(at(sign * a, start), at(-sign * b, end), ink)
      line(at(sign * a, start), at(sign * b, end), ink, 2)
      line(at(sign * a, start), at(sign * b, end), light)
    }
    line(at(-b, end), at(b, end), ink)
    line(at(-b, end + 1), at(b, end + 1), light)
  }
  for (const [dy, span] of [[24, 3], [44, 5], [60, 7]]) {
    const [left, y] = at(-span, dy)
    box(left, y, span * 2 * unit + 1, 5, ink)
    box(left, y + 1, span * 2 * unit + 1, 1, bright)
    box(left + 2, y + 3, span * 2 * unit - 2, 1, light)
    glow(x, y, 8, '#ff817050')
  }
  line(at(0, 0), at(0, 24), light)
  for (let i = 2; i < 23; i += 6) line(at(0, i), at(0, i + 2), '#ffe6ba')
}

function utilityPole(city: Layer, x: number, y: number, farX: number) {
  const { box, line, canvas } = city
  const ink = '#090c21'
  const edge = '#594585'
  const h = canvas.height
  const w = canvas.width
  const farY = Math.round(h * .56)
  box(x - 2, y, 5, h, ink)
  box(x - 2, y, 1, h, edge)
  for (const dy of [6, 17, 36]) {
    box(x - 12, y + dy, 26, 2, ink)
    for (const dx of [-10, -5, 7, 12]) {
      box(x + dx, y + dy - 4, 1, 4, ink)
      box(x + dx - 1, y + dy - 3, 3, 2, ink)
    }
    line([x - 11, y + dy + 1], [x, y + dy + 10], ink)
  }
  box(x + 3, y + 23, 6, 10, ink)
  box(x - 8, y + 41, 6, 11, ink)
  box(x - 8, y + 41, 6, 1, edge)
  for (const [dx, dy, end, sag] of [[-10, 3, -13, 5], [-5, 3, -2, 6], [7, 14, 1, 7], [12, 33, 7, 4]]) {
    line([x + dx, y + dy], [w, end], ink, 1, sag)
  }
  box(farX - 1, farY - 2, 2, h, ink)
  for (const [dy, offset, bend] of [[3, 0, 10], [14, 7, 11], [33, 14, 9]]) {
    box(farX - 4, farY + offset, 10, 1, ink)
    line([x - 10, y + dy], [farX, farY + offset], ink, 1, bend * h / 125)
  }
}

export function createCity(w: number, h: number, compact: boolean) {
  const city = layer(w, h)
  const { box, line, glow } = city
  const rng = sequence(83)
  const lights: Point[] = []
  const floor = Math.floor(h * .826)
  const roof = Math.round(w * (compact ? .55 : .675))
  const pole = Math.round(w * .945)
  const widthScale = Math.min(w / 460, h / 260)
  const palette = ['#ffbc9b', '#ff8bb7', '#96adff', '#8ef3f2', '#ffe2ac']
  const horizon = (x: number) => Math.sin(x * .034) * 3 + Math.cos(x * .083) * 2
  for (let i = 0; i < 2; i++) {
    let jitter = 0
    for (let x = 0; x < w; x++) {
      jitter = jitter * .84 + rng() * 2 - 1
      box(x, h * (.59 + i * .038) + 2 * horizon(x + i * 31) + jitter, 1, h, i ? '#855fa7' : '#a570af')
    }
  }

  function skyline(level: number, base: number, shade: string, edge: string, side: string) {
    let x = 0
    const width = Math.max(4, (4 + level * 5) * widthScale)
    while (x < w) {
      const bw = Math.round(width * (.8 + rng() * 1.3))
      const cut = Math.ceil(bw * .28)
      const y = Math.floor(h * (base - (.06 + level * .037) * rng()) + horizon(x))
      box(x, y, bw, h - y, shade)
      box(x, y, bw, 1, edge)
      box(x + bw - cut, y, cut, h - y, side)
      if (rng() > .28) {
        box(x + 2, y - 2, Math.round(bw * .47), 3, shade)
        box(x + 2, y - 3, Math.round(bw * .47), 1, edge)
      }
      if (rng() > .65) {
        const mastY = y - 3 - Math.floor(rng() * 14)
        box(x + cut, mastY, 1, y - mastY, shade)
        if (level > 0) lights.push([x + cut, mastY])
        if (level > 1) line([x + cut, mastY], [x + cut + 3, y], shade)
      }
      const step = level < 2 ? 2 : 4
      const color = palette[Math.floor(rng() * palette.length)]
      const strip = rng() > .8
      const balcony = level > 1 && rng() > .6
      for (let fy = y + 3; fy < h; fy += step) {
        if (balcony) box(x, fy + 2, bw - cut, 1, side)
        if (strip && rng() > .76) {
          box(x + 1, fy, bw - cut - 2, 1, color + 'ae')
          continue
        }
        for (let fx = x + 2; fx < x + bw - 2; fx += step) {
          if (rng() < .62) continue
          const size = level < 2 ? 1 : 2
          const tint = rng() < .18 ? palette[0] : color
          box(fx, fy, size, level === 3 ? 2 : 1, tint + (rng() > .65 ? 'de' : '67'))
        }
      }
      if (level > 1 && bw > 15 && rng() > .53) {
        box(x + bw - 4, y + 1, 1, 15, color)
        glow(x + bw - 3, y + 9, 7, color + '33')
      }
      x += bw - 1
    }
  }
  skyline(0, .68, '#765599', '#ba84b7', '#664f98')
  const tx = Math.round(w * (compact ? .31 : .603))
  const ty = Math.round(h * .375)
  tower(city, tx, ty, h * .39)
  lights.push([tx, ty])
  skyline(1, .75, '#453979', '#9566a9', '#3b3169')
  skyline(2, .825, '#272655', '#71559c', '#1c1d47')
  skyline(3, .97, '#141835', '#413a72', '#10132b')

  // A distant pole joins the cables to the skyline.
  const farX = Math.round(w * (compact ? .48 : .65))
  utilityPole(city, pole, Math.round((compact ? .2 : .306) * h), farX)
  // Rooftop coping, a narrow reflected edge and staggered bricks.
  box(roof, floor, w - roof, h - floor, '#0a0b20')
  box(roof - 3, floor, w - roof + 3, 5, '#272344')
  box(roof - 3, floor, w - roof + 3, 1, '#d999c5')
  box(roof - 3, floor + 1, w - roof + 3, 1, '#625088')
  for (let x = roof; x < w; x += 21) {
    box(x, floor, 1, 4, '#131329')
    box(x + 1, floor + 1, 11 * rng(), 1, '#f4b7d4')
  }
  for (let y = floor + 7; y < h; y += 6) {
    for (let x = roof + (y % 12 > 5 ? -7 : 0); x < w; x += 16) {
      if (rng() > .5) box(Math.max(roof, x), y, x < roof ? 7 : 15, 5, '#12132b')
    }
  }

  return (screen: Layer, t: number) => {
    screen.ctx.drawImage(city.canvas, 0, 0)
    for (const [x, y] of lights) {
      if (Math.cos(t * 2.3 + x) < -.25) continue
      screen.glow(x, y, 4, '#ff518f80')
      screen.box(x, y, 1, 1, '#ff8f99')
    }
  }
}
