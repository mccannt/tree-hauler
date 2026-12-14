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
let art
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
 if(!art)art=drawTruck(signFont)
 let k=s.height/70,hole
 let [base,truck,tree,detail]=art.map(p=>scale(cross(p),k))
 if(s.loop!='None'){
 let ribbon=s.loop=='Ribbon',r=ribbon?5.5:3.5,x=55*k,y=-(r-1.6+s.push)
 let tab=disk(x,y,r);hole=disk(x,y,ribbon?2.5:1.5)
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
 let full=plate?union(base,plate):base
 let islands=full.decompose().map(own).sort((a,b)=>b.area()-a.area())
 if(islands.length>1)warn='Loose pieces in red. Move the name closer, widen the plate or tuck in the hanger.'
 const {min:[x,y],max:[a,b]}=full.bounds(),width=a-x,height=b-y,parts=[]
 let half=cut?path(x-2,-b-2,[(x+a)/2,-b-2],[(x+a)/2,-y+2],[x-2,-y+2]):null
 function add(key,title,c,z,h){
 if(!c)return
 if(cut)c=own(c.intersect(half))
 if(c.isEmpty())return
 let slot=+s[key]
 parts.push({key,title,slot,color:s['c'+slot],z,h,paths:move(c,-(a+x)/2,0).toPolygons()})
 }
 add('base','Base and tires',base,0,3)
 add('plate','Name plate',plate,0,4)
 add('truck','Truck',truck,3,1)
 add('tree','Tree',tree,3,1)
 add('detail','Trim and lettering',detail,3,1)
 add('text','Name',text,4,s.top)
 const bed=bedSize(s),bedError=!bed?'Enter bed dimensions from 1 to 5000 mm.':width>bed.width||height>bed.depth?'Ornament exceeds the bed. Reduce its size or select a larger bed.':''
 return {cut,bed,bedError,parts,width,height,cy:(b+y)/2,z:text?4+s.top:4,warn,loose:islands.slice(1).flatMap(c=>move(c,-(a+x)/2,0).toPolygons()),palette:Array.from({length:Math.max(...parts.map(p=>p.slot))},(_,i)=>s['c'+(i+1)].toUpperCase())}
}
function meshed(m){
if(m.status()!='NoError'||m.isEmpty())throw Error('Could not build this shape. Try a different font.')
let {vertProperties:v,triVerts:t}=m.getMesh()
return {v,t}}
export function output(model,stl){
if(model.bedError)throw Error(model.bedError)
const {width:W,depth:D}=model.bed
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
const palette=model.palette
const project={
  name:'project_settings',from:'project',version:'02.00.00.00',
  filament_is_support:palette.map(()=>'0'),filament_soluble:palette.map(()=>'0'),
  printable_area:['0x0',W+'x0',W+'x'+D,'0x'+D],printable_height:'180',layer_height:'0.2',
  printer_settings_id:'',printer_model:'',printer_variant:'',print_settings_id:'',nozzle_diameter:['0.4'],filament_ids:palette.map(()=>'GFL99'),filament_map:palette.map(()=>'1'),
  filament_colour:palette,filament_type:palette.map(()=>'PLA'),
  filament_settings_id:palette.map(()=>'Generic PLA'),
  filament_diameter:palette.map(()=>'1.75')
}
let components='',objects='',materials='',config=''
solids.forEach((m,i)=>{
let {v,t}=meshed(m),id=i+1,p=model.parts[i]
materials+='<base name="'+p.title+'" displaycolor="'+p.color+'FF"/>'
objects+='<object id="'+id+'" type="model" name="'+p.title+'" pid="9" pindex="'+i+'"><mesh><vertices>'
for(let j=0;j<v.length;j+=3)objects+='<vertex x="'+v[j]+'" y="'+v[j+1]+'" z="'+v[j+2]+'"/>'
objects+='</vertices><triangles>'
for(let j=0;j<t.length;j+=3)objects+='<triangle v1="'+t[j]+'" v2="'+t[j+1]+'" v3="'+t[j+2]+'"/>'
objects+='</triangles></mesh></object>'
components+='<component objectid="'+id+'"/>'
config+='<part id="'+id+'" subtype="normal_part"><metadata key="name" value="'+p.title+'"/><metadata key="extruder" value="'+(p.slot)+'"/></part>'})
let xml=s=>strToU8('<?xml version="1.0" encoding="UTF-8"?>'+s)
let preview=thumbnail(model)
return zipSync({
'Metadata/plate_1.png':preview,
'Metadata/plate_no_light_1.png':preview,
'Metadata/top_1.png':preview,
'Metadata/pick_1.png':preview,
'[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="png" ContentType="image/png"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/xml"/></Types>'),
'_rels/.rels':xml('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
'3D/3dmodel.model':xml('<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021"><metadata name="Application">BambuStudio-02.00.00.00</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="Designer">Tree Hauler</metadata><resources><basematerials id="9">'+materials+'</basematerials>'+objects+'<object id="10" type="model" name="Truck ornament"><components>'+components+'</components></object></resources><build><item objectid="10" transform="1 0 0 0 1 0 0 0 1 '+(W/2)+' '+(D/2-model.cy)+' 0"/></build></model>'),
'Metadata/project_settings.config':strToU8(JSON.stringify(project,null,2)),
'Metadata/model_settings.config':xml('<config><object id="10"><metadata key="name" value="Truck ornament"/><metadata key="extruder" value="1"/>'+config+'</object><plate><metadata key="plater_id" value="1"/><metadata key="locked" value="false"/><metadata key="thumbnail_file" value="Metadata/plate_1.png"/><metadata key="thumbnail_no_light_file" value="Metadata/plate_no_light_1.png"/><metadata key="top_file" value="Metadata/top_1.png"/><metadata key="pick_file" value="Metadata/pick_1.png"/><model_instance><metadata key="object_id" value="10"/><metadata key="instance_id" value="0"/><metadata key="identify_id" value="1"/></model_instance></plate></config>')})
}finally{clear()}}
export function bySlot(model){
 const files={}
 for(let slot of new Set(model.parts.map(p=>p.slot))){
 let parts=model.parts.filter(p=>p.slot==slot)
 files['Truck-slot-'+slot+'-'+model.palette[slot-1].slice(1)+'.stl']=output({...model,parts},true)
 }
 return zipSync(files)
}
