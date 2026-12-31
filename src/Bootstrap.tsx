import {useEffect,useState,type ComponentType} from 'react'
import {loadProject} from './storage'
import type {Library,RecordSnapshot} from './projectLibrary'
import {AerialProvider} from './Aerial'
import {Recovery} from './Recovery'
export type Session={store:Library,initial:RecordSnapshot,switchTo:(record:RecordSnapshot)=>void}
export function Bootstrap({app:App}:{app:ComponentType<Session>}){
 const [session,set]=useState<Awaited<ReturnType<typeof loadProject>>>(),[error,fail]=useState('')
 useEffect(()=>{loadProject().then(set).catch(e=>fail(String(e)))},[])
 if(error)return <Recovery message={error} resume={state=>{fail('');set(state)}}/>
 if(!session)return <div className="block" role="status">Reading project…</div>
 function switchTo(record:RecordSnapshot){
  const url=new URL(location.href)
  url.searchParams.delete('view');url.searchParams.delete('link');url.hash=''
  history.replaceState(null,'',url)
  set({store:session!.store,initial:record})
  window.scrollTo(0,0)
 }
 return <AerialProvider key={session.initial.key}><App {...session} switchTo={switchTo}/></AerialProvider>
}
