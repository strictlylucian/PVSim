import type {Frame,XYZ} from './cabinetFrame'
import type {Bundle,Offer} from './routePlan'

const pvPair=['return','pv'] as const
const lanes=[0,12,24,36]
export function arrayRoutes(f:Frame,offer:Offer){
 const {bottom,cy,din,outside,port}=f
 for(const n of [1,2] as const){
  if(!f.rail.some(d=>d.id==='D'+n))continue
  const d=din('D'+n),p=din('P'+n)
  const [,y]=outside['PV'+n],h=cy-(n===1?12:39)
  const depth=(i:number)=>58+i*17+(n-1)*8
  const pin=(x:number,i:number)=>x-8+i*16
  offer(`PV${n}-A`,lanes.map(offset=>pvPair.map((kind,i)=>{
   const z=depth(i),x=pin(d,i),turn=638-(n-1)*36-offset-i*11
   return {kind,ends:['Field','DIN block'],guide:[
    [695,y+5-i*10,z],[turn,y+5-i*10,z],[turn,h-i*10,z],[x,h-i*10,z],[x,bottom+44.5,z]
   ]}
  })))
  const branches:Bundle=pvPair.map((kind,i)=>{
   const x=pin(p,i),z=depth(i)
   return {kind,ends:['Tap','DIN block'],guide:[[x,h-i*10-7,z],[x,bottom+44.5,z]]}
  })
  branches.push({kind:'earth',ends:['DIN block','PE bar'],guide:[[p,bottom-44.5,93],[p,cy-190,93]]})
  offer(`PV${n}-S`,[branches])
  offer(`PV${n}-B`,lanes.flatMap(offset=>[0,2,4].map(lift=>pvPair.map<Bundle[number]>((kind,i)=>{
   const end=port('multi',i?`pv${n}b`:`pv${n}a`)
   const x=pin(d,i),z=depth(i)
   const shelf=cy-211-44*(n-1)-i*11-offset
   const riser=-214+24*(n-1)+i*11-lift
   const approach=Math.min(cy-311,f.p.mount.inverter-410)-(n-1)*49+(i*12)
   return {kind,ends:['DIN block','MC4'],guide:[
    [x,bottom-44.5,z],[x,shelf,z],[riser,shelf,22+i*12],[riser,approach,22+i*12],
    [end[0],approach,end[2]],end
   ]}
  }))))
 }
}

export function acRoutes(f:Frame,offer:Offer){
 const {top,cy,din,outside,port}=f
 const q=din('Q1'),s=din('S1'),spd=din('F1'),h=top+44.5,l=top-44.5
 function incoming(x:number,end:string,y:number,z:number):XYZ[]{
  const [a,b]=outside[end]
  if(Math.abs(x-a)<44)return [[x,h,z],[x,b-23,z]]
  return [[x,h,z],[x,cy+y,z],[a,cy+y,z],[a,b-23,z]]
 }
 offer('AC-1',[[{kind:'ac',ends:['Field','DIN block'],guide:incoming(q,'GRID',266,65).reverse()}]])
 offer('AC-S',[[{kind:'ac',ends:['Tap','DIN block'],guide:[
  [q+Math.sign(spd-q)*11,cy+222,65],[spd,cy+222,65],[spd,h,65]
 ]},{kind:'earth',ends:['DIN block','PE bar'],guide:[[spd+10,h,90],[spd+10,cy+216,90]]}]])
 offer('AC-2',[[{kind:'ac',ends:['DIN block','DIN block'],guide:[[q+7,l,87],[q+7,cy+43,87],[s+8,cy+43,53],[s+8,l,53]]}]])
 offer('OUT-2',[[{kind:'ac',ends:['DIN block','Field'],guide:incoming(din('Q2'),'LOAD',246,92)}]])
 if(f.p.circuit.auxiliary)offer('AUX-2',[[{kind:'ac',ends:['DIN block','Field'],guide:incoming(din('Q3'),'AUX',210,92)}]])
 for(const [id,d,key,index] of [['OUT-1','Q2','out1',0],['AUX-1','Q3','out2',1],['AC-3','S1','input',2]] as const){
  if(d==='Q3'&&!f.p.circuit.auxiliary)continue
  const x=din(d)+(d==='S1'?-8:0),end=port('multi',key)
  offer(id,lanes.flatMap(delta=>[0,12,24].map((offset):Bundle=>{
   const shelf=cy+52-15*index,riser=-219+index*18-delta/12
   const approach=Math.min(shelf-60,f.p.mount.inverter-288)-index*20-offset
   const z=94
   const guide:XYZ[]=[[x,l,z],[x,shelf,z],[riser,shelf,z],[riser,approach,z],[end[0],approach,end[2]],end]
   return [{kind:'ac',ends:id==='AC-3'?['DIN block','Gland']:['Gland','DIN block'],guide:id==='AC-3'?guide:guide.reverse()}]
  })))
 }
}
