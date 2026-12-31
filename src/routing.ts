import {isBusbarJoint} from './circuitMeasures'
import {planner} from './routePlan'
import {arrayRoutes,acRoutes} from './powerRoutes'
import {storageRoutes,dataRoutes} from './serviceRoutes'
import type {Frame} from './cabinetFrame'
import type {Circuit} from './circuit'

export function routeCabinet(f:Frame,c:Circuit){
 const {offer,wires,issues}=planner(f,c)
 storageRoutes(f,offer)
 acRoutes(f,offer)
 arrayRoutes(f,offer)
 dataRoutes(f,offer)
 const joints=c.routes.filter(r=>r.linked&&isBusbarJoint(r))
 return {wires,issues,joints}
}
export type Routing=ReturnType<typeof routeCabinet>
