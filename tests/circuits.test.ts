import {test} from 'node:test'
import assert from 'node:assert/strict'
import {simulate} from '../src/simulation'
import {blank,demo,projectSchema,type Project} from '../src/project'
import {migrateGeometry} from '../src/planes'
import {routeRows,toggleRoute,routeLength} from '../src/circuit'
import {automatic,routeIds} from '../src/circuitState'
import {cabinet,fitsRail,materials} from '../src/electrical'
import {cadParts} from '../src/sceneCircuit'
import {readFileSync} from 'node:fs'
import models from '../src/models.json'

const base=simulate(demo,20)
test('auto layout, graph, CAD and DIN components agree for each array size',()=>{
 for(const p of [blank,{...demo,mode:'Manual' as const,count:4},demo]){
  const s=simulate(p,20)
  const {parts,routes}=s.circuit
  const ids=new Set(parts.map(v=>v.id))
  assert.equal(ids.size,parts.length)
  assert.equal(new Set(routes.map(r=>r.id)).size,routes.length)
  assert.ok(routes.every(r=>ids.has(r.from)&&ids.has(r.to)&&r.linked))
  assert.ok(parts.every(v=>routes.some(r=>r.from===v.id||r.to===v.id)))
  assert.ok(cabinet(p,s).every(v=>ids.has(v.id)))
  assert.ok(Object.keys(models).every(m=>ids.has(cadParts[m])))
  assert.equal(parts.filter(v=>v.kind==='array').length,s.strings.length)
  assert.equal(parts.filter(v=>v.kind==='inverter').length,1)
  assert.equal(routeRows(s.circuit).length,routes.length)
 }
})
test('auxiliary output reserves equipment, forces a wider rail and extends the schedule',()=>{
 const p={...demo,circuit:{...automatic,auxiliary:true}}
 const s=simulate(p,20)
 assert.deepEqual(new Set(s.circuit.routes.map(r=>r.id)),new Set(routeIds))
 assert.equal(fitsRail(p,cabinet(p,s)),false)
 const enlarged:Project={...p,slots:18}
 assert.ok(fitsRail(enlarged,cabinet(enlarged,s)))
 assert.ok(materials(enlarged,s).some(([name])=>String(name).startsWith('Q3')))
 assert.ok(routeRows(s.circuit).some(([id,from,to])=>id==='AUX-1'&&from==='AC OUT 2'&&to==='Q3'))
 assert.equal(s.energy,base.energy)
})
test('manual connection state pauses and restores the original forecast without changing placement',()=>{
 let s=simulate({...demo,circuit:{...automatic,links:[]}},20)
 for(const {id} of base.circuit.routes){
  assert.equal(s.valid,false)
  assert.equal(s.energy,0)
  assert.equal(s.savings,0)
  assert.deepEqual(s.indices,base.indices)
  s=simulate({...demo,circuit:toggleRoute(s.circuit,id)},20)
 }
 assert.ok(s.valid)
 assert.equal(s.energy,base.energy)
 assert.equal(s.openRoutes.length,0)
 const measured=routeLength(s.circuit,'PV1-A',7.6)
 const saved=projectSchema.parse(JSON.parse(JSON.stringify({...demo,circuit:measured})))
 const edited=simulate(saved,20)
 assert.equal(routeRows(edited.circuit)[0][5],'7.6')
 const opened=simulate({...saved,circuit:toggleRoute(edited.circuit,'PV1-A')},20)
 assert.deepEqual(opened.openRoutes.map(r=>r.id),['PV1-A'])
 assert.equal(routeRows(opened.circuit)[0][4],'Open')
 assert.equal(routeLength(opened.circuit,'PV1-A').lengths['PV1-A'],undefined)
})
test('legacy files adopt the original automatic circuit and malformed graphs are rejected',()=>{
 const {circuit,...old}=demo
 assert.deepEqual(projectSchema.parse(migrateGeometry(old)).circuit,automatic)
 const positions={INV:{x:22,y:18}}
 assert.deepEqual(projectSchema.parse({...demo,circuit:{...circuit,positions}}).circuit.positions,positions)
 for(const patch of [{links:['bad']},{links:['PV1-A','PV1-A']},{lengths:{CT:-1}},{positions:{D1:{x:Infinity,y:9}}}]){
  assert.throws(()=>projectSchema.parse({...demo,circuit:{...circuit,...patch}}))
 }
})
test('user interface and exported reports omit generic planning notices',()=>{
 for(const file of ['CircuitEditor','App','Review','BuildCircuit','Workspace','Scene','ElectricalPanel']){
  const source=readFileSync('src/'+file+'.tsx','utf8')
  assert.doesNotMatch(source,/planning diagram only|concept (design )?only|qualified review|planning estimate only|visual fit study only|preliminary only/i)
 }
})
