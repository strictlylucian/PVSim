import {add,type Frame,type XYZ} from './cabinetFrame'
import type {Offer,Bundle} from './routePlan'

export function storageRoutes(f:Frame,offer:Offer){
 const {port,p}=f
 const pair=['battery','negative'] as const
 const options:Bundle[]=[]
 for(const shift of [0,-15,15])for(const swap of [false,true]){
  const bundle:Bundle=[]
  for(let b=0;b<p.batteries;b++)pair.forEach((kind,i)=>{
   const start=add(port('battery',i?'left':'right'),[740*b,0,0])
   const end=port('fuse',b?(i?'rightB':'rightA'):(i?'leftB':'leftA'))
   const x=start[0],y=316+((b===i)!==swap?44:0)+shift
   const guide:XYZ[]=Math.abs(x-end[0])<107?
    [start,[x,285,start[2]],[end[0],406,end[2]],end]:
    [start,[x,y,start[2]],[end[0],y,end[2]],end]
   bundle.push({kind,ends:['Post','Entry'],guide})
  })
  options.push(bundle)
 }
 offer('BAT-1',options)
 offer('BAT-4',[0,10,20].map(offset=>pair.map((kind,i)=>{
  const start=port('bus',i?'outputB':'outputA')
  const end=port('multi',i?'batteryA':'batteryB')
  const y=386-i*22-offset,depth=132-i*24
  return {kind,ends:['Entry','Covered'],guide:[
   start,add(start,[0,-39,0]),[start[0],y,depth],[end[0],y,depth],[end[0],end[1]-144,depth],add(end,[0,-47,0]),end
  ]}
 })))
}

export function dataRoutes(f:Frame,offer:Offer){
 const {port,cy,p}=f
 const ct=port('meter','ct'),[x,y]=f.outside.GRID
 offer('CT',[538,562].map(turn=>[{kind:'data',ends:['Field','Entry'],guide:[
  [x+40,y-23,ct[2]],[x+40,cy+255,ct[2]],[turn,cy+255,ct[2]],[turn,cy+43,ct[2]],[ct[0],cy+43,ct[2]],ct
 ]}]))
 const meter=port('meter','network'),net=port('gx','network')
 offer('METER',[[{kind:'data',ends:['Jack','Jack'],guide:[
  meter,add(meter,[0,0,47]),[610,meter[1],meter[2]+47],[610,cy+200,net[2]],[net[0],cy+200,net[2]],net
 ]}]])
 const first=port('battery','sense'),sensor=port('bms','sensor')
 const back=port('bms','sensorReturn'),lead=add(first,[-5,0,0])
 let sense=add(first,[5,0,0])
 const chain:Bundle=[]
 if(p.batteries===2){
  const next=add(first,[740,0,0])
  chain.push({kind:'data',ends:['Entry','Entry'],guide:[
   sense,add(sense,[0,40,38]),[next[0]-6,278,74],add(next,[-6,0,0])
  ]})
  sense=add(next,[6,0,0])
 }
 offer('SENSE',[302,321,368].flatMap(h=>[264,286,304].map((low):Bundle=>[
  ...chain,{kind:'data',ends:['Entry','Jack'],guide:[
   sense,[sense[0],h,75],[sensor[0],h,77],[sensor[0],sensor[1]-40,77],sensor
  ]},{kind:'data',ends:['Entry','Jack'],guide:[
   lead,[lead[0],low,10],[back[0],low,10],[back[0],low+42,91],[back[0],381,91],back
  ]}
 ])))
 const can=port('bms','can'),gx=port('gx','canB')
 offer('BMS',[421,408,395].map(h=>[{kind:'data',ends:['Jack','Jack'],guide:[
  can,[can[0],h,can[2]],[900,h,gx[2]],[900,cy+250,gx[2]],[gx[0],cy+250,gx[2]],gx
 ]}]))
 const source=port('gx','canA'),end=port('multi','data')
 offer('GX',[0,14,28,48,70,95,120,150,180].map(offset=>{
  const h=Math.min(cy-311,p.mount.inverter-263)-offset
  return [{kind:'data',ends:['Jack','Covered'],guide:[
   source,[source[0],cy+232,source[2]],[660,cy+232,source[2]],[660,h,source[2]],
   [end[0],h,end[2]],end
  ]}]
 }))
}
