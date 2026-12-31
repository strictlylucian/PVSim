import {test} from 'node:test'
import assert from 'node:assert/strict'
import {booleanPointInPolygon,polygon} from '@turf/turf'
import {layout,projection,validate} from '../src/geometry'
import {atFace} from '../src/planes'
import {demo,projectSchema,type Project,type Point} from '../src/project'
import {snapToFace,divideFace,hipRoof,type Crease} from '../src/slopeSplit'
import {sharedLines,moveJoint,insertJoint,removeJoint} from '../src/roofJoints'

const horizontal={...demo,pitch:0,azimuth:180}
const {geo,local}=projection(horizontal,demo.roofs[0])
const rectangle=(w:number,h:number)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(geo)
const p:Project={...demo,roofs:[rectangle(8,5)],holes:[],heights:[],rowEdge:1}
function split(site:Project,a:number[],b:number[],kind:Crease='Ridge'){
 const first=snapToFace(site,0,geo(a)),second=snapToFace(site,0,geo(b))
 const {patch}=divideFace(site,0,first,second,kind)
 return {...site,...patch}
}
function checkFaces(site:Project){
 const grid=layout(site)
 projectSchema.parse(site)
 validate(site.roofs,site.holes)
 const outlines=site.roofs.map(r=>polygon([[...r,r[0]]]))
 for(const [i,f] of grid.parts.entries()){
  for(const panel of f.panels){
   for(const pt of panel){
    assert.ok(booleanPointInPolygon(pt,outlines[i],{ignoreBoundary:true}))
    assert.equal(outlines.filter(poly=>booleanPointInPolygon(pt,poly)).length,1)
   }
  }
 }
}
test('ridge snaps to both edges, sets downhill bearings and keeps modules away from the apex',()=>{
 const site=split(p,[-8.15,1],[7.75,1])
 checkFaces(site)
 assert.equal(site.azimuth,0)
 assert.equal(atFace(site,1).azimuth,180)
 assert.equal(site.weather,null)
 assert.equal(site.rowEdge,undefined)
 assert.equal(sharedLines(site.roofs).length,1)
 const grid=layout(site)
 for(const [i,face] of grid.parts.entries()){
  assert.ok(face.panels.length)
  for(const point of face.panels.flat()){
   const y=local(point)[1]
   assert.ok((y-1)*(i===0?-1:1)>=p.setback*Math.cos(p.pitch*Math.PI/180)-1e-5)
  }
 }
 const reverse=split(p,[8,1],[-8,1])
 assert.equal(reverse.azimuth,180)
 assert.equal(atFace(reverse,1).azimuth,0)
})
test('an angled crease supports hip, valley and independent manual bearings',()=>{
 const hip=split(p,[-2,-5],[8,5],'Hip')
 const valley=split(p,[-2,-5],[8,5],'Valley')
 // The first triangle is bounded by the eastern eave.
 assert.equal(hip.azimuth,90)
 assert.equal(atFace(hip,1).azimuth,180)
 assert.equal(valley.azimuth,180)
 assert.equal(atFace(valley,1).azimuth,90)
 const manual=split(p,[-2,-5],[8,5],'Boundary')
 assert.deepEqual([manual.azimuth,atFace(manual,1).azimuth],[p.azimuth,p.azimuth])
 checkFaces(hip)
 checkFaces(valley)
})
test('reject a cut along one edge, outside a concavity, or with coincident endpoints',()=>{
 assert.throws(()=>split(p,[-8,2],[-8,3]))
 assert.throws(()=>split(p,[-8,2],[-8,2]))
 const notch=[[-8,-5],[8,-5],[8,5],[2,5],[2,0],[-2,0],[-2,5],[-8,5]].map(geo)
 assert.throws(()=>split({...p,roofs:[notch]},[-2,3],[2,3]))
})
test('hip preset partitions a rectangle and a square without crossing an apex',()=>{
 for(const w of [5,8]){
  const source={...p,roofs:[rectangle(w,5)]}
  const site={...source,...hipRoof(source,0)}
  assert.equal(site.roofs.length,4)
  assert.deepEqual([site.azimuth,...site.sections.map(f=>f.azimuth)],[0,90,180,270])
  assert.equal(sharedLines(site.roofs).length,w===5?4:5)
  const gross=layout(site).gross
  assert.ok(Math.abs(gross-layout(source).gross)<.01)
  checkFaces(site)
 }
 assert.throws(()=>hipRoof(demo,0))
})
test('a later cut into the middle of a ridge keeps both sides attached during edits',()=>{
 const gable=split(p,[-8,0],[8,0])
 const site=split(gable,[0,-5],[0,0],'Boundary')
 const lines=sharedLines(site.roofs)
 assert.equal(lines.length,3)
 const joint=site.roofs[0].find(pt=>site.roofs.every(r=>r.some(q=>String(pt)===String(q))))!
 assert.ok(joint)
 const moved=moveJoint(site.roofs,joint,geo([.5,0]))
 assert.equal(sharedLines(moved).length,3)
 assert.throws(()=>removeJoint(moved,geo([.5,0])))
 const [a,b]=lines[0]
 const mid:Point=[(a[0]+b[0])/2,(a[1]+b[1])/2]
 const inserted=insertJoint(site.roofs,a,b,mid)
 assert.equal(sharedLines(inserted).length,4)
 validate(inserted,[])
 checkFaces(site)
})
