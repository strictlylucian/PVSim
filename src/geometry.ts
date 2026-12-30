import {area,polygon,buffer,difference,featureCollection,kinks,intersect,booleanPointInPolygon,booleanIntersects,lineString} from '@turf/turf'
import type {Point,Project} from './project'
import {atFace} from './planes'
import {pv} from './project'
const rad=Math.PI/180,unit=6371008.8*rad
const close=(r:number[][])=>[...r,r[0]]
const shape=(r:Point[])=>polygon([close(r.map(([a,b])=>[b,a]))])
export function validate(roofs:Point[][],holes:Point[][]){
 if(roofs.length>8 || holes.length>40)throw Error('Use up to 8 roof sections and 40 exclusions.')
 const items=roofs.map(shape)
 for(const r of [...roofs,...holes]){
  const poly=shape(r)
  if(r.length>100 || new Set(r.map(String)).size!==r.length || kinks(poly).features.length || area(poly)<.025)throw Error('Draw a simple outline with distinct corners and no crossing edges.')
  if(r.some(([y,x])=>Math.abs(y-r[0][0])>.0015||Math.abs(x-r[0][1])>.003)||area(poly)>1800)throw Error('Select a residential section under 1,800 m² and 160 m across.')
 }
 if(items.some((a,i)=>items.slice(i+1).some(b=>intersect(featureCollection([a,b])))))throw Error('Roof sections cannot overlap.')
 if(holes.some(h=>!items.some(r=>booleanIntersects(r,shape(h)))))throw Error('Each obstruction must touch a roof.')
}
export function centerOf(r:Point[]):Point{
 return [0,1].map(i=>r.reduce((v,pt)=>v+pt[i],0)/r.length) as Point
}
export function projection(p:Project,r:Point[]){
 const [lat,lon]=centerOf(r),dx=unit*Math.cos(lat*rad),a=(180-p.azimuth)*rad,c=Math.cos(a),s=Math.sin(a),k=Math.cos(p.pitch*rad)
 function local([y,x]:Point){
  const east=(x-lon)*dx,south=(lat-y)*unit
  return [east*c-south*s,(east*s+south*c)/k]
 }
 function geo([x,y]:number[]):Point{return [lat-(y*k*c-x*s)/unit,lon+(x*c+y*k*s)/dx]}
 return {local,geo}
}
export function surface(p:Project,r:Point[]){
 const {local,geo}=projection(p,r)
 const poly=(pts:Point[])=>polygon([close(pts.map(t=>local(t).map(v=>v/unit)))])
 const roof=poly(r),gross=area(roof)
 const inner=buffer(roof,-p.setback,{units:'meters',steps:12})
 const cuts=p.holes.filter(h=>booleanIntersects(shape(h),shape(r))).map(h=>buffer(poly(h),p.setback,{units:'meters',steps:12})!)
 const safe=inner && cuts.length?difference(featureCollection([inner,...cuts])):inner
 if(!safe)return {gross,usable:0,lines:[] as Point[][],panels:[] as Point[][]}
 const polys=safe.geometry.type==='Polygon'?[safe.geometry.coordinates]:safe.geometry.coordinates
 const rings=polys.flat().map(ring=>ring.map(q=>q.map(v=>v*unit)))
 const lines=rings.map(ring=>ring.map(geo))
 const points=rings.flat(),x=points.map(q=>q[0]),y=points.map(q=>q[1])
 const left=Math.min(...x),top=Math.min(...y),W=Math.max(...x)-left,H=Math.max(...y)-top
 const {width,height}=pv(p),gap=p.gap/1000
 const edges=rings.map(r=>lineString(r))
 const inside=polys.map(rs=>polygon(rs.map(line=>line.map(q=>q.map(v=>v*unit)))))
 function fits(box:number[][]){
  if(!inside.some(poly=>box.every(pt=>booleanPointInPolygon(pt,poly))))return false
  const rect=polygon([close(box)])
  return !edges.some(edge=>booleanIntersects(edge,rect))
 }
 let best:Point[][]=[]
 function pack(w:number,h:number){
  for(const offX of [.5,.01,.99])for(const offY of [.5,.01,.99]){
   const grid:Point[][]=[]
   const mx=Math.max(.001,((W+gap)%(w+gap))*offX),my=Math.max(.001,((H+gap)%(h+gap))*offY)
   for(let b=top+my;b+h<=top+H;b+=h+gap)for(let a=left+mx;a+w<=left+W;a+=w+gap){
    const box=[[a,b],[a+w,b],[a+w,b+h],[a,b+h]]
    if(fits(box))grid.push(box.map(geo))
   }
   if(grid.length>best.length)best=grid
  }
 }
 if(p.orientation!=='Landscape')pack(width,height)
 if(p.orientation!=='Portrait')pack(height,width)
 return {gross,usable:area(safe),lines,panels:best}
}
export function layout(p:Project){
 const parts=p.roofs.map((r,i)=>surface(atFace(p,i),r))
 return {parts,gross:parts.reduce((v,o)=>v+o.gross,0),usable:parts.reduce((v,o)=>v+o.usable,0),panels:parts.flatMap(o=>o.panels)}
}
export function marginCapacity(p:Project,extra:number){
 return p.roofs.map((roof,index)=>{
  const face=atFace(p,index)
  return surface({...face,setback:face.setback+extra},roof).panels.length
 })
}
export type Layout=ReturnType<typeof layout>
