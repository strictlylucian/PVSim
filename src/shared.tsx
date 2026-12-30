import {Button,Label,Input} from './ui'
import {useState,type ReactNode} from 'react'
import type {Change,Project} from './project'
import type {Layout} from './geometry'
import type {Simulation} from './simulation'
export type Plan={p:Project,change:Change,layout:Layout,s:Simulation,report:(msg:string)=>void}
export type Tool='select'|'pan'|'draw'|'hole'|'box'|'measure'
export type Editor={tool:Tool,start:(v:Tool)=>void,index:number,select:(i:number)=>void,go:(point:[number,number],name:string,streetOnly?:boolean)=>void}
export function Field({label,value,onChange,unit,min,max,step='any',icon}:{label:string,value:number,onChange:(v:number)=>void,unit?:string,min:number,max:number,step?:number|'any',icon?:ReactNode}){
 const [draft,set]=useState<string>()
 return <Label>{label}<span className="input">{icon}<Input aria-label={label} type="number" value={draft??value} min={min} max={max} step={step}
 required onChange={e=>{set(e.target.value);if(e.target.validity.valid)onChange(e.target.valueAsNumber)}} onBlur={()=>set(undefined)}/>{unit&&<small>{unit}</small>}</span></Label>
}
export function Switch<T extends string>({value,items,choose}:{value:T,items:T[],choose:(value:T)=>void}){
 return <div className="switch">{items.map(x=><Button key={x} aria-pressed={value===x} onClick={()=>choose(x)}>{x}</Button>)}</div>
}
export function IconButton({name,children,click,active,disabled}:{name:string,children:ReactNode,click:()=>void,active?:boolean,disabled?:boolean}){
 return <Button className="icon" aria-label={name} title={name} aria-pressed={active} disabled={disabled} onClick={click}>{children}</Button>
}
export function Row({label,children}:{label:string,children:ReactNode}){
 return <div className="row"><span>{label}</span><strong>{children}</strong></div>
}
