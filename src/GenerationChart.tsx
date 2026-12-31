import {Bar,Link} from './ui'
import {format} from './project'
import type {Plan} from './shared'

const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
export function GenerationChart({p,s}:Pick<Plan,'p'|'s'>){
 const peak=Math.max(...s.monthly)
 return <div className="generation">
  <div className="sectionTitle"><h3>Monthly generation</h3><small>kWh · 2024</small></div>
  <div className="chart" role="list" aria-label="Monthly generation in kilowatt hours">
   {s.monthly.map((value,i)=><div key={months[i]} role="listitem" className={value===peak?'peakMonth':''}>
    <small>{format(value)}</small><Bar fraction={value/peak}/><small>{months[i]}</small>
   </div>)}
  </div>
  <p>Hourly sunlight from <Link href="https://open-meteo.com/">Open-Meteo</Link> · {p.loss}% system losses · 5.2 kW output cap.
   {' '}Storage uses 80% of capacity at 95% efficiency each way and a 4 kW flow limit.
   {' '}{p.heights.some(Boolean)?'Raised obstructions on the same roof account for '+s.shaded.toFixed(1)+' kWh lost before clipping.':'No local shading applied.'}</p>
 </div>
}
