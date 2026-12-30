import {useState} from 'react'
import {ChevronDown,Split,Trash2} from 'lucide-react'
import {Button,Section} from './ui'
import {Field,IconButton,type Editor,type Plan} from './shared'
import {splitRoof} from './ridge'

export function Ridge({p,index,change,report,select}:Pick<Plan,'p'|'change'|'report'>&Pick<Editor,'index'|'select'>){
 const [open,toggle]=useState(false),[position,set]=useState(50)
 if(!p.roofs.length||p.roofs.length>=8)return null
 return <>
  <Button className="text" aria-expanded={open} onClick={()=>toggle(!open)}><Split/>Split along ridge</Button>
  {open&&<>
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
