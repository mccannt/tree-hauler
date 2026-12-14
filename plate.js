let truckMark
function drawBrand(ctx){
  if(!truckMark){
    const svg=document.querySelector('#logo svg')
    truckMark=new Path2D(svg.querySelector('path').getAttribute('d'))
    for(const toe of svg.querySelectorAll('ellipse')){
      const pad=new Path2D()
      pad.ellipse(toe.cx.baseVal.value,toe.cy.baseVal.value,toe.rx.baseVal.value,toe.ry.baseVal.value,0,0,2*Math.PI)
      truckMark.addPath(pad,toe.transform.baseVal.getItem(0).matrix)
    }
  }
  ctx.save()
  ctx.translate(12,16)
  ctx.rotate(Math.PI/2)
  ctx.fillStyle='#d72e66'
  ctx.beginPath()
  ctx.roundRect(-7,-7,14,14,4)
  ctx.fill()
  ctx.save()
  ctx.rotate(-14*Math.PI/180)
  ctx.scale(.35,.35)
  ctx.translate(-16,-16)
  ctx.fillStyle='#fff'
  ctx.fill(truckMark)
  ctx.restore()
  ctx.font='900 11px Nunito, sans-serif'
  ctx.textBaseline='middle'
  ctx.fillStyle='#edeef7'
  ctx.fillText('Tree Hauler',10,.5)
  ctx.restore()
}

// Plate coordinates are millimeters, with (0, 0) at the back left.
// Only the preview uses this artwork. The physical bed footprint stays rectangular.
export function plate(ctx,model,plane,origin,k,d,tilt) {
  const {width:w,depth:h}=model.bed
  const unit=Math.min(w,h)/256
  const font=(size,weight=800)=>weight+' '+size+'px Nunito, sans-serif'
  const [cx,cy]=origin(0)
  const at=(u,v)=>[cx+k*(plane.a*u+plane.c*v),cy+k*(plane.b*u+plane.d*v)]
  const [left,top]=at(-w/2,-h/2)
  const scale=unit*k
  const W=w/unit,H=h/unit
  const edge=new Path2D()
  edge.roundRect(0,0,W,H,6)
  function tab(x,y,width,rise){
    edge.moveTo(x-6,y)
    edge.lineTo(x,y+rise)
    edge.lineTo(x+width,y+rise)
    edge.lineTo(x+width+6,y)
    edge.closePath()
  }
  tab(W/2-27,0,54,-7)
  tab(W*.31,H,W*.59,10)
  ctx.save()
  ctx.setTransform(plane.a*scale,plane.b*scale,plane.c*scale,plane.d*scale,left,top+1.4*d)
  ctx.fillStyle='#24242b'
  ctx.fill(edge,'evenodd')
  ctx.setTransform(plane.a*scale,plane.b*scale,plane.c*scale,plane.d*scale,left,top)
  ctx.fillStyle='#2d2730'
  ctx.fill(edge,'evenodd')
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(0,0,W,H,6)
  ctx.clip()
  ctx.fillStyle='#b9bac0'
  ctx.beginPath()
  ctx.roundRect(0,H-28,16,28,2)
  ctx.fill()
  const step=k/d<.45?50:10
  for(const major of [false,true]){
    ctx.beginPath()
    for(let x=step;x<w;x+=step)if((x%(step*5)===0)===major){
      ctx.moveTo(x/unit,0);ctx.lineTo(x/unit,H)
    }
    for(let y=step;y<h;y+=step)if((y%(step*5)===0)===major){
      ctx.moveTo(0,H-y/unit);ctx.lineTo(W,H-y/unit)
    }
    ctx.strokeStyle=major?'#493d48':'#39323c'
    ctx.lineWidth=(major?1.18:.72)*d/scale
    ctx.stroke()
  }
  ctx.restore()
  if(model.bedError){
    ctx.strokeStyle='#ff745a';ctx.lineWidth=2*d/scale;ctx.stroke(edge,'evenodd')
  }
  // Rear locator slot, side lettering and front identification strip.
  ctx.fillStyle='#1d1d23'
  ctx.beginPath();ctx.roundRect(W/2-22,-2,44,1.8,.9);ctx.fill()
  ctx.fillStyle='#666670'
  ctx.beginPath();ctx.roundRect(W/2-22,-1.6,44,1.4,.7);ctx.fill()
  drawBrand(ctx)
  ctx.fillStyle='#d4d5d8'
  ctx.fillRect(W*.31,H+1,W*.25,7.6)
  ctx.fillStyle='#2d2730'
  ctx.font=font(5.8,900);ctx.fillText('PLA',W*.31+10,H+6.9)
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==1||j!==1){
    ctx.fillRect(W*.31+2+i*1.9,H+2+j*1.9,1.55,1.55)
  }
  ctx.fillStyle='#d4d5d8'
  for(let i=0;i<8;i++){
    const x=W*.56+i*4
    ctx.beginPath();ctx.moveTo(x,H+8.6);ctx.lineTo(x+5,H+1)
    ctx.lineTo(x+7,H+1);ctx.lineTo(x+2,H+8.6);ctx.fill()
  }
  ctx.font=font(5.3,900)
  ctx.fillText(w+' × '+h+' mm',W*.56+38,H+6.8,W*.34-40)
  ctx.fillStyle='#00c44f';ctx.font=font(10.5,900)
  ctx.fillText('01',W+4,H-7)
  ctx.strokeStyle='#00c44f';ctx.lineWidth=.9
  ctx.beginPath();ctx.moveTo(1,-6);ctx.lineTo(10,-6);ctx.lineTo(5.5,-12);ctx.closePath();ctx.stroke()
  ctx.restore()
  // Axis triad at the front-left corner follows the same camera as the mesh.
  const [ox,oy]=at(-w/2,h/2)
  function arrow(dx,dy,color){
    const len=Math.hypot(dx,dy)
    if(len<4*d)return
    ctx.save();ctx.translate(ox,oy);ctx.rotate(Math.atan2(dy,dx))
    ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=1.8*d
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(len-3*d,0);ctx.stroke()
    ctx.beginPath();ctx.moveTo(len,0);ctx.lineTo(len-5*d,2*d);ctx.lineTo(len-5*d,-2*d);ctx.fill()
    ctx.restore()
  }
  const L=scale*31
  arrow(plane.a*L,plane.b*L,'#ed3926')
  arrow(-plane.c*L,-plane.d*L,'#00b739')
  arrow(0,-tilt*L,'#2355ed')
}
