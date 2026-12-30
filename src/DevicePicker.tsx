import {Button,Label,Input,Form} from './ui'
import {useState} from 'react'
import {Refrigerator,WashingMachine,Heater,Shirt,CookingPot,Coffee,Tv,Lightbulb,Laptop,Monitor,Wifi,Smartphone,Droplets,Snowflake,CarFront,Fan,Gamepad2,Plug,Search,Minus,Plus,Check,ChevronDown,SlidersHorizontal,type LucideIcon} from 'lucide-react'
import {annual,daily,quantity,appliance,type Device} from './devices'
import {Field,IconButton,type Plan} from './shared'
import {Modal} from './Modal'
import {format} from './project'
const icons:Record<string,LucideIcon>={fridge:Refrigerator,washer:WashingMachine,dryer:Shirt,dish:Droplets,oven:CookingPot,kettle:Coffee,tv:Tv,bulb:Lightbulb,laptop:Laptop,pc:Monitor,wifi:Wifi,phone:Smartphone,water:Heater,ac:Snowflake,car:CarFront,heat:Heater,fan:Fan,game:Gamepad2}
export function DeviceIcon({id}:{id:string}){
 const Icon=id.startsWith('custom-')?Plug:icons[id]
 return <Icon/>
}
export function Devices({p,change,close}:Plan&{close:()=>void}){
 const [items,set]=useState(p.devices),[q,query]=useState(''),[active,only]=useState(false)
 const [edit,expand]=useState(''),[custom,create]=useState(false)
 function patch(id:string,updates:Partial<Device>){set(items.map(x=>x.id===id?{...x,...updates}:x))}
 const list=items.filter(d=>(!active||d.qty>0)&&d.name.toLowerCase().includes(q.toLowerCase()))
 return <Modal title="What do you want to power?" close={close} wide>
  <p>Choose devices and quantities. Open a device to adjust its estimated daily use.</p>
  <div className="deviceTools"><span className="input"><Search/><Input type="search" aria-label="Search devices" placeholder="Search" value={q} onChange={e=>query(e.target.value)}/></span>
   <Button className="secondary" aria-pressed={active} onClick={()=>only(!active)}><SlidersHorizontal/>Selected</Button>
   <Button className="secondary" onClick={()=>create(!custom)}><Plus/>Custom</Button></div>
  {custom&&<Form className="custom" onSubmit={e=>{
   e.preventDefault()
   const f=new FormData(e.currentTarget)
   const d=appliance.parse({id:'custom-'+crypto.randomUUID(),name:f.get('name'),watts:Number(f.get('power')),hours:Number(f.get('hours')),qty:1})
   set([d,...items]);query('');create(false)
  }}>
  <Label>Device name<Input autoFocus required name="name" maxLength={45} pattern=".*\S.*"/></Label>
  <Label>Power (W)<Input required type="number" min={1} max={50000} name="power"/></Label>
  <Label>Hours / day<Input required type="number" step=".01" min=".01" max={24} name="hours"/></Label>
  <Button className="primary">Add</Button></Form>}
  <div className="devices">
   {list.map(d=><div key={d.id} className={d.qty?'device selected':'device'}>
    <div className="deviceMain">
    <Button aria-expanded={edit===d.id} onClick={()=>expand(edit===d.id?'':d.id)}><DeviceIcon id={d.id}/>
      <span>{d.name}<small>{d.watts} W · {d.hours} h/day</small></span><ChevronDown size={14}/></Button>
    <div className="stepper"><IconButton name={'Remove one '+d.name} disabled={!d.qty} click={()=>patch(d.id,{qty:d.qty-1})}><Minus/></IconButton>
    <b>{d.qty}</b><IconButton name={'Add one '+d.name} disabled={d.qty>=99} click={()=>patch(d.id,{qty:d.qty+1})}><Plus/></IconButton></div>
    </div>
    {edit===d.id&&<div className="pair"><Field label="Power per device" value={d.watts} min={1} max={50000} unit="W" onChange={watts=>patch(d.id,{watts})}/>
     <Field label="Hours per day" value={d.hours} min={.01} max={24} unit="h" onChange={hours=>patch(d.id,{hours})}/>
     <small>{daily(d).toFixed(2)} kWh/day</small>{d.id.startsWith('custom-')&&<Button onClick={()=>set(items.filter(i=>i!==d))}>Delete device</Button>}</div>}
   </div>)}
   {!list.length&&<p>No matching devices.</p>}
  </div>
  <div className="dialogFoot"><div aria-live="polite"><strong>{format(annual(items))} kWh/year</strong><small>{quantity(items)} devices · {(annual(items)/365).toFixed(1)} kWh/day</small></div>
  <Button onClick={()=>set(items.map(d=>({...d,qty:0})))}>Clear all</Button>
  <Button className="primary" disabled={!quantity(items)} onClick={()=>{change({devices:items});close()}}><Check/>Use devices</Button></div>
 </Modal>
}
