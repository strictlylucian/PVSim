import {booleanIntersects,polygon} from '@turf/turf'
import {projection} from './geometry'
import type {Point,Project} from './project'

const rad=Math.PI/180
// NOAA fractional-year approximation at the midpoint of the preceding UTC hour (2024).
export function sunRay(p:Project,i:number){
 const [lat,lon]=p.center
 const g=2*Math.PI/366*((i-.5)/24-.5)
 const C=Math.cos,S=Math.sin
 const d=.006918-.399912*C(g)+.070257*S(g)-.006758*C(2*g)+.000907*S(2*g)-.002697*C(3*g)+.00148*S(3*g)
 const eq=229.18*(.000075+.001868*C(g)-.032077*S(g)-.014615*C(2*g)-.040849*S(2*g))
 const h=((i-.5)%24*15+lon+eq/4-180)*rad
 const east=-C(d)*S(h),north=C(lat*rad)*S(d)-S(lat*rad)*C(d)*C(h)
 const up=S(lat*rad)*S(d)+C(lat*rad)*C(d)*C(h)
 const a=p.azimuth*rad,t=p.pitch*rad
 const down=east*S(a)+north*C(a),across=-east*C(a)+north*S(a)
 const incidence=up*C(t)+down*S(t)
 if(up<=0||incidence<=0)return null
 // Roof coordinates travelled by a ray per vertical metre above the sloping surface.
 return {dx:across*C(t)/incidence,dy:down/incidence,incidence}
}
type Edge={x:number,y:number,u:number,v:number,height:number}
function occluded(x:number,y:number,dx:number,dy:number,edges:Edge[]){
 for(const edge of edges){
  const det=dx*edge.v-dy*edge.u
  if(Math.abs(det)<1e-10)continue
  const rx=edge.x-x,ry=edge.y-y
  const distance=(rx*edge.v-ry*edge.u)/det
  if(distance<0||distance>edge.height)continue
  const t=(rx*dy-ry*dx)/det
  if(t>=0&&t<=1)return true
 }
 return false
}
const shape=(r:Point[])=>polygon([[...r,r[0]]])
export function panelSamples(points:number[][]){
 const [[x,y],[a,b],,[c,d]]=points
 const fractions=[1/6,.5,5/6]
 return fractions.flatMap(u=>fractions.map(v=>[x+(a-x)*u+(c-x)*v,y+(b-y)*u+(d-y)*v]))
}
export function shadows(p:Project,roof:Point[],panels:Point[][]){
 if(!panels.length||!p.heights.some(h=>h>0))return null
 const {local}=projection(p,roof)
 const edges:Edge[]=[]
 p.holes.forEach((h,i)=>{
  const height=p.heights[i]
  if(!height||!booleanIntersects(shape(h),shape(roof)))return
  const points=h.map(local)
  points.forEach(([x,y],j)=>{
   const [a,b]=points[(j+1)%points.length]
   edges.push({x,y,u:a-x,v:b-y,height})
  })
 })
 if(!edges.length)return null
 const weather=p.weather
 if(!weather?.dni)throw Error('Load direct sunlight data to estimate shadows.')
 const samples=panels.flatMap(panel=>panelSamples(panel.map(local)))
 return weather.dni.map((dni,i)=>{
  if(!dni||!weather.hours[i])return 0
  const ray=sunRay(p,i)
  if(!ray)return 0
  let blocked=0
  for(const [x,y] of samples)if(occluded(x,y,ray.dx,ray.dy,edges))blocked++
  return Math.min(weather.hours[i],dni*ray.incidence)*blocked/samples.length
 })
}
