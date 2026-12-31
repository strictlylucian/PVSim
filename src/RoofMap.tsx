import {Button} from './ui'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {Crosshair,ChevronDown,Minus,Plus,MousePointer2,Hand,PenTool,ScanLine,Ruler,Layers,BoxSelect,Scan,Check,X,Grid2x2,Maximize,Sun,SquareDashed} from 'lucide-react'
import {AerialMenu,AerialLayer,useAerial} from './Aerial'
import {SurveyIndex} from './SurveyIndex'
import {SlopeDraft} from './SlopeDraft'
import {MapDraft} from './MapDraft'
import {toolLimit} from './roofDraft'
import {format} from './project'
import {ImageryDetails,ImageQuality,type ImageStatus} from './ImageryDetails'
import {background} from './mapData'
import {drawOverlay} from './overlay'
import {IconButton,type Plan,type Editor} from './shared'
import './map.css'
const tools=[['select','Edit corners',MousePointer2],['pan','Pan map',Hand],['draw','Draw roof',PenTool],['box','Auto-detect building',ScanLine],['hole','Draw obstruction',BoxSelect],['measure','Measure distance',Ruler]] as const
type Props=Plan&Editor&{show:boolean}
export default function RoofMap(props:Props){
 const {p,change,tool,start,report,show,layout,s,select}=props
 const root=useRef<HTMLDivElement>(null),ref=useRef<L.Map|null>(null)
 const {photo,set:setPhoto}=useAerial()
 const previousCenter=useRef(p.center)
 useEffect(()=>{
  if(previousCenter.current!==p.center&&photo?.visible)setPhoto({...photo,visible:false})
  previousCenter.current=p.center
 },[p.center,photo,setPhoto])
 const [edit,align]=useState(false)
 const [sat,setSat]=useState(true),[menu,setMenu]=useState(false),[labels,setLabels]=useState(true)
 function toggle(value:boolean){align(value);setMenu(false);if(value)start('select')}
 useEffect(()=>{if(tool!=='select'||show)align(false)},[tool,show])
 const [imageStatus,setImageStatus]=useState<ImageStatus>()
 const [zoom,setZoom]=useState(0),[err,setErr]=useState(false)
 const layers=useRef<HTMLDivElement>(null)
 const [view,setView]=useState(0)
 useEffect(()=>{
  if(!menu)return
  function outside(e:PointerEvent){
   if(e.target instanceof Node&&!layers.current?.contains(e.target))setMenu(false)
  }
  function key(e:KeyboardEvent){
   if(e.key==='Escape'){
    e.preventDefault();e.stopPropagation();setMenu(false)
    layers.current?.querySelector('button')?.focus()
   }
  }
  document.addEventListener('pointerdown',outside)
  window.addEventListener('keydown',key,true)
  return ()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('keydown',key,true)}
 },[menu])
 const drawing=tool!=='select'&&tool!=='pan'
 const recenter=()=>{
  const map=ref.current!
  if(p.roofs.length)map.fitBounds(L.latLngBounds(p.roofs.flat()),{padding:[Math.min(map.getSize().x*.18,196),Math.min(156,map.getSize().y*.22)],maxZoom:21.5,animate:false})
  else map.setView(p.center,19)
 }
 // Child overlay effects need a live map when returning from another workspace.
 useLayoutEffect(()=>{
  const map=L.map(root.current!,{zoomControl:false,zoomSnap:.25,zoomDelta:.5,maxZoom:23,minZoom:3,doubleClickZoom:false,attributionControl:true})
  map.attributionControl.setPrefix(false)
  L.control.scale({imperial:false,maxWidth:96}).addTo(map)
  ref.current=map
  map.on('zoomend',()=>setZoom(map.getZoom())).on('moveend',()=>setView(n=>n+1))
  const obs=new ResizeObserver(()=>{map.invalidateSize({pan:true,animate:false})})
  obs.observe(root.current!)
  return ()=>{obs.disconnect();map.remove()}
 },[])
 useEffect(recenter,[p.center])
 useEffect(()=>{setErr(false);return background(ref.current!,sat,()=>setErr(true),setImageStatus)},[sat])
 useEffect(()=>drawOverlay(ref.current!,props,props,show,labels&&!drawing,edit),[p,props.index,tool,show,labels,zoom,edit])
 const metrics=show?[[Grid2x2,'Panels',s.count,''],[Sun,'System size',s.power.toFixed(2),'kWp'],[Maximize,'Annual output',s.yieldKwh&&s.valid?format(s.energy):'—','kWh'] ] as const:
 [[Maximize,'Roof area',layout.gross.toFixed(1),'m²'],[SquareDashed,'Usable area',layout.usable.toFixed(1),'m²'],[Grid2x2,'Panel capacity',layout.panels.length,'panels']] as const
 return <div className="mapwrap">
  <div className={'map '+(drawing?'drawing':'')} ref={root} role="region" aria-label="Roof map"/>
  <div className="mapbar floating" role="group" aria-label="Map tools">
   {tools.filter(([t])=>!show||!['hole','draw','box','select'].includes(t)).map(([t,title,I])=>
    <IconButton key={t} name={title} disabled={!!toolLimit(t,p)} active={show&&t==='pan'?tool==='select'||tool==='pan':tool===t}
     click={()=>start(t===tool?'select':t)}><I/></IconButton>)}
  </div>
  <div className="layers" ref={layers}>
   <Button className="floating" aria-label={'Map layers · '+(photo?.visible?'Local image':sat?'Satellite':'Street map')} aria-expanded={menu} onClick={()=>{align(false);setMenu(!menu)}}><Layers/>{photo?.visible?'Local image':sat?'Satellite':'Street map'}<ChevronDown size={15}/></Button>
   {sat&&!photo?.visible&&!menu&&<ImageQuality status={imageStatus} zoom={zoom}/>}
   {menu&&<div className="floating popup">{['Satellite','Street map'].map((x,i)=><Button key={x} onClick={()=>{setSat(!i);setMenu(false)}}>{x}{sat===!i&&<Check/>}</Button>)}
    <Button aria-pressed={labels} onClick={()=>setLabels(!labels)}>Measurements {labels&&<Check/>}</Button>
    <AerialMenu mapRef={ref} toggle={toggle} report={report}/>
    {sat&&ref.current&&!photo?.visible&&<SurveyIndex key={'survey'+view} point={[ref.current.getCenter().lat,ref.current.getCenter().lng]}/>}
    {sat&&!photo?.visible&&<ImageryDetails status={imageStatus} key={view} zoom={zoom} point={()=>{const c=ref.current!.getCenter();return [c.lat,c.lng]}}/>}</div>}
  </div>
  <AerialLayer mapRef={ref} toggle={toggle} edit={edit} report={report}/>
  <div className="controls">
    <Button aria-label="North up · centre roof" title="North up · centre roof" className="compass floating" onClick={recenter}>N<span/></Button>
    <div className="floating"><IconButton name="Zoom in" click={()=>ref.current!.zoomIn(.5)}><Plus/></IconButton>
    <IconButton name="Zoom out" click={()=>ref.current!.zoomOut(.5)}><Minus/></IconButton></div>
    <div className="floating"><IconButton name="Fit site" click={recenter}><Scan/></IconButton>
    <IconButton name="Centre on address" click={()=>ref.current!.setView(p.center,20)}><Crosshair/></IconButton></div>
  </div>
  {err&&<Button className="tileerror floating" onClick={()=>setErr(false)}>Some tiles unavailable <X/></Button>}
  {tool==='slope'&&p.roofs[props.index]&&<SlopeDraft key={JSON.stringify(p.roofs[props.index])} {...props} mapRef={ref}/>}
  {drawing&&tool!=='slope'&&<MapDraft menuOpen={menu} key={tool+p.center.join(',')} {...{p,change,report,start,select,tool}} mapRef={ref}/>}
  <div className="metrics floating">{metrics.map(([I,name,value,unit])=><div key={name}><I/><div><small>{name}</small><b>{value} <span>{unit}</span></b></div></div>)}</div>
 </div>
}
