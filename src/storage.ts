import {demo} from './project'
import {library,parseProject} from './projectLibrary'
const requested=new URLSearchParams(window.location.search).get('project')
export const storageKey='pvsim.planner.v1'+(requested?'.'+requested:'')

export function openLibrary(){
 if(requested&&!/^[a-z0-9_-]+$/i.test(requested))throw Error('Invalid local project ID.')
 return library(localStorage,storageKey)
}

export async function loadProject(){
 const store=openLibrary()
 const key=store.active()
 if(key!==storageKey||localStorage.getItem(key)!==null)return {store,initial:store.read(key)}
 if(!requested)return {store,initial:{key,raw:null,project:demo}}
 if(!import.meta.env.DEV||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
  throw Error('Local project links are only available on the development server. Open a project file instead.')
 }
 const r=await fetch(import.meta.env.BASE_URL+'projects/'+requested+'.json')
 if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Cannot open the requested local project file.')
 return {store,initial:{key,raw:null,project:parseProject(await r.json())}}
}
