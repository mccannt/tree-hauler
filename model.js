import {thumbnail} from './thumbnail'
import {bedSize} from './settings'
import init from 'manifold-3d'
import ot from 'opentype.js'
import {zipSync,strToU8} from 'fflate'
import wasmBinary from './node_modules/manifold-3d/manifold.wasm'
let C,M,garbage=[]
export async function start(){let m=await init({wasmBinary});m.setup();C=m.CrossSection;M=m.Manifold}
const own=x=>(garbage.push(x),x)
function clear(){garbage.forEach(o=>o.delete());garbage=[]}
export const font=b=>ot.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
const area=p=>p.reduce((s,[x,y],i)=>{let [a,b]=p[(i+1)%p.length];return s+x*b-y*a},0)
const solid=p=>area(p)<0?p.reverse():p
const oval=(x,y,w,h=w,r=0)=>Array.from({length:108},(_,i)=>{let a=i*Math.PI/54,u=w*Math.cos(a),v=h*Math.sin(a);return [x+u*Math.cos(r)-v*Math.sin(r),y+v*Math.cos(r)+u*Math.sin(r)]})
function curves(cmd){
let paths=[],p=[],a,b
for(let {type,x,y,x1,y1,x2,y2} of cmd){
if(type=='M'){paths.push(p=[[x,y]])}
if(type=='L')p.push([x,y])
if(type=='Q'||type=='C'){
let n=Math.min(40,Math.max(type=="C"?18:5,Math.ceil(Math.hypot(a-x,b-y)/.55)))
for(let i=1;i<=n;i++){let t=i/n,s=1-t
p.push(type=='Q'?[s*s*a+2*s*t*x1+t*t*x,s*s*b+2*s*t*y1+t*t*y]:[s**3*a+3*s*s*t*x1+3*s*t*t*x2+t**3*x,s**3*b+3*s*s*t*y1+3*s*t*t*y2+t**3*y])}}
a=x;b=y
}return paths}
const cross=p=>own(new C(p)),off=(c,d)=>own(c.offset(d,'Round',2,48))
const union=(...cc)=>own(C.union(cc)),diff=(a,b)=>own(a.subtract(b)),move=(a,x,y)=>own(a.translate(x,y)),scale=(a,k)=>own(a.scale(k))
function letters(f,word){
 if([...word].some(ch=>!f.charToGlyphIndex(ch)))throw Error('This font lacks a character. Try another font.')
 let p=curves(f.getPath(word,0,0,30,{features:{liga:true,rlig:true}}).commands).filter(a=>a.length>2).map(a=>a.map(([x,y])=>[x,-y]))
 if(!p.length)throw Error('Enter printable letters.')
 if(area(p.reduce((a,b)=>Math.abs(area(a))>Math.abs(area(b))?a:b))<0)p.forEach(a=>a.reverse())
 return center(cross(p))
}
function center(c){
 const {min:[x,y],max:[a,b]}=c.bounds()
 return {c:move(c,-(x+a)/2,-(y+b)/2),w:a-x,h:b-y}
}
// Truck profile in millimeters, measured down from the tree tip.
const path=(x,y,...seg)=>cross([solid(curves([{type:'M',x,y},...seg.map(p=>p.length==2?{type:'L',x:p[0],y:p[1]}:{type:'C',x1:p[0],y1:p[1],x2:p[2],y2:p[3],x:p[4],y:p[5]})])[0].map(([x,y])=>[x,-y]))])
const disk=(x,y,r,h=r,angle=0)=>cross([oval(x,-y,r,h,angle)])
// Side profile in mm. Each inlay occupies the same 3–4 mm layer.
function drawBus(){
 const round=(x,y,w,h,r)=>off(path(x+r,y+r,[x+w-r,y+r],[x+w-r,y+h-r],[x+r,y+h-r]),r)
 const body=path(3,55,[3,45],[3,40,6,39,16,38],[21,27],[22,24,25,24,29,24],[99,24],[106,24,108,27,108,34],[108,56],[106,58],[5,58])
 const tires=union(disk(20,59,11),disk(90,59,11))
 const hubs=union(disk(20,59,6),disk(90,59,6))
 const caps=union(disk(20,59,3.1),disk(90,59,3.1))
 const arches=own(diff(off(tires,3.3),off(tires,1)).intersect(body))
 const glass=union(path(20,38,[24,29],[25,28,26,28,27,28],[32,28],[32,39],[21,39],[20,39,20,39,20,38]),
   ...Array.from({length:6},(_,i)=>round(36+i*11.6,28,9.3,11,1.4)))
 const bumpers=union(round(1,53,7,4,1.3),round(102,53,8,4,1.3))
 const lights=union(disk(7,46,2.25),round(103,41,3,6,1))
 const stripes=union(round(17,41.5,83,1.7,.65),round(31,55.5,48,1.7,.65))
 const paint=diff(body,union(off(glass,1.25),off(tires,4.3),off(bumpers,1),off(lights,.9),stripes))
 const fir=path(15,16,[22,14,31,11,38,6],[42,3,44,6,40,10],
   [47,8,53,5,58,2],[63,-1,65,2,61,7],[70,6,77,3,83,1],[90,-1,87,5,84,9],
   [88,13,88,18,84,22],[24,22],[18,22,11,19,15,16])
 const baubles=union(disk(30,16.8,1.85),disk(50,13,2),disk(68,17.5,2),disk(79,8.7,1.9))
 const branches=union(path(39,22,[43,20,46,17,46,14],[47,17,45,20,43,22]),
   path(58,22,[61,18,62,14,61,11],[64,14,64,18,62,22]))
 const green=diff(fir,union(off(baubles,.85),branches))
 const trim=union(caps,glass,arches,bumpers,lights,baubles)
 const yellow=union(paint,diff(hubs,off(caps,.95)))
 const base=union(tires,off(union(body,bumpers,fir),2),round(80,12,18,7,1.8))
 return [base,yellow,green,trim].map(c=>own(c.simplify(.015)).toPolygons())
}
// Broadside profile. X runs from the left ramp tip to the right, Y down from the mast.
function drawFerry(){
 const box=(x,y,w,h)=>path(x,y,[x+w,y],[x+w,y+h],[x,y+h])
 const mirror=c=>move(own(c.mirror([1,0])),172,0)
 const pair=c=>union(c,mirror(c))
 const rail=(x,y,w,h,n)=>union(box(x,y,w,1.5),box(x,y+h-1.5,w,1.5),
   ...Array.from({length:n+1},(_,i)=>box(x+(w-1.3)*i/n,y,1.3,h)))
 const mast=union(box(89,1,2,15),disk(90,1.4,1.4),box(86,3,8,1.5),box(85,8,10,1.5),
   box(93,5,1.6,11),box(82,15,16,1.5),box(84,15,1.5,6),box(95,15,1.5,6))
 const cabin=path(77,20,[79,18],[101,18],[103,20],[99,30],[81,30])
 const windows=union(path(80,22,[85,22],[86,28],[82.5,28]),
   box(87.5,22,5,6),path(95,22,[100,22],[97.5,28],[94,28]))
 const bridge=union(rail(64,30,52,7,8),box(63,34.5,54,3),
   path(63,35,[69,35],[59,56],[54,56]),path(69,36,[74,36],[82,53],[77,53]),
   path(110,36,[116,36],[125,54],[120,54]),box(116,29,1.6,9))
 const decks=union(rail(27,51,46,10,5),rail(45,46,27,7,4),rail(135,51,13,10,2),
   rail(82,46,41,7,6),rail(121,46,13,7,2))
 const fenders=union(off(box(47,57,5,1.5),1.3),off(box(142,58,3,1.2),1.3))
 const ramp=path(0,44,[17,44],[27,56],[30,66],[16,66])
 const ramps=pair(ramp)
 const hull=path(22,54,[72,54],[72,52],[135,52],[135,54],[150,54],[145,66],
   [136,66],[134,68],[30,68],[28,66])
 const panel=box(73,52,62,15)
 const wreath=union(...Array.from({length:16},(_,i)=>{
  const a=i*Math.PI/8
  return disk(90+4.8*Math.cos(a),34+4.8*Math.sin(a),1.92)
 }))
 const bow=union(path(90,39,[84,34,83,42,89,40],[86,44],[88.8,43],[90,40],
   [91.2,43],[94,44],[91,40],[97,42,96,34,90,39]),disk(90,39,1.25))
 const berries=union(disk(90,29.4,.95),disk(85.5,33,.95),disk(94.5,33,.95))
 const accents=union(bow,berries)
 const green=diff(wreath,off(accents,.45))
 const white=diff(union(mast,diff(cabin,windows),bridge,decks,fenders),
   union(off(panel,.45),disk(90,34,7.35),off(bow,.65),off(ramps,.6)))
 const red=union(accents,diff(hull,union(off(white,.6),off(ramps,.75),
   box(45,54,12,3),box(141,54,10,5))))
 // Raised strakes and stiffeners use the same filament as the surfaces beneath them.
 const ribs=pair(union(box(3,44.6,13.5,1.4),box(12,57,13,1.5),
   ...[4,9,14].map(x=>path(x,45,[x+1.7,45],[x+9.7,56],[x+8,56]))))
 const trim=union(box(32,65,39,1.3),box(73,52.6,61,1.25),box(73,65.7,61,1.25),
   box(73,53,1.3,13),box(132.7,53,1.3,13),box(36,62,1.8,3.5),box(60,62,1.8,3.5))
 const base=off(union(mast,cabin,bridge,decks,hull,ramps,disk(90,34,7),bow,
   box(82,15,16,5),box(86,40,8,7),box(64,30,52,7),box(27,51,120,9),box(45,46,27,7),box(82,46,52,7)),2)
 return [base,red,green,white,ramps,ribs,trim].map(c=>own(c.simplify(.012)).toPolygons())
}
let truckArt,busArt,ferryArt
function drawTruck(font){
 const cab=path(7,49,[8,36,14,30,24,31],[29,20,30,17,39,17],[46,17],[50,17,52,19,52,24],[52,52],[7,52])
 const window=path(30,31,[33,24,34,21,38,21],[45,21],[47,21,47.5,22,47.5,23.5],[47.5,31],[47.5,32.5,47,33,45,33],[31,33],[29,33,29.5,32,30,31])
 const seam=path(25,48,[25,32,28,20,36,20],[37,20],[30,22,26,32,26,48])
 const bed=path(53,36,[83,36],[85,51],[53,51])
 const lamp=disk(10,40.3,2.2,4.4,-.65)
 const bumper=path(2,53,[2,49,4,47,8,47],[15,35,29,36,34,52],[52,52],[57,36,72,35,80,47],[86,47],[89,47,90,56,86,56],[80,56],[76,56,78,45,67,45],[59,45,57,51,57,54],[57,57,55,57,53,57],[34,57],[30,57,30,56,30,54],[29,42,13,42,11,54],[10,58,2,57,2,53])
 const rail=off(path(53,35,[82,35],[82,36],[53,36]),2.1)
 const tree=path(40,24,[45,12,30,8,37,6],[45,8,52,4,55,2],[59,0,58,7,50,9],[61,10,69,1,70,6],[71,9,67,13,63,14],[74,15,83,6,82,12],[82,17,78,19,75,20],[81,21,90,18,88,24],[86,28,80,29,76,28],[82,33],[82,36],[46,36])
 const needles=union(path(58,33,[61,29,61,25,60,23],[60,28,57,31,54,33]),path(46,19,[48,15,48,13,46,11],[47,15,45,17,44,19]))
 const balls=union(disk(58,15,2.4),disk(69,23,2.4),disk(64,29.5,2.4))
 const tires=union(disk(20,58,12),disk(67,58,12))
 const hubs=union(disk(20,58,5.3),disk(67,58,5.3))
 const sign=(word,x,y,w)=>{let a=letters(font,word);return move(own(off(own(a.c.scale([w/a.w,6/a.h])),.07).rotate(6)),x,-y)}
 const script=union(sign('Farm',39.3,37.3,16.7),sign('Fresh',41.1,44.2,18.1),path(35,50,[38,47,47,49,50,46.6],[48,50,40,48.6,35.5,51]))
 const trim=union(bumper,rail,window,balls,diff(lamp,move(lamp,.85,-.4)),script)
 const red=union(hubs,diff(union(cab,bed),union(off(tires,1.6),disk(8,46,2.5),off(union(window,lamp,bumper,rail),.82),seam,script)))
 const green=diff(tree,union(off(union(cab,rail,balls),.85),needles))
 const base=union(tires,off(union(tree,cab,bed,bumper,rail,lamp),2))
 return [base,red,green,trim].map(c=>own(c.scale([.99855,1])).simplify(.018)).map(c=>{let p=c.toPolygons();c.delete();return p})
}
// Reeds Point Pub. Draw one half of the bow, mirror it, then cut the
// colour regions from front to back to leave black keylines between them.
let pubArt
function drawPub(font){
 const box=(x,y,w,h)=>path(x,y,[x+w,y],[x+w,y+h],[x,y+h])
 const pair=c=>union(c,move(own(c.mirror([1,0])),1250,0))
 const loop=path(555,176,[438,61,322,71,286,205],[244,355,396,309,555,266])
 const fold=path(555,237,[453,195,314,202,304,274],[334,220,456,221,555,252])
 const knot=off(box(601,170,48,85),25)
 const tails=pair(path(195,482,[203,403,287,342,340,310],[516,290],
   [420,344,335,414,291,514],[273,447],[253,449,212,468,195,482]))
 const bow=union(knot,pair(diff(loop,fold)),diff(tails,off(pair(loop),15)))
 const ribbon=path(131,995,[265,926,393,922,512,946],[596,963,654,963,738,946],
   [857,922,985,926,1119,995],[1047,1054],[1070,1082,1094,1124,1098,1156],
   [1043,1124,996,1115,958,1108],[777,1235,473,1235,292,1108],
   [254,1115,207,1124,152,1156],[156,1124,180,1082,203,1054])
 const sign=path(144,696,[144,687,147,685,156,684],[413,644,837,644,1094,684],
   [1103,685,1106,687,1106,696],[1106,838],[1106,846,1102,849,1095,850],
   [781,878,469,878,155,850],[148,849,144,846,144,838])
 const border=off(sign,15)
 const frame=disk(625,738,492,481)
 const oval=disk(625,713,390,444)
 const field=own(disk(625,704,339,327).intersect(box(200,350,850,385)))
 const mast=union(box(625,308,16,112),box(610,325,46,11))
 const wheelhouse=diff(union(box(560,402,140,35),path(574,429,[686,429],[678,465],[583,465])),
   union(...Array.from({length:5},(_,i)=>box(568+i*25,412,17,17)),
     path(586,438,[674,438],[669,456],[592,456])))
 const hull=path(337,600,[351,582],[354,545],[463,545],[477,483],[536,483],[544,542],
   [568,542],[575,567],[708,567],[720,524],[738,524],[740,484],[814,484],
   [814,508],[835,508],[838,545],[886,545],[903,595],[922,609,904,638,881,620],
   [865,607,857,605,850,605],[850,633],[706,624,661,582,536,616],[359,641],[338,621,330,612,337,600])
 const ship=union(hull,wheelhouse,mast,box(803,414,11,99),box(493,458,286,12),
   box(493,462,15,35),box(764,462,15,35),box(490,483,296,12),
   box(580,463,102,25),box(410,512,71,10),...Array.from({length:4},(_,i)=>box(410+19*i,519,9,30)))
 const mask=union(off(border,14),off(ribbon,15),off(bow,14),off(pair(loop),14))
 const red=union(bow,ribbon,diff(frame,union(mask,off(oval,16))))
 const blue=union(sign,diff(oval,union(mask,off(field,11),mast)))
 const white=union(diff(border,sign),diff(field,union(off(border,14),ship)),
   box(486,508,12,31),box(514,508,13,31))
 const base=off(union(frame,border,ribbon,knot,pair(loop),tails,box(477,202,296,192)),16)
 const label=letters(font,'Reeds Point Pub')
 const title=move(scale(label.c,Math.min(901/label.w,130/label.h)),625,-760)
 return [base,red,blue,white,title].map(c=>own(move(scale(c,70/1136),-625*70/1136,84*70/1136).simplify(.009)).toPolygons())
}
export function design(s,f,signFont,cut=false){
 clear()
 const pub=s.vehicle==='Reeds Point Pub',ferry=s.vehicle==='Cable ferry',bus=s.vehicle==='School bus'
 const art=pub?(pubArt??=drawPub(signFont)):ferry?(ferryArt??=drawFerry()):bus?(busArt??=drawBus()):(truckArt??=drawTruck(signFont))
 let k=s.height/70,hole
 let [base,truck,tree,detail,ramp,ribs,trim]=art.map(p=>scale(cross(p),k))
 if(s.loop!='None'){
 let ribbon=s.loop=='Ribbon',r=ribbon?5.5:3.5,x=(pub?0:ferry?90:55)*k,y=(pub?4.5*k:0)-(r-1.6+s.push)
 let tab=disk(x,y,r);hole=disk(x,y,ribbon?2.5:1.5)
 // Carry the loop into the sloping crown even at maximum pull-out.
 if(bus||ferry||pub){
  const w=r-.5
  tab=union(tab,path(x-w,y,[x+w,y],[x+w,9*k],[x-w,9*k]))
 }
 base=diff(union(base,tab),hole)
 truck=diff(truck,hole);tree=diff(tree,hole);detail=diff(detail,hole)
 }
 let word=s.mode=='None'?'':s.mode=='Name'?s.name.trim():s.mono.trim().toUpperCase().slice(0,s.style=='Single'?1:3)
 let plate,text,outline,warn=''
 if(word){
 let m=letters(f,word),factor=s.size/63
 if(s.mode=='Monogram'){
 let x=0,items=[...word].map((ch,i)=>{
 let a=letters(f,ch),q=(s.style=='Classic'&&i!==1&&word.length==3?6.7:10)*k*factor/a.h
 let c=move(scale(a.c,q),x+a.w*q/2,0);x+=a.w*q+s.spacing;return c})
 m=center(union(...items));text=m.c
 }else text=scale(m.c,Math.min((ferry?55:38)/m.w,10/m.h)*k*factor)
 if(pub){
 const line=center(off(scale(text,1.06),s.bold))
 // Keep descenders and the black outline on the curved ribbon at every size.
 const safe=off(truck,-.32*k)
 let fit=Math.min(1,38*k/line.w,11.3*k/line.h)
 for(let i=0;i<24;i++){
  text=move(scale(line.c,fit),0,-60.4*k)
  outline=off(text,.72*k)
  if(diff(outline,safe).isEmpty())break
  fit*=.95
 }
 }else if(ferry){
 const line=center(off(text,s.bold))
 text=move(scale(line.c,Math.min(1,55*k/line.w,10.8*k/line.h)),103.5*k,-59.6*k)
 }else if(bus){
 // The clear panel between the arches and stripes spans x=35.3–74.7, y=43.2–55.5.
 const line=center(off(text,s.bold))
 const fit=Math.min(1,38*k/line.w,11*k/line.h)
 text=move(scale(line.c,fit),55*k,-49.35*k)
 }else{
 text=move(off(text,s.bold),44*k+s.dx,-62.2*k-center(text).h/2-s.dy)
 plate=off(text,s.margin)
 if(hole){plate=diff(plate,hole);text=diff(text,hole)}
 // Recess a short tongue under the running board for centered plates.
 if(s.margin>0 && Math.abs(s.dx)<6*k && s.dy<=0 && s.dy>=-6*k){
 const tab=scale(path(37,56,[51,56],[47,60,50,66,47,66],[41,66],[38,66,41,60,37,56]),k)
 base=union(base,tab)
 }
 truck=diff(truck,plate);tree=diff(tree,plate);detail=diff(detail,plate)
 base=diff(base,plate)
 }
 }else if(bus && s.mode==='None'){
 const label=letters(signFont,'SCHOOL BUS')
 truck=diff(truck,move(scale(label.c,Math.min(37/label.w,7/label.h)*k),55*k,-49.35*k))
 }
 let full=plate?union(base,plate):base
 let islands=full.decompose().map(own).sort((a,b)=>b.area()-a.area())
 if(islands.length>1)warn=(bus||ferry||pub)?'Loose pieces in red. Tuck in the hanger.':'Loose pieces in red. Move the name closer, widen the plate or tuck in the hanger.'
 const {min:[x,y],max:[a,b]}=full.bounds(),width=a-x,height=b-y,parts=[]
 let half=cut?path(x-2,-b-2,[(x+a)/2,-b-2],[(x+a)/2,-y+2],[x-2,-y+2]):null
 function add(key,title,c,z,h){
 if(!c)return
 if(cut)c=own(c.intersect(half))
 if(c.isEmpty())return
 let slot=+s[key]
 parts.push({key,title,slot,color:s['c'+slot],z,h,paths:move(c,-(a+x)/2,0).toPolygons()})
 }
 add('base',pub?'Outline and ferry':ferry?'Outline and backing':'Base and tires',base,0,3)
 add('plate','Name plate',plate,0,4)
 add('truck',pub?'Bow and ribbon':s.vehicle,truck,3,1)
 if(!pub)add('ramp','Loading ramps',ramp,3,1)
 add('tree',pub?'Oval and banner':ferry?'Wreath':'Tree',tree,3,1)
 add('detail',pub?'Background and border':ferry?'Wheelhouse and rails':'Trim and lettering',detail,3,1)
 if(pub)add('detail','Reeds Point Pub',ramp,4,.6)
 add('ramp','Ramp ribs',ribs,4,.6)
 add('truck','Hull trim',trim,4,.6)
 add('base','Name outline',outline,4,.4)
 add('text','Name',text,pub?4.4:4,s.top)
 const bed=bedSize(s),bedError=!bed?'Enter bed dimensions from 1 to 5000 mm.':width>bed.width||height>bed.depth?'Ornament exceeds the bed. Reduce its size or select a larger bed.':''
 return {vehicle:s.vehicle,cut,bed,bedError,parts,width,height,cy:(b+y)/2,z:Math.max(...parts.map(p=>p.z+p.h)),warn,loose:islands.slice(1).flatMap(c=>move(c,-(a+x)/2,0).toPolygons()),palette:Array.from({length:Math.max(...parts.map(p=>p.slot))},(_,i)=>s['c'+(i+1)].toUpperCase())}
}
function meshed(m){
if(m.status()!='NoError'||m.isEmpty())throw Error('Could not build this shape. Try a different font.')
let {vertProperties:v,triVerts:t}=m.getMesh()
return {v,t}}
export function output(model,stl,useSlots=false){
if(model.bedError)throw Error(model.bedError)

clear()
try{
let solids=model.parts.map(p=>own(own(cross(p.paths).extrude(p.h)).translate(0,0,p.z)))
if(stl){
let body=own(M.union(solids)),{v,t}=meshed(body)
let data=new Uint8Array(84+t.length/3*50),view=new DataView(data.buffer)
view.setUint32(80,t.length/3,true)
for(let i=0;i<t.length;i+=3){
let a=3*t[i],b=3*t[i+1],c=3*t[i+2],n=[0,1,2].map(j=>{let k=(j+1)%3,l=(j+2)%3;return (v[b+k]-v[a+k])*(v[c+l]-v[a+l])-(v[b+l]-v[a+l])*(v[c+k]-v[a+k])})
let d=Math.hypot(...n)||1
;[...n.map(x=>x/d),...v.slice(a,a+3),...v.slice(b,b+3),...v.slice(c,c+3)].forEach((x,j)=>view.setFloat32(84+i/3*50+j*4,x,true))}
return data}
// Standard multipart model. Keep filament hints scoped to parts and never
// serialize the preview bed, slicing settings or a printer profile.
let components='',objects='',config=''
// Explicit Materials Extension colors on every face also work when the
// slicer ignores the object's default material or part-level slot hint.
const colors=model.palette.map(color=>'<m:color color="'+color+'"/>').join('')
solids.forEach((m,i)=>{
let {v,t}=meshed(m),id=i+1,p=model.parts[i]
objects+='<object id="'+id+'" type="model" name="'+p.title+'" pid="9" pindex="'+(p.slot-1)+'"><mesh><vertices>'
for(let j=0;j<v.length;j+=3)objects+='<vertex x="'+v[j]+'" y="'+v[j+1]+'" z="'+v[j+2]+'"/>'
objects+='</vertices><triangles>'
const index=p.slot-1
// Native Bambu facet paint takes precedence over color matching. Use it
// only for a user who wants to map directly to existing filament numbers.
const codes=['4','8','0C','1C','2C','3C']
const native=useSlots?' paint_color="'+codes[index]+'"':''
const paint=native+' pid="9" p1="'+index+'" p2="'+index+'" p3="'+index+'"'
for(let j=0;j<t.length;j+=3)objects+='<triangle v1="'+t[j]+'" v2="'+t[j+1]+'" v3="'+t[j+2]+'"'+paint+'/>'
objects+='</triangles></mesh></object>'
components+='<component objectid="'+id+'"/>'
config+='<part id="'+id+'" subtype="normal_part"><metadata key="name" value="'+p.title+'"/><metadata key="extruder" value="'+(p.slot)+'"/></part>'})
let xml=s=>strToU8('<?xml version="1.0" encoding="UTF-8"?>'+s)
let preview=thumbnail(model)
return zipSync({
'Metadata/thumbnail.png':preview,
'[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="png" ContentType="image/png"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/xml"/></Types>'),
'_rels/.rels':xml('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/><Relationship Target="/Metadata/thumbnail.png" Id="rel1" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/thumbnail"/></Relationships>'),
'3D/3dmodel.model':xml('<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:m="http://schemas.microsoft.com/3dmanufacturing/material/2015/02"><metadata name="Application">Tree Hauler</metadata><metadata name="Designer">Tree Hauler</metadata><resources><m:colorgroup id="9">'+colors+'</m:colorgroup>'+objects+'<object id="10" type="model" name="'+model.vehicle+' ornament"><components>'+components+'</components></object></resources><build><item objectid="10" transform="1 0 0 0 1 0 0 0 1 0 '+(-model.cy)+' 0"/></build></model>'),
'Metadata/model_settings.config':xml('<config><object id="10"><metadata key="name" value="'+model.vehicle+' ornament"/><metadata key="extruder" value="1"/>'+config+'</object></config>')})
}finally{clear()}}
export function bySlot(model){
 const files={}
 for(let slot of new Set(model.parts.map(p=>p.slot))){
 let parts=model.parts.filter(p=>p.slot==slot)
 files[model.vehicle.replaceAll(' ','-')+'-slot-'+slot+'-'+model.palette[slot-1].slice(1)+'.stl']=output({...model,parts},true)
 }
 return zipSync(files)
}
