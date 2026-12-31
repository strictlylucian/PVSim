import {RoutingChecks} from './RouteDetails'
import {Button,Select,Label,Section,Link} from './ui'
import {placementOptions} from './railMoves'
import {cabinet,manufacturer,manual,type Device} from './electrical'
import models from './models.json'
import {Field,Row,Switch,type Plan} from './shared'
export type ElectricalProps=Plan&{tab:string,view:(v:string)=>void}
function RailSlot({p,change,report,rail,d}:Pick<Plan,'p'|'change'|'report'>&{rail:Device[],d:Device}){
 const choices=placementOptions(p,rail,d)
 const current=d.pos-d.zone*p.slots+1
 return <Label className="slot">{d.id} · {d.name}
  <Select value={current} onChange={e=>{
   const chosen=choices[Number(e.target.value)-1]
   if(!chosen?.allowed)return report('Choose a free slot, swap matching devices or optimise the layout.')
   change({positions:chosen.positions})
  }}>
   {!choices[current-1]&&<option value={current} disabled>Conflict</option>}
   {choices.map(({slot,allowed,swap})=><option key={slot} value={slot} disabled={!allowed}>
    {slot}{swap&&allowed?' · Swap '+swap:''}
   </option>)}
  </Select>
 </Label>
}
export function Electrical({p,s,change,tab,view,report}:ElectricalProps){
 const rail=cabinet(p,s)
 return <>
 <Section><h1>Electrical design</h1><p>Victron Multi RS Solar · 230 V · {p.region}</p>
 <Switch value={tab} items={['Circuit','Cabinet','3D view']} choose={view}/>
 </Section>
 {tab==='Circuit'?<>
  <Section><h3>Tracker assignment</h3>
   <Switch value={p.split===null?'Automatic':'Manual'} items={['Automatic','Manual']} choose={v=>change({split:v==='Automatic'?null:Math.max(1,s.strings[0]?.size??s.count)})}/>
   {p.split!==null&&<Field label="Panels on MPPT 1" min={1} max={Math.max(1,s.count)} step={1} value={p.split} onChange={split=>change({split})}/>}
   {s.strings.map(t=><Row key={t.label} label={t.label+' · '+t.size+' in series'}>{t.cold.toFixed(1)} V cold</Row>)}
   <div className="pair"><Field label="Cold cell" value={p.cold} unit="°C" min={-50} max={25} onChange={cold=>change({cold})}/>
   <Field label="Hot cell" value={p.hot} unit="°C" min={25} max={90} onChange={hot=>change({hot})}/></div>
   <Field label="Minimum battery float" min={43} max={58} unit="V" value={p.float} onChange={float=>change({float})}/>
   <small>Hot Vmp assumes −0.4%/°C. <Link href={manual} target="_blank">Inverter manual</Link></small>
  </Section>
  <Section><h3>Lithium NG battery bank</h3>
  <Switch value={p.batteries===1?'5.12 kWh':'10.24 kWh'} items={['5.12 kWh','10.24 kWh']} choose={v=>change({batteries:v==='5.12 kWh'?1:2})}/>
  </Section></>:
 tab==='Cabinet'?<><Section><h3>DIN rail positions</h3>
  <Label>Ways per row<Select value={p.slots} onChange={e=>change({slots:Number(e.target.value) as 12|18|24,positions:{}})}>{[12,18,24].map(x=><option key={x} disabled={x===12&&p.circuit.auxiliary}>{x}</option>)}</Select></Label>
  <p>Select the first slot or swap devices of the same width. Resizing the cabinet resets both rows.</p>
  {['AC row','PV DC row'].map((label,zone)=>{
   const group=rail.filter(d=>d.zone===zone).sort((a,b)=>a.pos-b.pos)
   const used=group.reduce((n,d)=>n+d.width,0)
   return <div className="railSlots" key={label}>
    <Row label={label}>{used} of {p.slots} ways</Row>
    {group.map(d=><RailSlot key={d.id} {...{p,change,report,rail,d}}/>)}
   </div>
  })}
  <Button className="secondary full" onClick={()=>change({positions:{}})}>Optimise DIN layout</Button></Section><RoutingChecks p={p} s={s}/></>:
  <>
  <Section><h3>Mounting layout</h3>
   <small>Centre heights above the floor on a 1,900 × 1,850 mm wall panel.</small>
   <div className="pair">
    <Field label="Inverter" unit="mm" min={900} max={1270} value={p.mount.inverter} onChange={inverter=>change({mount:{...p.mount,inverter}})}/>
    <Field label="Cabinet" unit="mm" min={1000} max={1450} value={p.mount.cabinet} onChange={cabinet=>change({mount:{...p.mount,cabinet}})}/>
   </div>
   <h4>Cerbo GX support</h4>
   <Switch value={p.mount.controller} items={['Wall','DIN adapter']} choose={controller=>change({mount:{...p.mount,controller}})}/>
  </Section>
  <RoutingChecks p={p} s={s}/>
  <Section><h3>Manufacturer models</h3><p>Victron Energy · STEP converted to GLB in metres. Open each original drawing below.</p>
   {Object.values(models).map(m=><p key={m.file}><Link href={manufacturer+m.file}>{m.name}</Link><br/>{m.mount}</p>)}
   </Section></>}
 </>
}
