import {groupPanels} from './panelBlock'
import {atFace} from './planes'
import {pv,weatherKey,type Project} from './project'
import type {Layout} from './geometry'

export function sequence<T>(values:T[],swaps:Project['swaps']){
 const result=values.slice()
 for(const [i,j] of swaps){
  if(i<values.length&&j<values.length)[result[i],result[j]]=[result[j],result[i]]
 }
 return result
}

export function planArray(p:Project,layout:Layout|number,minimum:number,maximum:number,goal:number){
 const scale=(1-p.loss/100)*pv(p).watts/1e6
 const counts=typeof layout==='number'?[layout]:layout.parts.map(part=>part.panels.length)
 const capacity=counts.reduce((a,b)=>a+b,0)
 const faces=counts.map((capacity,i)=>{
  const face=atFace(p,i)
  const {pitch,azimuth,setback,weather}=face
  const hours=weather?.key===weatherKey(face)&&(!p.heights.some(Boolean)||weather.dni)?weather.hours:null
  const yieldPerPanel=hours?hours.reduce((a,b)=>a+b,0)*scale:0
  return {capacity,pitch,azimuth,setback,aspect:pitch+'/'+azimuth,hours,yieldPerPanel,count:0,energy:0,shade:0}
 })
 const ready=capacity>0&&faces.every(f=>!f.capacity||f.yieldPerPanel>0)
 const positions=faces.flatMap((f,i)=>Array<number>(f.capacity).fill(i))
 const groups=new Map<string,number[]>()
 positions.forEach((face,index)=>{
  const key=faces[face].aspect
  if(!groups.has(key))groups.set(key,[])
  groups.get(key)!.push(index)
 })
 const rating=(index:number)=>faces[positions[index]].yieldPerPanel
 const options=[...groups.values()].sort((a,b)=>rating(b[0])-rating(a[0]))
 const all=options.flat()
 let required=0,projected=0
 if(ready&&goal>0){
  while(required<capacity&&projected<goal)projected+=rating(all[required++])
  if(projected<goal)required+=Math.ceil((goal-projected)/rating(all[0]))
 }
 const auto=p.mode==='Demand'
 const requested=auto?required:p.mode==='Manual'?p.count:capacity
 const target=Math.min(requested,capacity)
 let indices=all.slice(0,target)
 let split=indices.filter(i=>faces[positions[i]].aspect===faces[positions[indices[0]]].aspect).length
 if(split===target&&target>=minimum*2)split=Math.ceil(target/2)
 // Evaluate either a pair of strings on one aspect or two independent aspects.
 let best:{count:number,kwh:number,imbalance:number}|undefined
 function consider(left:number[],a:number,right:number[],b:number){
  const count=a+b
  if(!auto&&count!==target)return
  const kwh=left===right?rating(left[0])*count:rating(left[0])*a+rating(right[0])*b
  const imbalance=Math.abs(a-b)
  if(best){
   const met=auto&&best.kwh>=goal
   if(met&&(kwh<goal||count>best.count))return
   if(!met||count===best.count){
    if(kwh<best.kwh||kwh===best.kwh&&imbalance>=best.imbalance)return
   }
  }
  best={count,kwh,imbalance}
  indices=left===right?left.slice(0,count):[...left.slice(0,a),...right.slice(0,b)]
  split=a
 }
 if(target>0){
  options.forEach((left,i)=>{
   for(let a=minimum;a<=Math.min(left.length,maximum);a++){
    consider(left,a,left,0)
    for(const right of options.slice(i)){
     const available=right.length-(left===right?a:0)
     for(let b=minimum;b<=Math.min(available,maximum);b++)consider(left,a,right,b)
    }
   }
  })
 }
 if(typeof layout!=='number')indices=groupPanels(layout.parts,positions,indices)
 const assigned=sequence(indices,p.swaps)
 const first=p.split??split
 const trackers=[assigned.slice(0,first),assigned.slice(first)]
 const coherent=trackers.every(t=>new Set(t.map(i=>faces[positions[i]].aspect)).size<=1)
 for(const index of indices)faces[positions[index]].count++
 const selected=indices.length?indices:all
 const yieldKwh=ready?selected.reduce((v,i)=>v+rating(i),0)/selected.length*1000/pv(p).watts:null
 return {faces,positions,indices,trackers,first,coherent,requested,required,capacity,yieldKwh,scale}
}
export type ArrayPlan=ReturnType<typeof planArray>
