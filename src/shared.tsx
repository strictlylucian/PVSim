import {Button,Label,Input} from './ui'
import './metrics.css'
import {useState,useId,type ReactNode} from 'react'
import type {Change,Project} from './project'
import type {Layout} from './geometry'
import type {Simulation} from './simulation'
export type Plan={p:Project,change:Change,layout:Layout,s:Simulation,report:(msg:string)=>void}
export type Tool='select'|'pan'|'draw'|'hole'|'box'|'measure'|'slope'
export type Editor={tool:Tool,start:(v:Tool)=>void,index:number,select:(i:number)=>void,go:(point:[number,number],name:string,ring?:[number,number][])=>void}
export function Field({label,value,onChange,unit,min,max,step='any',icon}:{label:string,value:number,onChange:(v:number)=>void,unit?:string,min:number,max:number,step?:number|'any',icon?:ReactNode}){
 const [draft,set]=useState<string>(),[issue,warn]=useState('')
 const message=useId()
 return <Label>{label}<span className="input">{icon}<Input aria-label={label} type="number" value={draft??value} min={min} max={max} step={step}
 aria-invalid={issue?true:undefined} aria-describedby={issue?message:undefined} required onChange={e=>{
  const input=e.currentTarget
  set(input.value)
  if(!input.validity.valid){
   warn(input.validity.stepMismatch?'Use increments of '+step+'.':'Enter a value from '+min+' to '+max+'.')
   return
  }
  warn('');onChange(input.valueAsNumber)
 }} onBlur={()=>{set(undefined);warn('')}}/>{unit&&<small>{unit}</small>}</span>
 {issue&&<small id={message} role="status" className="warn">{issue}</small>}</Label>
}
export function Switch<T extends string>({value,items,choose}:{value:T,items:T[],choose:(value:T)=>void}){
 return <div className="switch">{items.map(x=><Button type="button" key={x} aria-pressed={value===x} onClick={()=>choose(x)}>{x}</Button>)}</div>
}
export function IconButton({name,children,click,active,disabled,title=name}:{name:string,title?:string,children:ReactNode,click:()=>void,active?:boolean,disabled?:boolean}){
 return <Button type="button" className="icon" aria-label={name} title={title} aria-pressed={active} disabled={disabled} onClick={click}>{children}</Button>
}
export function Row({label,children}:{label:string,children:ReactNode}){
 return <div className="row"><span>{label}</span><strong>{children}</strong></div>
}
export function Metrics({items}:{items:{label:string,value:string,unit?:string}[]}){
 return <div className="metricsFrame"><div className="metricsGrid">
  {items.map(({label,value,unit})=><div key={label}>
   <small>{label}</small><strong>{value}{unit&&<> <small>{unit}</small></>}</strong>
  </div>)}
 </div></div>
}
