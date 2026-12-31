import {useEffect,useRef,useState} from 'react'
import {collectSunlight,sunlightPlan,type SunlightCache,type SunlightResult} from './planes'
import type {Plan} from './shared'

function weatherError(error:unknown){
 if(error instanceof DOMException&&error.name==='TimeoutError')return 'Open-Meteo timed out. Try again.'
 if(error instanceof TypeError)return 'Could not load sunlight data. Check your connection and try again.'
 if(error instanceof Error&&error.message.startsWith('Open-Meteo'))return error.message
 return 'Unexpected sunlight data. '+String(error).slice(0,120)
}

export function useSunlight({p,s}:Pick<Plan,'p'|'s'>,apply:(data:SunlightResult)=>void){
 const plan=sunlightPlan(p,s.faces)
 const {signature,ready}=plan
 const cache=useRef<SunlightCache>(new Map())
 const pending=useRef<AbortController|null>(null)
 const [status,set]=useState({busy:!ready,error:'',cancelled:false})
 function cancel(){
  pending.current?.abort()
  set({busy:false,error:'',cancelled:true})
 }
 function request(delay:number){
  pending.current?.abort()
  const controller=new AbortController()
  pending.current=controller
  const {signal}=controller
  set({busy:true,error:'',cancelled:false})
  const timer=setTimeout(async()=>{
   try{
    const data=await collectSunlight(p,plan,cache.current,signal,ready)
    if(signal.aborted)return
    apply(data)
    set({busy:false,error:'',cancelled:false})
   }catch(error){
    if(!signal.aborted)set({busy:false,error:weatherError(error),cancelled:false})
   }
  },delay)
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
 }
 // A change to devices, wiring, navigation or panel count does not change sunlight at this slope.
 useEffect(()=>{
  if(ready)set({busy:false,error:'',cancelled:false})
  else request(600)
  return ()=>pending.current?.abort()
 },[signature,ready])
 return {...status,ready,enabled:plan.keys.some(Boolean),cancel,load:()=>request(0)}
}
export type Sunlight=ReturnType<typeof useSunlight>
