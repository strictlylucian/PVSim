import {ReceiptText,PlugZap} from 'lucide-react'
import {useState} from 'react'
import {Button,Form,Input,Label} from './ui'
import {Field,Metrics,type Plan} from './shared'
import {Modal} from './Modal'
import {annual} from './devices'
import {format,profiles,type Project} from './project'
import {energyCosts,money} from './quote'

export function Amount({label,unit,value,name,min=0,max=500000,step=.01}:{label:string,unit?:string,value?:number,name:string,min?:number,max?:number,step?:number}){
 return <Label>{label}<span className="input"><Input type="number" inputMode={step===1?'numeric':'decimal'} required name={name}
  step={step} min={min} max={max} defaultValue={value} onFocus={e=>e.target.select()}/>{unit&&<small>{unit}</small>}</span></Label>
}
export function BillForm({p,save,close}:{p:Project,save:Plan['change'],close:()=>void}){
 const unit=profiles[p.region].currency
 return <Modal title="Use an electricity bill" close={close}>
  <Form className="settings" onSubmit={e=>{
   e.preventDefault()
   const data=new FormData(e.currentTarget)
   save({annualKwh:Number(data.get('energy')),standing:Number(data.get('daily')),price:Number(data.get('import')),feed:Number(data.get('export'))})
   close()
  }}>
   <p>Use the customer’s last 12 months of electricity consumption. Their device list will stay available.</p>
   <Amount label="Annual electricity use" name="energy" unit="kWh" min={1} max={1000000} value={p.annualKwh}/>
   <div className="pair">
    <Amount label="Import / kWh" unit={unit} name="import" value={p.price} max={5} step={.00001}/>
    <Amount label="Export / kWh" unit={unit} name="export" value={p.feed} max={5} step={.00001}/>
   </div>
   <Amount label="Daily standing charge" unit={unit} name="daily" value={p.standing??0} max={20} step={.00001}/>
   <small>Enter rates in {unit}. Use zero for exports without a payment agreement. The daily charge stays on the bill after solar.</small>
   <Button className="primary full" type="submit">Size from this bill</Button>
  </Form>
 </Modal>
}
export function DemandSource({p,change,open}:Pick<Plan,'p'|'change'>&{open:()=>void}){
 const [editing,edit]=useState(false)
 return <>
  <Button className={p.annualKwh?'primary full':'secondary full'} onClick={()=>edit(true)}><ReceiptText/>{p.annualKwh?'Edit electricity bill':'Use an electricity bill'}</Button>
  {p.annualKwh?<Button className="text" onClick={()=>{change({annualKwh:undefined});if(!annual(p.devices))open()}}>
   <PlugZap/>Switch to appliances</Button>:
   <Button className="text" onClick={open}><PlugZap/>{annual(p.devices)?'Edit devices':'Choose devices'}</Button>}
  {editing&&<BillForm p={p} save={change} close={()=>edit(false)}/>}
 </>
}
export function DailyCost({p,s,change}:Pick<Plan,'p'|'s'|'change'>){
 return <>
  <Field label="Daily standing charge" unit={profiles[p.region].currency} value={p.standing??0} min={0} max={20} onChange={standing=>change({standing})}/>
  {!!s.demand&&<small>Yearly cost before solar · {money(p,energyCosts(p,s.demand,0,0).before,true)}</small>}
 </>
}
export function BillUsage({p,s}:Pick<Plan,'p'|'s'>){
 const bill=energyCosts(p,s.demand,0,0)
 return <div className="sheet">
  <h2>Electricity use from bills</h2>
  <p>Using the last 12 months of consumption with the {p.load.toLowerCase()} usage pattern.</p>
  <Metrics items={[
   {label:'Annual usage',value:format(s.demand),unit:'kWh'},
   {label:'Monthly average',value:format(s.demand/12),unit:'kWh'},
   {label:'Annual cost',value:money(p,bill.before)}
  ]}/>
  <p>Estimated annual cost includes {money(p,bill.fixed,true)} in standing charges. The appliance list is saved separately and excluded from this total.</p>
 </div>
}
