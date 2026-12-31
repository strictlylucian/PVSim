import {RefreshCw} from 'lucide-react'
import {Button,Link,Section} from './ui'
import {Row,type Plan} from './shared'
import type {Sunlight} from './useSunlight'
import {kwh} from './energyModel'

export function SunlightStatus({sunlight}:{sunlight:Sunlight}){
 const {enabled,ready,error,busy,load,cancel,cancelled}=sunlight
 if(!enabled||!busy&&!error&&!cancelled)return null
 return <Section>
  {busy?<div className="sectionTitle">
   <span role="status">{ready?'Refreshing':'Loading'} 2024 sunlight…</span>
   <Button className="secondary" onClick={cancel}>Cancel</Button>
  </div>:<>
   {error?<p role="alert" className="warn">{error}</p>:<p role="status">Sunlight request cancelled.</p>}
   <Button className="secondary full" onClick={load}><RefreshCw/>Retry sunlight data</Button>
  </>}
  <small><Link href="https://open-meteo.com/" target="_blank">Open-Meteo</Link> uses the site coordinates and roof angles.{ready&&' The previous data is still in use.'}</small>
 </Section>
}

function yieldMessage({p,layout,sunlight}:Plan&{sunlight:Sunlight}){
 if(!p.roofs.length)return 'Draw a roof to estimate solar output.'
 if(!layout.panels.length)return 'No panels fit yet. Check your setbacks and module dimensions.'
 if(sunlight.busy)return 'The forecast updates automatically when sunlight data arrives.'
 return 'The forecast needs sunlight data for every roof face that can fit panels.'
}
export function Weather(props:Plan&{sunlight:Sunlight}){
 const {p,s,sunlight}=props
 const {ready,busy,error,cancelled,enabled,load}=sunlight
 return <Section>
  <h3>Solar resource</h3>
  {s.yieldKwh?<Row label="Unshaded yield">{kwh(s.yieldKwh)} kWh/kWp</Row>:<p>{yieldMessage(props)}</p>}
  {s.faces.length>1&&s.faces.map((face,i)=><Row key={i} label={'Roof '+(i+1)+' · '+face.count+' of '+face.capacity}>
   {!face.capacity?'No space':!face.yieldPerPanel?busy?'Loading…':'Needs data':ready&&s.valid?kwh(face.energy)+' kWh':'Data loaded'}
  </Row>)}
  {p.heights.some(Boolean)&&<small>{ready&&s.valid?'Estimated shade loss before clipping is '+s.shaded.toFixed(1)+' kWh/year.':'Raised obstructions need direct sunlight data and a valid layout.'} Sizing uses unshaded yield. The forecast includes shade on the same roof face.</small>}
  {enabled&&ready&&!busy&&!error&&!cancelled&&<Button className="secondary full" onClick={load}><RefreshCw/>Refresh sunlight data</Button>}
  <small>2024 tilted irradiance · <Link href="https://open-meteo.com/" target="_blank">Open-Meteo</Link> · CC BY 4.0</small>
 </Section>
}
