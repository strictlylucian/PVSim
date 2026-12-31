import {useState,useEffect,useRef} from 'react'
import {Button} from './ui'
import {bounds,satellite} from './mapData'
import type {Point} from './project'

import {imageryService,type ImageStatus} from './imageryCoverage'
import './imagery.css'
export type {ImageStatus} from './imageryCoverage'

type Quality={status?:ImageStatus,zoom:number}
function factor(zoom:number,native:number){
 return Number((2**(zoom-native)).toFixed(1))+'×'
}
export function ImageQuality({status,zoom}:Quality){
 if(!status||(!status.checking&&!status.error&&zoom<=status.native))return null
 const label=status.checking?'Checking detail…':status.error?'Detail unavailable':factor(zoom,status.native)+' enlarged'
 return <small className="imageQuality floating" role="status">{label}</small>
}
export function ImageryDetails({point,zoom,status}:Quality&{point:()=>Point}){
 const [message,set]=useState(''),[busy,wait]=useState(false)
 const request=useRef<AbortController|null>(null)
 useEffect(()=>()=>request.current?.abort(),[])
 async function inspect(){
  const [lat,lng]=point()
  if(!status||status.checking)return
  const native=Math.min(Math.ceil(zoom),status.native)
  if(bounds.contains([lat,lng])&&zoom>17){
   set('SWISSIMAGE · © swisstopo · 5.1 cm per image pixel.')
   return
  }
  if(import.meta.env.VITE_SATELLITE){
   set('Custom satellite layer · native zoom limit '+satellite.zoom)
   return
  }
  if(native<10)return set('Zoom in to inspect source details.')
  request.current?.abort()
  const controller=new AbortController()
  request.current=controller
  wait(true)
  set('')
  try{
   const params=new URLSearchParams({
    f:'json',geometry:lng+','+lat,geometryType:'esriGeometryPoint',inSR:'4326',
    spatialRel:'esriSpatialRelIntersects',outFields:'SRC_DATE,SRC_RES,NICE_DESC',returnGeometry:'false'
   })
   const response=await fetch(imageryService+'/'+(28-native)+'/query?'+params,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
   if(!response.ok)throw Error('Image metadata unavailable ('+response.status+').')
   const data=await response.json()
   const meta=data.features?.[0]?.attributes
   if(!meta?.SRC_DATE||!(meta.SRC_RES>0))throw Error('No zoom '+native+' metadata at the map centre.')
   const date=String(meta.SRC_DATE)
   set([meta.NICE_DESC,date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6),
    Math.round(meta.SRC_RES*100)+' cm per source pixel'].join(' · '))
  }catch(e){if(!controller.signal.aborted)set(String(e))}finally{if(!controller.signal.aborted)wait(false)}
 }
 return <>
 {status&&!status.checking&&<small className="imageDescription">
  {status.error&&<>Coverage unavailable. {status.error} </>}
  {status.source==='esri'?'Esri · Level '+Math.min(status.native,Math.ceil(zoom)):status.source==='swiss'?'SWISSIMAGE':'Satellite'}
  {zoom>status.native&&<> · {factor(zoom,status.native)} enlarged. Zooming in adds no detail.</>}
 </small>}
 <Button disabled={busy||!status||status.checking} onClick={inspect}>{busy?'Checking…':'Image details'}</Button>
 {message&&<small role="status">{message}</small>}
 </>
}
