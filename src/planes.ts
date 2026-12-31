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

export type SunlightCache=Map<string,NonNullable<Plane['weather']>>
type Capacity={capacity:number}
function usable(data:Plane['weather']|undefined,direct:boolean){
 return data&&(!direct||data.dni)&&data.hours.some(value=>value>0)
}
export function sunlightPlan(p:Project,faces:Capacity[]){
 const direct=p.heights.some(Boolean)
 const keys=faces.map(({capacity},i)=>capacity?weatherKey(atFace(p,i)):null)
 const ready=keys.every((key,i)=>{
  if(!key)return true
  const {weather}=atFace(p,i)
  return weather?.key===key&&usable(weather,direct)
 })
 return {keys,direct,ready,signature:JSON.stringify([keys,direct])}
}
type RequestPlan=ReturnType<typeof sunlightPlan>

function remember(cache:SunlightCache,data:NonNullable<Plane['weather']>){
 cache.set(data.key,data)
 if(cache.size>24)cache.delete(cache.keys().next().value!)
}

// Cache a completed direction even when a later direction fails. A retry only needs the rest.
export async function collectSunlight(p:Project,plan:RequestPlan,cache:SunlightCache,signal?:AbortSignal,refresh=false){
 signal?.throwIfAborted()
 const results:SunlightCache=new Map()
 if(!refresh){
  for(const {weather} of [p,...p.sections]){
   if(!weather||!usable(weather,plan.direct))continue
   results.set(weather.key,weather)
   if(!cache.has(weather.key))remember(cache,weather)
  }
 }
 for(const [i,key] of plan.keys.entries()){
  if(!key||results.has(key))continue
  const saved=cache.get(key)
  if(!refresh&&saved&&usable(saved,plan.direct)){
   results.set(key,saved)
   continue
  }
  const data=await getWeather(atFace(p,i),signal)
  signal?.throwIfAborted()
  if(!usable(data,plan.direct))throw Error('Open-Meteo returned no usable sunlight for roof '+(i+1)+'. Check the site and slope.')
  results.set(key,data)
  remember(cache,data)
 }
 return {plan,results}
}
export type SunlightResult=Awaited<ReturnType<typeof collectSunlight>>

// Merge only weather into the latest revision, preserving edits made while the request ran.
export function withSunlight(p:Project,{plan,results}:SunlightResult):Project{
 if(plan.direct!==p.heights.some(Boolean)||plan.keys.length!==1+p.sections.length)return p
 const planes=[primary(p),...p.sections.map(primary)]
 let changed=false
 for(const [i,key] of plan.keys.entries()){
  if(!key)continue
  if(weatherKey(atFace(p,i))!==key)return p
  const data=results.get(key)
  if(!data||data.key!==key)throw Error('Sunlight data does not match the requested roof.')
  if(data===planes[i].weather)continue
  planes[i].weather=data
  changed=true
 }
 return changed?{...p,weather:planes[0].weather,sections:planes.slice(1)}:p
}
export async function loadFaces(p:Project,signal?:AbortSignal){
 const all=[p,...p.sections].map(()=>({capacity:1}))
 const data=await collectSunlight(p,sunlightPlan(p,all),new Map(),signal,true)
 const {weather,sections}=withSunlight(p,data)
 return {weather,sections}
}
