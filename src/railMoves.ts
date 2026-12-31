import {fitsRail,type Device} from './railLayout'
import type {Project} from './project'

// Slot numbers shown in the cabinet are one-based within the selected rail.
// A swap is atomic so a full bank never needs an intermediate empty position.
export function placementOptions(p:Project,rail:Device[],device:Device){
 return Array.from({length:p.slots-device.width+1},(_,index)=>{
  const pos=device.zone*p.slots+index
  const swap=rail.find(item=>item.id!==device.id&&item.zone===device.zone&&item.width===device.width&&item.pos===pos)
  const patch:Project['positions']={[device.id]:pos}
  if(swap)patch[swap.id]=device.pos
  const moved=rail.map(item=>Object.hasOwn(patch,item.id)?{...item,pos:patch[item.id]}:item)
  return {slot:index+1,swap:swap?.id,allowed:fitsRail(p,moved),positions:{...p.positions,...patch}}
 })
}
