import {test} from 'node:test'
import assert from 'node:assert/strict'
import {collectSunlight,primary,sunlightPlan,withSunlight} from '../src/planes'
import {demo,weatherKey} from '../src/project'
import {planArray} from '../src/arrayPlan'

const available={capacity:4}
const blocked={capacity:0}
const hours=demo.weather!.hours
function sunlight(data=hours){
 return Response.json({hourly:{global_tilted_irradiance:data,direct_normal_irradiance:data}})
}

test('only active roof directions require sunlight, with one download per missing direction',async t=>{
 const calls=t.mock.method(globalThis,'fetch',async()=>sunlight())
 const east={...primary(demo),azimuth:90,weather:null}
 const p={...demo,sections:[east,east,{...east,pitch:52}]}
 const faces=[available,available,available,blocked]
 const plan=sunlightPlan(p,faces)
 assert.equal(plan.ready,false)
 const loaded=withSunlight(p,await collectSunlight(p,plan,new Map()))
 assert.equal(calls.mock.callCount(),1)
 assert.equal(loaded.weather,p.weather)
 assert.equal(loaded.sections[0].weather,loaded.sections[1].weather)
 assert.equal(loaded.sections[2].weather,null)
 assert.equal(sunlightPlan(loaded,faces).ready,true)
 assert.equal(sunlightPlan(loaded,[blocked,blocked,blocked,blocked]).ready,true)
})

test('new raised obstructions require direct sunlight even with matching tilted irradiance',async t=>{
 const calls=t.mock.method(globalThis,'fetch',async()=>sunlight())
 const p={...demo,heights:[1]}
 const cache=new Map([[weatherKey(p),demo.weather!]])
 const plan=sunlightPlan(p,[available])
 assert.equal(plan.ready,false)
 assert.equal(sunlightPlan(demo,[available]).ready,true)
 const result=await collectSunlight(p,plan,cache)
 assert.equal(calls.mock.callCount(),1)
 assert.ok(withSunlight(p,result).weather?.dni)
 assert.equal(withSunlight(demo,result),demo)
})

test('weather arriving after an edit preserves the latest values and rejects changed directions',async t=>{
 t.mock.method(globalThis,'fetch',async()=>sunlight())
 const p={...demo,pitch:42}
 const plan=sunlightPlan(p,[available])
 const edited={...p,reviewed:['checked'],rowEdge:2,notes:'keep',gap:50}
 assert.equal(sunlightPlan(edited,[{capacity:8}]).signature,plan.signature)
 assert.equal(planArray(p,8,3,10,1200).requested,0)
 const cache=new Map()
 const result=await collectSunlight(p,plan,cache)
 const loaded=withSunlight(edited,result)
 assert.deepEqual({...loaded,weather:p.weather},edited)
 assert.ok(planArray(loaded,8,3,10,1200).requested>0)
 assert.equal(withSunlight(demo,result),demo)
 const returned={...loaded,pitch:demo.pitch}
 const saved=await collectSunlight(returned,sunlightPlan(returned,[available]),cache)
 assert.equal(withSunlight(returned,saved).weather,demo.weather)
})

test('failed directions can be retried without refetching completed directions',async t=>{
 let count=0
 t.mock.method(globalThis,'fetch',async()=>++count===2?new Response(null,{status:503}):sunlight())
 const p={...demo,weather:null,sections:[{...primary(demo),azimuth:80,weather:null}]}
 const cache=new Map()
 const plan=sunlightPlan(p,[available,available])
 await assert.rejects(collectSunlight(p,plan,cache),/503/)
 assert.equal(cache.size,1)
 const loaded=withSunlight(p,await collectSunlight(p,plan,cache))
 assert.equal(count,3)
 assert.ok(loaded.weather&&loaded.sections[0].weather)
})

test('empty or cancelled results never enter the sunlight cache',async t=>{
 const controller=new AbortController()
 const cache=new Map()
 const p={...demo,weather:null}
 const plan=sunlightPlan(p,[available])
 let count=0
 t.mock.method(globalThis,'fetch',async()=>{
  if(++count===1)return sunlight(hours.map(()=>0))
  controller.abort()
  return sunlight()
 })
 await assert.rejects(collectSunlight(p,plan,cache),/no usable sunlight/)
 await assert.rejects(collectSunlight(p,plan,cache,controller.signal),{name:'AbortError'})
 assert.equal(cache.size,0)
})
