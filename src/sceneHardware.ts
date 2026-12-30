import * as T from 'three'
import type {Frame,XYZ} from './cabinetFrame'
import type {Cable,Finish} from './cableGeometry'

const scale=.001
export function world(p:XYZ){return new T.Vector3(...p).multiplyScalar(scale)}
function solid(geo:T.BufferGeometry,colour:number,position:T.Vector3){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:colour,roughness:.52}))
 m.position.copy(position)
 return m
}
function nameplate(id:string){
 const canvas=document.createElement('canvas')
 canvas.width=128;canvas.height=56
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#e8ebec';ctx.fillRect(0,0,128,56)
 ctx.fillStyle='#111720';ctx.font='bold 44px sans-serif';ctx.textAlign='center';ctx.fillText(id,64,44)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return new T.Mesh(new T.PlaneGeometry(.029,.012),new T.MeshBasicMaterial({map}))
}

export function hardware(scene:T.Scene,f:Frame,register:(id:string,o:T.Object3D)=>void){
 function box(w:number,h:number,d:number,x:number,y:number,z:number,color:number,id?:string){
  const m=solid(new T.BoxGeometry(w*scale,h*scale,d*scale),color,world([x,y,z]))
  scene.add(m);if(id)register(id,m)
 }
 const {cy,cx,width,top,bottom}=f
 box(1900,1850,35,0,900,-18,0x505760)
 box(1900,30,500,0,-15,220,0x373d44)
 box(width+96,530,14,cx,cy,7,0xa1aab1)
 for(const side of [-1,1]){
  box(4,530,23,cx+side*(width/2+47),cy,25,0xc6cdd1)
  box(width+96,4,23,cx,cy+side*263,25,0xc6cdd1)
 }
 if(f.p.mount.controller==='DIN adapter')box(190,35,20,758,cy+80,10,0xadb6c3)
 // Open wiring channels with low slotted edges, beneath each cable bank.
 for(const [y,height] of [[cy+225,74],[cy+35,60],[cy-31,56],[cy-226,65]]){
  box(width+54,height,6,cx,y,17,0x828d97)
  for(const sign of [-1,1]){
   box(width+54,2,8,cx,y+sign*height/2,23,0xb0bac1)
   for(let i=-f.p.slots/2-1;i<=f.p.slots/2+1;i++){
    box(11,3,6,cx+i*18,y+sign*height/2,30,0xc6ced3)
   }
  }
 }
 for(const y of [top,bottom]){
  box(width+24,35,9,cx,y,32,0x75818b)
  for(const sign of [-1,1])box(width+26,4,5,cx,y+sign*16,38,0xd0d6da)
  for(let i=0;i<f.p.slots;i++)box(11,5,2,cx-width/2+i*18+9,y,37,0x404b58)
 }
 for(const d of f.rail){
  if(d.id==='M1')continue
  const x=f.centre(d),y=d.zone?bottom:top,w=d.width*18-1.2
  const surge=/^[PF]/.test(d.id)
  box(w,89,60,x,y,70,0xd1d5d6,d.id)
  box(w,52,20,x,y,97,0xe2e5e6,d.id)
  box(w-3,2,1,x,y+22,107.5,d.zone?0xd77729:0x236aaa,d.id)
  const tag=nameplate(d.id)
  tag.position.copy(world([x,y+13,108]));scene.add(tag);register(d.id,tag)
  for(let i=0;i<d.width;i++){
   const px=x+(i-(d.width-1)/2)*18
   for(const sign of [-1,1]){
    const screw=solid(new T.CylinderGeometry(.004,.004,.003,16),0x59616a,world([px,y+sign*34,101]))
    screw.rotation.x=Math.PI/2;scene.add(screw);register(d.id,screw)
    box(5,1,1,px,y+sign*34,103,0x1d2629,d.id)
   }
   box(13,20,3,px,y-7,109,surge?0x666b77:0x242d39,d.id)
   if(surge)box(8,4,1,px,y-4,111,0x58bc96,d.id)
  }
  if(!surge)box(w-5,8,11,x,y-3,114,0x3b4752,d.id)
  if(surge){
   const [a,b]=d.zone?[x,cy-190]:[x+10,cy+216]
   box(26,8,12,a,b,78,0x4c5b62)
   box(29,9,12,a,b,90,0xb49055)
   for(const offset of [-9,9])box(5,5,4,a+offset,b,98,0x52606a)
  }
 }
 // Field termination blocks are physical targets behind the external labels.
 for(const [name,[x,y]] of Object.entries(f.outside)){
  if(name==='AUX'&&!f.p.circuit.auxiliary||name.startsWith('PV')&&!f.rail.some(d=>d.id==='D'+name.slice(-1)))continue
  box(name.startsWith('PV')?130:112,46,52,x,y,70,0x202b38,name)
 }
}

class Channel extends T.Curve<T.Vector3>{
 constructor(readonly pts:T.Vector3[]){super()}
 getPoint(t:number,target=new T.Vector3()){
  const i=t*(this.pts.length-1),j=Math.min(Math.floor(i),this.pts.length-2)
  return target.lerpVectors(this.pts[j],this.pts[j+1],i-j).multiplyScalar(scale)
 }
 getPointAt(t:number,target?:T.Vector3){return this.getPoint(t,target)}
 getTangentAt(t:number,target=new T.Vector3()){
  const index=Math.round(t*(this.pts.length-1))
  if(index===0)return target.subVectors(this.pts[1],this.pts[0]).normalize()
  if(index===this.pts.length-1)return target.subVectors(this.pts[index],this.pts[index-1]).normalize()
  const before=target.subVectors(this.pts[index],this.pts[index-1]).normalize()
  return before.add(this.pts[index+1].clone().sub(this.pts[index]).normalize()).normalize()
 }
}
function collar(tip:T.Vector3,next:T.Vector3,kind:Finish,d:number){
 const dir=next.clone().sub(tip).normalize()
 const extension=kind==='Tap'?d===9?11:7:kind==='DIN block'?3:0
 const height=d+extension
 const centre=tip.clone().addScaledVector(dir,(d-extension)/2).multiplyScalar(scale)
 const colour=kind==='Covered'?0xffb050:kind==='Post'?0xc99862:0x222e3c
 const radius=d*.68*scale
 const m=solid(new T.CylinderGeometry(radius,radius,height*scale,12),colour,centre)
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir)
 return m
}
export function drawCable(overlay:T.Group,run:Cable){
 const {points,diameter,ends}=run
 const geo=new T.TubeGeometry(new Channel(points),points.length-1,diameter*.0005,10)
 const pieces=[solid(geo,run.colour,new T.Vector3()),collar(points[0],points[1],ends[0],diameter),
  collar(points.at(-1)!,points.at(-2)!,ends[1],diameter)]
 for(const m of pieces){m.userData.circuitId=run.id;overlay.add(m)}
}
