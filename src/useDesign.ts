import {useEffect,useRef,useState} from 'react'
import type {Project} from './project'
import {begin,record,undo,redo,updateDesign} from './history'

export function useDesign(initial:Project,report:(message:string)=>void,reset:()=>void){
 const [history,commit]=useState(()=>begin(initial))
 const current=useRef(history),typing=useRef<Element|null>(null)
 const p=history.present
 useEffect(()=>{
  const end=()=>{typing.current=null}
  document.addEventListener('focusout',end)
  return ()=>document.removeEventListener('focusout',end)
 },[])
 function save(next:typeof history){
  current.current=next
  commit(next)
  report('')
 }
 function change(patch:Partial<Project>){
  try{
   if(current.current!==history)throw Error('The project changed while data was loading. Retry with the current design.')
   const next=updateDesign(p,patch)
   if(next===p)return
   const el=document.activeElement
   const input=el?.matches('textarea,input[type=number]')?el:null
   save(record(history,next,!!input&&input===typing.current))
   typing.current=input
  }catch(e){report(e instanceof Error?e.message:String(e))}
 }
 function travel(move:typeof undo){
  typing.current=null
  save(move(current.current))
  reset()
 }
 const actions={
  undo:history.past.length?()=>travel(undo):undefined,
  redo:history.future.length?()=>travel(redo):undefined
 }
 return {p,change,actions}
}
export type Actions=ReturnType<typeof useDesign>['actions']
export function useShortcuts(actions:Actions,projects:()=>void,exportProject:()=>void){
 useEffect(()=>{
  function shortcut(e:KeyboardEvent){
   if(e.defaultPrevented||e.isComposing||e.altKey||!(e.ctrlKey||e.metaKey)||document.querySelector('dialog[open]'))return
   const key=e.key.toLowerCase()
   if(key==='k'||key==='e'){
    e.preventDefault()
    if(key==='k')projects()
    else exportProject()
    return
   }
   if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]'))return
   if(key!=='z'&&key!=='y')return
   e.preventDefault()
   if(key==='y'||e.shiftKey)actions.redo?.()
   else actions.undo?.()
  }
  window.addEventListener('keydown',shortcut)
  return ()=>window.removeEventListener('keydown',shortcut)
 },[actions,projects,exportProject])
}
