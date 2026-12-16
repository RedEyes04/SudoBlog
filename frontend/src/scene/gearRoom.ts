import { layer, sequence, type Layer } from './pixels'
import { createCat } from './rooftop'

export const roomWidth = 264
export const roomHeight = 152
const ink = '#0c0d25'
const plum = '#392448'
const gold = '#ffb179'
const steel = '#655683'
const mint = '#8affe5'

function cityWindow(s: Layer) {
  const { box, line, ellipse, glow } = s
  const random = sequence(89)
  box(0,0,81,105,s.gradient([
    [0,'#131734'], [.26,'#393372'], [.58,'#8760b5'], [.76,'#ee919c'], [1,'#ffbc8c'],
  ],88))
  glow(39,40,36,'#ff928d77')
  glow(39,40,17,'#fffabb70')
  ellipse(39,40,10,10,'#ffdfa5')
  ellipse(38,39,9,9,'#fff4c7')
  for (let i=0; i<40; i++) {
    const x = random()*73, y = random()*52
    if (Math.hypot(x-39,y-40)>12) box(x,y,1,1,'#eee7ff')
  }
  for (let i=0; i<24; i++) {
    const y = 44 + random()*24
    box(random()*68,y,random()*29,1,i%3 ? '#ffc3ce77' : '#52377e88')
  }
  for (let row=0; row<3; row++) {
    for (let x=-3; x<80;) {
      const y = 62+row*8+Math.floor(random()*17)
      const w = 5+Math.floor(random()*6)
      const wall = ['#67488d','#46386f','#2a2852'][row]
      box(x,y,w,103-y,wall)
      box(x+2,y-2,2,2,wall)
      box(x+w-2,y,2,101-y,'#c4789e66')
      for (let j=y+3; j<94; j+=3) for (let i=x+1; i<x+w-2; i+=3) {
        if (random()<.65) box(i,j,1,1,random()>.5 ? '#ffbf8f' : '#8fa3ef')
      }
      x += w+1
    }
  }
  // Radio mast above the distant roofs.
  line([15,83],[23,54],'#4c305a',2)
  line([31,83],[23,54],'#4c305a',2)
  line([16,83],[23,54],gold)
  box(23,46,1,15,'#ffd090')
  for (const [w,y] of [[5,57],[9,66],[13,73]]) {
    box(24-w/2,y,w,3,'#3a2754')
    box(24-w/2,y,w,1,'#ffc88d')
  }
  for (const x of [1,72]) {
    box(x,0,6,98,ink)
    box(x,0,1,96,'#815280')
    box(x+5,0,1,96,'#5c4272')
  }
  line([0,23],[72,10],ink,1,8)
  box(0,95,80,13,ink)
  box(0,95,77,2,'#dd83a0')
  box(0,97,77,3,'#68416b')
  box(0,12,76,3,ink)
  box(0,13,76,1,'#66426b')
  // Half-drawn blind.
  for (let i=0; i<3; i++) {
    box(5,1+i*4,70,3,'#271d40')
    box(5,2+i*4,70,1,'#44305b')
  }
  line([63,10],[63,31],'#bf829b')
  box(62,30,3,4,'#f7b88d')
}

function ivy(s: Layer, x: number, y: number, length: number) {
  const { box, line } = s
  const random = sequence(17+x)
  let px = x
  for (let i=0; i<length; i+=5) {
    const next = x+Math.sin(i*.25)*3
    line([px,y+i],[next,y+i+5],'#182338',2)
    const dir = i%2 ? -1 : 1
    const size = 4+Math.floor(random()*4)
    for (let j=0; j<size; j++) {
      const w = 1+Math.floor(Math.sin(Math.PI*j/size)*1.8)
      box(px+j*dir-w,y+i+j,w*2+1,1,'#16263b')
      box(px+j*dir,y+i+j,w,1,j<3 ? '#377080' : '#285468')
      box(px+j*dir+dir*w,y+i+j,1,1,j<3 ? '#81a992' : '#42877e')
    }
    px = next
  }
}

function shelves(s: Layer) {
  const { box, line, glow, ellipse } = s
  const random = sequence(538)
  box(191,0,73,110,ink)
  box(195,0,69,108,'#271b36')
  for (let x=196; x<265; x+=8) box(x,0,3,110,'#100e2355')
  for (const y of [0,38,76]) {
    box(188,y,76,8,ink)
    box(189,y+2,75,3,'#77405c')
    box(190,y+2,74,1,'#be6874')
    box(202,y+7,50,1,'#ff885d')
    box(204,y+7,46,1,'#ffdf93')
    glow(226,y+9,42,'#ff96485e')
  }
  for (let x=200; x<239; x+=6) {
    const h = 13 + Math.floor(random()*15)
    const shade = ['#ab5961','#7a4c6b','#46969c','#cc7358','#544376'][Math.floor(random()*5)]
    box(x,38-h,5,h,shade)
    box(x+1,38-h,1,h,'#fff1cc47')
    box(x,41-h,5,2,gold)
    box(x,34,5,1,'#2e213b')
    box(x+2,45-h,1,4,'#ffe39588')
  }
  // Wound cable, storage boxes and handle.
  box(238,28,22,10,'#472c46')
  box(237,26,24,2,'#b45862')
  box(245,29,7,3,gold)
  for (let i=0; i<4; i++) line([241+i,25],[255+i,25],ink,2,-9)
  // Little two-way radio.
  line([235,58],[246,41],silver)
  box(217,51,15,6,ink)
  box(219,53,11,5,'#9c5c5c')
  box(200,57,44,19,ink)
  box(201,56,41,18,'#cc6159')
  box(202,57,39,1,'#ffbd80')
  box(203,59,37,13,'#5d3047')
  for (let x=204; x<219; x+=2) box(x,60,1,11,'#241c39')
  box(220,60,18,4,ink)
  for (let x=222; x<236; x+=3) box(x,61,1,2,'#f3bb75')
  box(232,60,1,4,mint)
  for (const x of [224,234]) {
    ellipse(x,68,3,3,'#2b1936')
    ellipse(x,67,2,2,'#ffc18b')
  }
  // Polaroids pinned under the shelf.
  for (const [x,y,c] of [[211,89,'#9c6395'],[230,86,'#ba656f']] as const) {
    box(x,y,15,18,'#f7c594')
    box(x+2,y+2,11,11,c)
    ellipse(x+9,y+5,2,2,'#ffe294')
    line([x+2,y+11],[x+11,y+11],'#52335c',2,-3)
    box(x+5,y-2,6,3,'#a76154')
  }
  for (const x of [190,259]) {
    box(x,0,4,107,ink)
    box(x,0,1,107,'#925580')
  }
  ivy(s,253,0,57)
  ivy(s,245,0,22)
  ivy(s,263,0,40)
  ivy(s,257,37,41)
}

const silver = '#ad84a7'
function chamber(s: Layer) {
  const { box, line, glow } = s
  box(75,0,118,110,s.gradient([[0,'#271b42'],[.44,'#191839'],[1,'#343362']],108))
  for (let x=81; x<191; x+=6) for(let y=8;y<106;y+=6) {
    box(x,y,2,2,'#0d1029')
    box(x,y+2,2,1,'#8277c323')
  }
  for (const x of [77,182]) {
    box(x,0,6,108,ink)
    box(x+1,0,1,108,'#604572')
    for (const y of [15,51,87]) {
      box(x-1,y,8,6,'#46365e')
      box(x-1,y,8,1,silver)
      box(x+2,y+2,2,2,ink)
    }
  }
  box(0,0,264,3,ink)
  for (const x of [104,157]) {
    box(x,0,4,13,ink)
    box(x+1,0,1,11,steel)
  }
  // Lamp and its widening column of light.
  for(let i=0; i<6; i++) box(101-i,8+i,62+2*i,1,'#67527a')
  box(94,14,76,5,ink)
  box(95,14,74,1,'#ce88a2')
  box(99,18,66,2,'#ffb993')
  box(102,18,60,1,'#fff4bb')
  glow(132,16,53,'#ff956839')
  const beam = s.ctx.createLinearGradient(0,19,0,105)
  beam.addColorStop(0,'#ffdb8555')
  beam.addColorStop(.55,'#f5b7ff12')
  beam.addColorStop(1,'#6bf5e51c')
  for (let y=0; y<90; y++) box(100-y*.2,20+y,64+y*.4,1,beam)
  glow(132,67,45,'#7974dd70')
  // Small striped service panels.
  for (const x of [86,171]) {
    for (let i=0; i<5; i++) line([x,96+i*2],[x+5,94+i*2],'#766599')
  }
  ivy(s,10,0,36)
  ivy(s,17,0,17)
  ivy(s,68,0,14)
  ivy(s,75,0,32)
  ivy(s,82,0,20)
}

function workbench(s: Layer) {
  const { box, ellipse, line, glow } = s
  const random = sequence(921)
  box(0,106,264,46,ink)
  box(0,108,264,26,'#573456')
  for (let i=0; i<140; i++) {
    box(random()*264,108+random()*24,random()*29,1,i%3 ? '#2d234854' : '#fc988845')
  }
  for (const x of [5,61,166,220]) {
    box(x,140,49,13,'#341f44')
    box(x,140,49,2,'#654263')
    box(x+17,144,14,4,ink)
    box(x+18,144,12,1,'#916181')
  }
  box(0,132,264,1,'#d57890')
  box(0,134,264,4,'#3d2140')
  // Books and a warm mug.
  for (const [x,y,w,c] of [[210,116,46,'#ae5669'],[216,109,40,'#514c78'],[213,104,38,'#ae705e']] as const) {
    box(x,y,w,7,ink)
    box(x,y,w,5,c)
    box(x+2,y+1,w-8,3,'#f8b78b')
    box(x+2,y+2,w-8,1,'#aa6876')
  }
  box(226,106,4,8,'#e34768')
  box(246,87,2,8,'#e27462')
  ellipse(249,94,6,6,gold)
  ellipse(249,94,4,4,plum)
  box(232,85,16,18,'#bf5356')
  box(234,86,11,16,'#f18462')
  box(232,85,16,2,'#ffe3ad')
  box(234,88,1,11,gold)
  line([237,92],[239,95],white,2)
  line([239,95],[242,91],white,2)
  glow(228,101,30,'#ff905b41')
  // Braided lead along the bench.
  line([211,105],[171,119],ink,3,14)
  line([211,105],[171,119],'#b46078',1,14)
  box(204,103,9,7,ink)
  box(204,103,9,1,gold)
  // Low equipment case under the window.
  box(3,99,51,23,ink)
  box(5,100,47,20,'#583968')
  box(5,100,47,5,'#97648d')
  box(5,106,47,2,ink)
  box(18,111,19,5,ink)
  box(19,112,17,1,'#af82a8')
  for (const x of [10,43]) {
    box(x,100,6,20,plum)
    box(x+1,105,4,5,gold)
    box(x+2,107,2,2,ink)
  }
  // Stacked illuminated turntable.
  ellipse(132,122,59,10,'#271833')
  glow(130,110,69,'#1ec9d171')
  for (const [y,r,shade] of [
    [121,53,ink],[118,53,'#83517d'],[116,53,'#382d50'],[114,53,ink],[112,52,'#9692ba'],
    [111,50,'#4a456b'],[110,46,'#131834'],[108,46,'#429caa'],[107,46,ink],[106,46,'#494e7a'],
    [105,44,'#2c3753'],[105,39,mint],[105,37,'#245774'],[105,33,'#2b385a'],
  ] as const) ellipse(132,y,r,8,shade)
  for (let i=0; i<11; i++) {
    const x = 86+i*9
    const y = 118+Math.round(Math.sin(i*.314)*4)
    box(x,y,4,2,i%3 ? '#655678' : '#f5a288')
  }
  box(119,118,26,8,ink)
  box(122,121,20,2,mint)
  glow(132,119,18,'#48ffed59')
  glow(132,95,42,'#4affd787')
  ellipse(132,105,19,3,'#0c203caa')
}

const white = '#ffe7c4'

export function createGearRoom() {
  const backdrop = layer(roomWidth,roomHeight)
  cityWindow(backdrop)
  chamber(backdrop)
  shelves(backdrop)
  workbench(backdrop)
  const cat = createCat(-63,117,.88)
  const random = sequence(18)
  const sparks = Array.from({ length: 24 }, () => ({
    x: random()*85+90, y: random(), speed: .13+random()*.18,
  }))
  return (s: Layer, t: number, asleep: boolean) => {
    const { ctx, box, glow } = s
    ctx.drawImage(backdrop.canvas,0,0)
    ctx.save()
    ctx.scale(-1,1)
    cat(s,t,asleep)
    ctx.restore()
    for (let i=0; i<2; i++) {
      const offset = (t*.46+i/2)%1
      ctx.globalAlpha = Math.sin(Math.PI*offset)*.58
      for (let k=0; k<9; k++) box(239+Math.sin(t*2+k*.6)*2,83-22*offset-k,2,1,'#ffcfb4')
    }
    for (const p of sparks) {
      const phase = (p.y+t*p.speed)%1
      ctx.globalAlpha = .85*Math.sin(phase*Math.PI)
      box(p.x,104-70*phase,1,2,mint)
    }
    for (const [x,y] of [[22,24],[57,31],[95,53],[162,39],[169,84],[103,88]]) {
      const pulse = (1+Math.sin(t*2+x))*.5
      ctx.globalAlpha = .25+.75*pulse
      const r = Math.round(pulse*2)
      glow(x,y,6,'#91fef7ba')
      box(x-r,y,r*2+1,1,white)
      box(x,y-r,1,r*2+1,white)
    }
    ctx.globalAlpha = 1
    glow(23,46,4,Math.sin(t*3)>0 ? '#ff5455cc' : '#ff545534')
    box(23,46,1,1,'#fff5ba')
  }
}
