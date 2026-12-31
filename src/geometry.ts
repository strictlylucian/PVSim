import {area,polygon,buffer,difference,featureCollection,kinks,intersect,booleanPointInPolygon,booleanIntersects,lineString} from '@turf/turf'
import type {Point,Project} from './project'
import {rowAlignment} from './rowAlignment'
import type {Cell} from './panelBlock'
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
function offsets(span:number,size:number,gap:number){
 const step=size+gap,slack=(span+gap)%step
 // Also try a one-column/row shift when a notch blocks the tightest grid.
 const phases=[slack/2,.001,slack-.001,slack+(step-slack)/2]
 return phases.filter((x,i)=>x>0&&x<step&&phases.slice(0,i).every(v=>Math.abs(v-x)>.0001))
}
export function surface(p:Project,r:Point[]){
 const plane=projection(p,r)
 const {toGrid,toPlane,...alignment}=rowAlignment(r.map(plane.local),p)
 const local=(pt:Point)=>toGrid(plane.local(pt))
 const geo=(pt:number[])=>plane.geo(toPlane(pt))
 const poly=(pts:Point[])=>polygon([close(pts.map(t=>local(t).map(v=>v/unit)))])
 const roof=poly(r),gross=area(roof)
 const inner=buffer(roof,-p.setback,{units:'meters',steps:12})
 const cuts=p.holes.filter(h=>booleanIntersects(shape(h),shape(r))).map(h=>buffer(poly(h),p.setback,{units:'meters',steps:12})!)
 const safe=inner && cuts.length?difference(featureCollection([inner,...cuts])):inner
 if(!safe)return {alignment,cells:[] as Cell[],orientation:null,gross,usable:0,lines:[] as Point[][],panels:[] as Point[][]}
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
 const best:{panels:Point[][],cells:Cell[],orientation:'Portrait'|'Landscape'|null}={panels:[],cells:[],orientation:null}
 let neighbours=0
 function pack(w:number,h:number,direction:'Portrait'|'Landscape'){
  for(const mx of offsets(W,w,gap))for(const my of offsets(H,h,gap)){
   const grid:Point[][]=[],slots:Cell[]=[]
   let contacts=0
   const stride=1+Math.ceil(W/(w+gap)),occupied=new Set<number>()
   for(let row=0,b=top+my;b+h<=top+H;row++,b+=h+gap){
    for(let col=0,a=left+mx;a+w<=left+W;col++,a+=w+gap){
     const box=[[a,b],[a+w,b],[a+w,b+h],[a,b+h]]
     if(!fits(box))continue
     const key=stride*row+col
     contacts+=Number(occupied.has(key-1))+Number(occupied.has(key-stride))
     occupied.add(key)
     slots.push({row,col})
     grid.push(box.map(geo))
    }
   }
   if(grid.length>best.panels.length||grid.length===best.panels.length&&contacts>neighbours){
    best.panels=grid;best.cells=slots;best.orientation=direction;neighbours=contacts
   }
  }
 }
 if(p.orientation!=='Landscape')pack(width,height,'Portrait')
 if(p.orientation!=='Portrait')pack(height,width,'Landscape')
 return {gross,usable:area(safe),lines,alignment,...best}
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
