import {plate} from './plate'

const shade=(hex,k)=>'rgb('+hex.slice(1).match(/../g).map(x=>Math.round(k>1?255-(255-parseInt(x,16))*(2-k):parseInt(x,16)*k)).join(',')+')'
export function paint(canvas,model,x,y,zoom,showBed,closeUp,framing){
let w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,Math.max(1.5,devicePixelRatio))
canvas.width=w*d;canvas.height=h*d
let ctx=canvas.getContext('2d'),small=matchMedia('(max-width:800px)').matches
let k
let a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),e=Math.sin(y),cx=w*d/2,cy=(h/2-(small?0:14))*d
// The plate and the backing share a single orthographic transform at z = 0.
const front=a>0
// Yaw around the plate normal, then tilt around the horizontal screen axis.
const plane=new DOMMatrix([c,a*e,-e,a*c,0,0])
// Fit against the last requested view. The live angles only project the scene.
const fitCos=Math.abs(Math.cos(framing.yaw)), fitSin=Math.abs(Math.sin(framing.yaw))
const span=(W,H)=>[fitCos*W+fitSin*H,
  Math.abs(Math.cos(framing.tilt))*(fitSin*W+fitCos*H)]
if(!closeUp&&model.bed){
  const W=Math.max(model.bed.width,model.width),H=Math.max(model.bed.depth,model.height)
  const [across,down]=span(W,H)
  const angled=framing.tilt!==0
  const availableHeight=Math.max(60,h-(small?105:176))
  const frameHeight=angled&&!small?Math.min(availableHeight,h*.70):availableHeight
  k=Math.min((w*(small?.87:angled?.74:.88))/across,
    frameHeight/Math.max(down,.48*Math.min(W,H)))*d*zoom
  cy=(h/2-(small?-2:13))*d
}else{
  const [across,down]=span(model.width,model.height)
  k=Math.min(w*.82/across,Math.max(55,h-(small?108:224))/Math.max(down,.65*model.height),9)*zoom*d
}
function origin(z){return [cx,cy-b*k*(z-model.z/2)]}
if(showBed&&model.bed)plate(ctx,model,plane,origin,k,d,b)
canvas.hits=[];let layers=model.parts.concat(model.loose.length && !model.cut?[{paths:model.loose,z:model.z,h:.02,color:"#ff2424"}]:[]).map(p=>{
let path=new Path2D()
for(let pts of p.paths){pts.forEach(([u,v],i)=>{v-=model.cy;path[i?'lineTo':'moveTo']((u*plane.a-v*plane.c)*k,(-plane.d*v+plane.b*u)*k)});path.closePath()}
return {...p,path}})
if(!front)layers.reverse()
for(let {path,color,z,h:depth,title,key} of layers){
let bottom=front?z:z+depth,top=front?z+depth:z
function move(z){ctx.setTransform(1,0,0,1,...origin(z))}
move(bottom)
ctx.save()
let first=path===layers[0].path
ctx.shadowColor=first?'#201b4240':'#461a2090'
ctx.shadowBlur=(first?1.1:.34)*k
ctx.shadowOffsetY=(first?.65:.45)*k
ctx.shadowOffsetX=(first?.35:.18)*k
ctx.fillStyle=shade(color,.76);ctx.fill(path);ctx.restore()
let n=Math.ceil(k*depth*1.8)
for(let i=0;i<=n;i++){
move(bottom+(top-bottom)*i/n)
ctx.fillStyle=shade(color,.70+.14*i/n+(i%3==0?.025:0));ctx.fill(path)
}
canvas.hits.push({key,path,x:origin(top)[0],y:origin(top)[1],d});ctx.save();ctx.clip(path)
let g=ctx.createLinearGradient(-30*k,-42*k,24*k,40*k)
g.addColorStop(0,shade(color,1.17));g.addColorStop(.45,color);g.addColorStop(1,shade(color,.963));ctx.fillStyle=g;ctx.fill(path)
ctx.lineJoin='round';ctx.lineWidth=k*.22;ctx.strokeStyle='#ffffff85';ctx.stroke(path)
ctx.translate(.08*k,.16*k);ctx.strokeStyle='#ffffff38';ctx.lineWidth=k*.21;ctx.stroke(path)
ctx.beginPath()
for(let q=-120*k;q<120*k;q+=Math.max(1.6,.24*k)){ctx.moveTo(q,-60*k);ctx.lineTo(q+60*k,60*k)}
ctx.lineWidth=.65;ctx.strokeStyle='#3919320c';ctx.stroke()
ctx.restore()
}}
