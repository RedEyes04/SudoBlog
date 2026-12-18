import { sequence, type Layer } from './pixels'

// Ring and planet are drawn in separate passes so the far arc disappears behind the planet.
export function planet(s:Layer, x:number, y:number, r:number, hue=0) {
  const { box, ellipse, glow }=s
  const palettes=[
    ['#8cfff6','#5bb8fa','#6152c3','#2d2672','#cbfaff'],
    ['#ffd395','#fc868e','#c159a7','#5e377f','#ffdfa7'],
    ['#d9afff','#a479f6','#7d5dd2','#372d82','#ffe2ff'],
  ]
  const [shine,sea,shade,dark,ring]=palettes[hue%palettes.length]
  glow(x,y,r*2.2,sea+'68')
  for(const front of [false,true]){
    if (front) {
      ellipse(x,y,r,r,shine)
      ellipse(x+1,y+2,r-1,r-1,sea)
      const rand=sequence(321)
      for(let j=-r;j<=r;j++){
        const radius=Math.round(Math.sqrt(r*r-j*j))
        for(let i=-radius;i<=radius;i++){
          const v=(j+i*.3)/r
          const deep=v+(i/r)**2*.18
          const band=Math.sin(v*23)*.055+(rand()-.5)*.036
          if(deep<-.37+band) box(x+i,y+j,1,1,shine)
          else if(deep>.44+band) box(x+i,y+j,1,1,dark)
          else if(deep>.05+band) box(x+i,y+j,1,1,shade)
          else if(Math.abs(v+.21)<.04) box(x+i,y+j,1,1,shine+'77')
        }
      }
    }
    for(const [size,opacity] of [[1.64,'55'],[1.74,'de'],[1.81,'c0'],[1.96,'82']] as const) {
      const radius=r*size
      for(let i=0;i<=radius*4;i++) {
        const a=(i/(radius*4)+(front?0:1))*Math.PI
        const dx=radius*Math.cos(a)
        const dy=r*.35*Math.sin(a)
        box(x+dx,y+dy-dx*.32,1,size===1.74?2:1,ring+opacity)
      }
    }
  }
}

export function spaceport(s: Layer) {
  const {box,glow,gradient,line,ellipse,canvas,ctx}=s
  const w=canvas.width, rand=sequence(719)
  const ink='#0a102a', steel='#464989', lit='#8d9acb'
  box(0,0,w,132,gradient([[0,'#080e28'],[.38,'#202668'],[.62,'#6145a4'],[.79,'#f191af'],[1,'#141841']]))
  glow(w*.74,68,115,'#946be177')
  for(let i=0;i<w*.7;i++) {
    const x=rand()*w,y=rand()*92
    if(i%17===0) {
      glow(x,y,6,'#84c0ff80')
      box(x-2,y,5,1,'#b1ddff')
      box(x,y-2,1,5,'#b1ddff')
    }
    box(x,y,1,1,rand()>.6?'#fff5d7':'#dae5ff9c')
  }
  for(let i=0;i<w*.24;i++){
    const x=rand()*w
    box(x,65+rand()*26,rand()*28+3,1,rand()>.6?'#ffa0cc70':'#eeaff740')
  }
  const small=w<365
  planet(s,w*(small?.571:.539),small?36:44,small?14:23)
  for(let j=0;j<3;j++) {
    let offset=0
    for(let x=0;x<w;x++) {
      offset=offset*.9+rand()*2-1
      const y=82+j*10+Math.sin(x*.039+j*3)*6+Math.cos(x*.15+j)*2+offset
      box(x,y,1,132-y,['#704796','#443879','#202156'][j])
      if(j===0&&rand()>.25) box(x,y,1,1,'#fa9cb4')
    }
  }
  // Distant base and runway.
  for(let x=0;x<w;x+=6+rand()*6) {
    const y=94+rand()*12
    box(x,y,9,14,'#181948')
    if(rand()>.75) {
      box(x,y-8,1,8,ink)
      box(x,y-8,1,1,'#ff7394')
    }
    box(x+1,y+1,1+rand()*4,1,rand()>.4?'#ffc988':'#86edfd')
  }
  box(0,107,w,25,ink)
  for(let i=0;i<w*.48;i++) {
    const x=rand()*w,y=108+rand()*24
    box(x,y,rand()*14,1,['#3b3165','#151a42','#211f49'][i%3])
  }
  const center=Math.round(w*.755)
  ctx.save()
  ctx.translate(center,0)
  // The launch tower and access bridges.
  for(const x of [27,44]){
    box(x,28,5,81,ink)
    box(x+1,28,2,80,steel)
    box(x,28,1,80,lit)
  }
  for(let i=0;i<5;i++){
    const y=32+i*15
    line([30,y],[46,y+15],steel,2)
    line([30,y+15],[46,y],ink,2)
    box(24,y,27,4,ink)
    box(24,y,27,1,lit)
    box(44,y+1,4,1,'#ff935b')
    box(26,y+5,2,2,'#69ddff')
  }
  box(28,21,19,9,ink)
  box(30,22,12,5,steel)
  for(let i=0;i<3;i++) box(31+i*4,23,2,3,'#ffce84')
  box(34,9,2,15,ink)
  box(35,8,1,2,'#ff7194')
  glow(35,9,6,'#ff4699bb')
  box(40,14,1,8,lit)
  for(const y of [36,68]){
    box(11,y,18,4,ink)
    box(11,y,18,1,lit)
    line([16,y+4],[28,y+11],ink,2)
  }
  // Fuel pipes curl away from the platform.
  for (let j=0;j<2;j++){
    line([45,42+j*6],[110,70+j*4],ink,1,18+j*4)
    box(65+j*14,84,4,24,steel)
    box(65+j*14,83,4,3,'#fc9870')
    box(61+j*14,90,12,4,ink)
  }
  for(let x=60;x<w-center;x+=25) {
    box(x,93,24,18,ink)
    box(x,93,24,2,lit)
    for(let j=0;j<5;j++) box(x+2+4*j,96,3,2,j%2?'#55d9fd':'#5390ca')
  }
  for(const x of [-33,32]) {
    box(x,92,2,21,ink)
    box(x-4,89,10,5,ink)
    for(let i=0;i<3;i++) box(x-3+i*3,90,2,2,'#ffedad')
    glow(x,92,12,'#ffb67d92')
  }
  box(-40,109,90,9,ink)
  box(-39,109,88,2,lit)
  box(-38,112,86,1,steel)
  for(let x=-33;x<47;x+=7) line([x,116],[x+2,114],'#f19751',2)
  for(let x=-w;x<w;x+=17) {
    box(x,122,4,1,'#81e6f9')
    glow(x,122,5,'#4c96ff86')
  }
  // Small tracking antenna.
  const dish=small?-46:-78
  line([dish,90],[dish-5,110],ink,3)
  line([dish,90],[dish+7,110],ink,3)
  for(let x=-11;x<=11;x++) {
    const h=Math.sqrt(121-x*x)
    box(dish+x,86+x*.61,1,h*.76,ink)
    box(dish+x,86+x*.61,1,1,'#dc95bb')
  }
  line([dish,88],[dish+5,78],ink)
  ellipse(dish+5,78,1,1,'#ffa0b1')
  ctx.restore()
}
