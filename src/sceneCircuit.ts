import * as T from 'three'
import type {Circuit,Family} from './circuit'

import {drawCable,world} from './sceneHardware'
import type {Frame} from './cabinetFrame'
import type {Routing} from './routing'
export const cadParts:Record<string,string>={multi:'INV',gx:'GX1',fuse:'T1',bus:'BUS',battery:'BAT',bms:'BMS1',meter:'M1'}
const colours:Record<Family,number>={solar:0xf1ba66,ac:0x77b6ff,storage:0x57d2bc,control:0xc6a4ff}

function placard(id:string,family:Family){
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=88
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#111722';ctx.fillRect(0,0,256,88)
 ctx.strokeStyle='#'+new T.Color(colours[family]).getHexString()
 ctx.lineWidth=6;ctx.strokeRect(2,2,252,84)
 ctx.fillStyle='white';ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.fillText(id,128,62)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 // Keep lettering flush to the termination block when orbiting.
 return new T.Mesh(new T.PlaneGeometry(id.startsWith('PV')?.13:.112,.046),new T.MeshBasicMaterial({map}))
}
export function release(obj:T.Object3D){
 obj.traverse(child=>{
  if(child instanceof T.Sprite){child.material.map?.dispose();child.material.dispose()}
  if(child instanceof T.Mesh||child instanceof T.Line){
   child.geometry.dispose()
   for(const m of Array.isArray(child.material)?child.material:[child.material]){m.map?.dispose();m.dispose()}
  }
 })
}

export function assemblyLinks(scene:T.Scene,objects:Map<string,T.Object3D[]>,c:Circuit,f:Frame){
 const bounds=new Map<string,T.Box3>()
 for(const v of c.parts){
  const remote=f.outside[v.id]
  if(remote){
   const tag=placard(v.id,v.family)
   tag.position.copy(world(remote));tag.position.z=.0965
   scene.add(tag);objects.set(v.id,[tag])
   bounds.set(v.id,new T.Box3().setFromCenterAndSize(tag.position,new T.Vector3(.13,.046,.06)))
   continue
  }
  const items=objects.get(v.id)
  if(!items?.length)throw Error('No assembly component for '+v.id)
  const box=new T.Box3().setFromObject(items[0],true)
  for(const item of items.slice(1))box.expandByObject(item,true)
  bounds.set(v.id,box)
 }
 const overlay=new T.Group()
 scene.add(overlay)
 function draw(circuit:Circuit,plan:Routing,selected:string,show:boolean){
  release(overlay);overlay.clear()
  const chosen=circuit.routes.find(r=>r.id===selected)
  const targets=chosen?[chosen.from,chosen.to]:selected?[selected]:[]
  const region=new T.Box3()
  for(const id of targets){
   const box=bounds.get(id)
   if(!box)continue
   region.union(box)
   const outline=new T.Box3Helper(box.clone().expandByScalar(.007),0x99d5ff)
   overlay.add(outline)
  }
  // Keep the physical tee attached to its supply when inspecting a branch.
  const taps=circuit.routes.filter(r=>r.linked&&r.id.endsWith('-S')&&[r.id,r.to].includes(selected))
  const feeds=taps.map(r=>r.id==='AC-S'?'AC-1':r.id.replace('-S','-A'))
  if(show)for(const run of plan.wires){
   const r=circuit.routes.find(v=>v.id===run.id)!
   if(selected&&![r.from,r.to,r.id].includes(selected)&&!feeds.includes(r.id))continue
   if(chosen&&chosen.id===r.id)region.union(new T.Box3(run.bounds.min.clone().multiplyScalar(.001),run.bounds.max.clone().multiplyScalar(.001)))
   drawCable(overlay,run)
  }
  if(show)for(const r of plan.joints){
   if(selected&&![r.from,r.to,r.id].includes(selected))continue
   const pins=r.id==='BAT-2'?[f.port('bms','leftP'),f.port('bms','leftN')]:[f.port('bus','leftP'),f.port('bus','leftN')]
   for(const pt of pins){
    const bolt=new T.Mesh(new T.CylinderGeometry(.007,.007,.016,6),new T.MeshStandardMaterial({color:r.id==='BAT-3'?0xffb050:0xc89d63}))
    bolt.position.copy(world(pt));bolt.rotation.x=Math.PI/2;bolt.userData.circuitId=r.id;overlay.add(bolt)
   }
  }
  return region
 }
 return {draw,overlay}
}

export function picking(canvas:HTMLCanvasElement,camera:T.Camera,items:Map<string,T.Object3D[]>,overlay:T.Group,select:(s:string)=>void){
 const ray=new T.Raycaster()
 const targets=Array.from(items.values()).flat()
 let start:T.Vector2|undefined
 canvas.onpointerdown=e=>{start=new T.Vector2(e.clientX,e.clientY)}
 canvas.onpointerup=e=>{
  if(!start||start.distanceTo(new T.Vector2(e.clientX,e.clientY))>5)return
  const rect=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera)
  const hits=ray.intersectObjects([...targets,...overlay.children.filter(o=>o instanceof T.Mesh)],true)
  let hit:T.Object3D|null=hits[0]?.object
  while(hit&&!hit.userData.circuitId)hit=hit.parent
  select(hit?.userData.circuitId||'')
 }
}
