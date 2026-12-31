import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import L from 'leaflet'
import {Maximize} from 'lucide-react'
import {IconButton,Switch} from './shared'
import {AerialLayer} from './Aerial'
import {background} from './mapData'
import {drawModules} from './overlay'
import {RoofSketch,type PictureProps} from './ProposalContent'

function SitePhoto({p,o,layout,after}:PictureProps&{after:boolean}){
 const el=useRef<HTMLDivElement>(null),ref=useRef<L.Map|null>(null)
 const [error,report]=useState('')
 function centre(){
  const map=ref.current!
  map.fitBounds(L.latLngBounds(p.roofs.flat()),{paddingTopLeft:[26,61],paddingBottomRight:[26,24],animate:false,maxZoom:22})
 }
 useLayoutEffect(()=>{
  const map=L.map(el.current!,{zoomControl:false,zoomSnap:.25,maxZoom:23,scrollWheelZoom:false})
  map.attributionControl.setPrefix(false)
  ref.current=map
  centre()
  const stop=background(map,true,()=>report('Imagery unavailable. Switch to Plan.'),status=>{if(status.error)report('Limited detail. Switch to Plan.')})
  const resize=new ResizeObserver(()=>{map.invalidateSize({pan:false});centre()})
  resize.observe(el.current!)
  return ()=>{resize.disconnect();stop();map.remove();ref.current=null}
 },[p.roofs])
 useEffect(()=>{
  if(!after)return
  const layer=L.layerGroup().addTo(ref.current!)
  drawModules(layer,o.s,layout)
  return ()=>{layer.remove()}
 },[layout,o.s,after])
 return <>
  <div className="map" role="region" aria-label={after?'Roof with panels':'Existing roof'} ref={el}/>
  <AerialLayer mapRef={ref} edit={false} toggle={()=>{}} report={report}/>
  <IconButton name="Fit roof" click={centre}><Maximize/></IconButton>
  {error&&<small className="photoError" role="status">{error}</small>}
 </>
}
export function ProposalMap(props:PictureProps){
 const [view,show]=useState("With solar")
 return <div className="proposalMap">
  {view==='Plan'?<RoofSketch {...props}/>:<SitePhoto {...props} after={view==='With solar'}/>}
  <div className="photoSwitch"><Switch items={['Before','With solar','Plan']} value={view} choose={show}/></div>
 </div>
}
