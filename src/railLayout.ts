import type {Project} from './project'
import type {Simulation} from './simulation'
export type Device={id:string,name:string,width:number,pos:number,zone:number}

function optimise(row:Device[],slots:number){
 // Score in DIN pitches. Each bank keeps its own rail. Short branch runs
 // and fewer parallel runs over other devices are preferred over dense packing.
 let best=Infinity
 let order:Device[]=[]
 function search(placed:Device[],rest:Device[],start:number){
  if(rest.length){
   for(const item of rest)search([...placed,{...item,pos:start}],rest.filter(d=>d!==item),start+item.width)
   return
  }
  const at=(id:string)=>{const d=placed.find(d=>d.id===id)!;return d.pos+d.width/2}
  const dc=row[0].zone===1
  const span=(a:string,b:string)=>Math.abs(at(a)-at(b))
  const slack=Math.max(0,slots-start)
  let score=0
  if(dc){
   for(const item of placed.filter(v=>v.id.startsWith('D'))){
    const d=item.id,p='P'+d.slice(1)
    score+=span(d,p)*12+(at(p)<at(d)?12:0)
   }
   if(placed.length===4&&at('D1')>at('D2'))score+=10
  }else{
   score=12*span('Q1','F1')+9*span('Q1','S1')+4*(slots-at('M1'))+at('S1')+at('Q2')*2
   if(at('S1')>at('Q1'))score+=30
   if(placed.some(v=>v.id==='Q3'))score+=at('Q3')*1.5+span('Q2','Q3')
  }
  if(score<best){
   best=score
   order=placed.map(d=>({...d,pos:d.pos+(dc?Math.floor(slack/2):d.id==='M1'?slack:0)}))
  }
 }
 if(row.length)search([],row,0)
 return order
}
const cache=new Map<string,Device[]>()
export function cabinet(p:Project,s:Pick<Simulation,'strings'>):Device[]{
 const key=[p.slots,p.circuit.auxiliary,s.strings.length].join('/')
 if(!cache.has(key)){
  const list:[string,string,number,number][]=[
   ['M1','VM-3P75CT meter',4,0],['Q1','AC input protection',2,0],['S1','AC isolator',2,0],
   ['Q2','Output protection / RCD',2,0],['F1','AC surge allowance',2,0]
  ]
  if(p.circuit.auxiliary)list.push(['Q3','Grid-only protection / RCD',2,0])
  s.strings.forEach((_,i)=>list.push(['D'+(i+1),'PV isolator '+(i+1),2,1],['P'+(i+1),'PV surge allowance '+(i+1),3,1]))
  const items=list.map(([id,name,width,zone])=>({id,name,width,zone,pos:0}))
  cache.set(key,[0,1].flatMap(zone=>optimise(items.filter(d=>d.zone===zone),p.slots)
   .map(d=>({...d,pos:d.pos+p.slots*zone}))))
 }
 return cache.get(key)!.map(d=>({...d,pos:Object.hasOwn(p.positions,d.id)?p.positions[d.id]:d.pos}))
}
export function fitsRail(p:Project,rail:Device[]){
 return rail.every(d=>d.pos>=d.zone*p.slots&&d.pos+d.width<=(d.zone+1)*p.slots&&
 rail.every(o=>o===d||o.pos>=d.pos+d.width||d.pos>=o.pos+o.width))
}
