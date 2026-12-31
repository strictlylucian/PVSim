import {useEffect,useState} from 'react'
import type {Circuit} from './circuit'

const steps=['roof','home','panels','circuit','review','proposal']
const pages:Record<string,string>={circuit:'Graph',split:'Split',strings:'Strings',schedule:'Schedule',checks:'Checks'}
function initialView(){
 const params=new URLSearchParams(location.search),name=params.get('view')??'roof'
 const tab=name==='3d'?'3D view':name==='cabinet'?'Cabinet':'Circuit'
 const electrical=tab!=='Circuit'||Object.hasOwn(pages,name)
 return {
  tab,step:electrical?3:Math.max(0,steps.indexOf(name)),
  page:Object.hasOwn(pages,name)?pages[name]:'Graph',
  selected:params.get('link')??''
 }
}

export function useWorkspace(c:Circuit){
 const [initial]=useState(initialView)
 const [step,go]=useState(initial.step),[tab,view]=useState(initial.tab)
 const [page,show]=useState(initial.page),[selected,pick]=useState(initial.selected)
 useEffect(()=>{
  if(selected&&![...c.parts,...c.routes].some(v=>v.id===selected))pick('')
 },[c,selected])
 useEffect(()=>{
  const url=new URL(location.href)
  const circuit=Object.keys(pages).find(k=>pages[k]===page)!
  const section=tab==='3D view'?'3d':tab==='Cabinet'?'cabinet':circuit
  if(step===0)url.searchParams.delete('view')
  else url.searchParams.set('view',step===3?section:steps[step])
  if(step===3&&selected)url.searchParams.set('link',selected)
  else url.searchParams.delete('link')
  if(url.href!==location.href)history.replaceState(history.state,'',url)
 },[step,tab,page,selected])
 return {step,go,tab,view,editor:{page,show,selected,pick}}
}
export type EditorState=ReturnType<typeof useWorkspace>['editor']
