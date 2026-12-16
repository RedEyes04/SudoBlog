import { layer, sequence, type Layer } from './pixels'
import { createSky } from './sky'
import { createCity } from './city'
import { createCat } from './rooftop'
import type { Tool } from './tools'

export const weatherOptions = ['Clear', 'Rain', 'Snow'] as const
export type Weather = typeof weatherOptions[number]
export const width = 256
export const height = 178
const ink = '#0b0c23'
const plum = '#33234e'

function windowFrame(room: Layer) {
  const { box, line, glow, ellipse } = room
  const random = sequence(227)
  box(0, 0, 16, 124, ink)
  box(240, 0, 16, 124, ink)
  for (const x of [14, 131, 234]) {
    box(x, 0, 8, 121, ink)
    box(x + 1, 1, 2, 118, '#292249')
    box(x + 7, 10, 1, 108, '#66508b')
    box(x - 1, 31, 1, 87, '#935d92')
  }
  box(0, 0, width, 6, ink)
  box(0, 6, width, 1, '#393060')
  box(0, 116, width, 13, ink)
  box(0, 116, width, 2, '#ea95aa')
  box(0, 118, width, 3, '#73508b')
  box(0, 123, width, 1, '#493256')

  // Trailing foliage at the edges of the window.
  for (const x of [10, 18, 28, 36, 43, 227, 235, 240, 245]) {
    const end = 24 + random() * (x < 35 || x > 230 ? 53 : 17)
    for (let y = 0; y < end; y++) {
      const cx = x + Math.sin(y / 7) * 3
      box(cx, y, 1, 1, '#122138')
      if (y % 5 === 0) {
        const sign = random() > .5 ? 1 : -1
        for (let n = 0; n < 6; n++) {
          const half = n === 5 ? 0 : n < 3 ? 2 : 1
          box(cx + sign * n - half, y + n, half * 2 + 1, 1, '#14273f')
          box(cx + sign * (n - half), y + n, 1, 1, n < 3 ? '#25516a' : '#477484')
        }
      }
    }
  }
  // Fairy lights sag between the hooks, in front of the window.
  for (const [a, b, depth] of [[7, 134, 24], [134, 247, 12]]) {
    line([a, 2], [b, 2], '#16122d', 1, depth)
    for (let i = 0; i < 7; i++) {
      const t = (i + .5) / 7
      const x = a + t * (b - a)
      const y = 2 + depth * 4 * t * (1 - t)
      box(x, y, 1, 4, ink)
      glow(x, y + 5, 10, '#ff995d88')
      ellipse(x, y + 5, 2, 2, '#ffaf74')
      box(x - 1, y + 4, 2, 3, '#fff5ae')
      box(x, y + 4, 1, 2, '#fffce8')
    }
  }
}

function desktop(room: Layer) {
  const { box, line, glow, ellipse } = room
  const random = sequence(422)
  box(0, 127, width, 34, '#6d3f69')
  box(0, 127, width, 1, '#ae6782')
  box(0, 129, width, 4, '#4b2b57')
  for (let i = 0; i < 100; i++) {
    box(random() * width, 129 + random() * 31, random() * 34, 1, i % 3 ? '#48255188' : '#fa9e893b')
  }
  box(0, 161, width, 2, '#cb7492')
  box(0, 163, width, 5, '#422447')
  box(0, 167, width, 1, ink)
  box(0, 168, width, 10, '#141129')
  for (const x of [14, 196]) {
    box(x, 170, 47, 10, '#2c1c3e')
    box(x, 170, 47, 1, '#513052')
    box(x + 19, 173, 11, 2, ink)
  }
  glow(110, 140, 55, '#649fde77')
  // Adjustable lamp with a warm pool of light.
  ellipse(228, 133, 18, 4, plum)
  ellipse(228, 131, 16, 3, '#a3576c')
  for (const [x, y, u, v] of [[226, 130, 236, 91], [236, 91, 208, 61]]) {
    line([x, y], [u, v], plum, 5)
    line([x, y], [u, v], '#f79078', 2)
    line([x + 1, y], [u + 1, v], '#ffbf89')
  }
  ellipse(238, 93, 5, 5, plum)
  ellipse(237, 92, 3, 3, '#ef8876')
  ellipse(236, 91, 1, 1, '#ffe2a5')
  for (let i = 0; i <= 62; i++) box(180 - .85 * i, 79 + i, 36 + i * 1.3, 1, '#ffb85122')
  glow(197, 85, 48, '#ffb46672')
  glow(184, 128, 61, '#ffab6580')
  box(193, 58, 11, 5, '#9a5066')
  for (let i = 0; i <= 16; i++) {
    const x = 187 - Math.floor(i / 2)
    box(x, 62 + i, 397 - x * 2, 1, '#77345e')
    box(x + 1, 62 + i, 16 + i * .48, 1, '#dc6569')
    box(x + 2, 62 + i, 4, 1, '#ff9a73')
  }
  box(177, 77, 43, 4, '#a55162')
  box(178, 78, 40, 2, '#ffb176')
  box(179, 80, 38, 2, '#fff6ac')
  ellipse(198, 82, 6, 2, '#fffbd0')
  glow(198, 82, 19, '#ffed985c')
}

function booksAndPlant(room: Layer) {
  const { box, ellipse, line } = room
  ellipse(29, 139, 36, 4, plum)
  for (const [i, shade] of ['#73497f', '#a05e7b', '#445585'].entries()) {
    const x = i === 1 ? 7 : 2
    const y = 132 - i * 8
    box(x, y, 51, 8, ink)
    box(x, y, 49, 6, shade)
    box(x + 4, y + 1, 42, 4, '#d19599')
    box(x + 26, y + 3, 20, 1, '#916086')
    box(x + 2, y, 46, 1, '#fcc0a0')
    if (i === 1) box(x + 12, y + 2, 4, 9, '#ed687c')
  }
  for (const [dx, dy] of [[-22, -19], [-14, -29], [-3, -32], [17, -26], [25, -14], [10, -14], [-15, -9]]) {
    line([26, 101], [26 + dx, 101 + dy], '#166064', 2, 3)
    for (let j = 0; j < 16; j++) {
      const r = Math.round(5 * Math.sin(j / 15 * Math.PI))
      const x = 26 + dx * (1 - j * .026)
      const y = 100 + dy + j
      box(x - r, y, r * 2 + 1, 1, '#17344e')
      box(x, y, r + 1, 1, j < 8 ? '#36867b' : '#236067')
      box(x + r, y, 1, 1, '#72c9a1')
    }
  }
  box(14, 98, 25, 18, '#592f59')
  box(21, 101, 17, 14, '#944e69')
  box(33, 101, 4, 14, '#de7978')
  box(12, 97, 29, 5, '#b96778')
  box(22, 97, 19, 1, '#ffc295')
}

function computer(room: Layer) {
  const { box, line, ellipse, glow } = room
  ellipse(106, 138, 52, 5, '#221a41')
  // Monitor stand, plastic case, vents and inset glass.
  box(85, 127, 42, 10, '#4f4267')
  box(75, 135, 62, 5, '#837399')
  box(79, 135, 56, 2, '#dfb5c6')
  box(60, 64, 91, 64, ink)
  box(64, 61, 83, 69, ink)
  box(62, 65, 87, 61, '#80618c')
  box(65, 62, 81, 65, '#edb6b9')
  box(64, 64, 76, 61, '#c79db4')
  box(65, 62, 80, 2, '#ffe1b6')
  box(140, 65, 7, 60, '#9b779d')
  box(146, 64, 2, 60, '#ffa87b')
  box(64, 124, 77, 2, '#996e93')
  for (let i = 0; i < 6; i++) box(142, 74 + i * 3, 4, 2, '#443360')
  box(68, 68, 68, 49, '#795b84')
  box(70, 67, 64, 51, '#54456d')
  box(70, 70, 64, 44, ink)
  box(72, 68, 60, 48, ink)
  box(72, 72, 60, 40, '#0b2535')
  box(74, 70, 56, 44, '#0b2535')
  glow(102, 92, 34, '#3ebfa855')
  for (let i = 0; i < 5; i++) box(70 + i * 3, 120, 2, 2, '#694e77')
  box(124, 120, 11, 3, '#503b5b')
  box(125, 120, 6, 2, '#81ffd1')
  glow(128, 121, 8, '#58ffce8a')
  // Keyboard, coiled cord and mouse.
  line([144, 128], [169, 147], ink, 2, -7)
  line([75, 128], [95, 147], ink, 2, 10)
  for (let i = 0; i < 15; i++) {
    const offset = Math.floor(i * .38)
    box(73 - offset, 143 + i, 68 + offset * 2, 1, i < 12 ? '#ac97b6' : '#503d67')
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 13; i++) {
      const x = 75 + i * 5 - j
      const y = 144 + j * 3
      box(x, y, 4, 2, '#3b3051')
      box(x, y, 4, 1, i === 12 ? '#ff968c' : '#f1cbce')
    }
  }
  box(91, 153, 27, 2, '#ffe0d0')
  ellipse(164, 152, 9, 4, '#251936')
  ellipse(164, 149, 7, 5, '#987492')
  ellipse(163, 148, 6, 4, '#fad0bd')
  box(163, 144, 1, 4, '#66476b')
  // Mug.
  ellipse(42, 154, 15, 3, '#312044')
  ellipse(55, 143, 6, 6, '#f8a68e')
  ellipse(55, 143, 4, 4, '#65375d')
  box(32, 135, 22, 18, '#b45c7b')
  box(38, 135, 16, 18, '#fb968d')
  box(50, 136, 3, 16, '#ffcc9f')
  ellipse(43, 135, 11, 2, '#ffdfae')
  ellipse(43, 135, 9, 1, '#602d44')
  for (const [i, row] of ['11011','11111','01110','00100'].entries()) {
    for (let j = 0; j < 5; j++) if (row[j] === '1') box(42 + j, 142 + i, 1, 1, '#fff6cc')
  }
}

function display(screen: Layer, t: number, tool?: Tool) {
  const { box, line, glow } = screen
  if (tool) {
    glow(102, 92, 28, tool.blocks[0].color + '44')
    for (const b of tool.blocks) box(86 + b.x * 2, 76 + b.y * 2, b.width * 2, 2, b.color)
  } else {
    glow(102, 92, 20, '#61ffd53f')
    line([88, 84], [96, 91], '#86ffe1', 3)
    line([96, 91], [88, 98], '#86ffe1', 3)
    if (t % 1.1 < .72) box(103, 99, 14, 3, '#86ffe1')
  }
  for (let y = 72; y < 113; y += 2) box(73, y, 58, 1, '#0c284028')
  box(73, 72 + t * 12 % 40, 58, 1, '#affffc13')
}

export function createDesk() {
  const sky = createSky(width, 128, true)
  const city = createCity(width, 128, true)
  const cat = createCat(177, 151, 1.13)
  const room = layer(width, height)
  windowFrame(room)
  desktop(room)
  booksAndPlant(room)
  computer(room)
  const random = sequence(101)
  const drops = Array.from({ length: 130 }, () => [random() * width, random() * 120, random()])

  return (screen: Layer, t: number, weather: Weather, tool?: Tool) => {
    sky(screen, t)
    city(screen, t)
    const { ctx, box, line, glow } = screen
    if (weather === 'Rain') {
      box(0, 0, width, 120, '#142a53aa')
      for (const [x, y, speed] of drops) {
        const dy = (y + t * (80 + speed * 55)) % 122
        line([x, dy], [x - 2, dy + 5 + speed * 4], '#a3d6ff88')
      }
    } else if (weather === 'Snow') {
      box(0, 0, width, 120, '#92c9ff39')
      for (const [x, y, speed] of drops) {
        const dy = (y + t * (12 + speed * 14)) % 120
        const size = speed > .74 ? 2 : 1
        box(x + 6 * Math.sin(t * 1.4 + y), dy, size, size, '#f6ffffdd')
      }
    }
    ctx.drawImage(room.canvas, 0, 0)
    display(screen, t, tool)
    glow(198, 85, 26, '#ffe88733')
    cat(screen, t)
    for (let i = 0; i < 3; i++) {
      const dy = (t * 8 + 6 * i) % 18
      ctx.globalAlpha = .85 - dy / 22
      box(39 + 4 * i + 2 * Math.sin(dy / 2), 130 - dy, 2, 3, '#ffe0cb')
    }
    ctx.globalAlpha = 1
  }
}
