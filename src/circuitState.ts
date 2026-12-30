import {z} from 'zod'

export const routeIds=['PV1-A','PV1-B','PV1-S','PV2-A','PV2-B','PV2-S','AC-1','AC-2','AC-3','AC-S','OUT-1','OUT-2','AUX-1','AUX-2','BAT-1','BAT-2','BAT-3','BAT-4','CT','METER','SENSE','BMS','GX'] as const
const id=z.enum(routeIds)
export const circuitSchema=z.object({
 auxiliary:z.boolean(),
 positions:z.record(z.string().max(24),z.object({x:z.number().min(-100000).max(100000),y:z.number().min(-100000).max(100000)})).optional(),
 links:z.array(id).max(routeIds.length).refine(list=>new Set(list).size===list.length).nullable(),
 lengths:z.partialRecord(id,z.number().positive().max(5000))
})
export type CircuitState=z.infer<typeof circuitSchema>
export type RouteId=typeof routeIds[number]
export const automatic:CircuitState={auxiliary:false,links:null,lengths:{}}
