import {test} from 'node:test'
import assert from 'node:assert/strict'
import {demo} from '../src/project'
import {cabinet,fitsRail} from '../src/railLayout'
import {placementOptions} from '../src/railMoves'
import {buildCircuit,routeRows} from '../src/circuit'
import {automatic,routeIds} from '../src/circuitState'
import {filterSchedule,nextOpen,measurements,noFilters,type ScheduleFilter} from '../src/circuitMeasures'

const strings=[1,2].map(n=>({label:'PV'+n,cold:222,hot:176,hotVmp:150,size:4,power:1.76}))
const c=buildCircuit(strings,2,{
 ...automatic,auxiliary:true,links:routeIds.filter(v=>v!=='CT'&&v!=='AC-1'),
 lengths:{'BAT-2':20,'PV1-A':1.25,'AC-1':3,'PV2-B':3.5}
})
const ids=(filter:Partial<ScheduleFilter>)=>filterSchedule(c,{...noFilters,...filter}).map(r=>r.id)

test('search connections by either endpoint, technical labels, role and circuit',()=>{
 assert.deepEqual(ids({query:'  INv  mppt   2 solar '}),['PV2-B'])
 assert.deepEqual(ids({family:'storage',query:'busbar'}),['BAT-2','BAT-3'])
 assert.deepEqual(ids({family:'control',query:'measurement'}),['CT'])
 assert.deepEqual(ids({family:'ac',status:'open'}),['AC-1'])
 assert.deepEqual(ids({query:'no matching route'}),[])
 assert.equal(ids({}).length,c.routes.length)
})

test('measured runs exclude direct joints and open links while preserving saved lengths',()=>{
 assert.deepEqual(measurements(c.routes),{measured:2,total:19,metres:4.75})
 assert.deepEqual(ids({status:'measured'}),['PV1-A','PV2-B'])
 assert.equal(ids({status:'missing'}).length,17)
 assert.deepEqual(ids({family:'storage',status:'missing'}),['BAT-1','BAT-4'])
 assert.equal(c.state.lengths['AC-1'],3)
 assert.equal(routeRows(c).find(r=>r[0]==='BAT-2')?.at(-1),'')
})

test('find the next open connection, wrap and stop when only the current link is open',()=>{
 assert.equal(nextOpen(c,'INV')?.id,'AC-1')
 assert.equal(nextOpen(c,'AC-1')?.id,'CT')
 assert.equal(nextOpen(c,'CT')?.id,'AC-1')
 assert.equal(nextOpen({...c,routes:c.routes.filter(r=>r.id!=='CT')},'AC-1'),undefined)
 assert.equal(nextOpen(buildCircuit(strings,1,automatic),''),undefined)
})

test('slot choices offer same-width swaps within the row and reject partial overlaps',()=>{
 const rail=cabinet(demo,{strings})
 const current=rail.find(r=>r.id==='Q2')!,other=rail.find(r=>r.id==='S1')!
 const options=placementOptions(demo,rail,current)
 const swap=options[other.pos]
 assert.ok(swap.allowed)
 assert.equal(swap.swap,other.id)
 assert.deepEqual(swap.positions,{Q2:other.pos,S1:current.pos})
 assert.equal(options[other.pos+1].allowed,false)
 const dc=rail.find(r=>r.id==='D1')!
 const free=placementOptions(demo,rail,dc)[0]
 assert.equal(free.slot,1)
 assert.equal(free.positions.D1,demo.slots)
 for(const d of rail)for(const choice of placementOptions(demo,rail,d)){
  const p={...demo,positions:choice.positions}
  assert.equal(fitsRail(p,cabinet(p,{strings})),choice.allowed)
 }
})
