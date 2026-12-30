import type {Project,Point} from './project'
import {sequence} from './arrayPlan'
import {centerOf} from './geometry'
import type {Simulation} from './simulation'

export function assignments(p:Project,s:Simulation,grid:Point[][]){
 const selected=s.indices.map(i=>grid[i])
 const first=s.strings[0]?.size
 const order=sequence(selected.map((_,i)=>i),p.swaps)
 return order.map((i,index)=>({
  name:'M'+String(i+1).padStart(2,'0'),center:centerOf(selected[i]),
  tracker:index<first?'PV1':'PV2',sequence:index<first?index+1:index-first+1
 }))
}
