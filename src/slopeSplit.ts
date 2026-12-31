import {booleanPointInPolygon,polygon} from '@turf/turf'
import {insertJoint} from './roofJoints'
import {projection,validate} from './geometry'
import {primary,atFace} from './planes'
import type {Project,Point} from './project'

export type Crease='Ridge'|'Hip'|'Valley'|'Boundary'
type Snap={point:Point,position:number,distance:number}
const rad=Math.PI/180
const bearing=(a:number)=>Math.round(((a%360)+360)%360*10)/10%360
const ground=(p:Project,ring:Point[])=>projection({...p,azimuth:180,pitch:0},ring)

export function snapToFace(p:Project,index:number,point:Point):Snap{
 const ring=p.roofs[index],{local}=ground(p,ring)
 const [x,y]=local(point)
 const candidates=ring.map((a,i)=>{
  const b=ring[(i+1)%ring.length]
  const [ax,ay]=local(a),[bx,by]=local(b),u=bx-ax,v=by-ay
  const length=Math.hypot(u,v)
  const t=Math.max(0,Math.min(1,((x-ax)*u+(y-ay)*v)/(length*length)))
  const f=t*length<.15?0:(1-t)*length<.15?1:t
  const hit:Point=f===0?a:f===1?b:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
  return {point:hit,position:(i+f)%ring.length,distance:Math.hypot(x-ax-u*f,y-ay-v*f)}
 })
 return candidates.sort((a,b)=>a.distance-b.distance)[0]
}

function arc(ring:Point[],from:Snap,to:Snap){
 const result=[from.point],end=to.position+(to.position<from.position?ring.length:0)
 for(let i=Math.floor(from.position)+1;i<end;i++)result.push(ring[i%ring.length])
 result.push(to.point)
 return result
}
function newFaces(p:Project,index:number,pieces:Point[][],bearings:number[],ends:Snap[]=[]):Partial<Project>{
 let roofs=p.roofs.slice()
 const planes=[primary(p),...p.sections]
 const source=planes[index]
 // A new line can end on a seam shared with an existing third face.
 for(const end of ends){
  if(Number.isInteger(end.position))continue
  const r=p.roofs[index],i=Math.floor(end.position)
  roofs=insertJoint(roofs,r[i],r[(i+1)%r.length],end.point)
 }
 roofs.forEach((r,i)=>{if(r!==p.roofs[i])planes[i]={...planes[i],rowEdge:undefined}})
 pieces.forEach((piece,i)=>{
  const slot=i?roofs.length:index
  roofs[slot]=piece
  planes[slot]={...source,azimuth:bearings[i],rowEdge:undefined,weather:null}
 })
 validate(roofs,p.holes)
 return {...planes[0],sections:planes.slice(1),roofs,split:null}
}

export function divideFace(p:Project,index:number,a:Snap,b:Snap,kind:Crease){
 const ring=p.roofs[index],{local}=ground(p,ring)
 const [x,y]=local(a.point),[u,v]=local(b.point)
 if(Math.hypot(x-u,y-v)<.3)throw Error('Move the ends of the line farther apart.')
 const pieces=[arc(ring,a,b),arc(ring,b,a)]
 const inside=booleanPointInPolygon([(x+u)/2,(y+v)/2],polygon([[...ring.map(local),local(ring[0])]]),{ignoreBoundary:true})
 if(!inside||pieces.some(r=>r.length<3))throw Error('Connect two different edges through the inside of the roof.')
 // The first arc closes B to A. Its signed area locates this face relative to the drawn A to B line.
 const first=pieces[0].map(local)
 const area=first.reduce((s,[a,b],i)=>{
  const [c,d]=first[(i+1)%first.length]
  return s+a*d-b*c
 },0)
 const heading=Math.atan2(u-x,y-v)/rad
 const turn=(area>0?-1:1)*(kind==='Ridge'?90:kind==='Hip'?45:-45)
 const source=atFace(p,index).azimuth
 const bearings=kind==='Boundary'?[source,source]:[bearing(heading+turn),bearing(heading-turn)]
 const patch=newFaces(p,index,pieces,bearings,[a,b])
 return {patch,pieces,bearings}
}

// Equal-pitch rectangular hip roof. A square collapses the short ridge into an apex.
export function hipRoof(p:Project,index:number){
 const ring=p.roofs[index]
 if(ring.length!==4)throw Error('Use a four-corner rectangle or draw individual slope boundaries.')
 const {local}=ground(p,ring)
 const vectors=ring.map((a,i)=>{
  const [x,y]=local(a),[u,v]=local(ring[(i+1)%4])
  return {dx:u-x,dy:v-y,length:Math.hypot(u-x,v-y)}
 })
 for(let i=0;i<4;i++){
  const a=vectors[i],b=vectors[(i+1)%4]
  if(Math.abs(a.dx*b.dx+a.dy*b.dy)>.08*a.length*b.length||
   Math.abs(a.length-vectors[(i+2)%4].length)>.06*a.length)throw Error('The outline is skewed. Use Draw slope line for this roof.')
 }
 const axis=(i:number)=>(vectors[i].length+vectors[i+2].length)/2
 const k=axis(0)>=axis(1)-.001?0:1
 const half=axis(1-k)/axis(k)/2
 const [a,b,c,d]=ring.map((_,i)=>ring[(i+k)%4])
 const ridge=(f:number):Point=>[0,1].map(i=>((a[i]+d[i])*(1-f)+(b[i]+c[i])*f)/2) as Point
 const apex=half>.49
 const left=ridge(apex ? .5 : half),right=apex?left:ridge(1-half)
 const pieces=apex?[[a,b,left],[b,c,left],[c,d,left],[d,a,left]]:
  [[a,b,right,left],[b,c,right],[c,d,left,right],[d,a,left]]
 const bearings=pieces.map(face=>{
  const [x,y]=local(face[0]),[u,v]=local(face[1]),[j,l]=local(face[2])
  const side=(u-x)*(l-y)-(v-y)*(j-x)
  return bearing(Math.atan2(u-x,y-v)/rad+(side>0?-90:90))
 })
 return newFaces(p,index,pieces,bearings)
}
