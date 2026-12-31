import {Button,Section} from './ui'
import {booleanIntersects,polygon} from '@turf/turf'
import {atFace,setFace} from './planes'
import {Ridge,Obstacles} from './RoofControls'
import Coordinates from './Coordinates'
import {useState} from 'react'
import {ScanLine,PenTool,Trash2,TriangleRight,Compass,SquareDashed,BoxSelect,Layers,ListOrdered} from 'lucide-react'
import {RoofSearch} from './RoofSearch'
import {toolLimit} from './roofDraft'
import {Field,IconButton,type Plan,type Editor} from './shared'
export function Roof({p,change,layout,tool,start,index,select,go,report}:Plan&Editor){
 const [coords,show]=useState(false)
 const face=atFace(p,index)
 const choose=(i:number)=>{select(i);start('select')}
 const edit=()=>{start('select');show(true)}
 return <>
  <Section>
   <h1>Roof design</h1>
   <p>Find an address or enter latitude, longitude.</p>
   <RoofSearch {...{p,change,report,go,select,start,tool}}/>
   <div className="pair tools">
    <Button className="secondary" disabled={!!toolLimit('draw',p)} aria-pressed={tool==='draw'} onClick={()=>start(tool==='draw'?'select':'draw')}><PenTool/>Draw roof</Button>
    <Button className="secondary" disabled={!!toolLimit('box',p)} aria-pressed={tool==='box'} onClick={()=>start(tool==='box'?'select':'box')}><ScanLine/>Auto-detect</Button>
   </div>
  </Section>
  <Section>
   <div className="sectionTitle"><h3>Roof sections <small>{p.roofs.length}</small></h3>
   <Button className="text" aria-label="Edit coordinates" onClick={edit}><ListOrdered/>Coordinates</Button></div>
   {!p.roofs.length&&<p>Draw a roof or select a building on the map.</p>}
   {p.roofs.map((_,i)=><div className={'roofRow '+(index===i?'active':'')} key={i}>
    <Button aria-pressed={index===i} onClick={()=>choose(i)}><Layers/><strong>Roof {i+1}
     {p.roofs.length>1&&<small>{atFace(p,i).pitch}° tilt · {atFace(p,i).azimuth}°</small>}</strong><span>{layout.parts[i].gross.toFixed(1)} m²</span></Button>
    <IconButton name={'Delete roof '+(i+1)} click={()=>{const roofs=p.roofs.filter((_,j)=>i!==j)
     const holes=p.holes.filter(h=>roofs.some(r=>booleanIntersects(polygon([[...h,h[0]]]),polygon([[...r,r[0]]]))))
     change({roofs,holes});choose(i<index?index-1:Math.max(0,Math.min(index,roofs.length-1)))}}><Trash2/></IconButton></div>)}
   <div className="pair">
   <Field label="Roof pitch" value={face.pitch} onChange={pitch=>change(setFace(p,index,{pitch}))} min={0} max={70} icon={<TriangleRight/>} unit="°"/>
   <Field label="Azimuth" value={face.azimuth} onChange={azimuth=>change(setFace(p,index,{azimuth}))} min={0} max={360} icon={<Compass/>} unit="°"/>
   </div>
   <Field label="Edge setback" value={face.setback} onChange={setback=>change(setFace(p,index,{setback}))} min={.05} max={5} unit="m" icon={<SquareDashed/>}/>
   {p.roofs.length>0&&tool==='select'&&<small>Drag a corner to edit. Select a midpoint to add one.</small>}
   <Ridge key={index} {...{p,change,report,index,select,tool,start}}/>
  </Section>
  <Obstacles p={p} change={change}>
   <Button className="secondary full" disabled={!!toolLimit('hole',p)} aria-pressed={tool==='hole'} onClick={()=>start(tool==='hole'?'select':'hole')}><BoxSelect/>Add obstruction</Button>
  </Obstacles>
  {coords&&<Coordinates p={p} change={change} close={()=>show(false)} index={index} select={choose}/>}
 </>
}
