import {cabinetFrame} from './cabinetFrame'
import {cabinet} from './railLayout'
import {routeCabinet} from './routing'
import type {Project} from './project'
import type {Simulation} from './simulation'

// Sharing avoids performing the identical geometric search separately in the
// 3D view, sidebar, issues list and inspector. Project state is immutable.
function solve(p:Project,s:Simulation){
 const frame=cabinetFrame(p,cabinet(p,s))
 return {frame,plan:routeCabinet(frame,s.circuit)}
}
const cache=new WeakMap<Project,WeakMap<Simulation,ReturnType<typeof solve>>>()
export function useRouting(p:Project,s:Simulation){
 let revisions=cache.get(p)
 if(!revisions){
  revisions=new WeakMap()
  cache.set(p,revisions)
 }
 const existing=revisions.get(s)
 if(existing)return existing
 const solution=solve(p,s)
 revisions.set(s,solution)
 return solution
}
