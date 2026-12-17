import { layer, sequence, type Layer } from './pixels'

export const skies = {
  night: ['#080e2c', '#262b6d', '#8255b4', '#fb8eb1', '#ffd7a3', '#362e70', '#1e2351'],
  dawn: ['#282964', '#765abb', '#fa8da6', '#ffba94', '#fff2b5', '#754b8b', '#393365'],
  day: ['#184689', '#428eda', '#7bdcf0', '#ffd9b4', '#fffbd6', '#356ba2', '#224879'],
  dusk: ['#20154f', '#633985', '#d96299', '#ffa264', '#ffdf87', '#703b77', '#35285b'],
}
export type Sky = keyof typeof skies

function pine(surface: Layer, x: number, y: number, height: number, ink: string) {
  surface.box(x, y - height, 1, height, ink)
  for (let i = 1; i < height * .92; i++) {
    const r = Math.floor(i * (.19 + i % 5 * .033))
    surface.box(x - r, y - height + i, r * 2 + 1, 1, ink)
  }
}

// The lake, town lights and their reflections share a single horizon.
function lakeside(s: Layer, sky: Sky, moon: number) {
  const { box, glow, ellipse, gradient, canvas } = s
  const w = canvas.width
  const rand = sequence(457)
  const [top, blue, violet, pink, amber, far, near] = skies[sky]
  const horizon = 98
  box(0, 0, w, 144, gradient([[0, top], [.35, blue], [.68, violet], [.88, pink], [1, amber]], horizon))
  glow(moon, 78, 95, pink + '80')
  for (let i = 0; i < w * .43; i++) {
    const x = rand() * w, y = rand() * 68
    if (i % 13 === 0) {
      glow(x, y, 5, '#99dcff80')
      box(x - 1, y, 3, 1, '#cae2ff')
      box(x, y - 1, 1, 3, '#cae2ff')
    }
    box(x, y, 1, 1, i % 3 ? '#fff4d694' : '#ffffe8')
  }
  glow(moon, 43, 57, '#ffb38c9c')
  glow(moon, 43, 25, '#ffe7a7a6')
  ellipse(moon, 43, 15, 15, '#fff4c7')
  if (sky === 'night') {
    for (const [x,y,r] of [[-7,-7,2],[-4,-5,1],[6,3,3],[3,6,1],[8,-6,1],[-8,6,2]]) {
      ellipse(moon+x, 43+y, r, r, '#ffdcac')
    }
  }
  for (let i = 0; i < w / 17; i++) {
    const x = rand()*w, y = 31 + rand()*47
    const hue = i % 3 ? '#ffc3c46b' : '#ffe7c98a'
    for (let j = 0; j < 11; j++) {
      box(x+rand()*29, y+rand()*4, 2+rand()*22, 1, j < 6 ? blue+'45' : hue)
    }
  }
  // A few isolated strips of backlit cloud.
  box(moon - 26, 51, 23, 1, '#ffbdbaa6')
  box(moon - 19, 53, 24, 1, '#ffbdba8c')
  for (let j = 0; j < 3; j++) {
    const ink = [far+'88', far, near][j]
    let drift = 0
    for (let x = 0; x < w; x++) {
      drift = drift * .93 + rand() * 2 - 1
      const d = x - moon
      const y = Math.round(76+j*8 + Math.cos(d/29+j)*6 + Math.sin(d/12+j*4)*4 + drift)
      box(x, y, 1, 101-y, ink)
      if (!j && rand() > .4) box(x, y, 1, 1, pink+'8a')
      if (j===2 && rand()>.77) pine(s,x,y+2,3+rand()*6,ink)
    }
  }
  box(0,horizon,w,46,gradient([[0,near],[.67,near],[.71,far],[1,top]]))
  for(let i=0;i<w*2;i++){
    const y=horizon+rand()*46
    box(rand()*w,y,1+rand()*9,1,i%2 ? violet+'66' : near+'aa')
    if(i<140) box(moon+(rand()-.5)*(16+(y-horizon)*1.45),y,1+rand()*10,1,i%3 ? pink+'89':amber+'ba')
    if(i<w*.22) {
      const x=rand()*w
      box(x,96-rand()*5,1+rand()*2,1,amber)
      box(x,100+rand()*2,1,1,pink)
    }
  }
}

function cottage(s: Layer) {
  const { box, line, glow } = s
  const rand = sequence(15)
  const ink = '#1a1738'
  // Chimney, brickwork and warm clapboard siding.
  box(31,29,12,26,ink)
  box(32,31,9,19,'#8c435a')
  box(32,32,3,17,'#ef896e')
  box(29,27,16,6,ink)
  box(30,28,14,2,'#cd6568')
  box(30,28,6,1,'#ffa075')
  box(-25,69,81,47,ink)
  box(-23,72,76,41,'#c06659')
  box(-22,72,44,41,'#feb374')
  for (let y=74; y<113; y+=4) {
    box(-22,y,75,1,'#72375965')
    box(-22,y+1,44,1,'#ffdc9199')
  }
  for (let x=-24;x<=24;x++) {
    const y=43+Math.abs(x)*1.28
    box(x,y,1,77-y,'#673557')
    if (Math.abs(x)<18) box(x,y+4,1,76-y,'#e48b63')
  }
  // Each row of roof tiles overlaps the one below it.
  for(let i=0;i<35;i++) {
    const x = Math.round(i*.86)
    box(x,39+i,35,1,['#ff966d','#d85555','#cf4b56','#a93250','#74304d'][i%5])
    for(let j=0;j<4;j++) box(x+j*9+(Math.floor(i/5)%2)*4,39+i,1,1,'#9e3753')
  }
  box(0,37,36,3,ink)
  box(0,38,35,1,'#ffb272')
  line([35,38],[65,73],ink,2)
  box(27,73,40,4,ink)
  box(29,74,36,1,'#bc5254')
  box(25,77,30,4,'#66314d')
  for (const sign of [-1,1]) {
    line([-2,37],[sign*32-2,73],ink,6)
    line([0,38],[sign*32,74],'#ad3950',3)
    line([0,38],[sign*32,74],'#ff8764',2)
    line([0,39],[sign*32,75],'#ffca87')
  }
  for(const x of [-24,21,52]) box(x,78,3,37,'#542746')
  // The illuminated envelope above the door.
  box(-12,57,25,18,ink)
  box(-10,59,21,14,'#bc5251')
  box(-9,60,19,12,'#ffe69a')
  line([-9,60],[0,67],'#ae4b50')
  line([0,67],[9,60],'#ae4b50')
  line([-9,71],[-3,65],'#e3835c')
  line([9,71],[3,65],'#e3835c')
  box(-2,65,5,3,'#f45758')
  box(-1,68,3,1,'#f45758')
  glow(0,65,20,'#ffd97265')
  for(const x of [-18,9,29,41]) {
    box(x-1,84,12,20,ink)
    box(x,85,10,17,'#90414b')
    box(x+1,86,8,14,'#ffcf6f')
    box(x+1,86,8,8,'#fff1a9')
    box(x+4,86,1,15,'#a04b46')
    box(x,92,10,1,'#a04b46')
    box(x-2,102,14,2,'#65304c')
    glow(x+5,92,14,'#ffb3486b')
  }
  box(-7,81,15,34,ink)
  box(-5,82,11,30,'#9f3b4c')
  box(-4,84,9,13,'#512845')
  box(-3,85,7,11,'#ffbd66')
  box(-3,85,7,6,'#ffe693')
  box(0,85,1,11,'#9e4145')
  box(-3,90,7,1,'#9e4145')
  box(-3,100,2,2,'#fff49f')
  box(-3,105,7,5,'#682740')
  box(-22,76,45,5,ink)
  for (let x=-22;x<23;x+=5) box(x,76,5,4,x%2?'#f26b56':'#ffda94')
  box(-25,113,81,3,'#472344')
  box(-10,113,21,3,'#e18a66')
  box(-13,116,27,2,'#965161')
  for(let i=0;i<30;i++) box(25+rand()*24,105+rand()*6,rand()*4,1,'#7635589e')
}

function shore(s: Layer, house: number) {
  const { canvas, box, line, ellipse, glow, ctx } = s
  const rand = sequence(727)
  const ink='#0b102b'
  const right=canvas.width-house
  ctx.save()
  ctx.translate(house,0)
  for(let i=0; i<35; i++){
    const x=54+rand()*right
    pine(s,x,116,18+rand()*Math.min(80,x*.83), i<20 ? '#24234d' : '#161a3e')
  }
  // Pier, railings and strings of lanterns.
  for(let x=-95;x<right;x+=15) {
    box(x,101,3,19,ink)
    box(x,101,3,2,'#ee9b86')
    box(x,122,4,22,ink)
    line([x,135],[x+12,123],ink,2)
  }
  for(const y of [105,111]) box(-95,y,right+95,2,ink)
  box(-99,118,right+99,6,ink)
  box(-99,118,right+99,1,'#ffb67a')
  box(-99,121,right+99,1,'#764667')
  for(const x of [-76,80]) {
    box(x,63,3,55,ink)
    box(x-3,62,9,3,ink)
    box(x,58,3,5,ink)
  }
  for (const [a,b,h,k,sag] of [[-76,-15,65,61,11],[47,80,54,64,5],[80,right+6,64,15,13]]) {
    line([a,h],[b,k],ink,1,sag)
    for(let x=a+5;x<b-1;x+=9){
      const t=(x-a)/(b-a), y=Math.round(h+t*(k-h)+4*sag*t*(1-t))
      box(x,y,1,4,ink)
      box(x-1,y+3,3,3,'#ffae5c')
      box(x,y+3,1,2,'#fff8c1')
      glow(x,y+5,7,'#ff9635af')
    }
  }
  cottage(s)
  // Scarlet street postbox with a brass slot.
  box(-45,99,4,19,ink)
  box(-50,86,15,22,ink)
  box(-48,84,11,3,ink)
  box(-49,87,13,19,'#bd374e')
  box(-48,86,9,18,'#f95755')
  box(-48,87,2,14,'#ff9770')
  box(-48,90,11,4,'#722746')
  box(-47,90,9,1,'#ffbc77')
  box(-46,96,7,5,'#fff0bc')
  box(-45,97,5,1,'#dc7564')
  box(-47,116,8,2,ink)
  // Flowering trees, leaves and glints catch the last of the light.
  const edge = Math.max(right, 106)
  for (let i=0; i<165; i++) {
    const x=edge-rand()**2*65, y=rand()*56+(edge-x)*.45-12
    ellipse(x,y,3+rand()*10,3+rand()*5,['#5d336e','#342355','#191a40'][i%3])
  }
  for(let j=0;j<3;j++){
    line([edge,14+j*3],[edge-28-j*9,30+j*7],ink,3)
    line([edge-27-j*9,30+j*7],[edge-53-j*8,25+j*10],ink,2)
  }
  for(let i=0;i<350;i++){
    const x=edge-rand()*69, y=rand()*52+(edge-x)*.37-5
    box(x,y,rand()*4,1+rand()*2,['#88417c','#cf6191','#ff909c','#ad558f'][i%4])
  }
  for(let i=0;i<540;i++){
    const x=-91+rand()*(right+92)
    const y=137+rand()*16-(x>49 ? 35 : x>14 ? 23 : x<-32 ? 16 : 0)
    ellipse(x,y,rand()*5,rand()*6,i<300?'#252456':ink)
    if(i%3===0) box(x,y-4,2,2,['#6d6bcf','#df72a0','#ffbf79','#50b1ae'][i%4])
  }
  ctx.restore()
}

export function paintPostOffice(canvas: HTMLCanvasElement, sky: Sky) {
  if (!canvas.clientHeight || !canvas.clientWidth) return
  const width = Math.round(144 * canvas.clientWidth / canvas.clientHeight)
  const scene = layer(width,144)
  const house = Math.round(width * .75)
  lakeside(scene,sky,Math.round(width*.532))
  shore(scene,house)
  canvas.width=width
  canvas.height=144
  canvas.getContext('2d')!.drawImage(scene.canvas,0,0)
}
