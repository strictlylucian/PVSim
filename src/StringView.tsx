import {useState} from 'react'
import {Button} from './ui'
import {assignments} from './stringPlan'
import {projection} from './geometry'
import type {Plan} from './shared'
import type {Point} from './project'

export function StringView({s,p,layout,change}:Plan){
 const [pending,set]=useState<number|null>(null)
 if(!s.count||!p.roofs.length)return <p>Place panels to see their string routes.</p>
 if(s.count>50)return <p>Reduce the array for this two-tracker inverter before routing strings.</p>
 const items=assignments(p,s,layout.panels)
 const {local}=projection(p.roofs.length>1?{...p,pitch:0}:p,p.roofs[0])
 const outline=p.roofs.flat().map(local)
 const xx=outline.map(v=>v[0]),yy=outline.map(v=>v[1])
 const left=Math.min(...xx),top=Math.min(...yy)
 const bounds=[left-.35,top-.35,Math.max(...xx)-left+.7,Math.max(...yy)-top+.7].join(' ')
 const pts=(points:Point[])=>points.map(pt=>local(pt).join(',')).join(' ')
 function swap(i:number){
  if(pending===null)return set(i)
  if(i!==pending)change({swaps:[...p.swaps,[pending,i]]})
  set(null)
 }
 return <div className="wiring">
  <h3>String order</h3>
  {!s.coherent&&<p className="warn" role="alert">Mixed roof directions or pitches on one tracker. Restore automatic order and check the string split.</p>}
  <p>Choose two module IDs to swap their positions in the sequence. Lines show the order of connections.</p>
  <svg viewBox={bounds} role="img" aria-label="Roof plane with numbered panels, solid PV1 and dashed PV2">
   {p.roofs.map((r,i)=><polygon key={i} points={pts(r)} className="plane"/>)}
   {p.holes.map((h,i)=><polygon key={i} points={pts(h)} className="keepout"/>)}
   {s.indices.map(i=>layout.panels[i]).map((b,i)=><polygon key={i} points={pts(b)} className="module"/>)}
   {s.strings.map(t=><polyline key={t.label} className={t.label} points={pts(items.filter(x=>x.tracker===t.label).map(x=>x.center))}/>)}
   {items.map(({name,center},i)=>{
    const [x,y]=local(center)
    return <g key={name} transform={'translate('+x+' '+y+')'}>
     <circle r=".51" className={i===pending?'chosen':''}/><text y=".11">{name}</text>
    </g>
   })}
  </svg>
  {s.strings.map(t=><div key={t.label} className="chain"><strong>{t.label}</strong>{items.map((m,i)=>m.tracker===t.label&&
   <Button key={m.name} className="secondary" aria-pressed={i===pending} onClick={()=>swap(i)}>{m.name}</Button>)}</div>)}
  <Button className="text" onClick={()=>{change({swaps:[]});set(null)}}>Restore automatic order</Button>
 </div>
}
