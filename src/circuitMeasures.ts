import {isBusbarJoint,families,type Circuit,type Family,type Route} from './circuit'

export type ScheduleFilter={query:string,family:Family|'all',status:'all'|'linked'|'open'|'missing'|'measured'}
export const noFilters:ScheduleFilter={query:'',family:'all',status:'all'}
export {isBusbarJoint}

export function measurements(routes:Route[]){
 const cables=routes.filter(r=>r.linked&&!isBusbarJoint(r))
 const measured=cables.filter(r=>r.length!==undefined)
 return {measured:measured.length,total:cables.length,metres:measured.reduce((n,r)=>n+r.length!,0)}
}

export function filterSchedule(c:Circuit,{query,family,status}:ScheduleFilter){
 const parts=new Map(c.parts.map(p=>[p.id,p.name]))
 const words=query.trim().toLowerCase().split(/\s+/)
 return c.routes.filter(r=>{
  if(family!=='all'&&family!==r.family)return false
  if(status==='linked'&&!r.linked||status==='open'&&r.linked)return false
  if(status==='missing'&&(!r.linked||r.length!==undefined||isBusbarJoint(r)))return false
  if(status==='measured'&&(!r.linked||r.length===undefined||isBusbarJoint(r)))return false
  const fields=[r.id,r.start,r.end,r.role,families[r.family],r.from,r.to,parts.get(r.from),parts.get(r.to),isBusbarJoint(r)?'busbar':'']
  const searchable=fields.join(' ').toLowerCase()
  return words.every(word=>searchable.includes(word))
 })
}

export function nextOpen(c:Circuit,id:string){
 const current=c.routes.findIndex(r=>r.id===id)
 if(current<0)return c.routes.find(r=>!r.linked)
 return [...c.routes.slice(current+1),...c.routes.slice(0,current)].find(r=>!r.linked)
}
