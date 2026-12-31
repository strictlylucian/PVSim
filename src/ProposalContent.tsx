import {pv,profiles,format,type Project} from './project'
import {money,displayDate,localDate} from './quote'
import type {Offer} from './offers'
import {projection,type Layout} from './geometry'
import type {Point} from './project'

export type SummaryProps={p:Project,o:Offer}
export type PictureProps=SummaryProps&{layout:Layout}
export function RoofSketch({p,o,layout}:PictureProps){
 const {local}=projection({...p,pitch:0,azimuth:180},p.roofs[0])
 const all=p.roofs.flat().map(local)
 const bounds=all.map(v=>v[0]),ys=all.map(v=>v[1])
 const left=Math.min(...bounds),top=Math.min(...ys)
 const width=Math.max(...bounds)-left,height=Math.max(...ys)-top
 const points=(ring:Point[])=>ring.map(pt=>local(pt).map(v=>v.toFixed(4)).join(',')).join(' ')
 return <svg className="roofSketch" role="img" aria-label={o.s.count+' panels on the planned roof, north up'}
  viewBox={[left-.6,top-.6,width+1.2,height+1.2].join(' ')}>
  {p.roofs.map((r,i)=><polygon key={i} points={points(r)} className="outline"/>)}
  {layout.parts.flatMap(part=>part.lines).map((r,i)=><polyline key={i} points={points(r)} className="setback"/>)}
  {p.holes.map((r,i)=><polygon key={i} points={points(r)} className="cutout"/>)}
  {o.s.indices.map(i=><polygon key={i} points={points(layout.panels[i])} className="panel"/>)}
 </svg>
}
export function ProposalIdentity({p}:{p:Project}){
 const details=p.proposal
 const until=details?.until
 return <div className="proposalIdentity">
  <div><b>{details?.business||'Solar proposal'}</b><span>{details?.contact}</span></div>
  <div><b>{details?.reference}</b><span>{displayDate(localDate())}{until&&' · '+(until<localDate()?'Expired ':'Valid until ')+displayDate(until)}</span></div>
 </div>
}
export function ProjectTitle({p}:{p:Project}){
 return <div className="proposalTitle"><h2>{p.proposal?.customer?'Solar for '+p.proposal.customer:'Your solar system'}</h2><p>{p.site}</p></div>
}
export function Detail({label,value}:{label:string,value:string}){
 return <div className="customerLine"><span>{label}</span><b>{value}</b></div>
}
export function Equipment({p,o}:SummaryProps){
 const module=pv(p)
 return <div className="customerGroup">
  <h3>What goes on your property</h3>
  <Detail label={o.s.count+' × '+module.watts+' W panels'} value={o.s.power.toFixed(2)+' kWp'}/>
  <Detail label="Battery storage" value={(o.batteries*5.12).toFixed(2)+' kWh'}/>
  <Detail label="Estimated annual generation" value={format(o.s.energy)+' kWh'}/>
  <Detail label="Electricity supplied by solar" value={format(100*o.s.used/o.s.demand)+'%'}/>
  <p>{p.module==='Custom'?'Custom '+module.watts+' W module':'Trina '+p.module} · Victron Multi RS Solar · {o.batteries} × Lithium NG 5.12 kWh</p>
 </div>
}
export function Headline({p,o}:SummaryProps){
 const {price,bill}=o
 const items=[
  [!price.priced?'Installation price':price.confirmed?'Installed price':'Estimated price',price.priced?money(p,price.total,true):'To confirm'],
  ['Est. annual savings',money(p,bill.benefit)],
  ['Monthly average',money(p,bill.benefit/12,true)],
  ['Simple payback',o.payback?o.payback.toFixed(1)+' years':'—']
 ]
 return <div className="customerNumbers" aria-live="polite">{items.map(([label,text])=><div key={label}><span>{label}</span><strong>{text}</strong></div>)}</div>
}
export function BillImpact({p,o}:SummaryProps){
 const {s,bill}=o
 return <div className="customerGroup">
  <h3>Your annual electricity costs</h3>
  <Detail label="Before solar" value={money(p,bill.before,true)}/>
  <Detail label="Grid bill with solar" value={money(p,bill.after,true)}/>
  <Detail label="Estimated export income" value={money(p,bill.exportIncome,true)}/>
  <Detail label={bill.net>=0?'Net cost with solar':'Net credit with solar'} value={money(p,Math.abs(bill.net),true)}/>
  <p>Solar replaces {format(s.used)} kWh of grid purchases worth {money(p,bill.avoided)}. You still buy {format(s.demand-s.used)} kWh and export {format(s.sold)} kWh.</p>
 </div>
}
export function EnergyYear({o}:Pick<SummaryProps,'o'>){
 const peak=Math.max(...o.s.monthly,...o.s.months.map(m=>m.load))
 return <div className="customerGroup yearGroup">
  <h3>Seasonal balance</h3>
  <div className="yearLegend"><span>Generation</span><span>Home use</span> · kWh</div>
  <div className="yearChart" role="list" aria-label="Monthly energy in kWh">
   {o.s.monthly.map((v,i)=>{
    const month='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i]
    const use=o.s.months[i].load
    const label=month+' · '+format(v)+' kWh generation, '+format(use)+' kWh home use'
    return <div key={i} role="listitem" title={label} aria-label={label}>
     <span>{format(v)}</span><svg viewBox="0 0 20 64" preserveAspectRatio="none" aria-hidden="true">
      <rect x={0} y={64-64*v/peak} width={9} height={64*v/peak} rx={1}/>
      <rect x={11} y={64-64*use/peak} width={9} height={64*use/peak} rx={1}/>
     </svg><span>{month}</span>
    </div>
   })}
  </div>
 </div>
}
export function PriceLines({p,o}:SummaryProps){
 return <div className="customerGroup">
  <h3>{o.price.confirmed?'Installation price':'Installation estimate'}</h3>
  {o.price.priced?<>{o.price.lines.map((line,i)=><Detail key={i} label={line.label} value={money(p,line.value,true)}/>)}
   {p.proposal?.rates&&<Detail label="Total" value={money(p,o.price.total,true)}/>}</>:<p>Installation price to be confirmed.</p>}
  {p.proposal?.scope&&<p className="customerCopy">{p.proposal.scope}</p>}
 </div>
}
export function NextSteps({p,o}:SummaryProps){
 const checks=[
  !p.annualKwh&&'Bring a recent bill to verify the appliance estimate.',
  'Arrange access to the roof, meter and proposed inverter and battery locations.',
  'Confirm roof measurements, shading and electrical connections during the survey.',
  o.s.sold>0&&p.feed>0&&'Check export eligibility and the rate with your supplier.'
 ].filter(Boolean)
 return <div className="customerGroup"><h3>What we need from you</h3>
  <ul>{checks.map((text,i)=><li key={i}>{text}</li>)}</ul>
  {p.proposal?.next&&<p className="customerCopy">{p.proposal.next}</p>}
 </div>
}
export function Assumptions({p,o}:SummaryProps){
 const unit=profiles[p.region].currency
 return <div className="customerGroup assumptions">
  <h3>How the estimate works</h3>
  <p>{format(o.s.demand)} kWh/year from {p.annualKwh?'electricity bills':'appliance estimates'} · {p.load.toLowerCase()} use · {unit}{p.price}/kWh import · {unit}{p.feed}/kWh export · {unit}{p.standing??0}/day fixed for 365 days.
  {' '}Estimated savings include export income at the stated rate. Simple payback uses the installed price and one year of estimated savings with unchanged rates. Monthly savings are an annual average. Financing, maintenance, replacements and degradation are excluded.</p>
  {o.s.energy<o.s.demand*p.target/100&&<p>This layout generates about {format(o.s.demand*p.target/100-o.s.energy)} kWh less than the annual target of {format(o.s.demand*p.target/100)} kWh.</p>}
  <p>Open-Meteo 2024 hourly irradiance (CC BY 4.0), {p.loss}% system losses, 80% usable battery capacity. {p.heights.some(Boolean)?'Includes shade from entered obstacles on the same roof.':'Local shade has not been modelled.'} Actual generation and use vary by season and year.</p>
 </div>
}
