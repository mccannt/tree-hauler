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
// Front quarter view. The open drive-through sits below the wheelhouse.
function drawFerry(){
 const box=(x,y,w,h)=>path(x,y,[x+w,y],[x+w,y+h],[x,y+h])
 const rail=(x,y,w,h,n)=>union(box(x,y,w,1.25),box(x,y+h-1.8,w,1.8),
   ...Array.from({length:n+1},(_,i)=>box(x+i*(w-1.3)/n,y,1.3,h)))
 const mast=union(box(54,1,2,14),disk(55,1.5,1.5),box(49,5,12,1.6),
   box(43,9,1.5,7),disk(43.75,9,1.55),box(66,10.5,1.5,5),box(47,11,16,1.5))
 const roof=path(35,18,[38,14],[72,14],[75,18])
 const cabin=path(38,18,[72,18],[67,29],[43,29])
 const windows=union(path(41,19.5,[47,19.5],[49,27],[44.5,27]),
   path(49,19.5,[61,19.5],[59.3,27],[50.7,27]),
   path(63,19.5,[69,19.5],[65.5,27],[61,27]))
 const bridge=union(rail(19,28,72,8,10),box(19,35,72,2),
   path(19,36,[24,36],[21,48],[16,48]),path(84,36,[91,36],[95,46],[86,46]))
 const decks=union(rail(8,40,21,7,4),rail(81,39,22,7,4))
 const pole=box(10,26,1.6,15)
 const flag=path(9,27,[5,26,4,29,0,28],[0,34],[4,35,5,32,9,33])
 const hull=path(5,48,[31,48],[32,51],[75,51],[81,47],[104,47],[104,58],[108,58],
   [107,62,103,65,98,66],[12,68],[3,64])
 const gate=path(2,63,[6,55,13,48,18,47],[61,47],[71,51,78,56,82,63],[82,65],[2,65])
 const ramp=path(7,63,[10,57,16,52,20,50],[60,50],[68,54,73,58,76,63])
 const ribs=union(...[0,1].flatMap(i=>[
   path(13+i*3.5,61,[17+i*3,54],[18.6+i*3,54],[14.6+i*3.5,61]),
   path(68-i*3.5,61,[65-i*3,54],[63.4-i*3,54],[66.4-i*3.5,61])]))
 const waves=path(1,66,[10,69,13,63,22,66],[33,70,35,63,46,66],
   [57,70,60,63,71,66],[82,70,88,62,103,65],[94,65,88,71,76,69],
   [61,66,60,72,46,69],[35,66,34,72,21,69],[12,67,8,72,1,66])
 const buoy=diff(disk(91,54,5.8),disk(91,54,3))
 const bands=own(buoy.intersect(union(box(89.6,47,2.8,14),box(84,52.6,14,2.8))))
 const ring=union(...Array.from({length:14},(_,i)=>{
   const a=i*Math.PI/7
   return disk(55+6.5*Math.cos(a),35+6.5*Math.sin(a),2.85,2.6)
 }))
 const bow=union(path(55,29,[46,21,46,33,55,29],[64,33,64,21,55,29]),
    disk(55,29,1.8),path(54,29,[56,29],[59,34],[56.5,33.5],[55,31],[53.5,33.5],[51,34]))
 const berries=union(...[[49,33],[48.8,37],[52,40.8],[58,40.8],[61.2,37],[61,33]].map(([x,y])=>disk(x,y,1.05)))
 const accents=union(bow,berries)
 const green=diff(ring,union(off(accents,.55),box(51,25,8,3)))
 const surround=union(disk(55,35,10.2),off(bow,.85))
 const white=diff(union(mast,roof,diff(cabin,windows),bridge,decks,pole,bands,waves),surround)
 const red=diff(union(flag,diff(hull,union(off(gate,1),disk(91,54,6.8),box(99,48,2.5,11))),
   diff(gate,off(ramp,.8)),buoy,accents,disk(66.75,8.3,1.65)),union(off(white,.6),box(0,64,82,6)))
 const base=off(union(box(19,28,72,9),box(8,40,21,7),box(81,39,22,7),mast,roof,cabin,bridge,decks,pole,flag,hull,gate,waves,surround,disk(66.75,8.3,1.65)),1.85)
 return [base,red,green,white,diff(ramp,ribs)].map(c=>own(c.simplify(.015)).toPolygons())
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
export function design(s,f,signFont,cut=false){
 clear()
 const ferry=s.vehicle==='Cable ferry',bus=s.vehicle==='School bus'
 const art=ferry?(ferryArt??=drawFerry()):bus?(busArt??=drawBus()):(truckArt??=drawTruck(signFont))
 let k=s.height/70,hole
 let [base,truck,tree,detail,ramp]=art.map(p=>scale(cross(p),k))
 if(s.loop!='None'){
 let ribbon=s.loop=='Ribbon',r=ribbon?5.5:3.5,x=55*k,y=-(r-1.6+s.push)
 let tab=disk(x,y,r);hole=disk(x,y,ribbon?2.5:1.5)
 // Carry the loop into the sloping crown even at maximum pull-out.
 if(bus||ferry){
  const w=r-.5
  tab=union(tab,path(x-w,y,[x+w,y],[x+w,9*k],[x-w,9*k]))
 }
 base=diff(union(base,tab),hole)
 truck=diff(truck,hole);tree=diff(tree,hole);detail=diff(detail,hole)
 }
 let word=s.mode=='None'?'':s.mode=='Name'?s.name.trim():s.mono.trim().toUpperCase().slice(0,s.style=='Single'?1:3)
 let plate,text,warn=''
 if(word){
 let m=letters(f,word),factor=s.size/63
 if(s.mode=='Monogram'){
 let x=0,items=[...word].map((ch,i)=>{
 let a=letters(f,ch),q=(s.style=='Classic'&&i!==1&&word.length==3?6.7:10)*k*factor/a.h
 let c=move(scale(a.c,q),x+a.w*q/2,0);x+=a.w*q+s.spacing;return c})
 m=center(union(...items));text=m.c
 }else text=scale(m.c,Math.min(38/m.w,10/m.h)*k*factor)
 if(ferry){
 const line=center(off(text,s.bold))
 text=move(scale(line.c,Math.min(1,38*k/line.w,10.8*k/line.h)),41*k,-56.5*k)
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
 if(islands.length>1)warn=(bus||ferry)?'Loose pieces in red. Tuck in the hanger.':'Loose pieces in red. Move the name closer, widen the plate or tuck in the hanger.'
 const {min:[x,y],max:[a,b]}=full.bounds(),width=a-x,height=b-y,parts=[]
 let half=cut?path(x-2,-b-2,[(x+a)/2,-b-2],[(x+a)/2,-y+2],[x-2,-y+2]):null
 function add(key,title,c,z,h){
 if(!c)return
 if(cut)c=own(c.intersect(half))
 if(c.isEmpty())return
 let slot=+s[key]
 parts.push({key,title,slot,color:s['c'+slot],z,h,paths:move(c,-(a+x)/2,0).toPolygons()})
 }
 add('base',ferry?'Outline and hull':'Base and tires',base,0,3)
 add('plate','Name plate',plate,0,4)
 add('truck',s.vehicle,truck,3,1)
 add('ramp','Loading ramp',ramp,3,1)
 add('tree',ferry?'Wreath':'Tree',tree,3,1)
 add('detail',ferry?'Wheelhouse and rails':'Trim and lettering',detail,3,1)
 add('text','Name',text,4,s.top)
 const bed=bedSize(s),bedError=!bed?'Enter bed dimensions from 1 to 5000 mm.':width>bed.width||height>bed.depth?'Ornament exceeds the bed. Reduce its size or select a larger bed.':''
 return {vehicle:s.vehicle,cut,bed,bedError,parts,width,height,cy:(b+y)/2,z:text?4+s.top:4,warn,loose:islands.slice(1).flatMap(c=>move(c,-(a+x)/2,0).toPolygons()),palette:Array.from({length:Math.max(...parts.map(p=>p.slot))},(_,i)=>s['c'+(i+1)].toUpperCase())}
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
 files[model.vehicle.replace(' ','-')+'-slot-'+slot+'-'+model.palette[slot-1].slice(1)+'.stl']=output({...model,parts},true)
 }
 return zipSync(files)
}
