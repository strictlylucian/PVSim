import {useEffect,useState,type ComponentType} from 'react'
import {loadProject} from './storage'
import type {Project} from './project'
import {Link} from './ui'
export function Bootstrap({app:App}:{app:ComponentType<{initial:Project}>}){
 const [initial,set]=useState<Project>(),[error,fail]=useState('')
 useEffect(()=>{loadProject().then(set).catch(e=>fail(String(e)))},[])
 if(error)return <div className="sheet" role="alert"><h1>Project could not open</h1><p>{error}</p>
  <Link href="/">Open the main workspace</Link></div>
 if(!initial)return <div className="block" role="status">Reading project…</div>
 return <App initial={initial}/>
}
