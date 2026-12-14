import {start,design,output,bySlot,font} from './model'
import {initial} from './settings'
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
 const draw=(changes={},f=font(P))=>design({...initial,...changes},f,font(L))
 let model=draw(); assert.equal(initial.name,'James')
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
