import {featureCollection,intersect,polygon} from '@turf/turf'
import {projection,validate} from './geometry'
import {atFace,primary,setFace} from './planes'
import type {Project,Point} from './project'

// Split in roof coordinates along a constant elevation, perpendicular to downhill.
export function splitRoof(p:Project,index:number,percent:number):Partial<Project>{
 const ring=p.roofs[index]
 const face=atFace(p,index)
 const {local,geo}=projection(face,ring)
 const points=ring.map(local)
 const ys=points.map(pt=>pt[1])
 const min=Math.min(...ys),max=Math.max(...ys)
 const ridge=min+(max-min)*percent/100
 const outline=polygon([[...points,points[0]]])
 const width=Math.max(...points.map(([x])=>Math.abs(x)))+1
 function part(start:number,end:number){
  const box=polygon([[[-width,start],[width,start],[width,end],[-width,end],[-width,start]]])
  const piece=intersect(featureCollection([outline,box]))
  if(piece?.geometry.type!=='Polygon'||piece.geometry.coordinates.length!==1){
   throw Error('This split creates disconnected pieces. Move the ridge or draw the faces separately.')
  }
  return piece.geometry.coordinates[0].slice(0,-1).map(geo) as Point[]
 }
 const roofs=p.roofs.slice()
 roofs[index]=part(ridge,max+1)
 roofs.push(part(min-1,ridge))
 validate(roofs,p.holes)
 const opposite={...primary(face),rowEdge:undefined,azimuth:(face.azimuth+180)%360,weather:null}
 const reset=setFace(p,index,{rowEdge:undefined})
 return {...reset,split:null,roofs,sections:[...(reset.sections??p.sections),opposite]}
}
