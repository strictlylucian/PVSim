import {useState} from 'react'
import {Refrigerator,WashingMachine,Heater,Shirt,CookingPot,Coffee,Tv,Lightbulb,Laptop,Monitor,Wifi,Smartphone,Droplets,Snowflake,CarFront,Fan,Gamepad2,Plug,Trash2,type LucideIcon} from 'lucide-react'
import {Button,Label,Input,Form} from './ui'
import {catalog,appliance,daily,type Device} from './devices'
import {kwh} from './energyModel'

const icons:Record<string,LucideIcon>={fridge:Refrigerator,washer:WashingMachine,dryer:Shirt,dish:Droplets,oven:CookingPot,kettle:Coffee,tv:Tv,bulb:Lightbulb,laptop:Laptop,pc:Monitor,wifi:Wifi,phone:Smartphone,water:Heater,ac:Snowflake,car:CarFront,heat:Heater,fan:Fan,game:Gamepad2}
export function DeviceIcon({id}:{id:string}){
 const Icon=id.startsWith('custom-')?Plug:icons[id]
 return <Icon/>
}
export function ApplianceName({device:d}:{device:Device}){
 return <span className="applianceName"><DeviceIcon id={d.id}/><span>{d.name}<small>{d.watts.toLocaleString('en-GB')} W · {d.hours} h/day</small></span></span>
}
type EditorProps={item:Device|null,save:(d:Device)=>void,cancel:()=>void,remove:(id:string)=>void}

export function ApplianceEditor({item,save,cancel,remove}:EditorProps){
 const [name,rename]=useState(item?item.name:'')
 const [power,setPower]=useState(item?String(item.watts):'')
 const [hours,setHours]=useState(item?String(item.hours):'')
 const [qty,setQty]=useState(item?String(Math.max(item.qty,1)):'1')
 const [deleting,confirm]=useState(false)
 const custom=!item||item.id.startsWith('custom-')
 const original=catalog.find(d=>d.id===item?.id)
 const preview=appliance.safeParse({id:item?item.id:'new',name,watts:Number(power),hours:Number(hours),qty:qty===''?null:Number(qty)})
 if(deleting&&item)return <div className="settings">
  <p>Delete <strong>{item.name}</strong> from the custom devices in this project?</p>
  <div className="usageActions"><Button type="button" className="secondary" autoFocus onClick={()=>confirm(false)}>Keep device</Button>
   <Button type="button" className="secondary warn" onClick={()=>remove(item.id)}><Trash2/>Delete device</Button></div>
 </div>
 return <Form className="settings usageForm" onSubmit={e=>{
  e.preventDefault()
  if(preview.success)save({...preview.data,id:item?item.id:'custom-'+crypto.randomUUID()})
 }}>
  {custom?<Label>Device name<Input autoFocus required maxLength={45} value={name} pattern=".*\S.*" onChange={e=>rename(e.target.value)}/></Label>:
   <ApplianceName device={item}/>}
  <div className="pair">
   <Label>Power per device (W)<Input autoFocus={!custom} required type="number" min={1} max={50000} step="any" value={power} onChange={e=>setPower(e.target.value)}/></Label>
   <Label>Hours per day<Input required type="number" min={.01} max={24} step="any" value={hours} onChange={e=>setHours(e.target.value)}/></Label>
  </div>
  <small>Use equivalent full-power hours. For 30 minutes per day, enter 0.5.</small>
  <div className="pair">
   <Label>Quantity<Input required type="number" min={item?0:1} max={99} step={1} value={qty} onChange={e=>setQty(e.target.value)}/></Label>
   <div className="usageEstimate" role="status">{preview.success?
    <><strong>{kwh(daily(preview.data))} kWh/day</strong><small>{kwh(daily(preview.data)*365)} kWh/year</small></>:
    <small>Complete the fields to estimate use.</small>}</div>
  </div>
  <div className="usageControls">
   {original&&<Button type="button" className="text" onClick={()=>{setPower(String(original.watts));setHours(String(original.hours))}}>Reset estimates</Button>}
   {custom&&item&&<Button type="button" className="text warn" onClick={()=>confirm(true)}><Trash2/>Delete device</Button>}
   <div className="usageActions">
    <Button type="button" className="secondary" onClick={cancel}>Cancel</Button>
    <Button type="submit" className="primary">{item?'Apply changes':'Add device'}</Button>
   </div>
  </div>
 </Form>
}
