import type {Project} from './project'
import type {ArrayPlan} from './arrayPlan'
import type {Layout} from './geometry'
import {atFace} from './planes'
import {shadows} from './shading'

export function production(p:Project,layout:Layout|number,plan:ArrayPlan){
 const {trackers,positions,faces,scale}=plan
 const channels=trackers.map(t=>Array.from(new Set(t.map(i=>positions[i])),index=>{
  const selected=t.filter(i=>positions[i]===index)
  const face=faces[index]
  if(typeof layout==='number'&&p.heights.some(Boolean))throw Error('Shading requires panel geometry.')
  const shade=typeof layout==='number'?null:shadows(atFace(p,index),p.roofs[index],selected.map(i=>layout.panels[i]))
  return {face,shade,factor:scale*selected.length}
 }))
 const totals={clipped:0,shaded:0}
 const hourly=Array.from({length:8784},(_,hour)=>{
  const raw=channels.map(parts=>parts.reduce((sum,item)=>{
   const {face,shade,factor}=item
   const blocked=shade?shade[hour]*factor:0
   face.shade+=blocked
   totals.shaded+=blocked
   return sum+Math.max(0,face.hours![hour]*factor-blocked)
  },0))
  const capped=raw.map(v=>Math.min(v,3))
  const sum=capped[0]+capped[1]
  const output=Math.min(5.2,sum)
  totals.clipped+=raw[0]+raw[1]-output
  // Attribute shared output clipping in proportion to each tracker's power.
  if(output)channels.forEach((parts,i)=>{
   if(!capped[i])return
   const share=output*capped[i]/sum/raw[i]
   for(const {face,shade,factor} of parts){
    face.energy+=share*factor*(face.hours![hour]-(shade?shade[hour]:0))
   }
  })
  return output
 })
 return {...totals,hourly}
}
