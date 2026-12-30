import {Button,Select,Label,Input,Form} from './ui'
import {useState,useMemo,useEffect,lazy,Suspense,useRef} from 'react'
import {House,PanelsTopLeft,Workflow,ClipboardCheck,ChevronDown,ArrowRight,ArrowLeft,Download,CloudCheck,X,Map,FilePlus2,FolderOpen,Settings2,FileJson,Printer,Table2} from 'lucide-react'
import {storageKey,parseProject} from './storage'
import {demo,blank,profiles,type Project,type Point} from './project'
import {editGeometry} from './planes'
import {layout,validate,centerOf} from './geometry'
import {simulate} from './simulation'
import {IconButton,type Tool} from './shared'
import {Modal} from './Modal'
import {Roof} from './Roof'
import RoofMap from './RoofMap'
import {detect} from './mapData'
import {Needs,Panels,Household} from './Energy'
import {Devices} from './DevicePicker'
import {Review,Summary,saveFile} from './Review'
import {Electrical} from './ElectricalPanel'
const Workspace=lazy(()=>import('./Workspace'))
const steps=[['Roof',Map],['Home',House],['Panels',PanelsTopLeft],['Electrical',Workflow],['Review',ClipboardCheck]] as const
function initialStep(){
 const view=new URLSearchParams(location.search).get('view')
 if(view==='circuit'||view==='split'||view==='3d')return 3
 return view==='panels'?2:0
}
export function App({initial}:{initial:Project}){
 const [p,set]=useState(initial),[step,page]=useState(()=>initialStep()),[modal,open]=useState(''),[error,report]=useState('')
 const current=useRef(p)
 current.current=p
 const [tool,start]=useState<Tool>('select'),[index,select]=useState(0)
 const [past,back]=useState<Project[]>([]),[future,ahead]=useState<Project[]>([])
 const [tab,view]=useState(()=>new URLSearchParams(location.search).get('view')==='3d'?'3D view':'Circuit'),[pending,busy]=useState(false)
 const file=useRef<HTMLInputElement>(null),aside=useRef<HTMLDivElement>(null)
 const design=useMemo(()=>layout(p),[p.roofs,p.holes,p.pitch,p.azimuth,p.gap,p.orientation,p.custom,p.module,p.setback,p.sections])
 const s=useMemo(()=>simulate(p,design),[p,design])
 useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(p))}catch(e){report('Local save failed. Export the project. '+e)}},[p])
 function apply(next:Project){
  validate(next.roofs,next.holes)
  back([...past.slice(-34),p]);ahead([]);set(next);report('')
 }
 function change(patch:Partial<Project>){
  try{
   if(current.current!==p){
    report('The design changed while data was loading. Please retry with the updated project.')
    return
   }
   const merged=editGeometry(p,patch)
   const layoutInputs=['module','custom','gap','orientation','pitch','azimuth','setback','roofs','holes','weather','devices','target','mode','count','loss','sections','heights','cold','hot','float']
   if(Object.keys(patch).some(k=>layoutInputs.includes(k)))merged.swaps=[]
   const movedOnly=patch.circuit&&patch.circuit.positions!==p.circuit.positions&&Object.keys(patch).length===1
   if(!patch.reviewed&&patch.notes===undefined&&!movedOnly)merged.reviewed=[]
   if(patch.roofs?.length&&!p.roofs.length&&!patch.center){
    merged.center=centerOf(patch.roofs[0])
   }
   apply(merged)
  }catch(e){report(String(e))}
 }
 function navigate(i:number){
  window.scrollTo(0,0);page(i);open(i===1?'devices':'');start('select');aside.current?.scrollTo(0,0)
 }
 function replace(next:Project){apply(next);select(0);navigate(0)}
 async function go(pt:Point,site:string,streetOnly=false){
  if(streetOnly){
   replace({...p,site,center:pt,roofs:[],holes:[],sections:[],heights:[],swaps:[],weather:null,reviewed:[]})
   report('Street match only. Locate your building, then use Auto-detect to select it.')
   return
  }
  busy(true)
  let ring:Point[]|undefined,issue=''
  try{ring=await detect(pt);validate([ring],[])}catch(e){issue=String(e);ring=undefined}
  finally{busy(false)}
  replace({...p,swaps:[],site,center:pt,roofs:ring?[ring]:[],holes:[],sections:[],heights:[],weather:null,reviewed:[]})
  report(issue||'OSM building found.')
 }
 const plan={p,s,change,layout:design,report}
 const edit={tool,start,index:Math.max(0,Math.min(index,p.roofs.length-1)),select,go}
 const actions={
  undo:past.length?()=>{set(past.at(-1)!);back(past.slice(0,-1));ahead([p,...future]);select(0);report('')}:undefined,
  redo:future.length?()=>{set(future[0]);ahead(future.slice(1));back([...past,p]);select(0);report('')}:undefined
 }
 const devices=()=>open('devices')
 function print(){open('');page(4);setTimeout(()=>window.print(),250)}
 return <>
 <header>
  <div className="identity"><div className="brand"><img width="34" height="34" src={import.meta.env.BASE_URL+'icon.svg'} alt=""/>PVSim</div>
   <Button className="project" onClick={()=>open('project')}><span>{p.name}</span><ChevronDown size={16}/></Button>
  </div>
  <nav aria-label="Design workflow">{steps.map(([text,I],i)=><Button key={text} aria-current={i===step?'step':undefined} onClick={()=>navigate(i)}><I/>{text}</Button>)}</nav>
  <div className="right"><CloudCheck aria-label="Local autosave" size={19}/><IconButton name="Project settings" click={()=>open('project')}><Settings2/></IconButton>
   <Button className="secondary" onClick={()=>open('export')}><Download/>Export</Button></div>
 </header>
 <main>
  <aside>
   <div className="scroll" ref={aside}>
    {step===0&&<Roof {...plan} {...edit} key={p.site}/>}
    {step===1&&<Needs {...plan} open={devices}/>}
    {step===2&&<Panels {...plan}/>}
    {step===3&&<Electrical {...plan} tab={tab} view={view}/>}
    {step===4&&<Summary {...plan}/>}
   </div>
   <footer>{step>0&&<IconButton name="Previous step" click={()=>navigate(step-1)}><ArrowLeft/></IconButton>}
    <Button className="primary" onClick={()=>step<4?navigate(step+1):open('export')}>
    {['Continue to home','Continue to panels','Configure electrical','Review system','Export project'][step]}<ArrowRight/></Button></footer>
  </aside>
  {step===0||step===2?<RoofMap {...plan} {...edit} {...actions} show={step===2}/>:<div className="stage" key={step}>
   {step===1&&<Household {...plan} open={devices}/>}
   {step===3&&<Suspense><Workspace {...plan} {...actions} tab={tab} view={view}/></Suspense>}
   {step===4&&<Review {...plan}/>}
  </div>}
 </main>
 {pending&&<div className="block" role="status">Finding building footprint…</div>}
 {error&&<div className="toast" role="alert">{error}<IconButton name="Dismiss" click={()=>report('')}><X/></IconButton></div>}
 {modal==='devices'&&<Devices {...plan} close={()=>open('')}/>}
 {modal==='project'&&<Modal title="Project settings" close={()=>open('')}>
  <Form className="settings" onSubmit={e=>{
   e.preventDefault();const f=new FormData(e.currentTarget)
   change({name:String(f.get('name')).trim(),region:f.get('region') as Project['region']});open('')
  }}>
   <Label>Project name<Input name="name" defaultValue={p.name} required maxLength={60} pattern=".*\S.*"/></Label>
   <Label>Region<Select name="region" defaultValue={p.region}>{Object.entries(profiles).map(([k,v])=><option key={k} value={k}>{v.name}</option>)}</Select></Label>
   <small>One project autosaves in this browser. Export before switching to keep a separate copy.</small>
   <Button className="primary full">Save settings</Button>
  </Form>
  <div className="dialogFoot"><Button onClick={()=>replace(blank)}><FilePlus2/>New</Button><Button onClick={()=>file.current!.click()}><FolderOpen/>Import</Button><Button onClick={()=>replace(demo)}>Open example</Button></div>
 </Modal>}
 <Input type="file" hidden accept=".json" ref={file} onChange={async e=>{
  const item=e.target.files?.[0];e.target.value='';if(!item)return
  try{replace(parseProject(JSON.parse(await item.text())))}catch(err){open('');report('Invalid project. '+String(err).slice(0,160))}
 }}/>
 {modal==='export'&&<Modal title="Export project" close={()=>open('')}>
  <div className="settings"><Button className="secondary full" onClick={()=>saveFile(p,s,false,design)}><FileJson/>Editable project · JSON</Button>
   <Button className="secondary full" onClick={()=>saveFile(p,s,true,design)}><Table2/>Materials and circuits · CSV</Button>
   <Button className="secondary full" onClick={print}><Printer/>Print report or save as PDF</Button>
   </div>
 </Modal>}
 </>
}
