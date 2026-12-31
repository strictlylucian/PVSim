import {useState} from 'react'
import {isBusbarJoint} from './circuitMeasures'
import {RouteDetails} from './RouteDetails'
import {Link2,Unlink,ArrowRight,Save,X} from 'lucide-react'
import {Button,Form,Label,Input} from './ui'
import {IconButton} from './shared'
import type {ElectricalProps} from './ElectricalPanel'
import {cabinet,manufacturer,manual} from './electrical'
import {Link} from './ui'
import models from './models.json'
import {routeLength,toggleRoute,type Route} from './circuit'
export type BoardEvents={selected:string,pick:(id:string)=>void,clear:()=>void}

function Measure({route,save}:{route:Route,save:(v?:number)=>void}){
 const [length,set]=useState(route.length===undefined?'':String(route.length))
 const proposed=length===''?undefined:Number(length)
 if(isBusbarJoint(route)){
  return route.length===undefined?null:<Button className="secondary" onClick={()=>save(undefined)}>Remove stored run</Button>
 }
 return <Form className="runLength" onSubmit={e=>{
  e.preventDefault()
  if(proposed!==route.length)save(proposed)
 }}>
  <Label>One-way run (m)<Input name="length" type="number" min=".01" max="5000" step=".01" value={length} onChange={e=>set(e.target.value)} placeholder="Unknown"/></Label>
  <Button type="submit" disabled={proposed===route.length} className="secondary"><Save/>{proposed===undefined&&route.length!==undefined?'Clear':'Save'}</Button>
 </Form>
}
const modelById:Record<string,keyof typeof models>={INV:'multi',BAT:'battery',M1:'meter',GX1:'gx',BMS1:'bms',BUS:'bus',T1:'fuse'}
export function RouteInspector({s,p,change,events,view}:ElectricalProps&{events:BoardEvents}){
 const c=s.circuit,id=events.selected
 const part=c.parts.find(x=>x.id===id),route=c.routes.find(x=>x.id===id)
 const slot=cabinet(p,s).find(d=>d.id===id)
 const adjacent=c.routes.filter(r=>r.from===id||r.to===id)
 const model=models[modelById[id]]
 const tracker=s.strings.find(t=>t.label===id)
 if(!part&&!route)return <div className="inspect">
  <p>Select equipment to trace its connections or choose a link to record its length.</p>
 </div>
 return <div className="inspect">
  {route&&<>
   <div className="inspectionText"><h3>{route.id} · {route.start} → {route.end}</h3>
    <small>{route.role} · {route.linked?'Linked':'Open'}{route.length?' · '+route.length+' m recorded':''}</small>
    <RouteDetails p={p} s={s} route={route}/>
   </div>
   <Measure key={route.id+'-'+route.length} route={route} save={v=>change({circuit:routeLength(c,route.id,v)})}/>
   <Button type="button" className={route.linked?'secondary':'primary'} onClick={()=>change({circuit:toggleRoute(c,route.id)})}>
    {route.linked?<Unlink/>:<Link2/>}{route.linked?'Disconnect':'Connect'}
   </Button>
  </>}
  {part&&<>
   <div className="inspectionText"><h3>{part.id} · {part.name}</h3>
    {slot?<small>{slot.name} · {slot.zone?'DC':'AC'} ways {slot.pos%p.slots+1}–{slot.pos%p.slots+slot.width}{!model&&' · reserved space'}</small>:
     tracker?<small>{tracker.cold.toFixed(1)} V cold Voc · {tracker.hotVmp.toFixed(1)} V hot Vmp</small>:<small>{model?model.name:part.detail}</small>}
    {model&&<Link href={manufacturer+model.file}>Manufacturer STEP</Link>}
    {id==='INV'&&<> · <Link href={manual} target="_blank">Manual</Link></>}
   </div>
   <div className="linkList">{adjacent.map(r=><Button key={r.id} className="secondary" onClick={()=>events.pick(r.id)} title={r.start+' → '+r.end}>{r.id}{!r.linked&&' · Open'}</Button>)}</div>
   {slot&&<Button className="text" onClick={()=>view('Cabinet')}>Cabinet<ArrowRight/></Button>}
  </>}
  <IconButton name="Close selection" click={events.clear}><X/></IconButton>
 </div>
}
