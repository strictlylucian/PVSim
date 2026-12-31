import {projectSchema,type Project} from './project'
import {migrateGeometry} from './planes'
import {validate} from './geometry'

export type RejectedRecord={key:string,raw:string,problem:string}
export type RecordSnapshot={key:string,raw:string|null,project:Project}
export function parseProject(value:unknown){
 const parsed=projectSchema.safeParse(migrateGeometry(value))
 if(!parsed.success){
  const issue=parsed.error.issues[0]
  throw Error('Check '+(issue.path.length?issue.path.join(' → '):'the project format')+'. '+issue.message)
 }
 const p=parsed.data
 validate(p.roofs,p.holes)
 return p
}

// Keep the original autosave key as a project, including on private development links.
export function library(storage:Storage,root:string){
 const pointer=root+'/active',prefix=root+'/items/'
 function belongs(key:string){
  return key===root||key.startsWith(prefix)&&/^[\da-f-]{36}$/.test(key.slice(prefix.length))
 }
 function active(){
  const key=storage.getItem(pointer)
  if(key===null)return root
  if(!belongs(key))throw Error('Invalid project reference.')
  return key
 }
 function read(key:string):RecordSnapshot{
  if(!belongs(key))throw Error('Invalid project reference.')
  const raw=storage.getItem(key)
  if(raw===null)throw Error('This project has been removed in another tab.')
  return {key,raw,project:parseProject(JSON.parse(raw))}
 }
 function check({key,raw}:Pick<RecordSnapshot,'key'|'raw'>){
  if(!belongs(key)||storage.getItem(key)!==raw)throw Error('The saved copy changed in another tab. Duplicate this design or export it before reloading.')
 }
 function write(previous:RecordSnapshot,project:Project):RecordSnapshot{
  check(previous)
  const raw=JSON.stringify(project)
  if(previous.raw!==raw)storage.setItem(previous.key,raw)
  return {key:previous.key,project,raw}
 }
 function create(project:Project){
  const key=prefix+crypto.randomUUID()
  const record=write({key,project,raw:null},project)
  try{storage.setItem(pointer,key)}
  catch(error){storage.removeItem(key);throw error}
  return record
 }
 function choose(key:string){
  const record=read(key)
  storage.setItem(pointer,key)
  return record
 }
 function remove(record:RecordSnapshot|RejectedRecord){
  if(active()===record.key)throw Error('Open a different project before deleting this one.')
  check(record)
  storage.removeItem(record.key)
 }
 function scan(){
  const records:RecordSnapshot[]=[],rejected:RejectedRecord[]=[]
  for(let i=0;i<storage.length;i++){
   const key=storage.key(i)
   if(!key||!belongs(key))continue
   const raw=storage.getItem(key)
   if(raw===null)continue
   try{records.push({key,raw,project:parseProject(JSON.parse(raw))})}
   catch(e){
    rejected.push({key,raw,problem:(e instanceof Error?e.message:String(e)).slice(0,180)})
   }
  }
  records.sort((a,b)=>a.project.name.localeCompare(b.project.name))
  return {records,rejected}
 }
 return {active,read,write,create,choose,remove,scan,check}
}
export type Library=ReturnType<typeof library>
