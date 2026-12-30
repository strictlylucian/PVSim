import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {demo,type Project} from '../src/project'
import {buildCircuit} from '../src/circuit'
import {cabinet,fitsRail} from '../src/railLayout'
import {cabinetFrame,type XYZ} from '../src/cabinetFrame'
import {cable,collides,type Spec} from '../src/cableGeometry'
import {routeCabinet} from '../src/routing'
import {stock,surgePath} from '../src/routePlan'

function design(p:Project,n=2){
 const strings=Array.from({length:n},(_,i)=>({label:'PV'+(i+1),size:5,cold:234,hot:180,hotVmp:165,power:2.2}))
 const frame=cabinetFrame(p,cabinet(p,{strings})),c=buildCircuit(strings,p.batteries,p.circuit)
 return {frame,c,...routeCabinet(frame,c)}
}
test('automatic DIN placements and routes cover the mounting and capacity matrix',()=>{
 let count=0
 for(const batteries of [1,2] as const)for(const slots of [12,18,24] as const)for(const auxiliary of [false,true]){
  if(slots===12&&auxiliary)continue
  for(const inverter of [900,1180,1270])for(const cabinet of [1000,1200,1450])
   for(const controller of ['Wall','DIN adapter'] as const)for(const n of [1,2]){
    const p={...demo,batteries,slots,mount:{inverter,cabinet,controller},positions:{},circuit:{...demo.circuit,auxiliary}}
    const {frame,c,wires,issues,joints}=design(p,n)
    assert.deepEqual(issues,[])
    assert.ok(fitsRail(p,frame.rail))
    assert.equal(Math.abs(frame.din('Q1')-frame.din('F1')),36)
    assert.equal(Math.abs(frame.din('D1')-frame.din('P1')),45)
    assert.equal(wires.filter(w=>w.id==='BAT-1').length,batteries*2)
    assert.equal(wires.filter(w=>w.id==='SENSE').length,batteries+1)
    assert.deepEqual(joints.map(r=>r.id),['BAT-2','BAT-3'])
    for(const r of c.routes){
     const group=wires.filter(w=>w.id===r.id)
     assert.ok(group.length||joints.includes(r),r.id)
     if(r.id.endsWith('-S'))assert.ok(surgePath(group)>0&&surgePath(group)<=500)
    }
    count++
   }
 }
 assert.equal(count,360)
})
test('all cables clear each other and follow circular bends at the requested radius',()=>{
 const {wires}=design({...demo,slots:18,circuit:{...demo.circuit,auxiliary:true}})
 wires.forEach((w,i)=>{
  for(const other of wires.slice(i+1))assert.equal(collides(w,other),false,w.id+' and '+other.id)
  for(let k=2;k<w.points.length;k++){
   const a=w.points[k-2],b=w.points[k-1],c=w.points[k]
   const area2=b.clone().sub(a).cross(c.clone().sub(a)).length()
   if(area2<.000001)continue
   const radius=a.distanceTo(b)*b.distanceTo(c)*c.distanceTo(a)/(2*area2)
   assert.ok(radius>=w.bend-.01,w.id+' radius '+radius)
  }
 })
})
test('model frame locates the paired MC4s, glands, battery posts, jacks and busbar joints',()=>{
 const {frame:f,wires}=design({...demo,slots:18,circuit:{...demo.circuit,auxiliary:true}})
 const at=(p:Vector3,xyz:XYZ)=>assert.ok(p.distanceTo(new Vector3(...xyz))<.0001)
 for(const n of [1,2] as const){
  const [minus,plus]=wires.filter(r=>r.id==='PV'+n+'-B')
  at(minus.points.at(-1)!,f.port('multi',`pv${n}a`))
  at(plus.points.at(-1)!,f.port('multi',`pv${n}b`))
  assert.equal(minus.colour,stock.return[2])
  assert.equal(plus.colour,stock.pv[2])
  assert.equal(plus.points.at(-1)!.z,n===1?45.8:18.8)
 }
 at(wires.find(r=>r.id==='AC-3')!.points.at(-1)!,f.port('multi','input'))
 at(wires.find(r=>r.id==='OUT-1')!.points[0],f.port('multi','out1'))
 at(wires.find(r=>r.id==='AUX-1')!.points[0],f.port('multi','out2'))
 at(wires.find(r=>r.id==='BAT-1')!.points[0],f.port('battery','right'))
 at(wires.find(r=>r.id==='METER')!.points[0],f.port('meter','network'))
 for(const polarity of ['P','N'] as const){
  const pairs=[[f.port('fuse',`right${polarity}`),f.port('bms',`left${polarity}`)],
   [f.port('bms',`right${polarity}`),f.port('bus',`left${polarity}`)]]
  for(const [a,b] of pairs)assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<.15)
 }
 assert.deepEqual(wires.filter(w=>w.ends.includes('Covered')).map(w=>w.id),['BAT-4','BAT-4','GX'])
})
test('manual moves and open circuits cannot leave floating surge branches',()=>{
 const off=design({...demo,circuit:{...demo.circuit,links:['PV1-S','AC-S','BAT-2']}})
 assert.deepEqual(off.wires,[])
 assert.equal(off.issues.length,2)
 assert.equal(off.joints.length,1)
 const moved=design({...demo,slots:24,positions:{P1:24}})
 assert.equal(moved.frame.rail.find(d=>d.id==='P1')!.pos,24)
 assert.ok(moved.issues.some(i=>i.id==='PV1-S'&&i.reason.includes('No tap')))
 assert.ok(!moved.wires.some(w=>w.id==='PV1-S'))
 assert.equal(design({...demo,positions:{M1:0}}).issues[0].id,'DIN')
 assert.deepEqual(design(demo,0).issues,[])
})
test('reject intersecting paths between samples, paths too tight for bends and parallel overlap',()=>{
 const spec:Spec={id:'CT',colour:0,diameter:6,control:true,bend:12,ends:['Entry','Jack']}
 const line=(a:XYZ,b:XYZ)=>cable(spec,[a,b])!
 const a=line([0,0,0],[100,0,0])
 assert.ok(collides(a,line([50,-100,0],[50,100,0])))
 assert.ok(collides(a,line([5,6,0],[150,6,0])))
 assert.ok(!collides(a,line([5,8,0],[150,8,0])))
 assert.equal(cable(spec,[[0,0,0],[10,0,0],[10,25,0]]),null)
})
