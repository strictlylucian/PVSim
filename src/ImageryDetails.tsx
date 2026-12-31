import {useState,useEffect,useRef} from 'react'
import {Button} from './ui'
import {bounds,satellite} from './mapData'
import type {Point} from './project'

export function ImageryDetails({point,zoom}:{point:()=>Point,zoom:number}){
 const [message,set]=useState(''),[busy,wait]=useState(false)
 const request=useRef<AbortController|null>(null)
 useEffect(()=>()=>request.current?.abort(),[])
 async function inspect(){
  const [lat,lng]=point()
  if(bounds.contains([lat,lng])&&zoom>17){
   set('SWISSIMAGE · © swisstopo. Example orthophoto. Verify roof features on site.')
   return
  }
  if(import.meta.env.VITE_SATELLITE){
   set('Custom satellite layer · native zoom limit '+satellite.zoom)
   return
  }
  request.current?.abort()
  const controller=new AbortController()
  request.current=controller
  wait(true)
  set('')
  try{
   const params=new URLSearchParams({
    f:'json',geometry:lng+','+lat,geometryType:'esriGeometryPoint',inSR:'4326',
    spatialRel:'esriSpatialRelIntersects',outFields:'SRC_DATE,SRC_RES,MaxMapLevel,NICE_DESC',returnGeometry:'false'
   })
   const response=await fetch('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/9/query?'+params,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
   if(!response.ok)throw Error('Image metadata unavailable ('+response.status+').')
   const data=await response.json()
   const meta=data.features?.[0]?.attributes
   if(!meta?.SRC_DATE||!(meta.SRC_RES>0))throw Error('No zoom 19 metadata at the map centre.')
   const date=String(meta.SRC_DATE)
   set([meta.NICE_DESC,date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6),
    Math.round(meta.SRC_RES*100)+' cm per source pixel','Max zoom '+meta.MaxMapLevel].join(' · '))
  }catch(e){if(!controller.signal.aborted)set(String(e))}finally{if(!controller.signal.aborted)wait(false)}
 }
 return <>
 <Button disabled={busy} onClick={inspect}>{busy?'Checking…':'Image details'}</Button>
 {message&&<small role="status">{message}</small>}
 </>
}
