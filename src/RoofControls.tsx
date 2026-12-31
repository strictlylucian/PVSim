import {useState} from 'react'
import {ChevronDown,Split,Trash2} from 'lucide-react'
import {Button,Section} from './ui'
import {Field,IconButton,type Editor,type Plan} from './shared'
import {hipRoof} from './slopeSplit'
import {splitRoof} from './ridge'

export function Ridge({p,index,change,report,select,tool,start}:Pick<Plan,'p'|'change'|'report'>&Pick<Editor,'index'|'select'|'tool'|'start'>){
 const [open,toggle]=useState(false),[position,set]=useState(50)
 if(!p.roofs.length||p.roofs.length>=8)return null
 return <>
  <h4>Slopes</h4>
  <small>Mark each change of slope. Panels stay within one face and clear both sides of the line.</small>
  <Button className="secondary full" aria-pressed={tool==='slope'} onClick={()=>{toggle(false);start(tool==='slope'?'select':'slope')}}><Split/>{tool==='slope'?'Cancel slope line':'Draw slope line'}</Button>
  <Button className="text" aria-expanded={open} onClick={()=>{start('select');toggle(!open)}}>Roof presets <ChevronDown/></Button>
  {open&&<>
   {p.roofs[index].length===4&&p.roofs.length<=5&&<>
    <Button className="secondary full" onClick={()=>{
     try{change(hipRoof(p,index));toggle(false)}
     catch(e){report(e instanceof Error?e.message:String(e))}
    }}>Create four hip faces</Button>
    <small>Rectangular footprint, equal pitch and level eaves. Check each new slope.</small>
   </>}
   <small>For a gable roof, set the azimuth toward one eave. The new face will point the other way.</small>
   <Field label="Ridge position from opposite eave" value={position} onChange={set} min={5} max={95} unit="%"/>
   <Button className="secondary full" onClick={()=>{
    try{
     change(splitRoof(p,index,position))
     select(p.roofs.length)
     toggle(false)
    }catch(e){report(String(e))}
   }}>Split roof {index+1}</Button>
  </>}
 </>
}
export function Obstacles({p,change,children}:Pick<Plan,'p'|'change'>&{children:React.ReactNode}){
 const [details,open]=useState(false)
 return <Section>
  <div className="sectionTitle"><h3>Obstructions <small>{p.holes.length}</small></h3>
   {!!p.holes.length&&<Button className="text" aria-expanded={details} onClick={()=>open(!details)}>Heights<ChevronDown/></Button>}</div>
  {details&&!!p.holes.length&&<>
   <small>Enter vertical height above the roof to estimate shade on that face. Zero only reserves space.</small>
   {p.heights.map((height,i)=><div key={i} className="row obstacle">
    <Field label={'Obstruction '+(i+1)+' height'} value={height} unit="m" min={0} max={30}
     onChange={value=>change({heights:p.heights.map((v,j)=>i===j?value:v)})}/>
    <IconButton name={'Remove obstruction '+(i+1)} click={()=>change({holes:p.holes.filter((_,j)=>j!==i)})}><Trash2/></IconButton>
   </div>)}
  </>}
  {children}
 </Section>
}
