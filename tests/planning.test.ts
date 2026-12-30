import {test} from 'node:test'
import assert from 'node:assert/strict'
import {layout,validate,projection} from '../src/geometry'
import {demo,blank,pv,projectSchema,type Project,type Point} from '../src/project'
import {annual} from '../src/devices'
import {simulate} from '../src/simulation'
import {cabinet,fitsRail,review,materials,circuits} from '../src/electrical'
import {booleanIntersects,polygon} from '@turf/turf'
import {readFileSync} from 'node:fs'
import models from '../src/models.json'

const original=layout(demo)
const s=simulate(demo,original.panels.length)
test('roof areas, exclusion clearance and module dimensions',()=>{
 validate(demo.roofs,demo.holes)
 const full=layout({...demo,holes:[]})
 assert.ok(full.usable>original.usable&&original.usable<original.gross)
 assert.ok(full.panels.length>original.panels.length)
 const {local}=projection(demo,demo.roofs[0])
 const polygonOf=(p:Point[])=>polygon([[...p,p[0]]])
 for(const box of original.panels){
  for(const h of demo.holes)assert.equal(booleanIntersects(polygonOf(box),polygonOf(h)),false)
  const [a,b,c]=box.map(local)
  const distance=(x:number[],y:number[])=>Math.hypot(x[0]-y[0],x[1]-y[1])
  assert.ok(Math.abs(distance(a,b)*distance(b,c)-1.134*1.762)<.0001)
 }
})
test('overlaps, crossing edges, orphan obstructions and oversized imports fail',()=>{
 assert.throws(()=>validate([...demo.roofs,...demo.roofs],[]))
 const [a,b,c,d]=demo.roofs[0]
 assert.throws(()=>validate([[a,c,b,d]],[]))
 assert.throws(()=>validate([],demo.holes))
 assert.throws(()=>validate([[[0,0],[0,1],[1,0]]],[]))
})
test('larger setbacks cannot create unbounded arrays',()=>{
 const empty=layout({...demo,setback:5})
 assert.ok(empty.panels.length<original.panels.length)
 assert.equal(layout(blank).usable,0)
})
test('equipment based sizing follows quantities',()=>{
 assert.equal(annual([{id:'custom-1',name:'Pump',watts:500,hours:2,qty:3}]),1095)
 assert.equal(simulate(blank,12).count,0)
 assert.ok(s.valid)
 assert.equal(s.count,8)
 assert.equal(s.strings.length,2)
 assert.equal(s.power,3.52)
 const reduced=simulate({...demo,devices:demo.devices.slice(0,3)},20)
 assert.ok(reduced.required<s.required)
 assert.equal(simulate(demo,4).count,4)
 assert.equal(simulate(demo,4).checks[5][1],false)
})
test('hourly totals, import and stored energy obey energy balances',()=>{
 assert.ok(Math.abs(s.monthly.reduce((a,b)=>a+b)-s.energy)<1e-6)
 assert.ok(s.used<=s.demand&&s.used+s.sold<=s.energy&&s.sold>=0)
 assert.ok(s.used>=simulate({...demo,batteries:1},30).used)
 const stale=simulate({...demo,pitch:50},50)
 assert.equal(stale.yieldKwh,null)
 assert.equal(stale.energy,0)
})
test('impossible series, under-voltage, over-voltage and overcurrent block forecasts',()=>{
 for(const patch of [{split:15},{count:2},{count:20},{count:8,split:7,cold:-45},{count:8,split:7,float:45},
 {module:'Custom',custom:{...pv(demo),imp:13,isc:17}}] as Partial<Project>[]){
  const result=simulate({...demo,mode:'Manual',...patch},30)
  assert.equal(result.valid,false)
  assert.equal(result.energy,0)
 }
})
test('manual split uses both channels and wiring labels match equipment schedule',()=>{
 const manual=simulate({...demo,split:3},20)
 assert.deepEqual(manual.strings.map(v=>v.size),[3,5])
 assert.ok(manual.valid)
 assert.ok(circuits(s).some(([source])=>source==='D2'))
 assert.ok(materials(demo,s).some(([name])=>String(name).startsWith('D2')))
})
test('rail limits and segregation enforced',()=>{
 const rail=cabinet(demo,s)
 assert.ok(fitsRail(demo,rail))
 for(const pos of [1,11,12]){
  const next={...demo,positions:{M1:pos}}
  assert.equal(fitsRail(next,cabinet(next,s)),false)
 }
})
test('regional review and project file round trip',()=>{
 assert.notDeepEqual(review(demo),review(blank))
 assert.deepEqual(projectSchema.parse(JSON.parse(JSON.stringify(demo))),demo)
 for(const patch of [{pitch:90},{devices:[{...demo.devices[0],id:'bad'}]},{module:'bad'},{weather:{key:'',hours:[5]}}])
  assert.throws(()=>projectSchema.parse({...demo,...patch}))
})
test('source model files converted to GLB with metric transform',()=>{
 for(const id of Object.keys(models)){
  const data=readFileSync('public/cad/'+id+'.glb')
  assert.equal(data.toString('ascii',0,4),'glTF')
  const json=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
  assert.equal(json.nodes[0].matrix[0],.001)
  assert.ok(json.meshes.length>10)
 }
})
import {assignments} from '../src/stringPlan'
test('module ordering is reversible and preserves one assignment per module',()=>{
 const swap:Project={...demo,swaps:[[0,4]]}
 const order=assignments(swap,s,original.panels)
 assert.equal(order[0].name,'M05')
 assert.equal(order[4].name,'M01')
 assert.equal(new Set(order.map(item=>item.name)).size,s.count)
})
test('demand sizing respects startup and power limits',()=>{
 const small=simulate({...demo,devices:[demo.devices[0]]},30)
 assert.equal(small.count,3)
 assert.ok(small.valid)
 const large=simulate({...demo,devices:[{...demo.devices[0],qty:99}]},30)
 assert.equal(large.count,12)
 assert.ok(large.valid&&large.count<large.required)
})
