import type {Project} from './project'
import {editGeometry} from './planes'
import {centerOf,validate} from './geometry'

const layoutInputs=new Set(['module','custom','gap','rowEdge','orientation','pitch','azimuth','setback','roofs','holes','weather','devices','annualKwh','target','mode','count','loss','sections','heights','cold','hot','float'])
export function updateDesign(p:Project,patch:Partial<Project>){
 const keys=Object.keys(patch) as (keyof Project)[]
 if(keys.every(k=>p[k]===patch[k]))return p
 const merged=editGeometry(p,patch)
 if(keys.some(k=>layoutInputs.has(k)))merged.swaps=[]
 const movedOnly=patch.circuit&&patch.circuit.positions!==p.circuit.positions&&keys.length===1
  &&patch.circuit.links===p.circuit.links&&patch.circuit.lengths===p.circuit.lengths&&patch.circuit.auxiliary===p.circuit.auxiliary
 const administrative=keys.every(k=>k==='notes'||k==='name'||k==='reviewed'||k==='cost'||k==='proposal'||k==='standing'||k==='price'||k==='feed'||p[k]===patch[k])
 if(!administrative&&!movedOnly)merged.reviewed=[]
 if(patch.roofs?.length&&!p.roofs.length&&!patch.center)merged.center=centerOf(patch.roofs[0])
 if(patch.roofs||patch.holes)validate(merged.roofs,merged.holes)
 return merged
}
export type History={past:Project[],present:Project,future:Project[]}
export function begin(present:Project):History{return {past:[],present,future:[]}}
export function record(h:History,project:Project,continueEdit=false):History{
 if(project===h.present)return h
 return {past:continueEdit&&h.past.length?h.past:[...h.past.slice(-34),h.present],present:project,future:[]}
}
export function undo(h:History):History{
 if(!h.past.length)return h
 return {past:h.past.slice(0,-1),present:h.past.at(-1)!,future:[h.present,...h.future]}
}
export function redo(h:History):History{
 if(!h.future.length)return h
 return {past:[...h.past,h.present],present:h.future[0],future:h.future.slice(1)}
}
