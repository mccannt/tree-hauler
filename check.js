import {colorProject} from './project'
import {start,design,output,bySlot,font} from './model'
import {initial,switchVehicle,restoreSettings} from './settings'
import P from './pacifico.woff'
import L from './lobster.woff'
import fs from 'node:fs'
start().then(()=>{
for(let changes of [{},{mode:'None'},{mode:'Monogram'},{height:45},{height:110},{name:'McCann'}]){
let m=design({...initial,...changes},font(P),font(L))
console.log(changes,m.width,m.height,m.loose.length,m.parts.map(p=>p.paths.length))
if(!Object.keys(changes).length)for(let ext of ['3mf','stl','zip'])fs.writeFileSync('test.'+ext,ext=='zip'?bySlot(m):output(m,ext=='stl'))
}}).then(startFonts)
import {unzipSync,strFromU8} from 'fflate'
import catalog from './fonts'
import assert from 'node:assert/strict'
async function startFonts(){
 const draw=(changes={},f=font(P))=>design({...initial,...changes},f,font(changes.vehicle==='Reeds Point Pub'?catalog['Bree Serif']:changes.vehicle==='School bus'?catalog['Lilita One']:L))
 let model=draw(); assert.equal(initial.name,'James')
 for(const [file,changes] of [['default',{}],['custom',{c1:'#001122',c2:'#AD34AC',c3:'#3B4FB1',c4:'#B08935',c5:'#1C7A27',c6:'#F7E5CA',text:6,plate:5,tree:3,truck:2}]]){
  const m=draw(changes),bytes=colorProject(m)
  const archive=unzipSync(bytes)
  const cfg=JSON.parse(strFromU8(archive['Metadata/project_settings.config']))
  assert.deepEqual(cfg.filament_colour,m.palette)
  assert.deepEqual(cfg.filament_self_index,m.palette.map((_,i)=>String(i+1)))
  assert.equal(cfg.filament_extruder_variant.length,m.palette.length)
  assert.deepEqual(cfg.different_settings_to_system,Array(m.palette.length+2).fill(''))
  assert(!Object.keys(archive).some(n=>n.includes('preset')))
  fs.writeFileSync('test-'+file+'.3mf',bytes)
 }
 const bus=switchVehicle(initial,'School bus')
 const custom={...bus,c3:'#123456',truck:5,name:'Taylor'}
 const truck=switchVehicle(custom,'Truck')
 assert.equal(truck.c3,initial.c3)
 assert.equal(truck.truck,3)
 assert.equal(truck.name,'Taylor')
 assert.deepEqual(switchVehicle(truck,'School bus'),custom)
 for(const height of [45,70,110])for(const loop of ['None','Ornament','Ribbon']){
  for(const push of [-3,0,3])assert.equal(draw({...bus,height,loop,push}).warn,'')
 }
 const school=draw(bus)
 assert.deepEqual(school.palette,['#1D1D1D','#289214','#FFC329','#FEFEFE'])
 assert.equal(school.parts.find(p=>p.title==='School bus').slot,3)
 assert(!school.bedError)
 assert.equal(school.parts.find(p=>p.key==='text').slot,1)
 assert.equal(truck.text,4)
 for(const variation of [{},{name:'A'},{name:'ChristopherLee',bold:.6,size:150,height:45},{mode:'Monogram',height:110,spacing:10}]){
  const m=draw({...bus,...variation,dx:45,dy:20}),k=(variation.height||70)/70
  assert(!m.parts.some(p=>p.key==='plate'))
  const points=m.parts.find(p=>p.key==='text').paths.flat()
  assert(points.every(([x,y])=>Math.abs(x+.5*k)<=19.01*k && Math.abs(y+49.35*k)<=5.51*k))
  assert(!m.warn)
 }
 const plain=draw({...bus,mode:'None'})
 assert(!plain.parts.some(p=>p.key==='text'))
 assert.equal(plain.height,school.height)
 assert(plain.parts.find(p=>p.key==='truck').paths.length>school.parts.find(p=>p.key==='truck').paths.length)
 assert(!draw({...bus,mode:'Monogram'}).warn)
 assert(!draw({...bus,mode:'None'}).warn)
 fs.writeFileSync('test-bus.3mf',colorProject(school))
 fs.writeFileSync('test-bus.stl',output(school,true))
 fs.writeFileSync('test-bus.zip',bySlot(school))
 const ferry=switchVehicle(custom,'Cable ferry')
 assert.equal(ferry.name,'Taylor')
 assert.deepEqual(switchVehicle(switchVehicle(ferry,'Truck'),'School bus'),custom)
 const saved=restoreSettings({vehicle:'School bus',otherColor:'#123456',otherSlot:6,otherText:2})
 assert.equal(switchVehicle(switchVehicle(saved,'Cable ferry'),'Truck').c3,'#123456')
 for(const height of [45,70,110])for(const loop of ['None','Ornament','Ribbon']){
  for(const push of [-3,0,3])assert.equal(draw({...ferry,height,loop,push}).warn,'')
 }
 for(const variant of [{name:'ChristopherLee',bold:.6,size:150,height:45},{mode:'Monogram',height:110,spacing:10}]){
  const m=draw({...ferry,...variant}),k=variant.height/70
  assert(m.parts.find(p=>p.key==='text').paths.flat().every(([x,y])=>Math.abs(x-17.5*k)<=27.51*k && Math.abs(y+59.6*k)<=5.41*k))
 }
 const boat=draw(switchVehicle(initial,'Cable ferry'))
 assert.deepEqual(boat.palette,['#1D1D1D','#289214','#93253B','#FEFEFE'])
 assert.equal(boat.parts.find(p=>p.title==='Wreath').slot,2)
 assert(!boat.bedError)
 assert.equal(boat.width.toFixed(1),'113.1')
 assert.equal(boat.height.toFixed(1),'54.4')
 assert.equal(boat.z,5)
 const resized=switchVehicle({...ferry,height:60},'School bus')
 assert.equal(resized.height,70)
 assert.equal(switchVehicle(resized,'Cable ferry').height,60)
 assert.equal(restoreSettings({vehicle:'Cable ferry',height:70}).height,45)
 assert.equal(restoreSettings({vehicle:'Cable ferry',height:55}).height,55)
 assert.equal(restoreSettings({...ferry,height:70}).height,70)
 assert.equal(boat.parts.find(p=>p.title==='Loading ramps').paths.length,2)
 assert.equal(boat.parts.find(p=>p.title==='Loading ramps').slot,3)
 assert(!draw({...ferry,bed:'mini'}).bedError)
 assert(draw({...ferry,height:90,bed:'mini'}).bedError)
 const legacy=restoreSettings({vehicle:'Cable ferry',ramp:1,c3:'#dc3541'})
 assert.equal(legacy.c3,'#93253b')
 assert.equal(legacy.ramp,3)
 assert.equal(restoreSettings({...legacy,ramp:1}).ramp,1)
 assert.equal(draw({...ferry,mode:'None'}).z,4.6)
 fs.writeFileSync('test-ferry.3mf',colorProject(boat))
 fs.writeFileSync('test-ferry.stl',output(boat,true))
 fs.writeFileSync('test-ferry.zip',bySlot(boat))
 const pub=switchVehicle(initial,'Reeds Point Pub')
 const logo=draw(pub)
 assert.deepEqual(logo.palette,['#171717','#103FA4','#ED101A','#FFFFFF'])
 assert(!logo.warn && !logo.bedError)
 assert(logo.parts.some(p=>p.title==='Reeds Point Pub'))
 assert.equal(logo.parts.length,7)
 for(const height of [45,85,110])for(const loop of ['Ribbon','Ornament','None']){
  for(const push of [-3,0,3])assert.equal(draw({...pub,height,loop,push}).warn,'')
 }
 for(const variation of [{mode:'None'},{mode:'Monogram',spacing:10},{name:'ChristopherLee',bold:.6,size:150},{name:'J'}]){
  const m=draw({...pub,...variation})
  assert(!m.warn && m.width===logo.width)
  assert.equal(m.parts.some(p=>p.key==='text'),variation.mode!=='None')
  assert(output(m,true).length>84)
 }
 const changed=switchVehicle({...pub,c2:'#881122',height:95},'Cable ferry')
 assert.equal(changed.height,45)
 assert.equal(changed.c2,initial.c2)
 const returned=switchVehicle(changed,'Reeds Point Pub')
 assert.equal(returned.c2,'#881122')
 assert.equal(returned.height,95)
 assert.equal(switchVehicle(restoreSettings(returned),'School bus').height,70)
 fs.writeFileSync('test-pub.3mf',colorProject(logo))
 fs.writeFileSync('test-pub.stl',output(logo,true))
 fs.writeFileSync('test-pub.zip',bySlot(logo))
 const slotModel=draw({text:5,plate:6})
 const readModel=byNumber=>strFromU8(unzipSync(output(slotModel,false,byNumber))['3D/3dmodel.model'])
 assert(!readModel(false).includes('paint_color'))
 const painted=readModel(true)
 const faces=[...painted.matchAll(/<triangle /g)]
 const colors=[...painted.matchAll(/paint_color="([^"]+)" pid="9" p1="(\d+)"/g)]
 assert.equal(colors.length,faces.length)
 assert.equal(new Set(colors.map(c=>c[1])).size,6)
 for(const [,code,i] of colors)assert.equal(code,['4','8','0C','1C','2C','3C'][i])
 assert(!model.warn && !model.bedError)
 assert.equal(model.width.toFixed(1),'90.5')
 assert.equal(model.height.toFixed(1),'83.2')
 assert.equal(model.z,5)
 assert(draw({dy:20}).warn)
 assert(draw({bed:'custom',bedWidth:65}).bedError)
 assert.equal(draw({mode:'None',loop:'None'}).z,4)
 for(let style of ['Classic','Block','Single'])assert(output(draw({style,mode:'Monogram'}),true).length>84)
 for(let [name,data] of Object.entries(catalog)){
 const m=draw({name:'Trent'},font(data))
 assert(m.parts.length==6,name)
 assert(output(m,false).length>0,name)
 }
 console.log('Verified',Object.keys(catalog).length,'font exports.')
}
