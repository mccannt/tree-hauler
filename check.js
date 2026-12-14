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
import catalog from './fonts'
import assert from 'node:assert/strict'
async function startFonts(){
 const draw=(changes={},f=font(P))=>design({...initial,...changes},f,font(L))
 let model=draw(); assert.equal(initial.name,'James')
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
