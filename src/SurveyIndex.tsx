import {useEffect,useRef,useState} from 'react'
import {Button,Link} from './ui'
import type {Point} from './project'

type Flight={year:string,resolution:number,os_ref_5k:string,type:string}
const archive='https://environment.data.gov.uk/spatialdata/survey-index-files/wfs'
export function SurveyIndex({point:[lat,lon]}:{point:Point}){
 const [message,set]=useState(''),[busy,wait]=useState(false)
 const request=useRef<AbortController|null>(null)
 useEffect(()=>()=>request.current?.abort(),[])
 if(lat<49.8||lat>56||lon< -6.5||lon>2)return null
 async function inspect(){
  const controller=new AbortController()
  request.current=controller
  wait(true);set('')
  try{
   const bounds=[lon-.00002,lat-.00002,lon+.00002,lat+.00002].map(v=>v.toFixed(5))
   const query=new URLSearchParams({service:'WFS',version:'1.0.0',request:'GetFeature',
    typeName:'Vertical_photography_index_catalogue',outputFormat:'application/json',
    srsName:'EPSG:4326',bbox:bounds.join(',')+',EPSG:4326',maxFeatures:'100'})
   const r=await fetch(archive+'?'+query,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
   if(!r.ok)throw Error('Coverage request failed ('+r.status+').')
   const data=await r.json() as {features:{properties:Flight}[]}
   const flights=data.features.map(v=>v.properties)
    .filter(f=>f.type==='RGB'&&f.resolution>0&&f.year&&f.os_ref_5k)
    .sort((a,b)=>a.resolution-b.resolution||Number(b.year)-Number(a.year))
   const f=flights[0]
   set(f?'Finest RGB survey near the map centre · '+f.year+' · '+Math.round(f.resolution*100)+' cm/px · '+f.os_ref_5k+
    '. Check the date. Convert the ECW tile to a scaled image before importing.':'No RGB survey indexed near the map centre.')
  }catch(e){if(!controller.signal.aborted)set('Environment Agency survey lookup failed. '+String(e).slice(0,95))}
  finally{if(!controller.signal.aborted)wait(false)}
 }
 return <>
  <Button disabled={busy} onClick={inspect}>{busy?'Checking archive…':'England aerial archive'}</Button>
  {message&&<small role="status">{message} <Link href="https://environment.data.gov.uk/DefraDataDownload/?Mode=survey" target="_blank">Environment Agency survey downloads</Link> · © Environment Agency, OGL v3.0</small>}
 </>
}
