import {useEffect,useRef,useState} from 'react'
import {Sun,RefreshCw} from 'lucide-react'
import {Button,Link,Section} from './ui'
import {Row,type Plan} from './shared'
import {loadFaces} from './planes'
import {kwh} from './energyModel'

function yieldMessage({p,s,layout}:Plan){
 if(!p.roofs.length)return 'Draw a roof to estimate solar output.'
 if(!layout.panels.length)return 'No panels fit yet. Check your setbacks and module dimensions.'
 if(s.faces.some(f=>f.capacity&&!f.hours)){
  return 'Load hourly sunlight for each roof direction to estimate generation.'
 }
 return 'The selected faces have no usable sunlight in this data. Check the site and roof directions.'
}
function weatherError(error:unknown){
 if(error instanceof DOMException&&error.name==='TimeoutError')return 'The data request timed out. Try again.'
 if(error instanceof TypeError)return 'Could not load sunlight data. Check your connection and try again.'
 if(error instanceof Error&&error.message.startsWith('Open-Meteo'))return error.message
 return 'Unexpected sunlight data. '+String(error).slice(0,120)
}
export function Weather(props:Plan){
 const {p,s,change,layout}=props
 const request=useRef<AbortController|null>(null)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 useEffect(()=>{
  setBusy(false)
  setError('')
  return ()=>{request.current?.abort()}
 },[p])
 async function load(){
  const controller=new AbortController()
  request.current=controller
  setBusy(true)
  setError('')
  try{
   const result=await loadFaces(p,controller.signal)
   if(!controller.signal.aborted)change(result)
  }catch(e){
   if(!controller.signal.aborted)setError(weatherError(e))
  }finally{
   if(!controller.signal.aborted)setBusy(false)
  }
 }
 function cancel(){
  request.current?.abort()
  setBusy(false)
 }
 const ready=!!s.yieldKwh
 return <Section>
  <h3>Solar resource</h3>
  {s.yieldKwh?<Row label="Unshaded yield">{kwh(s.yieldKwh)} kWh/kWp</Row>:<p>{yieldMessage(props)}</p>}
  {s.faces.length>1&&s.faces.map((face,i)=><Row key={i} label={'Roof '+(i+1)+' · '+face.count+' of '+face.capacity}>
   {!face.capacity?'No space':!face.hours?'Needs data':ready&&s.valid?kwh(face.energy)+' kWh':'Data loaded'}
  </Row>)}
  {p.heights.some(Boolean)&&<small>{ready&&s.valid?'Estimated shade loss before clipping is '+s.shaded.toFixed(1)+' kWh/year.':'Raised obstructions need direct sunlight data and a valid layout.'} Sizing uses unshaded yield. The forecast includes shade on the same roof face.</small>}
  {error&&<p role="alert" className="warn">{error}</p>}
  {busy?<div className="sectionTitle">
   <span role="status">Loading sunlight data…</span>
   <Button className="secondary" onClick={cancel}>Cancel</Button>
  </div>:<Button className="secondary full" disabled={!layout.panels.length} onClick={load}>
   {ready||error?<RefreshCw/>:<Sun/>}{error?'Retry sunlight data':ready?'Refresh sunlight data':'Load sunlight data'}
  </Button>}
  <small>2024 tilted irradiance · <Link href="https://open-meteo.com/" target="_blank">Open-Meteo</Link> · CC BY 4.0</small>
 </Section>
}
