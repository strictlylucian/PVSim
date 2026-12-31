import {automatic} from './circuitState'
import {getWeather,weatherKey,type Project,type Plane} from './project'

export function primary({pitch,azimuth,setback,weather,rowEdge}:Plane):Plane{
 return {pitch,azimuth,setback,weather,rowEdge}
}
export function atFace(p:Project,index:number):Project{
 if(index===0)return p
 if(!p.sections[index-1])throw Error('Missing settings for roof '+(index+1))
 return {...p,...primary(p.sections[index-1])}
}
export function setFace(p:Project,index:number,patch:Partial<Plane>):Partial<Project>{
 if(index===0)return patch
 return {sections:p.sections.map((plane,i)=>i===index-1?{...plane,...patch}:plane)}
}

// Original project files applied one slope to every face and used exclusion-only obstacles.
export function migrateGeometry(value:unknown){
 if(!value||typeof value!=='object')return value
 const legacy=value as Project
 if(legacy.version!==1||!Array.isArray(legacy.roofs)||!Array.isArray(legacy.holes))return value
 const migrated=Object.hasOwn(value,'circuit')?legacy:{...legacy,circuit:automatic}
 if('sections' in value||'heights' in value)return migrated
 return {...migrated,sections:legacy.roofs.slice(1).map(()=>primary(legacy)),heights:legacy.holes.map(()=>0)}
}

export function editGeometry(p:Project,patch:Partial<Project>):Project{
 const next={...p,...patch}
 if(patch.roofs&&!patch.sections){
  const planes=next.roofs.map((r,i)=>{
   const old=p.roofs.indexOf(r)
   if(old>=0)return primary(atFace(p,old))
   if(i<p.roofs.length){
    const face=primary(atFace(p,i))
    if(r.length!==p.roofs[i].length&&face.rowEdge)face.rowEdge=undefined
    return face
   }
   return {...primary(p),rowEdge:undefined}
  })
  if(planes.length)Object.assign(next,planes[0])
  else next.rowEdge=undefined
  if('rowEdge' in patch)next.rowEdge=patch.rowEdge
  next.sections=planes.slice(1)
 }
 if(patch.holes){
  next.heights=next.holes.map((h,i)=>{
   const old=p.holes.indexOf(h)
   if(old>=0)return p.heights[old]
   return i<p.heights.length?p.heights[i]:0
  })
 }
 return next
}

export async function loadFaces(p:Project,signal?:AbortSignal){
 const results=new Map<string,Plane['weather']>()
 const planes=[primary(p),...p.sections.map(primary)]
 for(const face of planes){
  signal?.throwIfAborted()
  const input={...p,...face}
  const id=weatherKey(input)
  if(!results.has(id))results.set(id,await getWeather(input,signal))
  face.weather=results.get(id)!
 }
 return {weather:planes[0].weather,sections:planes.slice(1)}
}
