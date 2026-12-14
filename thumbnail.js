import {zlibSync,strToU8} from 'fflate'
const seq=n=>new Uint8Array([n>>>24,n>>>16,n>>>8,n])
function chunk(type,bytes){
 const data=new Uint8Array([...strToU8(type),...bytes])
 let c=-1
 for(let b of data){
 c^=b
 for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
 }
 return [...seq(bytes.length),...data,...seq(~c)]
}
export function thumbnail(model){
 const n=256,k=(n-18)/Math.max(model.width,model.height),pixels=new Uint8Array(n*(n*4+1))
 for(let {paths,color} of model.parts){
 const rgba=color.slice(1).match(/../g).map(c=>parseInt(c,16)).concat(255)
 let rows=Array.from({length:n},()=>[])
 for(let polygon of paths){
 let [a,b]=polygon.at(-1)
 for(let [x,y] of polygon){
 let u=n/2+(model.cy-b)*k,v=n/2+(model.cy-y)*k
 for(let j=Math.ceil(Math.min(u,v));j<Math.max(u,v);j++)
 rows[j].push(n/2+k*(a+(x-a)*(j-u)/(v-u)))
 a=x;b=y
 }}
 rows.forEach((row,j)=>{
 row.sort((a,b)=>a-b)
 for(let i=0;i<row.length;i+=2)for(let x=Math.ceil(row[i]);x<row[i+1];x++)pixels.set(rgba,j*(4*n+1)+1+4*x)
 })
 }
 return new Uint8Array([137,80,78,71,13,10,26,10,...chunk('IHDR',[...seq(n),...seq(n),8,6,0,0,0]),...chunk('IDAT',zlibSync(pixels)),...chunk('IEND',[])])
}
