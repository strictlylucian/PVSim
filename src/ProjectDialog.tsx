import {useRef,useState} from 'react'
import {Copy,FilePlus2,FolderOpen,Import,Settings2,Trash2,Check,House} from 'lucide-react'
import {Button,Input,Form,Label,Select} from './ui'
import {ProjectList,recordName} from './ProjectList'
import {installerTemplate} from './proposalSchema'
import {Modal} from './Modal'
import {blank,demo,profiles,type Project,type Change} from './project'
import type {Library,RecordSnapshot,RejectedRecord} from './projectLibrary'
import {parseProject} from './projectLibrary'
import {storageIssue} from './useDraft'

type Mode='Projects'|'Settings'|'New project'|'Duplicate'|'Delete project'
type Props={
 p:Project,store:Library,active:string,change:Change,close:()=>void,
 switchTo:(record:RecordSnapshot)=>void,saveError:string,settings:boolean
}

function Details({p,save,action,source}:{p:Project,source?:Project,save:(p:Project)=>void,action:string}){
 const [region,setRegion]=useState(p.region)
 const template=source?.proposal
 const reuseRates=source?.region===region&&!!template?.rates
 return <Form className="settings" onSubmit={e=>{
  e.preventDefault()
  const f=new FormData(e.currentTarget)
  const proposal=template&&f.has('reuse')?installerTemplate(template,reuseRates):p.proposal
  save({...p,name:String(f.get('name')).trim(),region,proposal})
 }}>
  <Label>Project name<Input name="name" defaultValue={p.name} required maxLength={60} pattern=".*\S.*" onFocus={e=>e.target.select()}/></Label>
  <Label>Region<Select name="region" value={region} onChange={e=>setRegion(e.target.value as Project['region'])}>{Object.entries(profiles).map(([k,v])=><option key={k} value={k}>{v.name}</option>)}</Select></Label>
  <small>Region sets the currency and electrical review references. Changing it keeps the amounts as entered.</small>
  {template&&(template.business||template.contact||reuseRates)&&<>
   <Label className="check"><Input type="checkbox" name="reuse"/>
    Use the current installer’s contact details{reuseRates?' and itemised rates':''}
   </Label>
   <small>Customer details, site, notes, extras and discounts stay behind. Rates only transfer within the same region.</small>
  </>}
  <Button className="primary full" type="submit">{action}</Button>
 </Form>
}

export function ProjectDialog({p,store,active,change,close,switchTo,settings,saveError}:Props){
 const [mode,show]=useState<Mode>(settings?'Settings':'Projects')
 const [error,fail]=useState('')
 const [pending,busy]=useState(false)
 const [target,select]=useState<RecordSnapshot|RejectedRecord>()
 const file=useRef<HTMLInputElement>(null)
 function run(action:()=>void){
  fail('')
  try{action()}catch(e){fail(storageIssue(e))}
 }
 function create(source:Project){run(()=>switchTo(store.create(source)))}
 function go(next:Mode){fail('');show(next)}
 return <Modal title={mode==='Settings'?'Project settings':mode} close={close}>
  <div className="library">
   {error&&<p className="dialogIssue" role="alert">{error}</p>}
   {mode==='Projects'&&<>
    <div className="projectItem currentProject">
     <Button className="actionRow" onClick={()=>go('Settings')}><Check/><span>{p.name}<small>{saveError?'Unsaved changes':'Current project'} · {p.region}</small></span><Settings2/></Button>
    </div>
    <div className="projectCommands">
     <Button className="secondary" disabled={!!saveError||pending} onClick={()=>go('New project')}><FilePlus2/>New</Button>
     <Button className="secondary" disabled={pending} onClick={()=>go('Duplicate')}><Copy/>Duplicate</Button>
     <Button className="secondary" disabled={!!saveError||pending} onClick={()=>file.current!.click()}><Import/>{pending?'Reading…':'Import'}</Button>
    </div>
    <Input hidden ref={file} type="file" accept=".json" aria-label="Import project file" onChange={async e=>{
     const item=e.target.files?.[0];e.target.value='';if(!item)return
     busy(true)
     try{
      const project=parseProject(JSON.parse(await item.text()))
      if(file.current)create(project)
     }catch(err){fail('Cannot import this file. '+storageIssue(err).slice(0,180))}
     finally{busy(false)}
    }}/>
    {saveError&&<p className="dialogIssue">{saveError}</p>}
    <ProjectList store={store} active={active}
     open={key=>run(()=>{if(saveError)throw Error(saveError);switchTo(store.choose(key))})}
     remove={entry=>{select(entry);go('Delete project')}}/>
    <div className="dialogFoot"><Button className="text" disabled={!!saveError||pending} onClick={()=>create({...demo,name:'Lakeside House · Example'})}><House/>Open example</Button>
     <Button className="secondary" onClick={close}>Done</Button></div>
   </>}
   {mode==='Settings'&&<Details key={mode} p={p} save={v=>{change({name:v.name,region:v.region});close()}} action="Save settings"/>}
   {mode==='New project'&&<Details key={mode} p={blank} source={p} save={create} action="Create project"/>}
   {mode==='Duplicate'&&<Details key={mode} p={{...p,name:p.name.slice(0,53)+' · Copy'}} save={v=>create({...v,reviewed:[]})} action="Create copy"/>}
   {mode==='Delete project'&&target&&<div className="settings">
    <p>Delete <strong>{recordName(target)}</strong> from this browser? This cannot be undone.</p>
    <Button className="secondary full warn" onClick={()=>run(()=>{store.remove(target);go('Projects')})}><Trash2/>Delete project</Button>
   </div>}
   {mode!=='Projects'&&<div className="dialogFoot"><Button className="text" onClick={()=>go('Projects')}><FolderOpen/>All projects</Button></div>}
  </div>
 </Modal>
}
