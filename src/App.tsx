import {useState,useMemo,useEffect,lazy,Suspense,useRef} from 'react'
import type {Point} from './project'
import type {Session} from './Bootstrap'
import {layout} from './geometry'
import {simulate} from './simulation'
import type {Tool} from './shared'
import {Header,WorkflowFooter,Notice,ExportDialog} from './Chrome'
import {ProjectDialog} from './ProjectDialog'
import {useDesign,useShortcuts} from './useDesign'
import {useWorkspace} from './useWorkspace'
import {useDraft} from './useDraft'
import {useSunlight} from './useSunlight'
import {SunlightStatus} from './SolarResource'
import {Roof} from './Roof'
import RoofMap from './RoofMap'
import {Needs,Panels,Household} from './Energy'
import {Devices} from './DevicePicker'
import {Review,Summary} from './Review'
import {Electrical} from './ElectricalPanel'

import {Proposal} from './Proposal'

const Workspace=lazy(()=>import('./Workspace'))
export function App({initial,store,switchTo}:Session){
 const [presenting,present]=useState(false)
 const [modal,open]=useState(''),[error,report]=useState('')
 const [tool,start]=useState<Tool>('select'),[index,select]=useState(0)
 const aside=useRef<HTMLDivElement>(null)
 const {p,change,actions,applySunlight}=useDesign(initial.project,report,()=>{start('select');select(0)})
 const draft=useDraft(initial,store,p)
 const design=useMemo(()=>layout(p),[p.roofs,p.holes,p.pitch,p.azimuth,p.gap,p.rowEdge,p.orientation,p.custom,p.module,p.setback,p.sections])
 const s=useMemo(()=>simulate(p,design),[p,design])
 const sunlight=useSunlight({p,s},applySunlight)
 const {step,go:page,tab,view,editor}=useWorkspace(s.circuit)
 useEffect(()=>{document.title=presenting||step===5?'Solar proposal':p.name+' · PVSim'},[p.name,presenting,step])
 const exportProject=()=>open('export')
 const projects=()=>open('project')
 const close=()=>open('')
 useShortcuts(actions,projects,exportProject,presenting)
 function navigate(i:number){
  window.scrollTo(0,0);page(i);close();present(false)
  start('select');aside.current?.scrollTo(0,0)
 }
 function go(center:Point,site:string,ring?:Point[]){
  change({site,center,roofs:ring?[ring]:[],holes:[],rowEdge:undefined,sections:[],weather:null,split:null})
  select(0);start('select')
 }
 const plan={p,s,change,layout:design,report}
 const edit={tool,start,index:Math.max(0,Math.min(index,p.roofs.length-1)),select,go}
 const devices=()=>open('devices')
 const nav={step,navigate,exportProject}
 function print(){
  close();navigate(4)
  requestAnimationFrame(()=>requestAnimationFrame(()=>window.print()))
 }
 return <>
 {!presenting&&<Header {...nav} {...actions} project={p.name} projects={projects} settings={()=>open('settings')} unsaved={!!draft.error}/>}
 {step===5?<Proposal {...plan} {...{sunlight,navigate,presenting,present}}/>:
 <main id="workspace" tabIndex={-1}>
  <aside>
   <div className="scroll" ref={aside}>
    {step===0&&<Roof {...plan} {...edit} key={p.site}/>}
    {step===1&&<Needs {...plan} sunlight={sunlight} open={devices}/>}
    {step===2&&<Panels {...plan} sunlight={sunlight}/>}
    {step===3&&<Electrical {...plan} tab={tab} view={view}/>}
    {step===4&&<Summary {...plan}/>}
   </div>
   <SunlightStatus sunlight={sunlight}/>
   <WorkflowFooter {...nav}/>
  </aside>
  {step===0||step===2?<RoofMap {...plan} {...edit} {...actions} show={step===2}/>:<div className="stage" key={step}>
   {step===1&&<Household {...plan} open={devices}/>}
   {step===3&&<Suspense fallback={<p role="status" className="sheet">Loading electrical workspace…</p>}><Workspace {...plan} {...editor} {...actions} tab={tab} view={view}/></Suspense>}
   {step===4&&<Review {...plan} navigate={navigate}/>}
  </div>}
 </main>}
 {draft.error?<Notice message={draft.error} retry={draft.persist}/>:error&&<Notice message={error} close={()=>report('')}/>}
 {modal==='devices'&&<Devices {...plan} close={close}/>}
 {(modal==='project'||modal==='settings')&&<ProjectDialog p={p} change={change} store={store} active={initial.key}
  switchTo={switchTo} saveError={draft.error} settings={modal==='settings'} close={close}/>}
 {modal==='export'&&<ExportDialog {...plan} proposal={()=>navigate(5)} print={print} close={close}/>}
 </>
}
