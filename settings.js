export const initial={vehicle:"Truck",otherColor:"#ffc329",otherSlot:3,otherText:1,bed:"standard",bedWidth:220,bedDepth:220,name:"James",mode:"Name",mono:"CLM",style:"Classic",spacing:0,type:"Pacifico",size:63,bold:0,dx:0,dy:0,margin:1.6,height:70,top:1,loop:"Ribbon",push:0,base:1,truck:3,tree:2,detail:4,text:4,plate:1,c1:"#1d1d1d",c2:"#289214",c3:"#fd437f",c4:"#fefefe",c5:"#e90201",c6:"#fdd804",unit:"mm"}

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

export function switchVehicle(s,vehicle){
 if(vehicle===s.vehicle)return s
 return {...s,vehicle,c3:s.otherColor,otherColor:s.c3,truck:s.otherSlot,otherSlot:s.truck,text:s.otherText,otherText:s.text}
}
