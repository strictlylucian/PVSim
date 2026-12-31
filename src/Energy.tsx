import {Button,Select,Label,Section,Link} from './ui'
import {PlugZap,ArrowUpRight} from 'lucide-react'
import {PanelAlignment} from './PanelAlignment'
import {Weather} from './SolarResource'
import type {Sunlight} from './useSunlight'
export {Weather} from './SolarResource'
import {quantity} from './devices'
export {Household} from './Household'
import {Field,Row,Switch,type Plan} from './shared'
import {FitCheck} from './FitCheck'
import {kwh,suggestCount} from './energyModel'
import {format,pv,modules,profiles} from './project'
import {trina} from './electrical'
const pattern={
 Evenings:'Heavier use from 17:00 to 23:00, with a smaller morning peak.',
 Daytime:'Heavier use between 09:00 and 17:00.',
 Balanced:'Consumption spread evenly over 24 hours.'
}
export function Needs(props:Plan&{open:()=>void,sunlight:Sunlight}){
 const {p,s,change}=props,unit=profiles[p.region].currency
 return <>
  <Section><h1>Home energy</h1><p>Choose what you want to run on solar.</p>
   {quantity(p.devices)>0&&<Button className="secondary full" onClick={props.open}><PlugZap/>Edit devices</Button>}
  </Section>
  <Section><h3>Usage pattern</h3>
   <Switch items={['Evenings','Daytime','Balanced']} value={p.load} choose={load=>change({load})}/>
   <small>{pattern[p.load]}</small>
   <Field label="Annual energy target" value={p.target} unit="%" min={1} max={200} onChange={target=>change({target})}/>
   <small>{s.demand?'Size the array for '+kwh(s.demand*p.target/100)+' kWh/year.':'Add devices to calculate your annual generation target.'}</small>
  </Section>
  <Section><h3>Electricity rates</h3>
   <div className="pair"><Field label="Import / kWh" value={p.price} unit={unit} min={0} max={5} onChange={price=>change({price})}/>
   <Field label="Export / kWh" value={p.feed} unit={unit} min={0} max={5} onChange={feed=>change({feed})}/></div>
   {!!s.demand&&<><Row label="Yearly cost before solar">{unit}{(s.demand*p.price).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})}</Row>
   <small>Annual demand at the import rate, excluding standing charges.</small></>}
  </Section>
  <Weather {...props}/>
 </>
}
export function Panels(props:Plan&{sunlight:Sunlight}){
 const {p,s,layout,change}=props,m=pv(p),capacity=layout.panels.length
 const suggested=suggestCount(p,layout,s)
 return <>
  <Section><h1>Panel layout</h1><p>{!p.roofs.length?'Draw a roof to calculate usable space.':capacity?capacity+(capacity===1?' panel fits':' panels fit')+' after setbacks and obstructions.':'No panels fit the current roof layout.'}</p>
   <Label>Module class<Select value={p.module} onChange={e=>change({module:e.target.value})}>
   {Object.keys(modules).map(v=><option key={v} value={v}>Trina {v}</option>)}<option>Custom</option></Select></Label>
   {p.module==='Custom'?<div className="pair">{([
    ['watts','Power (W)',100,800],['width','Width (m)',.5,2],['height','Height (m)',.5,3],['beta','Voc (%/°C)',-1,-.01],
    ['voc','Voc (V)',10,100],['vmp','Vmp (V)',5,99],['isc','Isc (A)',1,30],['imp','Imp (A)',1,30]
   ] as const).map(([key,label,min,max])=><Field key={key} label={label} min={min} max={max} value={m[key]} onChange={v=>change({custom:{...m,[key]:v}})}/>)}</div>:
   <small>{m.height} × {m.width} m · <Link href={trina} target="_blank">Module sheet <ArrowUpRight size={12}/></Link></small>}
   {m.vmp>=m.voc&&<p className="warn">Operating voltage (Vmp) must be below open-circuit voltage (Voc). Check the module sheet.</p>}
   {m.imp>=m.isc&&<p className="warn">Operating current (Imp) must be below short-circuit current (Isc). Check the module sheet.</p>}
   <h4>Orientation</h4><Switch value={p.orientation} items={['Auto','Portrait','Landscape']} choose={orientation=>change({orientation})}/>
   <PanelAlignment {...props}/>
   <div className="pair"><Field label="Panel gap" value={p.gap} unit="mm" min={10} max={500} onChange={gap=>change({gap})}/>
   <Field label="Other losses" value={p.loss} unit="%" min={0} max={80} onChange={loss=>change({loss})}/></div>
  </Section>
  <Section><h3>Array sizing</h3><Switch value={p.mode} items={['Demand','Fill roof','Manual']} choose={mode=>{if(mode!==p.mode)change({mode})}}/>
  {p.mode==='Manual'&&<Field label="Panel count" value={p.count} step={1} min={1} max={5000} onChange={count=>change({count})}/>}
  <small>{p.mode==='Demand'?s.demand?'Target '+kwh(s.demand*p.target/100)+' kWh/year before shade and clipping.':'Choose devices in Home to size the array by demand.':
   p.mode==='Manual'?'Choose a count within the available roof space.':'Use every available position on the roof.'}</small>
  {p.mode==='Demand'&&s.demand>0&&capacity>0&&!s.yieldKwh?
   <p>{props.sunlight.busy?'Sizing panels from hourly sunlight…':'Retry sunlight data to size panels by demand.'}</p>:
   <><Row label="Placed / requested">{s.count} / {s.requested}</Row>
   <Row label="Array size">{s.power.toFixed(2)} kWp</Row></>}
  {capacity>0&&s.requested>capacity&&<p className="warn">The roof fits {capacity} of {s.requested} requested panels.</p>}
  {p.mode==='Demand'&&s.count<s.required&&s.required>2*s.maximum&&<p className="warn">Demand exceeds this inverter’s automatic sizing range.</p>}
  {s.count>s.requested&&<p>Raised to meet the minimum string length on each active tracker.</p>}
  {p.mode==='Demand'&&s.valid&&s.count<Math.min(s.required,layout.panels.length)&&s.required<=s.maximum*2&&<p>The two trackers can use {s.count} panels with these roof directions and string limits.</p>}
  {!!s.count&&<FitCheck {...props}/>}
  {!!s.openRoutes.length&&<p className="warn">Finish the circuit in Electrical to resume the forecast.</p>}
  {!s.arrayValid&&!!s.count&&<p className="warn">Outside the inverter design limits. Review the electrical checks.</p>}
  {suggested!==null&&<>
   <Button className="secondary full" onClick={()=>change({count:suggested})}>Set count to {suggested}</Button>
   <small>Nearest count within roof and string limits.{!!p.swaps.length&&' Changing the count resets manual panel swaps.'}</small>
  </>}
  {s.valid&&!!s.yieldKwh&&<>
   <Row label="Annual generation">{kwh(s.energy)} kWh</Row>
   {!!s.demand&&<Row label="Generation / demand">{format(s.energy/s.demand*100)}%</Row>}
  </>}
  </Section><Weather {...props}/>
 </>
}
