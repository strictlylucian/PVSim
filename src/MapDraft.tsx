import {useEffect,useReducer,useState,type RefObject} from 'react'
import L from 'leaflet'
import {CornerUpLeft,CornerUpRight,X} from 'lucide-react'
import {Button} from './ui'
import {IconButton,type Plan,type Editor,type Tool} from './shared'
import type {Point} from './project'
import {detect} from './mapData'
import {draftStep,emptyDraft,withOutline} from './roofDraft'
import {outlineColour} from './overlay'

type Props=Pick<Plan,'p'|'change'|'report'>&Pick<Editor,'start'|'select'>&{
 menuOpen:boolean,mapRef:RefObject<L.Map|null>,tool:Exclude<Tool,'select'|'pan'|'slope'>
}
function guidance(tool:Props['tool'],points:Point[]){
 if(tool==='measure'){
  if(points.length===2)return L.latLng(points[0]).distanceTo(points[1]).toFixed(2)+' m horizontal'
  return points.length?'Select the end point':'Select a starting point'
 }
 if(tool==='box')return points.length?'Select the opposite corner':'Mark one corner around the building'
 const name=tool==='hole'?'Obstruction':'Roof'
 return !points.length?name+' · Place the first corner':
  points.length<3?name+' · Add '+(3-points.length)+(points.length===1?' more corners':' more corner'):
  name+' · '+points.length+' corners'
}
export function MapDraft({p,change,report,start,select,tool,mapRef,menuOpen}:Props){
 const [draft,step]=useReducer(draftStep,emptyDraft)
 const [box,setBox]=useState<Point>()
 const points=draft.points
 const tracing=tool==='draw'||tool==='hole'
 const ready=tracing&&points.length>=3
 function cancel(){start('select');report('')}
 function finish(){
  if(!ready)return
  try{
   change(withOutline(p,points,tool==='hole'))
   if(tool==='draw')select(p.roofs.length)
   start('select')
  }catch(e){report(e instanceof Error?e.message:String(e))}
 }
 useEffect(()=>{
  const map=mapRef.current!
  if(matchMedia('(max-width: 800px)').matches)map.getContainer().scrollIntoView({block:'nearest'})
  map.getContainer().focus({preventScroll:true})
 },[mapRef,tool])
 useEffect(()=>{
  if(!box)return
  const controller=new AbortController()
  async function lookup(end:Point){
   try{
    const ring=await detect(points[0],controller.signal,end)
    if(controller.signal.aborted)return
    change(withOutline(p,ring,false))
    select(p.roofs.length)
    start('select')
   }catch(e){
    if(controller.signal.aborted)return
    report(e instanceof Error?e.message:String(e))
    step('clear');setBox(undefined)
   }
  }
  lookup(box)
  return ()=>controller.abort()
 },[box,points,p])
 useEffect(()=>{
  const map=mapRef.current!
  const layer=L.layerGroup().addTo(map)
  const color=tool==='hole'?getComputedStyle(document.documentElement).getPropertyValue('--warning').trim():outlineColour()
  const style={color,weight:2,interactive:false}
  L.polyline(points,style).addTo(layer)
  const preview=L.polyline([],{...style,dashArray:'6 5'}).addTo(layer)
  const from=points.at(-1)
  const distance=L.tooltip({offset:[0,-14],direction:'top',className:'guide-label',opacity:1})
  function show(e:L.LeafletMouseEvent){
   if(!from||box||tool==='measure'&&points.length===2)return
   const origin=L.latLng(from)
   const length=origin.distanceTo(e.latlng)
   const status=tool==='box'?
    origin.distanceTo([origin.lat,e.latlng.lng]).toFixed(1)+' × '+origin.distanceTo([e.latlng.lat,origin.lng]).toFixed(1)+' m':
    length.toFixed(2)+' m horizontal'
   if(length<.05)layer.removeLayer(distance)
   else distance.setLatLng(e.latlng).setContent(status).addTo(layer)
   if(tool==='box')preview.setLatLngs(L.rectangle(L.latLngBounds(from,e.latlng)).getLatLngs() as L.LatLng[][])
   else preview.setLatLngs(tracing&&points.length>=2?[from,e.latlng,points[0]]:[from,e.latlng])
  }
  if(box)L.rectangle(L.latLngBounds(points[0],box),style).addTo(layer)
  if(ready)L.polygon(points,{...style,fillOpacity:.12,stroke:false}).addTo(layer)
  points.forEach((x,i)=>{
   const close=i===0&&ready
   const marker=L.circleMarker(x,{radius:close?8:5,color,fillColor:close?color:'white',
    fillOpacity:1,weight:2,bubblingMouseEvents:false}).addTo(layer)
   if(close)marker.on('click',finish)
  })
  function click(e:L.LeafletMouseEvent){
   if(box)return
   report('')
   const point:Point=[e.latlng.lat,e.latlng.lng]
   if(Math.abs(point[0])>84||Math.abs(point[1])>180){report('Choose a point on the main map between 84° S and 84° N.');return}
   if(tool==='box'&&points.length){setBox(point);return}
   if(tool==='measure'&&points.length===2)step('clear')
   if(points.length>=100){report('An outline can have up to 100 corners.');return}
   step(point)
  }
  function key(e:KeyboardEvent){
   if(menuOpen&&e.key==='Escape')return
   if(e.defaultPrevented||e.target instanceof Element&&e.target.closest('input,textarea,select,dialog,[contenteditable],.siteSearch'))return
   const k=e.key.toLowerCase()
   if(k==='escape'){cancel();return}
   if(box)return
   if((e.ctrlKey||e.metaKey)&&(k==='z'||k==='y')){
    e.preventDefault()
    step(k==='y'||e.shiftKey?'redo':'undo')
   }else if(e.target===map.getContainer()){
    if(k==='enter')finish()
    if(k==='backspace'||k==='delete'){e.preventDefault();step('undo')}
   }
  }
  window.addEventListener('keydown',key,true)
  const clearGuide=()=>{layer.removeLayer(distance);preview.setLatLngs([])}
  map.on('click',click).on('mousemove',show).on('mouseout',clearGuide)
  return ()=>{
   map.off('click',click).off('mousemove',show).off('mouseout',clearGuide)
   layer.remove();window.removeEventListener('keydown',key,true)
  }
 },[p,points,box,tool,menuOpen])
 return <div className="hint floating">
  <span role="status">{box?'Finding building…':guidance(tool,points)}</span>
  {!box&&<>
   {!!points.length&&<IconButton name="Remove last point" click={()=>step('undo')}><CornerUpLeft/></IconButton>}
   {!!draft.future.length&&<IconButton name="Restore point" click={()=>step('redo')}><CornerUpRight/></IconButton>}
   {ready&&<Button className="primary" onClick={finish}>Finish</Button>}
  </>}
  <IconButton name="Cancel" click={cancel}><X/></IconButton>
 </div>
}
