import {Box3,Vector3,Line3} from 'three'
import {cable,collides,hitsBox,type Cable,type Spec,type Finish} from './cableGeometry'
import type {Frame,XYZ} from './cabinetFrame'
import type {RouteId} from './circuitState'
import type {Circuit} from './circuit'
import models from './vendorPorts.json'
import {fitsRail} from './railLayout'

// Illustrative outside diameters and centreline radii in mm. These are geometry inputs only.
export const stock={
 ac:[9,22,0x56a7f9],pv:[6,18,0xed9447],return:[6,18,0x2e3646],
 earth:[5,12,0x89cb51],data:[5,18,0xb68aff],battery:[13,51,0xd85040],negative:[13,51,0x242c38]
} as const
export type Stock=keyof typeof stock
export type Issue={id:string,reason:string}
export type Way=XYZ[]
export type Bundle={kind:Stock,ends:[Finish,Finish],guide:Way}[]
export type Offer=(id:RouteId,options:Bundle[])=>void
export function obstacles(f:Frame){
 const boxes=new Map<string,Box3>()
 function put(id:string,x:number,y:number,z:number,w:number,h:number,d:number){
  boxes.set(id,new Box3().setFromCenterAndSize(new Vector3(x,y,z+d/2),new Vector3(w,h,d)))
 }
 for(const [id,key] of Object.entries({INV:'multi',GX1:'gx',T1:'fuse',M1:'meter',BMS1:'bms',BUS:'bus',BAT:'battery'} as const)){
  const [x,y,z]=f.origins[key],[w,h,d]=models[key].size
  put(id,x,y,z,w,h,d)
  if(key==='battery'&&f.p.batteries===2)put('BAT2',x+740,y,z,w,h,d)
 }
 for(const d of f.rail)if(d.id!=='M1')put(d.id,f.centre(d),d.zone?f.bottom:f.top,40,d.width*18-2,89,66)
 return boxes
}
// Measure the longest tap-to-PE path. A separate SCPD and its conductors
// require a fresh calculation after actual protection has been selected.
export function surgePath(bundle:Cable[]){
 const feeds=bundle.filter(w=>w.ends[0]==='Tap')
 if(!feeds.length)return 0
 const earth=bundle.find(w=>w.ends[1]==='PE bar')!
 return Math.max(...feeds.map(w=>w.length+(w.diameter===9?11:7)))+earth.length
}
export function planner(f:Frame,c:Circuit){
 const wires:Cable[]=[],issues:Issue[]=[]
 const boxes=obstacles(f)
 const valid=fitsRail(f.p,f.rail)
 if(!valid)issues.push({id:'DIN',reason:'Overlapping or out-of-row devices. Optimise the rails.'})
 const offer:Offer=(id,options)=>{
  const route=c.routes.find(r=>r.id===id)
  if(!route?.linked||!valid&&f.rail.some(d=>d.id===route.from||d.id===route.to))return
  let reason='Insufficient room for bends'
  outer:for(const option of options){
   const bundle:Cable[]=[]
   for(const {kind,ends,guide} of option){
    const [diameter,bend,colour]=stock[kind]
    const spec:Spec={id,ends,diameter,bend,colour,control:kind==='data'}
    const run=cable(spec,guide)
    if(!run)continue outer
    if(ends[0]==='Tap'){
     const feed=id==='AC-S'?'AC-1':id==='PV1-S'?'PV1-A':'PV2-A'
     const point=run.points[0].clone().addScaledVector(run.points[0].clone().sub(run.points[1]).normalize(),diameter===9?11:7)
     const joined=wires.some(v=>v.id===feed&&v.points.slice(1).some((b,i)=>
      new Line3(v.points[i],b).closestPointToPoint(point,true,new Vector3()).distanceTo(point)<.01))
     if(!joined){reason='No tap on '+feed+'. Check the feed and surge device position.';continue outer}
    }
    for(const [device,box] of boxes){
     if(device===route.from||device===route.to||device==='BAT2'&&route.from==='BAT')continue
     if(hitsBox(run,box)){reason='Blocked by '+device;continue outer}
    }
    const other=[...wires,...bundle].find(w=>collides(run,w))
    if(other){reason=other.id===id?'Insufficient room between paired leads':'Conflicts with '+other.id;continue outer}
    bundle.push(run)
   }
   if(bundle.some(w=>w.ends[0]==='Tap')&&surgePath(bundle)>500){
    reason='Surge branch to PE exceeds 500 mm. Move the surge device closer.'
    continue
   }
   wires.push(...bundle)
   return
  }
  issues.push({id,reason})
 }
 return {offer,wires,issues}
}
