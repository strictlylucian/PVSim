import {Button,Select,Label,Section,Link,Meter} from './ui'
import {Plus,Sun,PlugZap,ChartNoAxesColumn,ArrowUpRight} from 'lucide-react'
import {useState} from 'react'
import {daily,quantity} from './devices'
import {DeviceIcon} from './DevicePicker'
import {Field,Row,Switch,type Plan} from './shared'
import {FitCheck} from './FitCheck'
import {loadFaces} from './planes'
import {format,pv,modules,profiles} from './project'
import {trina} from './electrical'
export function Weather({p,s,change,report}:Plan){
 const [busy,set]=useState(false)
 return <Section><h3>Solar resource</h3>
 {s.yieldKwh?<Row label="Unshaded yield">{format(s.yieldKwh)} kWh/kWp</Row>:<p>{p.roofs.length?'Load hourly sunlight for each roof direction to size panels by demand.':'Draw a roof first to calculate solar yield.'}</p>}
 {s.faces.length>1&&s.faces.map((f,i)=><Row key={i} label={'Roof '+(i+1)+' · '+f.count+' of '+f.capacity}>
  {!f.hours?'Needs data':s.yieldKwh&&s.valid?format(f.energy)+' kWh':'—'}</Row>)}
 {p.heights.some(Boolean)&&<small>{s.yieldKwh&&s.valid?'Estimated shade loss before clipping: '+s.shaded.toFixed(1)+' kWh/year.':'Raised obstructions need direct sunlight data and a valid layout.'} Sizing uses unshaded yield. The forecast includes shade on the same roof face.</small>}
 <Button className="secondary full" disabled={busy||!p.roofs.length} onClick={async()=>{
  set(true)
  try{change(await loadFaces(p))}catch(e){report(String(e))}finally{set(false)}
 }}><Sun/>{busy?'Loading…':s.yieldKwh?'Refresh sunlight data':'Load sunlight data'}</Button>
 <small>2024 tilted irradiance · <Link href="https://open-meteo.com/" target="_blank">Open-Meteo</Link> · CC BY 4.0</small>
 </Section>
}
export function Needs(props:Plan&{open:()=>void}){
 const {p,s,change}=props,unit=profiles[p.region].currency
 return <>
  <Section><h1>Home energy</h1><p>Choose what you want to run on solar.</p>
   <Button className="secondary full" onClick={props.open}><PlugZap/>{quantity(p.devices)?'Edit devices':'Choose devices'}<Plus/></Button>
   <Row label="Daily use">{(s.demand/365).toFixed(1)} kWh</Row><Row label="Annual use">{format(s.demand)} kWh</Row>
  </Section>
  <Section><h3>Usage pattern</h3>
   <Switch items={['Evenings','Daytime','Balanced']} value={p.load} choose={load=>change({load})}/>
   <Field label="Annual energy target" value={p.target} unit="%" min={1} max={200} onChange={target=>change({target})}/>
   <div className="pair"><Field label="Import / kWh" value={p.price} unit={unit} min={0} max={5} onChange={price=>change({price})}/>
   <Field label="Export / kWh" value={p.feed} unit={unit} min={0} max={5} onChange={feed=>change({feed})}/></div>
  </Section>
  <Weather {...props}/>
 </>
}
export function Household({p,s,open}:Plan&{open:()=>void}){
 return <div className="sheet"><div className="sectionTitle"><h2>Your appliances</h2><Button className="primary" onClick={open}><Plus/>Add devices</Button></div>
 <p>{quantity(p.devices)} devices · {format(s.demand)} kWh per year</p>
 {[...p.devices].filter(d=>d.qty).sort((a,b)=>daily(b)-daily(a)).map(d=><div className="deviceLine" key={d.id}><DeviceIcon id={d.id}/><span>{d.name} × {d.qty}</span><Meter min={0} max={s.demand} value={daily(d)*365}/><b>{format(daily(d)*365)} kWh</b></div>)}
 <p>Daily estimates use equivalent full-power hours. Adjust them to reflect actual use. The usage pattern distributes total demand across each day.</p></div>
}
export function Panels(props:Plan){
 const {p,s,layout,change}=props,m=pv(p)
 return <>
  <Section><h1>Panel layout</h1><p>{layout.panels.length} panels fit this grid with setbacks.</p>
   <Label>Module class<Select value={p.module} onChange={e=>change({module:e.target.value})}>
   {Object.keys(modules).map(v=><option key={v} value={v}>Trina {v}</option>)}<option>Custom</option></Select></Label>
   {p.module==='Custom'?<div className="pair">{([
    ['watts','Power (W)',100,800],['width','Width (m)',.5,2],['height','Height (m)',.5,3],['beta','Voc (%/°C)',-1,-.01],
    ['voc','Voc (V)',10,100],['vmp','Vmp (V)',5,99],['isc','Isc (A)',1,30],['imp','Imp (A)',1,30]
   ] as const).map(([key,label,min,max])=><Field key={key} label={label} min={min} max={max} value={m[key]} onChange={v=>change({custom:{...m,[key]:v}})}/>)}</div>:
   <small>{m.height} × {m.width} m · <Link href={trina} target="_blank">Module sheet <ArrowUpRight size={12}/></Link></small>}
   <h4>Orientation</h4><Switch value={p.orientation} items={['Auto','Portrait','Landscape']} choose={orientation=>change({orientation})}/>
   <div className="pair"><Field label="Panel gap" value={p.gap} unit="mm" min={10} max={500} onChange={gap=>change({gap})}/>
   <Field label="Other losses" value={p.loss} unit="%" min={0} max={80} onChange={loss=>change({loss})}/></div>
  </Section>
  <Section><h3>Array sizing</h3><Switch value={p.mode} items={['Demand','Fill roof','Manual']} choose={mode=>change({mode})}/>
  {p.mode==='Manual'&&<Field label="Panel count" value={p.count} step={1} min={1} max={5000} onChange={count=>change({count})}/>}
  <Row label="Placed / requested">{s.count} / {s.requested}</Row>
  {s.requested>layout.panels.length&&<p className="warn">Insufficient roof space for the requested count.</p>}
  {p.mode==='Demand'&&s.count<s.required&&s.required>2*s.maximum&&<p className="warn">Demand exceeds this inverter’s automatic sizing range.</p>}
  {s.count>s.requested&&<p>Raised to meet the minimum string length on each active tracker.</p>}
  {p.mode==='Demand'&&s.valid&&s.count<Math.min(s.required,layout.panels.length)&&s.required<=s.maximum*2&&<p>The two trackers can use {s.count} panels with these roof directions and string limits.</p>}
  {!!s.count&&<FitCheck {...props}/>}
  {!!s.openRoutes.length&&<p className="warn">Finish the circuit in Electrical to resume the forecast.</p>}
  {!s.arrayValid&&!!s.count&&<p className="warn">Outside the inverter design limits. Review the electrical checks.</p>}
  {!s.demand&&<p>Choose home devices for demand sizing.</p>}
  {s.valid&&!!s.demand&&!!s.yieldKwh&&<Row label="Annual generation / use"><ChartNoAxesColumn/>{format(s.energy/s.demand*100)}%</Row>}
  </Section><Weather {...props}/>
 </>
}
