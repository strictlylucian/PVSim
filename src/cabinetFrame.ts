import models from './vendorPorts.json'
import type {Project} from './project'
import type {Device} from './railLayout'
export type XYZ=[number,number,number]
export const add=([x,y,z]:XYZ,[a,b,c]:number[]):XYZ=>[x+a,y+b,z+c]
const {fuse,bms,bus}=models
function mate(origin:XYZ,a:number[],b:number[]):XYZ{
 return [origin[0]+a[0]-b[0],origin[1]+a[1]-b[1],0]
}
export function cabinetFrame(p:Project,rail:Device[]){
 const cy=p.mount.cabinet,width=p.slots*18,cx=288
 const centre=(d:Device)=>cx-width/2+(d.pos%p.slots+d.width/2)*18
 const din=(id:string)=>centre(rail.find(v=>v.id===id)!)
 const top=cy+125,bottom=cy-115
 const t:XYZ=[-18,531,0]
 const b=mate(t,fuse.ports.rightP.point,bms.ports.leftP.point)
 const distributor=mate(b,bms.ports.rightP.point,bus.ports.leftP.point)
 const origins:Record<keyof typeof models,XYZ>={
  multi:[-440,p.mount.inverter,0],meter:[din('M1'),top,40],gx:[758,cy+80,p.mount.controller==='DIN adapter'?20:0],
  fuse:t,bms:b,bus:distributor,battery:[p.batteries===2?-370:0,models.battery.size[1]/2,0]
 }
 const outside:Record<string,XYZ>={
  PV1:[760,cy-61,95],PV2:[760,cy-172,95],GRID:[cx+70,cy+327,88],LOAD:[cx-174,cy+327,88],AUX:[cx-52,cy+327,88]
 }
 function port<K extends keyof typeof models>(name:K,key:keyof (typeof models)[K]['ports']):XYZ{
  const match=(models[name].ports as Record<string,{point:number[]}>)[String(key)]
  return add(origins[name],match.point)
 }
 return {p,rail,origins,outside,port,centre,din,top,bottom,cy,cx,width}
}
export type Frame=ReturnType<typeof cabinetFrame>
