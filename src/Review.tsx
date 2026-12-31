import {money,pricing} from './quote'
import {Button,Label,Input,Section,TextArea,Link} from './ui'
import {FitCheck} from './FitCheck'
import {StringView} from './StringView'
import {assignments} from './stringPlan'
import {marginCapacity,type Layout} from './geometry'
import {download} from './download'
import {useState} from 'react'
import {GenerationChart} from './GenerationChart'
import {RoutingChecks} from './RouteDetails'
import './review.css'
import {CheckCircle2,TriangleAlert,ArrowRight} from 'lucide-react'
import {profiles,format,type Project} from './project'
import {SingleLine,Legend} from './SingleLine'
import {routeRows} from './circuit'
import {RouteSchedule} from './RouteSchedule'
import {materials,review,manual} from './electrical'
import type {Simulation} from './simulation'
import {Field,Row,Metrics,Switch,type Plan} from './shared'
export function saveFile(p:Project,s:Simulation,csv:boolean,layout:Layout){
 const tighter=csv?marginCapacity(p,.05):[]
 const data=csv?[['Automatic check','Status'],...s.checks.map(([k,v])=>[k,v?'Pass':'Review']),
 ['Roof','Pitch (deg)','Azimuth (deg)','Setback (m)','Panels','Annual kWh','Shade loss before clipping (kWh)','Capacity with 5 cm extra clearance'],
 ...s.faces.map((f,i)=>[i+1,f.pitch,f.azimuth,f.setback,f.count,s.valid&&s.yieldKwh?f.energy.toFixed(1):'Pending',s.valid&&s.yieldKwh?f.shade.toFixed(1):'Pending',tighter[i]]),
 ['Equipment','Quantity'],...materials(p,s),['Link','From','To','Function','Plan','Run (m)'],...routeRows(s.circuit),['Module','Tracker','Sequence','Latitude','Longitude'],
 ...assignments(p,s,layout.panels).map(m=>[m.name,m.tracker,m.sequence,...m.center]),
 ['Survey review','State'],...review(p).map(t=>[t,p.reviewed.includes(t)?'Reviewed':'Pending'])].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'):JSON.stringify(p)
 download(data,p.name+(csv?'.csv':'.json'),csv?'text/csv':'application/json')
}
export function Summary({p,s,change,layout}:Plan){
 const quote=pricing(p,s.count),unit=profiles[p.region].currency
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
   <div className="print"><Row label="Assumed price">{quote.priced?money(p,quote.total,true):"Pending"}</Row></div>
   {p.proposal?.rates?<Row label="Itemised in Proposal">{quote.priced?money(p,quote.total,true):'Check prices'}</Row>:<Field label="Installed price" unit={unit} min={0} max={500000} value={p.cost} onChange={cost=>change({cost})}/>}
   {quote.priced&&s.savings>0&&s.demand>0&&<><Row label="Annual value">{unit}{format(s.savings)}</Row>
   <Row label="Simple payback">{(quote.total/s.savings).toFixed(1)} years</Row></>}
   <small>Assumes all surplus can be sold. Excludes financing, degradation and maintenance.</small>
  </Section>
  <Section><Label>Survey notes<TextArea maxLength={5000} rows={5} value={p.notes} onChange={e=>change({notes:e.target.value})}/></Label><p className="print">{p.notes}</p></Section>
 </>
}
type Navigate=(page:number)=>void
export function Checks({s,navigate,remaining=false}:{s:Simulation,navigate?:Navigate,remaining?:boolean}){
 return <>{s.checks.map(([label,ok,step])=><div className={'check '+(ok?remaining?'printOnly':'':'warn')} key={label}>
  {ok?<CheckCircle2 aria-label="Passed"/>:<TriangleAlert aria-label="Review"/>}
  <span>{label}</span>
  {!ok&&navigate&&<Button className="text reviewLink screen" onClick={()=>navigate(step)}>
   {['Roof','Home','Panels','Electrical'][step]}<ArrowRight/></Button>}
 </div>)}</>
}

function Checklist({p,s,change,navigate}:Plan&{navigate:Navigate}){
 const [filter,show]=useState('All')
 const remaining=filter==='Outstanding'
 const checks=review(p),done=checks.filter(t=>p.reviewed.includes(t)).length
 const passed=s.checks.filter(([,ok])=>ok).length
 return <div className="reviewGroup">
  <div className="screen"><Metrics items={[
   {label:'Automatic checks',value:passed+' / '+s.checks.length,unit:'passed'},
   {label:'Manual review',value:done+' / '+checks.length,unit:'recorded'},
   {label:'Circuit links',value:String(s.circuit.routes.length-s.openRoutes.length)+' / '+s.circuit.routes.length,unit:'connected'}
  ]}/></div>
  <h2 className="pageTitle print">Design checklist</h2>
  <div className="sectionTitle"><h3>Automatic checks</h3>
   <div className="screen"><Switch items={['All','Outstanding']} value={filter} choose={show}/></div>
  </div>
  {passed===s.checks.length&&remaining&&<p className="screen">All automatic checks passed.</p>}
  <Checks s={s} navigate={navigate} remaining={remaining}/>
  <div className="sectionTitle"><h3>Site and electrical review</h3><small role="status">{done} of {checks.length} recorded · {p.region}</small></div>
  {checks.map(t=>{
   const checked=p.reviewed.includes(t)
   return <Label className={'check'+(checked&&remaining?' printOnly':'')} key={t}><Input type="checkbox" checked={checked}
    onChange={e=>change({reviewed:e.target.checked?[...p.reviewed,t]:p.reviewed.filter(v=>v!==t)})}/>{t}</Label>
  })}
  {remaining&&done===checks.length&&<p className="screen">All manual items recorded.</p>}
  <p><Link href={manual} target="_blank">Victron installation manual</Link> · <Link href={profiles[p.region].link} target="_blank">{p.region} reference</Link> · <Link href="https://webstore.iec.ch/en/publication/110893" target="_blank">IEC 62548-1</Link></p>
 </div>
}

export function Review(props:Plan&{navigate:Navigate}){
 const {p,s,navigate}=props
 const [current,show]=useState('Overview')
 const style=(name:string)=>current===name?'reviewView':'reviewView inactiveView'
 const forecast=s.valid&&s.yieldKwh&&s.energy>0
 const failed=s.checks.findIndex(([,ok])=>!ok)
 const pending=review(p).filter(v=>!p.reviewed.includes(v)).length
 return <article className="sheet reviewPage">
 <div className="print"><h1>{p.name} · {p.site}</h1><Summary {...props}/></div>
 <div className="screen">
  <div className="reviewTitle"><h2>Design report</h2><small>{p.site}</small></div>
  <Switch items={['Overview','Checks','Equipment','Wiring']} value={current} choose={show}/>
 </div>
 <div className={style('Overview')}>
  <div className="screen"><Metrics items={[
   {label:'Installed capacity',value:s.power.toFixed(2),unit:'kWp'},
   {label:'Annual generation',value:forecast?format(s.energy):'Pending',unit:forecast?'kWh':''},
   {label:'Demand covered',value:forecast&&s.demand?format(s.used/s.demand*100)+'%':'Pending'}
  ]}/></div>
  {forecast&&<GenerationChart p={p} s={s}/>}
  <div className="screen">
   {failed>=0&&<div className="reviewHelp">
    <p className="warn">{s.checks[failed][0]}</p>
    <Button className="text" onClick={()=>navigate(s.checks[failed][2])}>Review inputs<ArrowRight/></Button>
   </div>}
   <div className="reviewHelp">
    <p>{failed<0?'All automatic checks passed':s.checks.filter(([,ok])=>!ok).length+' to review'} · {pending} manual items pending</p>
    <Button className="text" onClick={()=>show('Checks')}>View checks<ArrowRight/></Button>
   </div>
  </div>
 </div>
 <div className={style('Checks')}><Checklist {...props}/></div>
 <div className={style('Equipment')}>
 <h2 className="pageTitle print">Equipment and mounting</h2><h3>Installation assumptions</h3>
 {s.faces.map((f,i)=><p key={i}>Roof {i+1} · {f.pitch}° pitch · {f.azimuth}° azimuth · {f.setback} m setback · {f.count} panels {s.valid&&s.yieldKwh?'· '+format(f.energy)+' kWh/yr':''}</p>)}
 <p>Azimuth clockwise from north · {p.gap} mm between modules. Wall centres at {p.mount.inverter} mm for the inverter and {p.mount.cabinet} mm for the cabinet.</p>
 <p>{p.annualKwh?'Demand uses 12 months of billed electricity.':'Demand uses selected device quantities and estimated hours.'} DC design cell range {p.cold}°C to {p.hot}°C.</p>
 <FitCheck {...props}/>
 <h3>Equipment schedule</h3>
 {materials(p,s).map(([item,n])=><Row key={item} label={String(item)}>× {n}</Row>)}
 </div>
 <div className={style("Wiring")}>
 <h2 className="pageTitle print">Electrical design</h2><h3>Single-line diagram</h3>
 <Legend/><SingleLine c={s.circuit}/>
 {!!s.openRoutes.length&&<p className="warn">{s.openRoutes.length} open links. See the schedule for details.</p>}
 {s.strings.map(t=><p key={t.label}>{t.label} · {assignments(p,s,props.layout.panels).filter(a=>a.tracker===t.label).map(a=>a.name).join(' → ')}</p>)}
 <div className="print"><StringView {...props}/></div>
 <h2 className="pageTitle print">Connection schedule</h2>
 <h3>Planned routes</h3>
 <p>Lengths are one-way runs in metres. A dash means no length has been recorded.</p>
 <RouteSchedule c={s.circuit}/>
 <RoutingChecks p={p} s={s}/>
 </div>
 </article>
}
