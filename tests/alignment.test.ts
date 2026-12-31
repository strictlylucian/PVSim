import {test} from 'node:test'
import assert from 'node:assert/strict'
import {demo,projectSchema,pv,weatherKey} from '../src/project'
import {atFace,editGeometry,setFace} from '../src/planes'
import {splitRoof} from '../src/ridge'
import {layout,projection,marginCapacity} from '../src/geometry'
import {rowAlignment} from '../src/rowAlignment'
import {panelBlock} from '../src/panelBlock'
import {panelSamples} from '../src/shading'
import {simulate} from '../src/simulation'
import {updateDesign} from '../src/history'

function example(angle:number,pitch:number){
 const p={...demo,pitch,azimuth:180,holes:[],heights:[]}
 const {geo}=projection(p,demo.roofs[0])
 const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
 const point=([x,y]:number[])=>geo([x*c-y*s,y*c+x*s])
 const roof=[[-5,-2.4],[5,-2.4],[5,2.4],[-5,2.4]].map(point)
 return {...p,roofs:[roof]}
}
const diff=(a:number[],b:number[])=>[a[0]-b[0],a[1]-b[1]]
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b)

test('a rotated roof keeps its physical module dimensions, alignment, spacing and setbacks',()=>{
 for(const [angle,pitch] of [[31,0],[-29,36],[72,50],[90,25]]){
  const p={...example(angle,pitch),orientation:'Portrait' as const}
  const {local}=projection(p,p.roofs[0])
  const roof=p.roofs[0].map(local)
  const {toGrid}=rowAlignment(roof,p)
  const {parts:[face]}=layout(p)
  assert.equal(face.panels.length,14)
  assert.equal(face.orientation,'Portrait')
  const edge=diff(roof[1],roof[0])
  for(const box of face.panels){
   const points=box.map(local)
   const [a,b,c]=points
   const u=diff(b,a),v=diff(c,b)
   near(u[0]*edge[1]-u[1]*edge[0],0)
   near(u[0]*v[0]+u[1]*v[1],0)
   near(Math.hypot(...u),pv(p).width)
   near(Math.hypot(...v),pv(p).height)
   for(const [x,y] of points.map(toGrid)){
    assert.ok(Math.abs(x)<=4.5+1e-5)
    assert.ok(Math.abs(y)<=1.9+1e-5)
   }
  }
  const [a,b]=face.panels.map(box=>box.map(pt=>toGrid(local(pt))))
  near(b[0][0]-a[1][0],p.gap/1000)
  assert.equal(layout({...p,roofs:[p.roofs[0].slice().reverse()]}).panels.length,14)
  assert.deepEqual(marginCapacity(p,0),[14])
 }
})

test('a skewed roof gains space over forcing the compass grid, independent of the flat-roof azimuth',()=>{
 const p=example(31,0)
 const grid=layout(p)
 assert.ok(grid.panels.length>layout({...p,rowEdge:0}).panels.length)
 for(const azimuth of [0,19,98,231,350]){
  assert.equal(layout({...p,azimuth}).panels.length,grid.panels.length)
 }
 const landscape=layout({...p,orientation:'Landscape'})
 assert.equal(landscape.parts[0].orientation,'Landscape')
 assert.equal(landscape.panels.length,15)
 assert.equal(grid.parts[0].orientation,'Landscape')
})

test('parallel eaves interrupted by a notch outweigh an individual longer end wall',()=>{
 const roof=[[0,0],[6,0],[6,2],[8,2],[8,0],[14,0],[14,9],[8,9],[8,7],[6,7],[6,9],[0,9]]
 const {edge,edges}=rowAlignment(roof,demo)
 near(edges[edge-1].axis,0)
})

test('a pinned edge persists per face and clears after topology changes without changing solar inputs',()=>{
 const split=editGeometry(demo,splitRoof(demo,0,50))
 const first=updateDesign({...split,reviewed:['done'],swaps:[[0,1]]},{rowEdge:2})
 assert.equal(atFace(first,1).rowEdge,undefined)
 assert.equal(weatherKey(first),weatherKey(demo))
 assert.equal(first.weather,demo.weather)
 assert.deepEqual(first.reviewed,[])
 assert.deepEqual(first.swaps,[])
 const pinned=updateDesign(first,setFace(first,1,{rowEdge:3}))
 const restored=projectSchema.parse(JSON.parse(JSON.stringify(pinned)))
 assert.deepEqual(layout(restored).parts.map(f=>f.alignment.edge),[2,3])
 const kept=editGeometry(restored,{roofs:[restored.roofs[1]]})
 assert.equal(kept.rowEdge,3)
 const changed=editGeometry(kept,{roofs:[kept.roofs[0].slice(1)]})
 assert.equal(changed.rowEdge,undefined)
 assert.throws(()=>projectSchema.parse({...demo,rowEdge:99}))
 const resplit=editGeometry({...demo,rowEdge:3},splitRoof({...demo,rowEdge:3},0,50))
 assert.equal(resplit.rowEdge,undefined)
 assert.equal(atFace(resplit,1).rowEdge,undefined)
})

test('partial designs select a compact bank and respect usable slots on irregular roofs',()=>{
 const grid=layout(demo)
 const result=simulate(demo,grid)
 const slots=result.indices.map(i=>grid.parts[0].cells[i])
 const span=(xs:number[])=>Math.max(...xs)-Math.min(...xs)+1
 assert.equal(span(slots.map(s=>s.row))*span(slots.map(s=>s.col)),result.count)
 for(let count=0;count<=grid.panels.length;count++){
  const indices=panelBlock(grid.parts[0].cells,count)
  assert.equal(new Set(indices).size,count)
  assert.ok(indices.every(i=>grid.panels[i]))
 }
})

test('rotated module shadow samples use both sides, including when the diagonal is horizontal',()=>{
 const samples=panelSamples([[0,0],[1,1],[2,0],[1,-1]])
 assert.equal(samples.length,9)
 assert.ok(samples.some(([,y])=>y>.6)&&samples.some(([,y])=>y<-.6))
 for(const [x,y] of samples)assert.ok(Math.abs(x-1)+Math.abs(y)<1)
})

test('a small obstruction inside a rotated module excludes the whole module and its clearance',()=>{
 const p=example(35,28)
 const {geo,local}=projection(p,p.roofs[0])
 const original=layout(p)
 const [x,y]=original.panels[4].map(local).reduce(([a,b],[u,v])=>[a+u/4,b+v/4],[0,0])
 const hole=[[-.15,-.15],[.15,-.15],[.15,.15],[-.15,.15]].map(([u,v])=>geo([x+u,y+v]))
 const result=layout({...p,holes:[hole],heights:[0]})
 assert.ok(result.panels.length<original.panels.length)
 for(const box of result.panels){
  const [[a,b],[c,d],,[e,f]]=box.map(local)
  const distance=(dx:number,dy:number)=>{
   const size=Math.hypot(dx,dy)
   const t=((x-a)*dx+(y-b)*dy)/size
   return Math.max(-t,0,t-size)
  }
  assert.ok(Math.hypot(distance(c-a,d-b),distance(e-a,f-b))>=p.setback+.14)
 }
})
