import {useState} from 'react'
import {Modal} from './Modal'
import {Button,Form,Label,TextArea,Select} from './ui'
import {validate} from './geometry'
import type {Plan} from './shared'
import type {Point} from './project'

type Props=Pick<Plan,'p'|'change'>&{close:()=>void}
export default function Coordinates({p,change,close}:Props){
 const [error,report]=useState('')
 const [choice,set]=useState('roofs-'+p.roofs.length)
 const [type,num]=choice.split('-')
 const field=type==='roofs'?'roofs':'holes'
 const pts=p[field][Number(num)]
 return <Modal title="Edit coordinates" close={close}>
 <Form className="settings" onSubmit={e=>{
  e.preventDefault()
  try{
   const lines=String(new FormData(e.currentTarget).get('points')).trim().split(/\n/)
   const ring=lines.map(line=>{
    const pair=line.split(',').map(x=>x.trim()?Number(x):NaN)
    if(pair.length!==2||!pair.every(Number.isFinite)||Math.abs(pair[0])>84||Math.abs(pair[1])>180)
     throw Error('Enter latitude, longitude on each line.')
    return pair as Point
   })
   if(ring.length<3)throw Error('Enter at least three corners.')
   const next=[...p[field]]
   next[Number(num)]=ring
   const updated={...p,[field]:next}
   validate(updated.roofs,updated.holes)
   change({[field]:next});close()
  }catch(e){report(String(e))}
 }}>
  <Label>Outline<Select value={choice} onChange={e=>{set(e.target.value);report('')}}>
   {(['roofs','holes'] as const).map(k=>[...p[k],null].map((v,i)=>
    <option key={k+i} value={k+'-'+i}>{v?'Edit':'New'} {k==='roofs'?'roof':'obstruction'} {v?i+1:''}</option>))}
  </Select></Label>
  <Label>Latitude, longitude · one corner per line
   <TextArea key={choice} name="points" required rows={7} defaultValue={pts?.map(pt=>pt.join(', ')).join('\n')}/></Label>
  <small>Use decimal degrees. The last corner connects to the first automatically.</small>
  {error&&<p className="warn" role="alert">{error}</p>}
  <Button className="primary full">Save outline</Button>
 </Form></Modal>
}
