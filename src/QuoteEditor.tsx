import {useState} from 'react'
import {Button,Form,Input,Label,TextArea} from './ui'
import {Amount} from './Bill'
import {Modal} from './Modal'
import {Field,Row,Switch,type Plan} from './shared'
import {format,profiles} from './project'
import {money,priceBasis,pricing} from './quote'
import {offer,suggestOption} from './offers'
import {emptyProposal,type Alternative,type Rates} from './proposalSchema'

type Props=Plan&{close:()=>void}
export function DetailsEditor({p,change,close}:Props){
 const q=p.proposal??emptyProposal
 return <Modal title="Customer and installer" close={close}>
  <Form className="settings" onSubmit={event=>{
   event.preventDefault()
   const data=new FormData(event.currentTarget)
   const read=(key:string)=>String(data.get(key)).trim()
   change({proposal:{...q,customer:read('customer'),business:read('business'),contact:read('contact'),
    reference:read('reference'),until:read('until'),scope:read('scope'),next:read('next')}})
   close()
  }}>
   <Label>Customer name<Input name="customer" defaultValue={q.customer} maxLength={70}/></Label>
   <Label>Company name<Input name="business" defaultValue={q.business} maxLength={64}/></Label>
   <Label>Contact details<Input name="contact" defaultValue={q.contact} maxLength={96} placeholder="Sales contact, phone or email"/></Label>
   <div className="pair">
    <Label>Quote reference<Input name="reference" defaultValue={q.reference} maxLength={36}/></Label>
    <Label>Valid until<Input name="until" type="date" defaultValue={q.until} max="9999-12-31"/></Label>
   </div>
   <Label>Included work and exclusions<TextArea name="scope" rows={3} defaultValue={q.scope} maxLength={360} placeholder="Scaffolding, monitoring, warranties, exclusions…"/></Label>
   <Label>Next steps<TextArea name="next" rows={2} defaultValue={q.next} maxLength={280} placeholder="Site survey date and how to confirm"/></Label>
   <small>These details appear on the customer copy. Internal review notes stay private.</small>
   <Button className="primary full" type="submit">Save details</Button>
  </Form>
 </Modal>
}

function readRates(form:HTMLFormElement):Rates{
 const data=new FormData(form)
 const num=(name:string)=>Number(data.get(name))
 return {panel:num('panel'),battery:num('battery'),hardware:num('hardware'),installation:num('installation'),
  extra:num('extra'),extraLabel:String(data.get('extraLabel')).trim(),discount:num('discount')}
}
export function PriceEditor({p,s,change,close}:Props){
 const q=p.proposal??emptyProposal,unit=profiles[p.region].currency
 const [method,set]=useState(q.rates?'Itemised':'Fixed')
 const [rates,edit]=useState<Rates>(q.rates??{panel:0,battery:0,hardware:0,installation:0,extra:0,extraLabel:'',discount:0})
 const [fixed,setFixed]=useState(p.cost)
 const itemised=method==='Itemised'
 const proposal={...q,rates:itemised?rates:undefined}
 const totals=[undefined,...q.options].map(o=>pricing({...p,cost:fixed,proposal},o?.count??s.count,o))
 const invalid=totals.find((v,i)=>(itemised||!i)&&!v.priced)
 return <Modal title="Installation pricing" close={close}>
  <Form className="settings" onChange={event=>{
   if(itemised)edit(readRates(event.currentTarget))
   else setFixed(Number(new FormData(event.currentTarget).get('fixed')))
  }} onSubmit={event=>{
   event.preventDefault()
   if(invalid)return
   change({cost:fixed,proposal:{...proposal,basis:itemised?undefined:priceBasis({...p,cost:fixed},s.count)}})
   close()
  }}>
   <Switch items={['Fixed','Itemised']} value={method} choose={set}/>
   <p>Enter customer prices in {unit}, including applicable taxes. {itemised?'Quantities update for every option.':'Each option has its own fixed price.'}</p>
   {itemised?<div className="rateGrid">
    <Amount name="panel" label="Per panel" unit={unit} value={rates.panel}/>
    <Amount name="battery" label="Per 5.12 kWh battery" unit={unit} value={rates.battery}/>
    <Amount name="hardware" label="Inverter and equipment" unit={unit} value={rates.hardware}/>
    <Amount name="installation" label="Installation" unit={unit} value={rates.installation}/>
    <Label>Additional work<Input name="extraLabel" maxLength={48} defaultValue={rates.extraLabel} placeholder="Scaffolding"/></Label>
    <Amount name="extra" label="Extra charge" unit={unit} value={rates.extra}/>
    <Amount name="discount" label="Discount" unit={unit} value={rates.discount}/>
   </div>:<Amount name="fixed" label="Installed price" unit={unit} min={.01} value={fixed}/>}
   <div aria-live="polite">{totals.map((total,i)=><Row key={i} label={i?q.options[i-1].name:'Proposed system'}>{!i&&!s.count&&itemised?'Choose panels first':total.total?money(p,total.total,true):'To confirm'}</Row>)}</div>
   {invalid&&<small className="warn">Enter a positive total up to {unit}500,000 for {itemised?'each option':'the proposed system'}.</small>}
   <Button className="primary full" type="submit" disabled={!!invalid}>Confirm pricing</Button>
  </Form>
 </Modal>
}

export function AlternativeEditor({p,layout,s,change,close,i,pick}:Props&{i:number,pick:(value:number)=>void}){
 const q=p.proposal??emptyProposal,original=q.options[i]
 const [trial,set]=useState<Alternative|null>(()=>original??suggestOption(p,layout,s))
 if(!trial)return <Modal title="Compare another system" close={close}><div className="settings">No other panel and battery combination fits the current design.</div></Modal>
 const value=offer(p,layout,s,trial)
 const others=[{count:s.count,batteries:p.batteries,name:'Proposed system'},...q.options.filter((_,index)=>index!==i)]
 const problem=value.problem||
  (others.some(o=>o.count===trial.count&&o.batteries===trial.batteries)?'This system is already in the comparison. Change the count or storage.':'')||
  (!trial.name.trim()||others.some(o=>o.name.toLowerCase()===trial.name.trim().toLowerCase())?'Give this option a unique name.':'')
 return <Modal title={original?'Edit option':'Add comparison option'} close={close}>
  <Form className="settings" onSubmit={event=>{
   event.preventDefault()
   if(problem)return
   const options=q.options.slice()
   options[i]={...trial,name:trial.name.trim()}
   change({proposal:{...q,options}});pick(i+1);close()
  }}>
   <Label>Option name<Input required maxLength={32} value={trial.name} onChange={e=>set({...trial,name:e.target.value})}/></Label>
   <Field label="Panels" min={1} max={Math.max(1,Math.min(5000,s.capacity))} step={1} value={trial.count} onChange={count=>set({...trial,count})}/>
   <h3>Battery storage</h3>
   <Switch items={['5.12 kWh','10.24 kWh']} value={trial.batteries===1?'5.12 kWh':'10.24 kWh'}
    choose={v=>set({...trial,batteries:v==='5.12 kWh'?1:2})}/>
   {q.rates?<Row label="Installed price">{money(p,value.price.total,true)}</Row>:
    <Field label="Installed price (zero if pending)" unit={profiles[p.region].currency} value={trial.cost} min={0} max={500000} step={.01}
     onChange={cost=>set({...trial,cost})}/>}
   <small>Uses automatic panel placement and string allocation on the same roof.</small>
   <div role="status">{problem?<p className="warn">{problem}</p>:<>
    <Row label="Annual generation">{format(value.s.energy)} kWh</Row>
    <Row label="Annual savings">{money(p,value.bill.benefit,true)}</Row>
    <Row label="Change in annual savings">{money(p,value.bill.benefit-s.savings,true)}</Row>
   </>}</div>
   <Button className="primary full" type="submit" disabled={!!problem}>Save option</Button>
  </Form>
 </Modal>
}
