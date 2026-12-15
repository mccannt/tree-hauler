export const initial={vehicle:"Truck",classicFerry:true,ramp:3,finishes:{},bed:"standard",bedWidth:220,bedDepth:220,name:"James",mode:"Name",mono:"CLM",style:"Classic",spacing:0,type:"Pacifico",size:63,bold:0,dx:0,dy:0,margin:1.6,height:70,otherHeight:45,top:1,loop:"Ribbon",push:0,base:1,truck:3,tree:2,detail:4,text:4,plate:1,c1:"#1d1d1d",c2:"#289214",c3:"#fd437f",c4:"#fefefe",c5:"#e90201",c6:"#fdd804",unit:"mm"}

export const beds = {
  standard: [256,256],
  mini: [180,180],
  large: [325,320]
}

export function bedSize(s){
  const [width,depth] = s.bed==='custom'
    ? [Number(s.bedWidth),Number(s.bedDepth)]
    : beds[s.bed] || beds.standard
  if(![width,depth].every(n=>Number.isFinite(n)&&n>=1&&n<=5000))return null
  return {width,depth}
}

const defaults={
 'Truck':{c3:initial.c3,truck:3,text:4},
 'School bus':{c3:'#ffc329',truck:3,text:1},
 'Cable ferry':{c3:'#93253b',truck:3,text:4}
}

const pub='Reeds Point Pub'
const pubDefaults={height:85,c1:'#171717',c2:'#103fa4',c3:'#ed101a',c4:'#ffffff',base:1,tree:2,truck:3,detail:4,text:4}
const snapshot=s=>Object.fromEntries(Object.keys(pubDefaults).map(k=>[k,s[k]]))

export function switchVehicle(s,vehicle){
 if(s.vehicle===vehicle)return s
 if(vehicle===pub){
  return {...s,...(s.pubSettings||pubDefaults),vehicle,returnTo:{vehicle:s.vehicle,...snapshot(s)}}
 }
 if(s.vehicle===pub){
  const {returnTo,...rest}=s
  return switchVehicle({...rest,...returnTo,pubSettings:snapshot(s)},vehicle)
 }
 if(vehicle===s.vehicle || !Object.hasOwn(defaults,vehicle))return s
 const {c3,truck,text}=s
 const finishes={...s.finishes}
 const previous=defaults[s.vehicle]
 if(c3!==previous.c3 || truck!==previous.truck || text!==previous.text)finishes[s.vehicle]={c3,truck,text}
 const finish=finishes[vehicle]||defaults[vehicle]
 delete finishes[vehicle]
 // Truck and bus share a size. Keep the wider ferry on its own scale.
 const swap=(s.vehicle==='Cable ferry')!==(vehicle==='Cable ferry')
 const size=swap?{height:s.otherHeight,otherHeight:s.height}:{}
 return {...s,vehicle,finishes,...finish,...size}
}

export function restoreSettings(prefs){
 const {otherColor,otherSlot,otherText,...saved}=prefs
 const state={...switchVehicle(initial,saved.vehicle),...saved}
 // Older saves had one shared height. Migrate only the old default.
 if(saved.otherHeight===undefined && saved.vehicle==='Cable ferry' && saved.height===initial.height){
  state.height=initial.otherHeight
 }
 if(!saved.classicFerry){
  if(state.ramp===1)state.ramp=3
  const paint=state.vehicle==='Cable ferry'?state:state.finishes['Cable ferry']
  if(paint?.c3==='#dc3541')paint.c3=defaults['Cable ferry'].c3
 }
 if(otherColor){
  const other=saved.vehicle==='Truck'?'School bus':'Truck'
  state.finishes={[other]:{c3:otherColor,truck:otherSlot,text:otherText??defaults[other].text}}
 }
 return state
}
