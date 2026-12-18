import { sequence, type Layer } from './pixels'

function stacks(s: Layer) {
  const rand=sequence(73)
  const {box,canvas}=s
  const covers=['#a34550','#317179','#704e79','#8e5577','#746699','#335783','#a5674a','#855343','#315870']
  box(0,0,canvas.width,132,'#100e22')
  for (let x=-8;x<canvas.width;x+=72) {
    for(let base=18;base<125;base+=26) {
      box(x,base-24,68,24,'#24172b')
      let left=x+1
      while(left<x+62) {
        const w=3+Math.floor(rand()*4), h=11+Math.floor(rand()*12)
        const tint=covers[Math.floor(rand()*covers.length)]
        box(left,base-h,w,h,tint)
        box(left,base-h,1,h,'#efb58e40')
        box(left+w-1,base-h,1,h,'#120c256e')
        if (rand()>.18) {
          box(left,base-h+2,w-1,1,'#f7c88b8a')
          box(left,base-3,w-1,1,'#eeae76a8')
          box(left+1,base-h+4,w-2,rand()*4+1,'#f3b38752')
        }
        left+=w+(rand()>.7?1:0)
      }
      box(x,base,71,5,'#442538')
      box(x,base,71,1,'#b36654')
      box(x,base+2,71,1,'#6e3843')
      box(x,base+5,71,4,'#0c0a1e9c')
    }
    box(x+67,0,6,115,'#28132a')
    box(x+68,0,2,115,'#7a3c3e')
  }
}
function windowSeat(s:Layer) {
  const {box,line,glow,ellipse,gradient,ctx}=s
  const rand=sequence(82)
  for(const [r,c] of [[48,'#181127'],[46,'#864850'],[44,'#472139'],[41,'#1a1630']] as const) {
    ellipse(0,51,r,r,c)
    box(-r,51,r*2+1,49,c)
  }
  // Clip the skyline to a stepped, arched window.
  ctx.save()
  const arch=new Path2D()
  for(let i=-38;i<=38;i++) {
    const y=51-Math.round(Math.sqrt(38*38-i*i))
    arch.rect(i,y,1,95-y)
  }
  ctx.clip(arch)
  box(-39,0,79,96,gradient([[0,'#16163a'],[.38,'#36327f'],[.63,'#8554bc'],[.85,'#f48fac'],[1,'#f5b798']],92))
  for(let i=0;i<66;i++) box(rand()*78-39,rand()*54+14,1,1,'#ffe6d9df')
  glow(11,39,24,'#ffc8918c')
  ellipse(11,39,9,9,'#fff5be')
  ellipse(8,36,2,2,'#ffe0a5')
  ellipse(15,42,2,2,'#ffdfa6')
  for(let i=0;i<39;i++) box(rand()*85-46,rand()*26+40,4+rand()*16,1,i%3?'#f8a6cb88':'#ffd9d899')
  for(let depth=0;depth<3;depth++){
    const tint=['#784c94','#423871','#1f214a'][depth]
    for(let x=-41;x<42;x+=6+depth*3) {
      const y=Math.floor(67+rand()*14+depth*5)
      box(x,y,6+depth*3,33,tint)
      box(x+1,y-3,3,5,tint)
      if(rand()>.5) box(x+2,y-7,1,6,tint)
      for(let i=x+1;i<x+5+depth*3;i+=3)
        for(let j=y+2;j<96;j+=4)
          if(rand()>.58) box(i,j,1,2,rand()>.4?'#ffc18c':'#a0bcf0')
    }
  }
  for(const x of [-20,21]){
    box(x,14,3,82,'#211837')
    box(x,14,1,82,'#ac6c76')
  }
  for(const y of [53,88]){
    box(-40,y,80,3,'#241736')
    box(-40,y,80,1,'#d99288')
  }
  ctx.restore()
  for (const x of [-48,40]){
    box(x,49,9,48,'#4d293e')
    box(x,50,2,45,'#98504e')
    box(x-2,49,14,3,'#a5574e')
  }
  box(-50,95,101,6,'#4c2537')
  box(-50,95,101,1,'#ea9a67')
  // Ivy and a strand of warm fairy lights.
  for(const x of [-62,-53,-42,42,52,67]){
    const h=10+rand()*35
    for(let i=0;i<h;i+=3){
      const dx=x+Math.round(Math.sin(i*.21)*2)
      box(dx,i,1,4,'#305050')
      box(dx-(i%2?4:0),i,5,3,i%2?'#3e7564':'#2d5251')
      box(dx-(i%2?4:0),i,3,1,'#a9975a')
    }
  }
  for(const sign of [-1,1]){
    line([sign*15,0],[sign*99,5],'#1c1021',1,15)
    for(let i=0;i<6;i++){
      const t=(i+.5)/6, x=sign*(15+84*t), y=5*t+60*t*(1-t)
      box(x,y,1,5,'#1c1120')
      box(x-1,y+4,3,4,'#ffb360')
      box(x,y+4,1,3,'#fff6b8')
      glow(x,y+6,8,'#ff963da1')
    }
  }
}

export function readingRoom(s:Layer, lit:boolean) {
  const {ctx,box,line,ellipse,glow,gradient,canvas}=s
  const rand=sequence(19)
  const ink='#191329'
  stacks(s)
  ctx.save()
  ctx.translate(Math.round(canvas.width*.733),0)
  windowSeat(s)
  box(-canvas.width,99,canvas.width*2,33,gradient([[0,'#51243a'],[.75,'#a65249'],[.87,'#673142'],[1,ink]]))
  for(let i=0;i<canvas.width*.65;i++) box(rand()*canvas.width-canvas.width*.75,100+rand()*15,rand()*21,1,i%2?'#ffa06655':'#2d162955')
  box(-canvas.width,116,canvas.width*2,16,'#2b162b')
  box(-canvas.width,116,canvas.width*2,2,'#bc6652')
  box(-canvas.width,120,canvas.width*2,1,'#67313c')
  for(const start of [-86,59]) {
    for(let i=0;i<4;i++) {
      const x=start+Math.floor(rand()*5),y=99-i*6
      box(x,y,25,6,ink)
      box(x+1,y,23,5,['#81405b','#267376','#8a464b','#98574c'][i])
      box(x+3,y+1,20,3,'#dc9976')
      box(x+4,y+2,16,1,'#bb735c')
    }
  }
  // Brass reading lamp.
  const brass='#d69052'
  ellipse(-42,104,12,2,ink)
  box(-48,101,13,3,brass)
  box(-45,71,6,31,ink)
  box(-44,72,3,29,brass)
  box(-44,72,1,26,'#ffdb86')
  box(-45,58,6,6,ink)
  box(-44,59,4,5,brass)
  for(let i=0;i<15;i++) {
    const r=9+Math.floor(i*.5)
    box(-42-r,62+i,2*r+1,1,ink)
    if(i>0) {
      box(-41-r,62+i,2*r-1,1,i<12?'#166465':brass)
      box(-39-r,62+i,r+1,1,i<12?'#39ac8d':'#ffda81')
      box(-37-r,62+i,2,1,'#9de0a7')
    }
  }
  box(-55,77,27,2,lit?'#fff5b1':ink)
  line([-32,79],[-32,89],brass)
  box(-33,89,3,3,'#ffd37c')
  if (lit) {
    for(let i=0;i<30;i++) box(-55-i*.51,79+i,27+i,1,'#ffab441f')
    glow(-42,84,49,'#ffa93791')
    glow(-42,79,26,'#ffe67d95')
    glow(-39,104,36,'#ffa74191')
  }
  // Coffee, bookmark and handwritten pages.
  ellipse(-20,106,8,2,ink)
  box(-25,96,11,10,'#bf6049')
  box(-24,97,8,7,'#ffb67c')
  box(-25,95,11,2,'#ffd695')
  box(-23,95,7,1,'#462436')
  box(-15,98,4,6,'#faab77')
  box(-14,99,2,3,'#64303a')
  box(-15,110,43,3,ink)
  box(-14,110,41,2,'#d95d52')
  for(let i=0;i<38;i++) {
    const x=i-12, y=103-Math.ceil(Math.sin(i/19*Math.PI)**2*3)
    box(x,y,1,110-y,'#d79067')
    box(x,y,1,108-y,'#ffdd9d')
    if(i%19>2&&i%19<17) box(x,y+2,1,1,'#c98e68')
  }
  box(6,103,1,8,'#9c524c')
  box(12,107,3,8,'#cd385d')
  ctx.restore()
}
