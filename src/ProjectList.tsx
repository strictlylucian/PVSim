import {ChevronRight,Download,FolderOpen,Trash2} from 'lucide-react'
import {Button} from './ui'
import {IconButton} from './shared'
import {download} from './download'
import {storageIssue} from './useDraft'
import type {Library,RecordSnapshot,RejectedRecord} from './projectLibrary'

type Props={
 store:Library,active?:string,open:(key:string)=>void,
 remove?:(record:RecordSnapshot|RejectedRecord)=>void
}
export function recordName(record:RecordSnapshot|RejectedRecord){
 return 'project' in record?record.project.name:'Unreadable project · '+record.key.slice(-8)
}
export function ProjectList({store,active,open,remove}:Props){
 let list:ReturnType<Library['scan']>
 try{list=store.scan()}
 catch(e){return <p className="dialogIssue" role="alert">{storageIssue(e)}</p>}
 const items=[...list.records,...list.rejected].filter(r=>r.key!==active)
 return <div className="projectList">
  <h3>On this browser</h3>
  {items.map(entry=><div key={entry.key} className="projectItem">
   {'project' in entry
    ?<Button className="actionRow" onClick={()=>open(entry.key)}><FolderOpen/><span>{recordName(entry)}<small>{entry.project.site}</small></span><ChevronRight/></Button>
    :<Button className="actionRow" onClick={()=>download(entry.raw,recordName(entry)+'.json','application/json')}>
     <Download/><span>{recordName(entry)}<small className="warn">{entry.problem}</small><small>Download original file</small></span>
    </Button>}
   {remove&&<IconButton name={'Delete '+recordName(entry)} click={()=>remove(entry)}><Trash2/></IconButton>}
  </div>)}
  {!items.length&&<p>Create or import a project to keep separate designs here.</p>}
 </div>
}
