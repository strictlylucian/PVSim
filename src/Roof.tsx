import {Button,Input,Section,Form} from './ui'
import {booleanIntersects,polygon} from '@turf/turf'
import {atFace,setFace} from './planes'
import {Ridge,Obstacles} from './RoofControls'
import Coordinates from './Coordinates'
import {useState} from 'react'
import {LocateFixed,MapPin,ScanLine,PenTool,Plus,Trash2,TriangleRight,Compass,SquareDashed,BoxSelect,Search,Layers,Undo2} from 'lucide-react'
import {search,detect,type Place} from './mapData'
import {Field,IconButton,type Plan,type Editor} from './shared'
import type {Point} from './project'
export function Roof({p,change,layout,tool,start,index,select,go,report}:Plan&Editor){
 const [coords,show]=useState(false)
 const [q,set]=useState(p.site),[places,list]=useState<Place[]>([]),[busy,wait]=useState(false)
 const face=atFace(p,index)
 const move=(pt:Point,name:string,streetOnly=false)=>{set(name);list([]);go(pt,name,streetOnly)}
 async function lookup(){
  wait(true)
  try{list(await search(q))}catch(e){report(String(e))}finally{wait(false)}
 }
 async function auto(){
  wait(true)
  try{const ring=await detect(p.center);change({roofs:[ring],holes:[]});select(0)}
  catch(e){report(String(e))}finally{wait(false)}
 }
 return <>
  <Section>
   <h1>Roof design</h1>
   <p>Trace each face or split a roof along its ridge.</p>
   <Form className="location" onSubmit={e=>{e.preventDefault();lookup()}}>
    <span className="input"><MapPin/><Input aria-label="Property address" placeholder="Address or coordinates" required value={q} onFocus={e=>e.target.select()} onChange={e=>{set(e.target.value);list([])}}/>
    <Button title="Search address" aria-label="Search address" className="icon" disabled={busy}><Search/></Button></span>
    <Button className="secondary icon" type="button" title="Use my location" aria-label="Use my location" onClick={()=>navigator.geolocation.getCurrentPosition(({coords:c})=>move([c.latitude,c.longitude],c.latitude.toFixed(5)+', '+c.longitude.toFixed(5)),e=>report(e.message))}><LocateFixed/></Button>
   </Form>
   {busy&&<p role="status">Searching OpenStreetMap…</p>}
   {!!places.length&&<div className="results">{places.map(v=><Button key={v.display_name} onClick={()=>move([+v.lat,+v.lon],v.display_name,v.addresstype==='road')}>{v.addresstype==='road'?'Street only · ':''}{v.display_name}</Button>)}<small>© OpenStreetMap contributors</small></div>}
   <div className="pair tools"><Button className="secondary" aria-pressed={tool==='draw'} onClick={()=>start('draw')}><PenTool/>Draw roof</Button>
    <Button className="secondary" aria-pressed={tool==='box'} onClick={()=>start('box')}><ScanLine/>Auto-detect</Button></div>
   {!p.roofs.length&&<Button className="text" disabled={busy} onClick={auto}><MapPin/>Detect at address</Button>}
  </Section>
  <Section>
   <div className="sectionTitle"><h3>Roof sections <small>{p.roofs.length}</small></h3>
   <Button className="text" onClick={()=>start('draw')}><Plus/>Add</Button></div>
   {!p.roofs.length&&<p>Draw a roof or select a building on the map.</p>}
   {p.roofs.map((_,i)=><div className={'roofRow '+(index===i?'active':'')} key={i}>
    <Button aria-pressed={index===i} onClick={()=>select(i)}><Layers/><strong>Roof {i+1}
     {p.roofs.length>1&&<small>{atFace(p,i).pitch}° tilt · {atFace(p,i).azimuth}°</small>}</strong><span>{layout.parts[i].gross.toFixed(1)} m²</span></Button>
    <IconButton name={'Delete roof '+(i+1)} click={()=>{const roofs=p.roofs.filter((_,j)=>i!==j)
     const holes=p.holes.filter(h=>roofs.some(r=>booleanIntersects(polygon([[...h,h[0]]]),polygon([[...r,r[0]]]))))
     change({roofs,holes});select(0)}}><Trash2/></IconButton></div>)}
   <div className="pair">
   <Field label="Roof pitch" value={face.pitch} onChange={pitch=>change(setFace(p,index,{pitch}))} min={0} max={70} icon={<TriangleRight/>} unit="°"/>
   <Field label="Azimuth" value={face.azimuth} onChange={azimuth=>change(setFace(p,index,{azimuth}))} min={0} max={360} icon={<Compass/>} unit="°"/>
   </div>
   <Field label="Edge setback" value={face.setback} onChange={setback=>change(setFace(p,index,{setback}))} min={.05} max={5} unit="m" icon={<SquareDashed/>}/>
   <Ridge key={index} {...{p,change,report,index,select}}/>
  </Section>
  <Obstacles p={p} change={change}>
   <Button className="secondary full" disabled={!p.roofs.length} aria-pressed={tool==='hole'} onClick={()=>start('hole')}><BoxSelect/>Add obstruction</Button>
   {tool==='select'&&<small className="tip"><Undo2/>Drag corners to adjust. Click a midpoint to add a corner.</small>}
   <Button className="text" onClick={()=>show(true)}>Edit coordinates</Button>
   {coords&&<Coordinates p={p} change={change} close={()=>show(false)}/>}
  </Obstacles>
 </>
}
