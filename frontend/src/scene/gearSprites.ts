import { layer, type Layer, type Point } from './pixels'

// Original 48px inventory icons. A single sprite is used in the bag and on the stand.
const ink = '#101127'
const dark = '#292741'
const blue = '#5585c8'
const steel = '#66638c'
const silver = '#aaaed2'
const ice = '#e1edff'
const white = '#fffdf5'
const aqua = '#75f6de'
const coral = '#ff6f79'

function rounded(s: Layer, x: number, y: number, w: number, h: number, r: number, color: string) {
  for (let i = 0; i < h; i++) {
    const d = Math.max(0, r - Math.min(i, h - i - 1))
    const cut = Math.round(r - Math.sqrt(r * r - d * d))
    s.box(x + cut, y + i, w - cut * 2, 1, color)
  }
}

// Scanline fill keeps the slanted edges aligned with the rest of the pixel grid.
function shape(s: Layer, color: string, points: Point[]) {
  const ys = points.map(point => point[1])
  for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
    const xs: number[] = []
    points.forEach(([x1, y1], i) => {
      const [x2, y2] = points[(i + 1) % points.length]
      if ((y1 > y) !== (y2 > y)) xs.push(Math.round(x1 + (x2 - x1) * (y - y1) / (y2 - y1)))
    })
    xs.sort((a, b) => a - b)
    for (let i = 0; i < xs.length; i += 2) s.box(xs[i], y, xs[i + 1] - xs[i] + 1, 1, color)
  }
}

function phone(s: Layer) {
  const { box, ellipse, line } = s
  // Natural titanium back and three raised lenses.
  rounded(s, 6, 5, 22, 38, 4, '#918294')
  rounded(s, 6, 4, 21, 37, 4, '#fff6da')
  rounded(s, 7, 5, 19, 36, 3, '#cebfb4')
  shape(s, '#e9dac1', [[7,8],[9,5],[24,5],[25,13],[7,30]])
  rounded(s, 8, 6, 13, 14, 3, '#a99897')
  for (const [x,y] of [[11,10],[11,16],[17,13]]) {
    ellipse(x,y,3,3,'#fff1db')
    ellipse(x,y,2,2,ink)
    box(x-1,y-1,1,1,blue)
  }
  box(16,8,2,2,white)
  box(12,26,5,2,'#a28d8d')
  box(13,28,3,1,'#a28d8d')
  rounded(s, 20, 5, 22, 40, 4, '#96879f')
  rounded(s, 20, 4, 21, 40, 4, '#ffefd9')
  rounded(s, 21, 5, 19, 38, 3, ink)
  rounded(s, 22, 6, 17, 36, 3, '#302055')
  shape(s,'#57338b',[[22,9],[24,6],[36,6],[38,9],[38,20],[22,31]])
  shape(s,'#9160cc',[[22,24],[30,16],[34,14],[38,13],[38,23],[22,32]])
  shape(s,'#ffa7a8',[[22,26],[27,21],[34,18],[38,18],[38,22],[22,32]])
  ellipse(32,23,4,4,'#ffe7af')
  line([22,29],[38,22],'#372569',2, -1)
  shape(s, '#1c204b',[[22,28],[25,26],[29,28],[35,22],[38,21],[38,39],[36,41],[24,41],[22,39]])
  line([22,33],[38,26],blue,1,2)
  line([23,37],[38,28],aqua,1,3)
  line([28,40],[33,40],ice)
  rounded(s,27,7,7,2,1,ink)
  box(41,16,1,6,white)
}

function tablet(s: Layer) {
  rounded(s,7,4,34,41,4,silver)
  rounded(s,7,4,33,40,4,white)
  rounded(s,8,5,31,38,3,ink)
  s.box(10,8,27,32,'#212242')
  for (const [x,y,c] of [[22,17,'#feb59b'],[24,23,'#b98ef5'],[22,30,'#66d3da']] as const) {
    s.ellipse(x,y,11,7,c)
    s.ellipse(x+1,y+1,7,4,'#27244f')
    s.line([x-8,y-4],[x+8,y+2],c,2,2)
  }
  s.box(23,6,2,1,blue)
  s.box(19,38,9,1,white)
}

function pods(s: Layer) {
  rounded(s,4,7,40,22,8,silver)
  rounded(s,5,7,38,19,8,white)
  rounded(s,7,10,34,15,6,'#9197bd')
  for (const x of [15,32]) {
    const dir = x < 20 ? 1 : -1
    s.line([x-2*dir,17],[x-4*dir,28],ice,4)
    s.ellipse(x,17,7,6,ice)
    s.ellipse(x-1,16,6,5,white)
    s.ellipse(x+3*dir,18,3,3,silver)
    s.ellipse(x+4*dir,18,2,2,dark)
    s.box(x-4*dir,14,2,3,steel)
  }
  rounded(s,4,24,40,18,8,silver)
  rounded(s,4,24,39,16,7,ice)
  s.box(4,24,40,7,ice)
  s.box(4,23,40,2,silver)
  s.box(5,25,38,2,white)
  s.box(7,27,2,7,white)
  s.box(23,30,2,2,'#29bc94')
}

function laptop(s: Layer) {
  rounded(s,5,6,38,29,2,steel)
  s.box(6,7,36,27,ink)
  s.box(8,9,32,22,'#29214d')
  for (let i = 0; i < 6; i++) {
    s.box(11+(i%3)*2,12+i*3,6+i%2*4,1,[aqua,coral,'#ffce86'][i%3])
    s.box(23+i%3*2,12+i*3,5+i%2*4,1,blue)
  }
  shape(s,silver,[[5,34],[42,34],[46,41],[1,41]])
  for (let y=0;y<3;y++) for (let i=0;i<11;i++) s.box(8+i*3,35+y,2,1,dark)
  s.box(19,38,10,2,ice)
  s.box(1,41,46,2,steel)
  s.box(4,41,12,1,aqua)
}

function mouse(s: Layer) {
  rounded(s,10,4,28,40,13,silver)
  rounded(s,10,4,26,38,12,white)
  rounded(s,12,4,23,32,10,ice)
  rounded(s,10,4,27,20,10,dark)
  s.box(10,15,27,9,dark)
  s.line([11,16],[22,23],blue)
  s.line([26,23],[35,12],aqua)
  s.line([32,16],[36,21],blue)
  s.box(22,4,3,20,ink)
  rounded(s,21,9,5,9,2,steel)
  s.box(22,10,3,5,silver)
  s.box(22,28,3,3,blue)
  s.box(11,25,1,9,white)
}

function keyboard(s: Layer) {
  rounded(s,2,13,44,23,2,steel)
  rounded(s,2,12,44,22,2,ice)
  s.box(3,13,42,20,'#8183a1')
  for(let y=0;y<5;y++) for(let x=0;x<14;x++) {
    const mod = x===0 || x===10 || y===4 || (y===0 && x>=4 && x<=7)
    const color = (y===4 && x>=10) || (x===0 && y===0) ? '#91cffa' : mod ? dark : white
    s.box(4+x*3,14+y*4,2,3,color)
    s.box(4+x*3,14+y*4,2,1,'#ffffff66')
  }
  s.box(12,30,13,3,'#bae4fa')
  s.box(42,26,3,7,blue)
}

function watch(s: Layer) {
  rounded(s,15,2,19,44,4,silver)
  s.box(15,4,16,39,ice)
  for (const y of [4,7,39,42]) for(const x of [18,22,26]) s.box(x,y,2,1,steel)
  s.ellipse(24,24,16,16,steel)
  s.ellipse(23,23,16,16,white)
  s.ellipse(23,23,14,14,dark)
  s.ellipse(23,23,12,12,ink)
  s.box(39,18,3,6,silver)
  s.line([24,22],[30,16],aqua,2)
  s.line([22,23],[16,18],'#ffdf74',2)
  s.ellipse(23,23,2,2,ice)
  for (let i=0; i<12; i++) s.box(23+11*Math.sin(i*Math.PI/6),23+11*Math.cos(i*Math.PI/6),1,1,white)
}

function runner(main: string, shadow: string, accent: string, sole = ice) {
  return (s: Layer) => {
    shape(s,shadow,[[2,29],[5,25],[14,23],[25,13],[29,12],[32,17],[36,18],[42,12],[45,22],[45,32],[38,36],[10,36],[2,32]])
    shape(s,main,[[3,29],[6,25],[15,23],[26,13],[30,14],[33,19],[39,18],[42,14],[43,23],[39,28],[19,31],[6,31]])
    shape(s,sole,[[2,29],[10,31],[21,30],[41,25],[45,25],[45,31],[42,34],[34,36],[10,36],[3,33]])
    s.line([4,31],[43,27],white,1,3)
    s.line([8,35],[43,32],shadow,1,2)
    s.line([15,26],[32,21],accent,2,-1)
    s.line([20,29],[29,22],accent,1)
    s.line([7,25],[13,24],white)
    s.line([39,19],[42,15],white)
    for (let x=0; x<4; x++) s.line([16+x*3,21-x*2],[19+x*3,22-x*2],white)
    s.box(10,36,8,1,accent)
    s.box(37,35,5,1,accent)
  }
}

function shorts(s: Layer) {
  shape(s,dark,[[10,7],[38,7],[42,41],[27,41],[24,28],[21,41],[6,41]])
  s.box(10,7,28,2,silver)
  s.box(10,11,28,2,steel)
  s.line([11,14],[8,39],steel,2)
  s.line([37,13],[40,39],blue,2)
  s.line([34,24],[35,34],white,2)
  s.line([9,39],[19,39],silver)
  s.line([28,39],[39,39],silver)
}

function vest(s: Layer) {
  shape(s,dark,[[12,4],[18,4],[20,10],[26,10],[29,4],[35,4],[36,14],[40,19],[40,43],[8,43],[8,19],[12,14]])
  s.line([18,5],[29,5],steel,2,7)
  s.line([10,19],[10,41],blue,2)
  s.line([37,19],[37,41],ice,2)
  s.box(15,18,3,15,white)
  s.line([18,25],[25,18],white,3)
  s.line([18,25],[25,30],white,3)
  s.box(9,41,30,2,steel)
}

function headset(s: Layer) {
  s.line([6,29],[41,29],'#a53d60',4,-21)
  s.line([6,28],[41,28],coral,2,-21)
  for (const x of [10,35]) {
    const sign = x===10 ? -1 : 1
    s.line([x+4*sign,27],[x-5*sign,34],steel,5,-9)
    s.line([x+4*sign,27],[x-5*sign,34],dark,3,-8)
    s.ellipse(x+3*sign,32,4,6,dark)
    s.ellipse(x+3*sign,32,2,4,coral)
    s.ellipse(x-5*sign,36,5,4,steel)
    s.ellipse(x-5*sign,37,4,3,dark)
  }
}

function glasses(s: Layer) {
  s.line([3,19],[17,11],coral,3)
  s.line([42,19],[29,11],coral,3)
  shape(s,dark,[[2,17],[24,19],[45,17],[44,24],[38,36],[30,37],[24,29],[18,37],[9,35],[3,26]])
  const colors = ['#fc7286','#ffbf70','#fcdc80','#e55d99','#a264c2','#73daf5']
  for (let i=0; i<38; i++) {
    const top = 20 + Math.floor((18 - Math.abs(i-18))/8)
    const bottom = 35 - Math.max(0, 6-Math.abs(i-18))*1.45 - Math.max(0,Math.abs(i-18)-12)*1.6
    for (let y=top; y<bottom; y++) s.box(5+i,y,1,1,colors[Math.floor((i+y-20)/9)])
  }
  s.line([8,29],[14,21],'#ffeedc',2)
  s.line([11,32],[19,22],'#ffeedc')
}

function bike(s: Layer) {
  for (const x of [11,37]) {
    s.ellipse(x,31,10,10,silver)
    s.ellipse(x,31,9,9,dark)
    s.ctx.clearRect(x-6,25,13,13)
    for (const dx of [-5,0,5]) s.line([x-dx,24],[x+dx,38],steel)
    s.box(x-1,30,3,3,white)
  }
  for (const [a,b] of [
    [[11,31],[22,31]],[[11,31],[17,18]],[[15,12],[22,31]],
    [[17,18],[31,15]],[[22,31],[31,17]],[[29,10],[37,31]],
  ] as [Point,Point][]) {
    s.line(a,b,dark,3)
    s.line(a,b,ice)
  }
  s.ellipse(23,32,3,3,steel)
  s.line([23,32],[25,36],aqua)
  s.box(10,11,10,3,silver)
  s.box(29,9,10,3,coral)
  s.box(37,11,3,5,coral)
  s.box(35,15,4,2,ice)
}

const drawings = new Map<string,(surface: Layer) => void>([
  ['iPhone 15 Pro', phone], ['iPad Air 5', tablet], ['AirPods Pro', pods],
  ['R9000P 2021', laptop], ['罗技G304', mouse], ['VGN S99', keyboard], ['高驰Pace3', watch],
  ['飞影PB2.0', runner('#9ffade','#3da8aa','#57bdbd')],
  ['飞影PB3.0', runner('#ffe678','#ee9555','#ffbe4f')],
  ['飞影Plaid1.5', runner(ice,'#83c9f4','#9068c0','#a8f5ea')],
  ['强风SE', runner(white,silver,'#b5395f')],
  ['强风2PRO', runner('#c2fbff','#6dc9e7',dark)],
  ['中乔半弹', shorts], ['中乔背心', vest], ['小幽骨传导', headset],
  ['马孔多破风眼睛', glasses], ['马孔多破风眼镜', glasses], ['XDS RT180自行车', bike],
])

const cache = new Map<string,string>()
export function spriteFor(name: string) {
  const draw = drawings.get(name)
  if (!draw) return undefined
  if (!cache.has(name)) {
    const surface = layer(48,48)
    draw(surface)
    const outline = layer(48,48)
    for (const [x,y] of [[0,-1],[-1,0],[1,0],[0,1]]) outline.ctx.drawImage(surface.canvas,x,y)
    outline.ctx.globalCompositeOperation = 'source-in'
    outline.box(0,0,48,48,ink)
    outline.ctx.globalCompositeOperation = 'source-over'
    outline.ctx.drawImage(surface.canvas,0,0)
    cache.set(name,outline.canvas.toDataURL())
  }
  return cache.get(name)
}
