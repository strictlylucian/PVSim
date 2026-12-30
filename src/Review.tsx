import {Label,Input,Section,TextArea,Link} from './ui'
import {FitCheck} from './FitCheck'
import {StringView} from './StringView'
import {assignments} from './stringPlan'
import {marginCapacity,type Layout} from './geometry'
import {Bar} from './ui'
import {CheckCircle2,TriangleAlert} from 'lucide-react'
import {profiles,format,type Project} from './project'
import {SingleLine,Legend} from './SingleLine'
import {routeRows} from './circuit'
import {RouteSchedule} from './RouteSchedule'
import {materials,review,manual} from './electrical'
import type {Simulation} from './simulation'
import {Field,Row,type Plan} from './shared'
export function saveFile(p:Project,s:Simulation,csv:boolean,layout:Layout){
 const tighter=csv?marginCapacity(p,.05):[]
 const data=csv?[['Automatic check','Status'],...s.checks.map(([k,v])=>[k,v?'Pass':'Review']),
 ['Roof','Pitch (deg)','Azimuth (deg)','Setback (m)','Panels','Annual kWh','Shade loss before clipping (kWh)','Capacity with 5 cm extra clearance'],
 ...s.faces.map((f,i)=>[i+1,f.pitch,f.azimuth,f.setback,f.count,s.valid&&s.yieldKwh?f.energy.toFixed(1):'Pending',s.valid&&s.yieldKwh?f.shade.toFixed(1):'Pending',tighter[i]]),
 ['Equipment','Quantity'],...materials(p,s),['Link','From','To','Function','Plan','Run (m)'],...routeRows(s.circuit),['Module','Tracker','Sequence','Latitude','Longitude'],
 ...assignments(p,s,layout.panels).map(m=>[m.name,m.tracker,m.sequence,...m.center]),
 ['Survey review','State'],...review(p).map(t=>[t,p.reviewed.includes(t)?'Reviewed':'Pending'])].map(row=>row.map(v=>'"'+v+'"').join(',')).join('\r\n'):JSON.stringify(p)
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([data],{type:csv?'text/csv':'application/json'}))
 link.download=p.name+(csv?'.csv':'.json');link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
export function Summary({p,s,change,layout}:Plan){
 const unit=profiles[p.region].currency
 return <>
  <Section><h1>System review</h1><p>{p.name} · {p.region}</p>
  <Row label="Usable roof">{layout.usable.toFixed(1)} m²</Row>
  <Row label={s.count+' panels'}>{s.power.toFixed(2)} kWp</Row>
  <Row label="Battery bank">{(p.batteries*5.12).toFixed(2)} kWh</Row>
  <Row label="Demand">{format(s.demand)} kWh/yr</Row>
  {s.valid&&s.yieldKwh&&s.demand>0?<><Row label="Generation">{format(s.energy)} kWh/yr</Row>
   <Row label="Demand covered">{format(s.used/s.demand*100)}%</Row><Row label="Grid import">{format(s.demand-s.used)} kWh</Row>
   <Row label="Surplus">{format(s.sold)} kWh</Row>
   <Row label="Clipping">{format(Math.max(s.clipped,0))} kWh</Row></>:<p className="warn">{s.openRoutes.length?'Complete open circuit links to run the forecast.':'Check devices, sunlight data and electrical limits to run the forecast.'}</p>}</Section>
  <Section><h3>Cost estimate</h3>
   <div className="print"><Row label="Assumed price">{unit}{format(p.cost)}</Row></div>
   <Field label="Installed price" unit={unit} min={0} max={500000} value={p.cost} onChange={cost=>change({cost})}/>
   {s.savings>0&&s.demand>0&&<><Row label="Annual value">{unit}{format(s.savings)}</Row>
   <Row label="Simple payback">{(p.cost/s.savings).toFixed(1)} years</Row></>}
   <small>Assumes all surplus can be sold. Excludes financing, degradation and maintenance.</small>
  </Section>
  <Section><Label>Survey notes<TextArea maxLength={5000} rows={5} value={p.notes} onChange={e=>change({notes:e.target.value})}/></Label><p className="print">{p.notes}</p></Section>
 </>
}
export function Checks({s}:{s:Simulation}){
 return <>{s.checks.map(([label,ok])=><div className={'check '+(ok?'':'warn')} key={label}>{ok?<CheckCircle2 aria-label="Passed"/>:<TriangleAlert aria-label="Review"/>}{label}</div>)}</>
}
export function Review(props:Plan){
 const {p,s,change}=props
 return <article className="sheet">
 <div className="print"><h1>{p.name} · {p.site}</h1><Summary {...props}/></div>
 <h2 className="screen">Design checklist</h2>
 {s.energy>0&&<><h3>Monthly generation · kWh</h3>
 <div className="chart">{s.monthly.map((v,i)=><div key={i}><small>{format(v)}</small>
 <Bar fraction={v/Math.max(...s.monthly)}/><small>{'JFMAMJJASOND'[i]}</small></div>)}</div>
 <p>2024 hourly irradiance from <Link href="https://open-meteo.com/">Open-Meteo</Link>. Assumes {p.loss}% losses, 80% usable storage, 95% efficiency each way, 4 kW battery flow and a 5.2 kW output cap. {p.heights.some(Boolean)?'Estimated direct shade loss before clipping is '+s.shaded.toFixed(1)+' kWh. Only raised obstructions on the same face are modelled.':'No local shading applied.'}</p></>}
 <h2 className="pageTitle print">Design checklist</h2><h3>Automatic checks</h3><Checks s={s}/>
 <h3>Site and electrical review · {review(p).filter(t=>p.reviewed.includes(t)).length}/{review(p).length}</h3>
 {review(p).map(t=><Label className="check" key={t}><Input type="checkbox" checked={p.reviewed.includes(t)} onChange={e=>change({reviewed:e.target.checked?[...p.reviewed,t]:p.reviewed.filter(v=>v!==t)})}/>{t}</Label>)}
 <p><Link href={manual} target="_blank">Victron installation manual</Link> · <Link href={profiles[p.region].link} target="_blank">{p.region} reference</Link> · <Link href="https://webstore.iec.ch/en/publication/110893" target="_blank">IEC 62548-1</Link></p>
 <h2 className="pageTitle print">Equipment and mounting</h2><h3>Installation assumptions</h3>
 {s.faces.map((f,i)=><p key={i}>Roof {i+1} · {f.pitch}° pitch · {f.azimuth}° azimuth · {f.setback} m setback · {f.count} panels {s.valid&&s.yieldKwh?'· '+format(f.energy)+' kWh/yr':''}</p>)}
 <p>Azimuth clockwise from north · {p.gap} mm between modules. Wall centres at {p.mount.inverter} mm for the inverter and {p.mount.cabinet} mm for the cabinet.</p>
 <p>Demand uses selected device quantities and estimated hours. DC design cell range {p.cold}°C to {p.hot}°C.</p>
 <FitCheck {...props}/>
 <h3>Equipment schedule</h3>
 {materials(p,s).map(([item,n])=><Row key={item} label={String(item)}>× {n}</Row>)}
 <h2 className="pageTitle print">Electrical design</h2><h3>Single-line diagram</h3>
 <Legend/><SingleLine c={s.circuit}/>
 {!!s.openRoutes.length&&<p className="warn">{s.openRoutes.length} open links. See the schedule for details.</p>}
 {s.strings.map(t=><p key={t.label}>{t.label} · {assignments(p,s,props.layout.panels).filter(a=>a.tracker===t.label).map(a=>a.name).join(' → ')}</p>)}
 <div className="print"><StringView {...props}/></div>
 <h2 className="pageTitle print">Connection schedule</h2>
 <h3>Planned routes</h3>
 <p>Lengths are one-way runs in metres. A dash means no length has been recorded.</p>
 <RouteSchedule c={s.circuit}/>
 </article>
}
