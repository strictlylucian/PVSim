import {useRef,useState} from 'react'
import {Button,Input} from './ui'
import {Check,Plus,Minus,Search,ListFilter,ChevronRight,Undo2} from 'lucide-react'
import {type Device} from './devices'
import {IconButton,type Plan} from './shared'
import {Modal} from './Modal'
import {ApplianceEditor,ApplianceName} from './Appliance'
import {consumption,findDevices,kwh,replaceDevice,sameDevices} from './energyModel'
import './energy.css'
export {DeviceIcon} from './Appliance'

function DeviceCard({device:d,update,edit}:{device:Device,update:(d:Device)=>void,edit:()=>void}){
 return <div className={d.qty?'pickerItem chosen':'pickerItem'}>
  <Button type="button" className="pickerDetails" aria-label={'Edit '+d.name} onClick={edit}>
   <ApplianceName device={d}/><ChevronRight/>
  </Button>
  <div className="qtyControl" role="group" aria-label={d.name+' quantity'}>
   <IconButton name={'Remove one '+d.name} disabled={!d.qty} click={()=>update({...d,qty:d.qty-1})}><Minus/></IconButton>
   <strong>{d.qty}</strong>
   <IconButton name={'Add one '+d.name} disabled={d.qty>=99} click={()=>update({...d,qty:d.qty+1})}><Plus/></IconButton>
  </div>
 </div>
}

export function Devices({p,change,close}:Plan&{close:()=>void}){
 const [items,set]=useState(p.devices),[query,search]=useState(''),[selected,filter]=useState(false)
 const [editor,edit]=useState<Device|'new'|null>(null)
 const [cleared,remember]=useState<Device[]|null>(null)
 const grid=useRef<HTMLDivElement>(null),trigger=useRef<HTMLElement|null>(null)
 const {rows,summary,total}=consumption(items)
 const list=findDevices(items,query,selected)
 function update(next:Device[]){
  set(next)
  remember(null)
 }
 function begin(d:Device|'new'){
  trigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null
  edit(d)
 }
 function finish(){
  edit(null)
  requestAnimationFrame(()=>{
   if(trigger.current?.isConnected)trigger.current.focus()
   else grid.current?.focus()
  })
 }
 function resetFilters(){
  filter(false)
  search('')
 }
 return <Modal title={editor?editor==='new'?'Custom device':'Edit device':'What do you want to power?'} close={close} wide={!editor}>
  <div hidden={!!editor} className="pickerBody">
   <p>Choose quantities or open a device to adjust power and daily use.</p>
   <div className="pickerTools">
    <span className="input"><Search/><Input type="search" aria-label="Search devices" placeholder="Search devices" value={query} onChange={e=>search(e.target.value)}/></span>
    <Button className="secondary" aria-pressed={selected} onClick={()=>filter(!selected)}><ListFilter/>Selected ({rows.length})</Button>
    <Button className="secondary" onClick={()=>begin('new')}><Plus/>Custom</Button>
   </div>
   <div className="pickerList" ref={grid} tabIndex={-1}>
    {list.map(d=><DeviceCard key={d.id} device={d} edit={()=>begin(d)} update={next=>update(replaceDevice(items,next))}/>)}
    {!list.length&&<div className="pickerEmpty" role="status">
     <p>{selected&&!rows.length?'No devices selected.':'No matching devices.'}</p>
     <Button className="text" onClick={resetFilters}>Show all devices</Button>
    </div>}
   </div>
   <div className="dialogFoot pickerFoot">
    <div aria-live="polite"><strong>{kwh(total)} kWh/year</strong><small>{summary} · {kwh(total/365)} kWh/day</small></div>
    {cleared?<Button className="text" onClick={()=>update(cleared)}><Undo2/>Undo clear</Button>:
     <Button className="text" disabled={!rows.length} onClick={()=>{remember(items);set(items.map(d=>({...d,qty:0})))}}>Clear all</Button>}
    <Button className="primary" onClick={()=>{
     if(!sameDevices(p.devices,items))change({devices:items})
     close()
    }}><Check/>{rows.length?'Use devices':'Save selection'}</Button>
   </div>
  </div>
  {editor&&<ApplianceEditor item={editor==='new'?null:editor} cancel={finish}
   save={d=>{
    update(replaceDevice(items,d))
    if(editor==='new'||query){search('');grid.current?.scrollTo(0,0)}
    finish()
   }}
   remove={id=>{update(items.filter(d=>d.id!==id));finish()}}/>}
 </Modal>
}
