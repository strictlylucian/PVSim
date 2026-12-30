import {test} from 'node:test'
import assert from 'node:assert/strict'
import {layout,projection,validate,centerOf,marginCapacity} from '../src/geometry'
import {demo,projectSchema,weatherKey,type Project} from '../src/project'
import {atFace,migrateGeometry,setFace,editGeometry,loadFaces} from '../src/planes'
import {splitRoof} from '../src/ridge'
import {sunRay,shadows} from '../src/shading'
import {simulate} from '../src/simulation'
import {assignments} from '../src/stringPlan'

const split=editGeometry(demo,splitRoof(demo,0,50))
const opposite=atFace(split,1)
const data={key:weatherKey(opposite),hours:demo.weather!.hours.map(v=>Math.round(v*.7))}
const two:Project={...split,...setFace(split,1,{weather:data}),setback:1.2}
const grid=layout(two)
test('a small additional clearance identifies an entire row at risk without changing setbacks',()=>{
 const {geo}=projection(demo,demo.roofs[0])
 const strip=(half:number)=>[[-half,0],[half,0],[half,2.19],[-half,2.19]].map(geo)
 const p={...demo,holes:[],heights:[],roofs:[strip(4.65)]}
 assert.deepEqual(marginCapacity({...p,roofs:[strip(5)]},0),[5])
 assert.deepEqual(marginCapacity(p,0),[4])
 assert.deepEqual(marginCapacity(p,.05),[0])
 assert.equal(p.setback,.5)
})
test('a ridge preserves area, inherits tilt and reverses bearing with independent setbacks',()=>{
 validate(split.roofs,split.holes)
 assert.equal(opposite.azimuth,337)
 assert.equal(opposite.weather,null)
 assert.ok(Math.abs(layout(split).gross-layout(demo).gross)<.001)
 assert.equal(atFace(two,1).setback,.5)
 assert.equal(grid.parts[0].panels.length,4)
 assert.ok(grid.parts[1].panels.length>6)
 const modified=editGeometry(two,setFace(two,1,{pitch:45}))
 assert.equal(modified.pitch,25)
 assert.equal(simulate(modified,layout(modified)).yieldKwh,null)
})
test('v1 migration, removal and geometry edits keep matching settings',()=>{
 const {sections,heights,...legacy}=two
 const upgraded=projectSchema.parse(migrateGeometry(legacy))
 assert.equal(atFace(upgraded,1).azimuth,two.azimuth)
 assert.deepEqual(upgraded.heights,[0,0])
 assert.throws(()=>projectSchema.parse(migrateGeometry({...legacy,sections})))
 assert.throws(()=>projectSchema.parse({...two,heights:[]}))
 const kept=editGeometry({...two,heights:[1,2]},{roofs:[two.roofs[1]],holes:[two.holes[1]]})
 assert.equal(kept.azimuth,337)
 assert.equal(kept.weather?.key,data.key)
 assert.deepEqual(kept.heights,[2])
 const moved=editGeometry(kept,{holes:[kept.holes[0].slice()]})
 assert.deepEqual(moved.heights,[2])
 assert.deepEqual(moved.sections,[])
})
test('independent slopes get separate trackers with consistent energy and routing',()=>{
 const result=simulate(two,grid)
 assert.ok(result.valid)
 assert.deepEqual(result.strings.map(s=>s.size),result.faces.map(f=>f.count))
 assert.ok(result.faces.every(f=>f.energy>0))
 assert.ok(Math.abs(result.energy-result.faces.reduce((a,b)=>a+b.energy,0))<1e-6)
 assert.ok(result.energy>=result.demand)
 const routed=assignments(two,result,grid.panels)
 assert.deepEqual(routed.map(a=>a.center),result.indices.map(i=>centerOf(grid.panels[i])))
 for(const patch of [{split:3},{swaps:[[0,4] as [number,number]]}]){
  const mixed=simulate({...two,...patch},grid)
  assert.equal(mixed.coherent,false)
  assert.equal(mixed.valid,false)
  assert.equal(mixed.energy,0)
 }
})
test('a better second slope is actually selected on the map and in the schedule',()=>{
 const p={...two,weather:{key:weatherKey(two),hours:data.hours.map(v=>v*.5)},mode:'Manual' as const,count:5}
 const s=simulate(p,grid)
 assert.deepEqual(s.faces.map(f=>f.count),[0,5])
 assert.equal(s.indices[0],4)
 assert.deepEqual(assignments(p,s,grid.panels)[0].center,centerOf(grid.panels[4]))
})
test('direct sunlight must be loaded for raised obstructions and modelled loss conserves energy',()=>{
 const raised={...demo,heights:[3,3]}
 const roof=layout(raised)
 assert.equal(simulate(raised,roof).yieldKwh,null)
 const p={...raised,weather:{...demo.weather!,dni:demo.weather!.hours.map(()=>600)}}
 const unshaded=simulate(demo,roof),shaded=simulate(p,roof)
 assert.ok(shaded.shaded>0&&shaded.energy>0)
 assert.ok(Math.abs(unshaded.energy-shaded.energy-shaded.shaded)<1e-5)
 assert.equal(simulate({...p,heights:[0,0]},roof).energy,unshaded.energy)
})
test('a southern parapet blocks direct winter noon sun, never diffuse or northern light',()=>{
 const p={...demo,pitch:0,azimuth:180,center:[50,0] as [number,number]}
 const {geo}=projection(p,p.roofs[0])
 const square=(y:number)=>[[-3,y],[3,y],[3,y+1],[-3,y+1]].map(geo)
 const hours=Array<number>(8784).fill(0)
 hours[12]=700
 const weather={key:weatherKey(p),hours,dni:hours.map(v=>v?500:0)}
 const site={...p,weather,heights:[4]}
 const ray=sunRay(site,12)!
 assert.ok(ray.dy>0&&ray.incidence>.2&&ray.incidence<.4)
 assert.equal(sunRay(site,0),null)
 const roof=[[-6,-6],[6,-6],[6,6],[-6,6]].map(geo)
 const panel=[[-1,0],[1,0],[1,1],[-1,1]].map(geo)
 const loss=(y:number)=>shadows({...site,holes:[square(y)]},roof,[panel])![12]
 assert.ok(Math.abs(loss(2)-500*ray.incidence)<1e-6)
 assert.equal(loss(-3),0)
})
test('weather refresh deduplicates slopes and never mutates history',async t=>{
 const calls=t.mock.method(globalThis,'fetch',async()=>{
  const hours=demo.weather!.hours
  return Response.json({hourly:{global_tilted_irradiance:hours,direct_normal_irradiance:hours}})
 })
 const patch=await loadFaces({...split,sections:[...split.sections,...split.sections]})
 assert.equal(calls.mock.callCount(),2)
 assert.ok(patch.sections[0].weather?.dni)
 assert.equal(split.sections[0].weather,null)
})
