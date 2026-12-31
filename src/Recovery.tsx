import {useState} from 'react'
import {blank} from './project'
import {openLibrary} from './storage'
import {storageIssue} from './useDraft'
import {ProjectList} from './ProjectList'
import {Button,Link} from './ui'
import type {Session} from './Bootstrap'

type Ready=Pick<Session,'store'|'initial'>
export function Recovery({message,resume}:{message:string,resume:(state:Ready)=>void}){
 const [error,fail]=useState('')
 let store:Ready['store']
 try{store=openLibrary()}
 catch(e){return <div className="sheet" role="alert"><h1>Workspace unavailable</h1><p>{storageIssue(e)}</p>
  <Button className="secondary" onClick={()=>window.location.reload()}>Retry</Button>
  {location.search&&<Link href={import.meta.env.BASE_URL}>Open main workspace</Link>}</div>}
 return <RecoveryList {...{store,message,resume,error,fail}}/>
}
function RecoveryList({store,message,resume,error,fail}:{store:Ready['store'],message:string,resume:(state:Ready)=>void,error:string,fail:(e:string)=>void}){
 function open(key?:string){
  try{
   const initial=key?store.choose(key):store.create(blank)
   resume({store,initial})
  }catch(e){fail(storageIssue(e))}
 }
 return <div className="sheet recovery">
  <h1>Project could not open</h1><p role="alert">{message}</p>
  <p>Choose another saved project or start a new one. Existing files stay in this browser.</p>
  <div className="projectCommands">
   <Button className="primary" onClick={()=>open()}>New project</Button>
   <Button className="secondary" onClick={()=>window.location.reload()}>Retry</Button>
   {location.search&&<Link href={import.meta.env.BASE_URL}>Open main workspace</Link>}
  </div>
  {error&&<p className="warn" role="alert">{error}</p>}
  <ProjectList store={store} open={open}/>
 </div>
}
