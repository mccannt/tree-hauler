import {profiles,defaults,colorProject} from './project'
import {start,font,design,output,bySlot} from './model'
import {initial,switchVehicle,restoreSettings} from './settings'
import {paint} from './draw'
import catalog from './fonts'
import {Truck,Bus,Ship,Gift,Sun,Moon,createElement,Download,BookOpen,Box,Undo2,Redo2,Mouse,Minus,Plus,Grid2x2,RotateCcw,Type,Upload,FlipVertical2,Slice,Maximize,Sparkles,Palette,Ruler,ChevronDown,CircleDot,X,Snowflake,Heart,Star,Ban,Layers} from 'lucide'
const icons={Download,BookOpen,Box,Undo2,Redo2,Mouse,Minus,Plus,Grid2x2,RotateCcw,Type,Upload,FlipVertical2,Slice,Maximize,Sparkles,Palette,Ruler,ChevronDown,CircleDot,X,Snowflake,Heart,Star,Ban,Layers}
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),dialog=document.querySelector('dialog')
function refreshTheme(){
  const dark=document.documentElement.classList.contains('dark')
  $('theme').replaceChildren(createElement(dark?Sun:Moon))
  $('theme').setAttribute('aria-pressed',String(dark))
  $('theme').title=dark?'Switch to light mode':'Switch to dark mode'
}
$('theme').onclick=()=>{
  const dark=document.documentElement.classList.toggle('dark')
  try{localStorage.setItem('truckTheme',dark?'dark':'light')}catch{}
  refreshTheme()
  draw()
}
refreshTheme()
const fonts=new Map(),back=[],forward=[]
const defaultTilt=.815,defaultYaw=.56
let s={...initial},model,x=defaultTilt,y=defaultYaw,zoom=1,closeUp=false,cut=false
// Only explicit framing actions change the reference angles for 100% zoom.
let framing={tilt:x,yaw:y}
function fitView(){
  framing={tilt:x,yaw:y}
  zoom=1
  draw()
}
function add(name,b){
let parsed=font(b),family='Font'+fonts.size
let face=new FontFace(family,b);document.fonts.add(face);face.load().catch(()=>{})
let opt=new Option(name,name);opt.style.fontFamily=family;$('type').add(opt);fonts.set(name,{parsed,family})}
for(let [name,b] of Object.entries(catalog))add(name,b)
$('samples').onclick=()=>{
 modal('Choose a font','<div id=examples></div>')
 for(let [name,{family}] of fonts){
 let b=document.createElement('button')
 b.className='format'+(name===s.type?' active':'')
 let span=document.createElement('span')
 span.style.font='23px '+family
 span.textContent=(s.mode=='Monogram'?s.mono:s.name)||'Farm Fresh'
 let sub=document.createElement('small');sub.textContent=name
 b.append(span,sub);b.onclick=()=>{dialog.close();edit('type',name)}
 $('examples').append(b)
 }
}
const keys={base:'Base and tires',truck:'Truck',ramp:'Loading ramps',tree:'Tree',detail:'Trim and lettering',text:'Name',plate:'Name plate'}
const groups={vehicle:['vehicles','Truck','School bus','Cable ferry','Reeds Point Pub'],mode:['modes','Name','Monogram','None'],style:['styles','Classic','Block','Single'],loop:['loops','Ornament','Ribbon','None']}
for(let [key,[box,...names]] of Object.entries(groups)){
 for(let name of names){
 let b=document.createElement('button');b.textContent=name;b.value=name
 if(key=='vehicle')b.prepend(createElement(name=='Truck'?Truck:name=='School bus'?Bus:name=='Cable ferry'?Ship:Gift))
 if(key=='loop'&&name!='None')b.innerHTML+='<small>'+(name=='Ribbon'?'11 · 5 mm hole':'7 · 3 mm hole')+'</small>'
 b.onclick=()=>edit(key,name);$(box).append(b)
 }}
for(let i=1;i<=6;i++)$('colors').insertAdjacentHTML('beforeend','<label class=color><span></span>Slot '+i+'<input type=color id=c'+i+'></label>')
for(let [key,title] of Object.entries(keys)){
 $('parts').insertAdjacentHTML('beforeend','<div class="row field">'+title+'<button class="push color" id="pick'+key+'"></button></div>')
 $('pick'+key).onclick=()=>picker(key)
}
function picker(key){
 modal(keys[key],'<p>Choose a filament slot</p><div id=slots class=colors></div>')
 for(let i=1;i<=(s.vehicle==='Reeds Point Pub'?4:6);i++){
 let b=document.createElement('button');b.className='color'+(s[key]==i?' active':'');b.innerHTML='<span style="background:'+s['c'+i]+'"></span>Slot '+i
 b.onclick=()=>{dialog.close();edit(key,i)};$('slots').append(b)}
}
function slider(box,key,label,min,max,step=1,unit='mm'){
$(box).insertAdjacentHTML('beforeend','<div class="row range field"><label for="'+key+'">'+label+'</label><input type=range min="'+min+'" max="'+max+'" step="'+step+'" id="'+key+'"><output id="'+key+'Val"></output></div>')
$(key).dataset.unit=unit}
slider('letter','size','Name size',35,150,1,'%')
$('letter').insertAdjacentHTML('beforeend','<details id=more style="border:0;padding:0"><summary style="font-size:13px;color:var(--main)">Adjust lettering <span data-i=ChevronDown></span></summary><div id=extras></div></details>')
slider('gap','spacing','Letter gap',-4,10,.5)
slider('extras','dx','Left / right',-45,45,.5)
slider('extras','dy','Up / down',-90,20,.5)
slider('extras','margin','Name plate',0,3,.1)
slider('extras','bold','Thicken',0,.6,.05)
slider('sizing','height','Body height',45,110)
slider('sizing','top','Text layer',.4,4,.1)
slider('holes','push','In / out',-3,3,.1)
const fmt=n=>s.unit=='mm'?+n.toFixed(2)+' mm':+(n/25.4).toFixed(3)+' in'
document.querySelectorAll('[data-i]').forEach(el=>{el.prepend(createElement(icons[el.dataset.i]));if(el.title&&!el.hasAttribute("aria-label"))el.setAttribute('aria-label',el.title)})
function draw(){
canvas.parentElement.classList.toggle('studio', $('showBed').checked)
$('bedView').querySelector('span').textContent=closeUp?'Fit bed':'Close-up'
if(model)paint(canvas,model,x,y,zoom,$('showBed').checked,closeUp,framing);$('zoom').textContent=Math.round(zoom*100)+'%'}
function refresh(){
const ferry=s.vehicle==='Cable ferry',pub=s.vehicle==='Reeds Point Pub'
$('colors').classList.toggle('four',pub)
for(const id of ['c5','c6'])$(id).parentElement.hidden=pub
for(const id of ['dx','dy','margin','pickplate'])$(id).parentElement.hidden=s.vehicle!=='Truck'
$('pickramp').parentElement.hidden=!ferry
keys.truck=pub?'Bow and ribbon':s.vehicle
keys.base=pub?'Outline and ferry':ferry?'Outline and backing':'Base and tires'
keys.tree=pub?'Oval and banner':ferry?'Wreath':'Tree'
keys.detail=pub?'Background and pub lettering':ferry?'Wheelhouse and rails':'Trim and lettering'
for(const key in keys)$('pick'+key).parentElement.firstChild.textContent=keys[key]
for(let [key,val] of Object.entries(s)){
let el=$(key);if(!el)continue
if(el.type=='number'&&document.activeElement===el&&el.value===String(val))continue
if(el.type=='checkbox')el.checked=val
else if(el.value!==String(val))el.value=val
if(el.type=='range')$(key+'Val').textContent=el.dataset.unit=='%'?val+'%':fmt(val)
if(el.type=='color')el.previousElementSibling.style.background=val}
$('customBed').hidden=s.bed!=='custom'
$('holes').hidden=s.loop=='None'
$('type').style.fontFamily=fonts.get(s.type).family
$('count').textContent=s.name.length+' / 14'
$('customize').hidden=s.mode=='None';$('monobox').hidden=s.mode!='Monogram';$('namebox').hidden=s.mode!='Name'
$('tip').textContent=s.style=='Classic'?'First, last, middle. The family initial is largest.':s.style=='Single'?'Uses the first letter.':'Three equal initials.'
$('gap').hidden=s.style=='Single'
$('top').parentElement.hidden=s.mode=='None'
for(let key in keys)$('pick'+key).innerHTML='<span style="background:'+s['c'+s[key]]+'"></span>Slot '+s[key]
for(let [key,[box]] of Object.entries(groups))for(let b of $(box).children){
 b.classList.toggle('active',b.value==s[key]);b.setAttribute('aria-pressed',b.value==s[key])}
$('undo').disabled=!back.length;$('redo').disabled=!forward.length
try{
model=build(cut)
$('dimensions').querySelector('span').textContent=[model.width,model.height,model.z].map(v=>s.unit=='mm'?+v.toFixed(1):+(v/25.4).toFixed(2)).join(' × ')+(s.unit=='mm'?' mm':' in')
const b=model.bed
$('bedStatus').textContent=model.bedError||(fmt(b.width)+' × '+fmt(b.depth)+' · Ornament fits')
$('bedStatus').classList.toggle('invalid',!!model.bedError)
$('notice').textContent=model.bedError||model.warn;$('export').disabled=!!model.bedError;draw()
}catch(e){$('notice').textContent=e.message||'Try another font.';$('export').disabled=true;console.error(e)}}
function build(slice){return design(s,fonts.get(s.type).parsed,fonts.get(s.vehicle==='Reeds Point Pub'?'Bree Serif':s.vehicle==='Truck'?'Lobster':'Lilita One').parsed,slice)}
let last='',time=0
function edit(key,value){
if(key.startsWith('bed')||key==='reset'){closeUp=false;framing={tilt:x,yaw:y};zoom=1}
if(key==last&&Date.now()-time<650&&['dx','dy','margin','spacing','size','name','mono','bold','height','top','push','bedWidth','bedDepth','c1','c2','c3','c4','c5','c6'].includes(key)){}else back.push(s)
if(back.length>100)back.shift()
time=Date.now();last=key;forward.length=0
s=key=='vehicle'?switchVehicle(s,value):key=='reset'?{...initial}:{...s,[key]:value};refresh()}
for(let key in s)if($(key))$(key).oninput=e=>{let t=e.target;edit(key,t.type=='checkbox'?t.checked:t.type=='range'?+t.value:t.value)}
$('reset').onclick=()=>{edit('reset');$('home').click()}
$('undo').onclick=()=>{last='';forward.push(s);s=back.pop();refresh()}
$('redo').onclick=()=>{last='';back.push(s);s=forward.pop();refresh()}
$('upload').onclick=()=>$('file').click()
$('file').onchange=async e=>{let file=e.target.files[0];if(!file)return
try{let name=file.name.replace(/\.[^.]+$/,'')+' ('+(fonts.size-Object.keys(catalog).length+1)+')';add(name,new Uint8Array(await file.arrayBuffer()));edit('type',name)}
catch{modal('Font unavailable','<p>Try a static .ttf, .otf or .woff font.</p>')}e.target.value=''}
function magnify(k){zoom=Math.max(.4,Math.min(closeUp?3:10,k));draw()}
$('minus').onclick=()=>magnify(zoom-.1);$('plus').onclick=()=>magnify(zoom+.1)
$('front').onclick=()=>{x=y=0;fitView()}
$('home').onclick=()=>{
  drag=null
  closeUp=false;cut=false;refresh();$("cut").setAttribute("aria-pressed",false)
  $('showBed').checked=true
  x=defaultTilt
  y=defaultYaw
  fitView()
}
$('home').setAttribute('aria-label','Reset view')
$('showBed').onchange=draw
$('bedView').onclick=()=>{closeUp=!closeUp;fitView()}
canvas.onwheel=e=>{e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.001))}
// Bambu Studio medium orbit sensitivity, expressed in CSS pixels.
const radiansPerPixel=.4*Math.PI/180
let drag,points=new Map(),pinch
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 points.set(e.pointerId,[e.clientX,e.clientY])
 drag={left:e.clientX,top:e.clientY,tap:true}
 if(points.size>1){drag=null;pinch=[distance(),zoom]}
}
function distance(){let [a,b]=points.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
canvas.onpointermove=e=>{
 if(!points.has(e.pointerId))return
 points.set(e.pointerId,[e.clientX,e.clientY])
 if(points.size>1)return magnify(pinch[1]*distance()/Math.max(1,pinch[0]))
 if(!drag)return
 const dx=e.clientX-drag.left,dy=e.clientY-drag.top
 if(drag.tap&&Math.hypot(dx,dy)<=4)return
 drag.tap=false
 drag.left=e.clientX
 drag.top=e.clientY
 // Advance the anchor even at either pole so reversing is immediate.
 x=Math.max(0,Math.min(Math.PI,x-dy*radiansPerPixel))
 y-=dx*radiansPerPixel
 draw()
}
canvas.onpointerup=e=>{
 if(!drag?.tap)return
 const ctx=canvas.getContext('2d');ctx.save();ctx.resetTransform()
 let p=canvas.hits?.findLast(p=>p.key&&ctx.isPointInPath(p.path,e.offsetX*p.d-p.x,e.offsetY*p.d-p.y));ctx.restore()
 if(p)picker(p.key)
}
canvas.onlostpointercapture=e=>{points.delete(e.pointerId);drag=null}
$('flip').onclick=()=>{x=Math.cos(x)>0?Math.PI:0;y=0;fitView()}
$('cut').onclick=()=>{cut=!cut;$('cut').setAttribute('aria-pressed',cut);refresh()}
$('full').onclick=()=>{let expanded=canvas.parentElement.classList.toggle('expanded');$('full').setAttribute('aria-pressed',expanded);$('full').title=expanded?'Exit full screen':'Full screen'}
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&!dialog.open&&canvas.parentElement.classList.contains('expanded'))$('full').click()})
$('dimensions').onclick=()=>edit('unit',s.unit=='mm'?'inches':'mm')
$('dimensions').onkeydown=e=>{if(['Enter',' '].includes(e.key))$('dimensions').click()}
new ResizeObserver(draw).observe(canvas)
function modal(title,html){$('title').textContent=title;$('body').innerHTML=html;dialog.showModal()}
$('close').onclick=()=>dialog.close()
$('guide').onclick=()=>modal('Printing your ornament','<p>Tap any part to assign a filament. Each grid square is 10 mm. Tap the dimensions to switch units. The half view only affects inspection.</p><ol><li>Check for loose red pieces. '+(s.vehicle==='Truck'?'Move the name up or widen its backing until it touches the truck.':s.vehicle==='Reeds Point Pub'?'The name fits on the ribbon. Check small lettering in the sliced preview.':s.vehicle==='Cable ferry'?'The lettering fits on the burgundy side panel.':'The lettering fits automatically between the wheels. Check the smallest strokes before printing.')+'</li><li>For automatic colors, select the matching printer, nozzle and system process in Export. Open the downloaded 3MF as a project. Geometry-only import discards the project palette. Check the filament assignments before slicing.</li><li>For separate STLs, unzip and import all files together as parts of one object. Keep their original positions.</li><li>Check thin lettering and the hanger in the sliced preview.</li></ol>')
function layers(m){return m?m.parts.map(p=>'<div class="row field"><span style="border:1px solid #0002;width:18px;height:18px;border-radius:50%;background:'+p.color+'"></span>'+p.title.replace('Border and decorations','Border')+' <small>'+p.color.toUpperCase()+'</small><span class=push>'+p.z.toFixed(1)+' – '+(p.z+p.h).toFixed(1)+' mm</span></div>').join(''):''}
let remember=false
$('export').onclick=()=>{
 let m=build(false)
 modal('Export ornament','<p>'+$('dimensions').innerText+' · Full ornament</p>'+(m.warn?'<p style="color:#e65644">'+m.warn+' Export includes all loose pieces.</p>':'')+
 '<button class="format active" id=multi><span>3MF · Multicolor<small>Open as a project in Bambu Studio to load your colors.</small></span></button><button class=format id=single><span>STL · Single color<small>All layers in one mesh.</small></span></button><button class=format id=separate><span>STL per color · ZIP<small>One aligned file for each filament slot.</small></span></button><details><summary>Layer heights</summary><div id=layerlist></div></details><label class="row field"><input type=checkbox id=remember>Save settings on download</label><small>On this device only. Names, initials and uploaded fonts are excluded.</small><div id=mapHelp><label class=field>Color handling<select id=handling><option value=project>Bambu project · Keep design colors</option><option value=match>Model only · Match colors manually</option><option value=slots>Model only · Use existing slots</option></select></label><div id=system><label class=field>Printer and nozzle<select id=machine></select></label><label class=field>System process<select id=process></select></label></div><small id=how></small><p>Filament colors</p><div id=legend></div></div><p id=error></p><button class=primary id=save>Download 3MF</button>')
 for(const slot of [...new Set(m.parts.map(p=>p.slot))].sort()){
 const color=m.palette[slot-1], names=m.parts.filter(p=>p.slot==slot).map(p=>p.title).join(', ')
 $('legend').insertAdjacentHTML('beforeend','<div class="row" style="margin:6px 0"><span class=swatch style="flex:none;background:'+color+'"></span><b>'+slot+'</b> '+names+'<small class=push>'+color+'</small></div>')
}
let saved={}
 try{saved=JSON.parse(localStorage.getItem('truckPrinter-'+s.bed)||'{}')}catch{}
 for(let name of Object.keys(profiles))$('machine').add(new Option(name,name))
 $('machine').value=profiles[saved.machine]?saved.machine:defaults[s.bed]||defaults.standard
 $('machine').onchange=()=>{
  const choices=profiles[$('machine').value][3]
  $('process').replaceChildren(...choices.map(n=>new Option(n,n)))
  if(choices.includes(saved.process))$('process').value=saved.process
 }
 $('machine').onchange()
 $('handling').onchange=()=>{
  let mode=$('handling').value
  $('system').hidden=mode!='project'
  $('how').textContent=mode=='project'?'Uses the selected system profiles and PLA Basic. Verify the nozzle and materials before slicing.':mode=='slots'?'Assigns paint by number using your current filament colors.':'Match filaments in Bambu Studio. Skip removes the paint.'
 }
 $('handling').onchange()
 $('remember').checked=remember
 $('layerlist').innerHTML=layers(m)
 let format='multi',formats={multi:'3MF',single:'STL',separate:'ZIP'}
 for(let key in formats)$(key).onclick=()=>{$(format).classList.remove('active');format=key;$('mapHelp').hidden=key!='multi';$(key).classList.add('active');$('save').textContent='Download '+formats[key]}
 $('save').onclick=()=>{try{
 let a=document.createElement('a')
 let label=s.mode=='None'?'':s.mode=='Name'?s.name:s.mono
 a.download=(label.trim().replace(/[^\p{L}\d -]/gu,'')||'Tree-Hauler')+'-'+s.vehicle.replaceAll(' ','-')+(format=='multi'&&$('handling').value=='slots'?'-Slots.':'.')+formats[format].toLowerCase()
 const project=format=='multi'&&$('handling').value=='project'
 const machine=$('machine').value,process=$('process').value
 let bytes=project?colorProject(m,machine,process):format=='separate'?bySlot(m):output(m,format=='single',$('handling').value=='slots')
 if(project)try{localStorage.setItem('truckPrinter-'+s.bed,JSON.stringify({machine,process}))}catch{}
 a.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 remember=$('remember').checked
 try{
 let {name,mono,...settings}=s
 if(!Object.hasOwn(catalog,settings.type))settings.type='Pacifico'
 if(remember)localStorage.truckPrefs=JSON.stringify(settings);else localStorage.removeItem('truckPrefs')
 }catch{if(remember){$('error').textContent='Downloaded. Browser storage is unavailable.';return}}
 dialog.close()
 }catch(e){$('error').textContent=e.message}}}
start().then(()=>{try{if(localStorage.truckPrefs){const prefs=JSON.parse(localStorage.truckPrefs);s=restoreSettings(prefs);remember=true}}catch{}refresh()}).catch(e=>$('notice').textContent=e.message)
