import {useEffect,useRef,useState} from 'react'
import type {Library,RecordSnapshot} from './projectLibrary'
import type {Project} from './project'

export function storageIssue(error:unknown){
 if(error instanceof DOMException&&error.name==='QuotaExceededError')return 'Browser storage is full. Export a backup, then free space in Projects.'
 return error instanceof Error?error.message:String(error)
}
export function useDraft(initial:RecordSnapshot,store:Library,project:Project){
 const saved=useRef(initial)
 const [error,fail]=useState('')
 function persist(){
  try{
   saved.current=store.write(saved.current,project)
   fail('')
  }catch(error){fail(storageIssue(error))}
 }
 useEffect(persist,[project])
 useEffect(()=>{
  function changed(e:StorageEvent){
   if(e.key!==null&&e.key!==initial.key)return
   try{store.check(saved.current)}
   catch(error){fail(storageIssue(error))}
  }
  window.addEventListener('storage',changed)
  return ()=>window.removeEventListener('storage',changed)
 },[store,initial.key])
 useEffect(()=>{
  if(!error)return
  const confirm=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true}
  window.addEventListener('beforeunload',confirm)
  return ()=>window.removeEventListener('beforeunload',confirm)
 },[error])
 return {error,persist}
}
