import {BillUsage} from './Bill'
import {useState} from 'react'
import {ChevronRight,Plus,PlugZap} from 'lucide-react'
import {Button,Meter} from './ui'
import {Metrics,Switch,type Plan} from './shared'
import {Modal} from './Modal'
import {ApplianceEditor,ApplianceName} from './Appliance'
import {consumption,kwh,replaceDevice,sameDevices} from './energyModel'
import type {Device} from './devices'
import './energy.css'

type Usage=ReturnType<typeof consumption>['rows'][number]
function DemandRow({usage,yearly,edit}:{usage:Usage,yearly:boolean,edit:()=>void}){
 const {item,day,year,share}=usage
 return <Button type="button" className="demandLine" onClick={edit}
  aria-label={'Edit '+item.name+', quantity '+item.qty+', '+kwh(yearly?year:day)+' kWh per '+(yearly?'year':'day')}>
  <ApplianceName device={item}/>
  <span className="usageQty"><span className="unitLabel">Qty </span>{item.qty}</span>
  <span className="usageShare">
   <Meter aria-hidden="true" min={0} max={1} value={share}/>
   <span>{share<.01?'<1':Math.round(share*100)}%</span>
  </span>
  <strong>{kwh(yearly?year:day)} kWh</strong><ChevronRight/>
 </Button>
}

export function Household({p,s,open,change}:Plan&{open:()=>void}){
 const [period,choose]=useState<'Daily'|'Yearly'>('Yearly')
 const [item,edit]=useState<Device|null>(null)
 if(p.annualKwh)return <BillUsage {...{p,s}}/>
 const {rows,summary,total}=consumption(p.devices)
 function apply(devices:Device[]){
  if(!sameDevices(p.devices,devices))change({devices})
  edit(null)
 }
 return <div className="sheet household">
  <div className="sectionTitle">
   <div><h2>Household demand</h2>{!!rows.length&&<small>{summary} · {rows.length} {rows.length===1?'type':'types'}</small>}</div>
   {!!rows.length&&<Button className="primary" onClick={open}><Plus/>Add devices</Button>}
  </div>
  {!rows.length?<div className="demandEmpty">
   <PlugZap/><h3>Start with your appliances</h3>
   <p>Pick the devices you use and how many you have. PVSim estimates your daily and annual electricity use.</p>
   <Button className="primary" onClick={open}>Choose devices</Button>
  </div>:<>
   <Metrics items={[
    {label:'Daily demand',value:kwh(total/365),unit:'kWh'},
    {label:'Yearly demand',value:kwh(total),unit:'kWh'},
    {label:'Generation target · '+p.target+'%',value:kwh(s.demand*p.target/100),unit:'kWh/yr'}
   ]}/>
   <div className="sectionTitle"><h3>Use by appliance</h3><Switch items={['Daily','Yearly']} value={period} choose={choose}/></div>
   <div className="usageList">
    <div className="demandLine usageLabels" aria-hidden="true"><span>Device</span><span>Qty</span><span>Share of demand</span><span>{period} use</span></div>
    {rows.map(usage=><DemandRow key={usage.item.id} usage={usage} yearly={period==='Yearly'} edit={()=>edit(usage.item)}/>)}
   </div>
   <p>Select a device to adjust its quantity, power or daily hours. Each estimate uses the full-power equivalent of a typical day.</p>
  </>}
  {item&&<Modal title="Edit device" close={()=>edit(null)}>
   <ApplianceEditor item={item} cancel={()=>edit(null)}
    save={d=>apply(replaceDevice(p.devices,d))} remove={id=>apply(p.devices.filter(d=>d.id!==id))}/>
  </Modal>}
 </div>
}
