import {PerspectiveCamera,Vector3} from 'three'
import type {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import type {Cable} from './cableGeometry'

export function terminalView(camera:PerspectiveCamera,ctrl:OrbitControls,runs:Cable[],step:number){
 const run=runs[Math.floor(step/2)%runs.length],last=step%2===1
 const tip=run.points.at(last?-1:0)!,next=run.points.at(last?-2:1)!
 const axis=next.clone().sub(tip).normalize()
 ctrl.target.copy(tip).multiplyScalar(.001)
 const angle=new Vector3(.26,0,1).addScaledVector(axis,1.25).normalize()
 camera.position.copy(ctrl.target).addScaledVector(angle,Math.max(.16,.135/camera.aspect))
 ctrl.update()
 const index=Math.floor(step/2)%runs.length
 return run.id+' · '+(index+1)+' of '+runs.length+' · '+run.ends[Number(last)]+' · Ø '+run.diameter+' mm · R '+run.bend+' mm assumed'
}
