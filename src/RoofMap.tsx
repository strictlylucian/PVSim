import {Button} from './ui'
import {useEffect,useRef,useState} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {Crosshair,ChevronDown,Minus,Plus,MousePointer2,Hand,PenTool,Undo2,Redo2,Ruler,Layers,BoxSelect,Scan,Check,X,Grid2x2,Maximize,Sun,SquareDashed} from 'lucide-react'
import type {Point} from './project'
import {format} from './project'
import {ImageryDetails} from './ImageryDetails'
import {background,detect} from './mapData'
import {drawOverlay,outlineColour} from './overlay'
import {IconButton,type Plan,type Editor,type Tool} from './shared'
import './map.css'
const tools=[['select','Edit corners',MousePointer2],['pan','Pan map',Hand],['draw','Draw roof',PenTool],['hole','Draw obstruction',BoxSelect],['measure','Measure distance',Ruler]] as const
const hints={draw:'Click each corner, then finish the roof.',hole:'Trace an obstruction inside the roof.',measure:'Select two points to measure.',box:'Select opposite corners around a building.'}
type Props=Plan&Editor&{undo?:()=>void,redo?:()=>void,show:boolean}
export default function RoofMap(props:Props){
 const {p,change,tool,start,report,show,layout,s,select}=props
 const root=useRef<HTMLDivElement>(null),ref=useRef<L.Map|null>(null)
 const [sat,setSat]=useState(true),[menu,setMenu]=useState(false),[labels,setLabels]=useState(true)
 const [draft,setDraft]=useState<Point[]>([]),[zoom,setZoom]=useState(0),[err,setErr]=useState(false)
 const [searching,busy]=useState(false)
 const drawing=tool!=='select'&&tool!=='pan'
 const recenter=()=>{
  const map=ref.current!
  if(p.roofs.length)map.fitBounds(L.latLngBounds(p.roofs.flat()),{padding:[Math.min(map.getSize().x*.18,196),Math.min(156,map.getSize().y*.22)],maxZoom:21.5,animate:false})
  else map.setView(p.center,19)
 }
 const fit=useRef(recenter)
 fit.current=recenter
 useEffect(()=>{
  const map=L.map(root.current!,{zoomControl:false,zoomSnap:.25,zoomDelta:.5,maxZoom:23,minZoom:3,doubleClickZoom:false,attributionControl:true})
  map.attributionControl.setPrefix(false)
  L.control.scale({imperial:false,maxWidth:96}).addTo(map)
  ref.current=map
  map.on('zoomend',()=>setZoom(map.getZoom()))
  const obs=new ResizeObserver(()=>{map.invalidateSize();fit.current()})
  obs.observe(root.current!)
  return ()=>{obs.disconnect();map.remove()}
 },[])
 useEffect(recenter,[p.center])
 useEffect(()=>{setErr(false);return background(ref.current!,sat,()=>setErr(true))},[sat])
 useEffect(()=>{setDraft([])},[tool,p.center])
 useEffect(()=>drawOverlay(ref.current!,props,props,show,labels),[p,props.index,tool,show,labels,zoom])
 function finish(points:Point[]){
  if(points.length<3)return
  if(tool==='draw'){
   change({roofs:[...p.roofs,points]})
   select(p.roofs.length)
  }else if(tool==='hole')change({holes:[...p.holes,points]})
  start('select')
 }
 useEffect(()=>{
  const map=ref.current!
  if(!drawing)return
  const layer=L.layerGroup().addTo(map)
  const line=L.polyline(draft,{color:outlineColour(),weight:2,dashArray:'6 4',interactive:false}).addTo(layer)
  const preview=(e:L.LeafletMouseEvent)=>{
   if(!draft.length||tool==='measure'&&draft.length===2)return
   if(tool==='box')line.setLatLngs(L.rectangle(L.latLngBounds(draft[0],e.latlng)).getLatLngs() as L.LatLng[][])
   else line.setLatLngs([...draft,e.latlng])
  }
  draft.forEach((x,i)=>L.circleMarker(x,{radius:6,color:outlineColour(),fillColor:'white',fillOpacity:1,bubblingMouseEvents:false}).addTo(layer)
    .on('click',()=>{if(!i)finish(draft)}))
  const controller=new AbortController()
  const click=async(e:L.LeafletMouseEvent)=>{
   const pt:Point=[e.latlng.lat,e.latlng.lng]
   if(tool==='box'&&draft.length){
    if(searching)return
    busy(true)
    try{const r=await detect(draft[0],pt)
     if(controller.signal.aborted)return
     change({roofs:[...p.roofs,r]});select(p.roofs.length);start('select')
    }catch(error){if(!controller.signal.aborted){report(String(error));setDraft([])}}
    finally{busy(false)}
   }else setDraft(draft.length===2&&tool==='measure'?[pt]:[...draft,pt])
  }
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')start('select');if(e.key==='Enter'&&e.target===map.getContainer())finish(draft)}
  window.addEventListener('keydown',key)
  map.on('click',click).on('mousemove',preview)
  return ()=>{controller.abort();map.off('click',click).off('mousemove',preview);layer.remove();window.removeEventListener('keydown',key)}
 },[tool,draft,p])
 const metrics=show?[[Grid2x2,'Panels',s.count,''],[Sun,'System size',s.power.toFixed(2),'kWp'],[Maximize,'Annual output',s.yieldKwh&&s.valid?format(s.energy):'—','kWh'] ] as const:
 [[Maximize,'Roof area',layout.gross.toFixed(1),'m²'],[SquareDashed,'Usable area',layout.usable.toFixed(1),'m²'],[Grid2x2,'Panel capacity',layout.panels.length,'panels']] as const
 return <div className="mapwrap">
  <div className={'map '+(drawing?'drawing':'')} ref={root}/>
  <div className="mapbar floating">
   {tools.filter(([t])=>!show||!['hole','draw'].includes(t)).map(([t,title,I])=><IconButton key={t} name={title} active={tool===t} click={()=>start(t as Tool)}><I/></IconButton>)}
   <i/><IconButton name="Undo" disabled={!draft.length&&!props.undo} click={()=>draft.length?setDraft(draft.slice(0,-1)):props.undo!()}><Undo2/></IconButton>
   <IconButton name="Redo" disabled={!props.redo} click={()=>props.redo!()}><Redo2/></IconButton>
  </div>
  <div className="layers">
   <Button className="floating" aria-expanded={menu} onClick={()=>setMenu(!menu)}><Layers/>{sat?'Satellite':'Street map'}<ChevronDown size={15}/></Button>
   {menu&&<div className="floating popup">{['Satellite','Street map'].map((x,i)=><Button key={x} onClick={()=>{setSat(!i);setMenu(false)}}>{x}{sat===!i&&<Check/>}</Button>)}
    <Button onClick={()=>setLabels(!labels)}>Measurements {labels&&<Check/>}</Button>
    {sat&&<ImageryDetails zoom={zoom} point={()=>{const c=ref.current!.getCenter();return [c.lat,c.lng]}}/>}</div>}
  </div>
  <div className="controls">
    <Button aria-label="North up · centre roof" title="North up · centre roof" className="compass floating" onClick={recenter}>N<span/></Button>
    <div className="floating"><IconButton name="Zoom in" click={()=>ref.current!.zoomIn(.5)}><Plus/></IconButton>
    <IconButton name="Zoom out" click={()=>ref.current!.zoomOut(.5)}><Minus/></IconButton></div>
    <div className="floating"><IconButton name="Fit site" click={recenter}><Scan/></IconButton>
    <IconButton name="Centre on address" click={()=>ref.current!.setView(p.center,20)}><Crosshair/></IconButton></div>
  </div>
  {err&&<Button className="tileerror floating" onClick={()=>setErr(false)}>Some tiles unavailable <X/></Button>}
  {drawing&&<div className="hint floating">{searching?'Looking up OSM buildings…':tool==='measure'&&draft.length===2?L.latLng(draft[0]).distanceTo(draft[1]).toFixed(2)+' m · horizontal':hints[tool]}
    {draft.length>=3&&<Button className="primary" onClick={()=>finish(draft)}>Finish</Button>}<IconButton name="Cancel" click={()=>start('select')}><X/></IconButton></div>}
  <div className="metrics floating">{metrics.map(([I,name,value,unit])=><div key={name}><I/><div><small>{name}</small><b>{value} <span>{unit}</span></b></div></div>)}</div>
 </div>
}
