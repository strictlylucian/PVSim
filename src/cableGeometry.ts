import {Vector3,Box3,Ray,Line3} from 'three'
import type {XYZ} from './cabinetFrame'
import type {RouteId} from './circuitState'

export type Finish='MC4'|'Gland'|'Post'|'Jack'|'Entry'|'DIN block'|'Field'|'Covered'|'Tap'|'PE bar'
export type Cable={
 id:RouteId,ends:[Finish,Finish],points:Vector3[],diameter:number,bend:number,control:boolean,
 bounds:Box3,length:number,colour:number,minRadius:number
}
export type Spec={id:RouteId,control:boolean,ends:[Finish,Finish],colour:number,diameter:number,bend:number}
const tolerance=.0001
// Tangent circular arcs. Reject a lane when two adjacent fillets would overlap.
export function cable(spec:Spec,guide:XYZ[]):Cable|null{
 const vs=guide.map(v=>new Vector3(...v)).filter((v,i,a)=>!i||v.distanceTo(a[i-1])>tolerance)
 const points=[vs[0]]
 for(let i=1;i<vs.length-1;i++){
  const v=vs[i],u=v.clone().sub(vs[i-1]).normalize(),w=vs[i+1].clone().sub(v).normalize()
  const theta=u.angleTo(w)
  if(theta<.0001)continue
  const tangent=spec.bend*Math.tan(theta/2)
  if(tangent>v.distanceTo(vs[i+1])||v.clone().sub(points.at(-1)!).dot(u)<tangent-tolerance)return null
  const axis=u.clone().cross(w).normalize()
  const start=v.clone().addScaledVector(u,-tangent)
  const centre=start.clone().addScaledVector(axis.clone().cross(u),spec.bend)
  const count=Math.ceil(theta/(Math.PI/24))
  for(let j=0;j<=count;j++){
   const p=start.clone().sub(centre).applyAxisAngle(axis,theta*j/count).add(centre)
   if(p.distanceTo(points.at(-1)!)>tolerance)points.push(p)
  }
 }
 if(points.at(-1)!.distanceTo(vs.at(-1)!)>tolerance)points.push(vs.at(-1)!)
 if(points.length<2)return null
 const bounds=new Box3().setFromPoints(points).expandByScalar(spec.diameter/2+(spec.control?5:1))
 const length=points.slice(1).reduce((n,v,i)=>n+v.distanceTo(points[i]),0)
 return {...spec,points,bounds,length,minRadius:spec.bend}
}
function segmentDistance(a:Vector3,b:Vector3,c:Vector3,d:Vector3){
 const ray=new Ray(a,b.clone().sub(a).normalize())
 const hit=new Vector3()
 const distance=ray.distanceSqToSegment(c,d,hit)
 if(hit.distanceToSquared(a)<=a.distanceToSquared(b))return Math.max(0,distance)
 return new Line3(c,d).closestPointToPoint(b,true,hit).distanceToSquared(b)
}

export function collides(a:Cable,b:Cable){
 if(!a.bounds.intersectsBox(b.bounds))return false
 // Extra clearance on crossings between control and power. This drawing
 // margin is distinct from product-specific segregation requirements.
 const gap=(a.diameter+b.diameter)/2+(a.control!==b.control?5:1)
 const box=new Box3(),other=new Box3()
 for(let i=1;i<a.points.length;i++){
  const A=a.points[i-1],B=a.points[i]
  box.makeEmpty().expandByPoint(A).expandByPoint(B).expandByScalar(gap)
  if(!box.intersectsBox(b.bounds))continue
  for(let j=1;j<b.points.length;j++){
   const C=b.points[j-1],D=b.points[j]
   if(!box.intersectsBox(other.makeEmpty().expandByPoint(C).expandByPoint(D)))continue
   if(segmentDistance(A,B,C,D)<gap*gap)return true
  }
 }
 return false
}

export function hitsBox(run:Cable,box:Box3){
 if(!run.bounds.intersectsBox(box))return false
 const expanded=box.clone().expandByScalar(run.diameter/2)
 for(let i=1;i<run.points.length;i++){
  const a=run.points[i-1],b=run.points[i]
  if(expanded.containsPoint(a)||expanded.containsPoint(b))return true
  const hit=new Ray(a,b.clone().sub(a).normalize()).intersectBox(expanded,new Vector3())
  if(hit&&hit.distanceToSquared(a)<=a.distanceToSquared(b))return true
 }
 return false
}
