import {useEffect,useState,type RefObject} from 'react'
import L from 'leaflet'
import {CornerUpLeft,X} from 'lucide-react'
import type {Editor,Plan} from './shared'
import {IconButton} from './shared'
import {Button,Select} from './ui'
import {divideFace,snapToFace,type Crease} from './slopeSplit'
import {outlineColour} from './overlay'

type Props=Pick<Plan,'p'|'change'|'report'>&Pick<Editor,'start'|'index'>&{mapRef:RefObject<L.Map|null>}
const hints:Record<Crease,string>={
 Ridge:'Both sides slope away from a level ridge.',
 Hip:'Start high, end low. Assumes a 90° roof corner.',
 Valley:'Start high, end low. Assumes a 90° inside corner.',
 Boundary:'Keep both bearings. Set each slope after splitting.'
}
export function SlopeDraft({p,index,start,change,report,mapRef}:Props){
 const [kind,choose]=useState<Crease>('Ridge')
 const [ends,set]=useState<ReturnType<typeof snapToFace>[]>([])
 const [warning,warn]=useState('')
 const ring=p.roofs[index]
 function cancel(){report('');start('select')}
 function undo(){set(ends.slice(0,-1));warn('')}
 let result:ReturnType<typeof divideFace>|undefined,error=''
 if(ends.length===2){
  try{result=divideFace(p,index,ends[0],ends[1],kind)}
  catch(e){error=e instanceof Error?e.message:String(e)}
 }
 useEffect(()=>{
  const map=mapRef.current!
  map.getContainer().scrollIntoView({block:'nearest'})
  map.getContainer().focus({preventScroll:true})
 },[mapRef])
 useEffect(()=>{
  const map=mapRef.current!
  const layer=L.layerGroup().addTo(map)
  const color=outlineColour()
  const amber=getComputedStyle(document.documentElement).getPropertyValue('--warning').trim()
  if(result)result.pieces.forEach((piece,i)=>{
   const shade=i?amber:color
   const face=L.polygon(piece,{color:shade,fillOpacity:.24,weight:1,interactive:false}).addTo(layer)
   L.tooltip({direction:'center',permanent:true,className:'guide-label',opacity:1})
    .setLatLng(face.getCenter()).setContent('Roof '+(i?p.roofs.length+1:index+1)+' · '+result!.bearings[i]+'°').addTo(layer)
  })
  const line=L.polyline(ends.map(e=>e.point),{color:amber,weight:3,dashArray:'7 4',interactive:false}).addTo(layer)
  const marker=L.circleMarker(ring[0],{radius:6,weight:2,color:amber,fillOpacity:1,interactive:false})
  function snap(at:L.LatLng){
   const hit=snapToFace(p,index,[at.lat,at.lng])
   return map.latLngToContainerPoint(hit.point).distanceTo(map.latLngToContainerPoint(at))<=36?hit:null
  }
  function move(e:L.LeafletMouseEvent){
   if(ends.length===2)return
   const hit=snap(e.latlng)
   if(hit)marker.setLatLng(hit.point).addTo(layer)
   else layer.removeLayer(marker)
   if(ends.length)line.setLatLngs([ends[0].point,hit?.point??e.latlng])
  }
  function click(e:L.LeafletMouseEvent){
   if(ends.length===2)return
   const hit=snap(e.latlng)
   if(!hit){warn('Select a point near the outline of roof '+(index+1)+'.');return}
   warn('');set([...ends,hit])
  }
  ends.forEach((v,i)=>{
   const pin=L.marker(v.point,{draggable:true,icon:L.divIcon({className:'vertex small',iconSize:[14,14]})}).addTo(layer)
   pin.on('dragend',()=>{
    const hit=snap(pin.getLatLng())
    if(!hit){pin.setLatLng(v.point);warn('Drag the handle to an edge.');return}
    warn('');set(ends.map((e,j)=>i===j?hit:e))
   })
  })
  function key(e:KeyboardEvent){
   if(e.target instanceof Element&&e.target.closest('input,textarea,select,dialog'))return
   if(e.key==='Escape')cancel()
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
  }
  window.addEventListener('keydown',key,true)
  map.on('click',click).on('mousemove',move)
  return ()=>{layer.remove();map.off('click',click).off('mousemove',move);window.removeEventListener('keydown',key,true)}
 },[p,ends,kind,index,ring])
 return <div className="hint floating slopeGuide">
  <div>
   <Select aria-label="Slope boundary" value={kind} onChange={e=>choose(e.target.value as Crease)}>
    <option>Ridge</option><option>Hip</option><option>Valley</option><option>Boundary</option>
   </Select>
   {ends.length>0&&<IconButton name="Undo endpoint" click={undo}><CornerUpLeft/></IconButton>}
   {result&&<Button className="primary" onClick={()=>{change(result.patch);cancel()}}>Split roof</Button>}
   <IconButton name="Cancel split" click={cancel}><X/></IconButton>
  </div>
  <span role="status">{!ends.length?'Roof '+(index+1)+' · Click the first edge':ends.length===1?'Click the other edge':'Drag either end to adjust'}</span>
  <small>{hints[kind]}</small>
  {(error||warning)&&<small role="alert" className="warn">{error||warning}</small>}
 </div>
}
