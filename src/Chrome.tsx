import {Presentation,House,PanelsTopLeft,Workflow,ClipboardCheck,ChevronDown,ArrowRight,ArrowLeft,Download,Map,FileJson,Printer,Table2,Check,Undo2,Redo2,AlertTriangle,X,Settings2} from 'lucide-react'
import {Button,Link} from './ui'
import {IconButton,type Plan} from './shared'
import {Modal} from './Modal'
import {saveFile} from './Review'
import type {Actions} from './useDesign'

const steps=[['Roof',Map],['Home',House],['Panels',PanelsTopLeft],['Electrical',Workflow],['Review',ClipboardCheck],['Proposal',Presentation]] as const
type Nav={step:number,navigate:(i:number)=>void,exportProject:()=>void}
type HeaderProps=Nav&Actions&{project:string,projects:()=>void,settings:()=>void,unsaved:boolean}
export function Header({project,projects,settings,step,navigate,exportProject,undo,redo,unsaved}:HeaderProps){
 return <>
 <Link className="skip" href="#workspace">Skip to workspace</Link>
 <header className="appBar">
  <div className="identity">
   <div className="brand"><img width="30" height="30" src={import.meta.env.BASE_URL+'icon.svg'} alt=""/>PVSim</div>
   <Button className="project" aria-haspopup="dialog" title="Projects · Ctrl K" onClick={projects}><span>{project}</span><ChevronDown/></Button>
  </div>
  <nav aria-label="Design workflow">{steps.map(([text,I],i)=><Button key={text} aria-current={i===step?'step':undefined} onClick={()=>navigate(i)}><I/>{text}</Button>)}</nav>
  <div className="utilities">
   <span role="status" className={'saveState'+(unsaved?' warn':'')} title={unsaved?'Export to preserve your changes':'Saved in this browser'}>
    {unsaved?<AlertTriangle/>:<Check/>}{unsaved?'Unsaved':'Saved locally'}
   </span>
   <div className="historyTools">
    <IconButton name="Undo" title="Undo · Ctrl Z" click={()=>undo?.()} disabled={!undo}><Undo2/></IconButton>
    <IconButton name="Redo" title="Redo · Ctrl Shift Z" click={()=>redo?.()} disabled={!redo}><Redo2/></IconButton>
    <IconButton name="Project settings" click={settings}><Settings2/></IconButton>
   </div>
   <Button className="secondary export" title="Export · Ctrl E" aria-haspopup="dialog" aria-label="Export" onClick={exportProject}><Download/><span>Export</span></Button>
  </div>
 </header>
 </>
}
export function WorkflowFooter({step,navigate,exportProject}:Nav){
 return <footer>
  {step>0&&<IconButton name="Previous step" click={()=>navigate(step-1)}><ArrowLeft/></IconButton>}
  <Button className="primary" onClick={()=>step<5?navigate(step+1):exportProject()}>
   {['Continue to home','Continue to panels','Configure electrical','Review system','Create proposal','Export project'][step]}{step===5?<Download/>:<ArrowRight/>}
  </Button>
 </footer>
}
export function Notice({message,close,retry}:{message:string,close?:()=>void,retry?:()=>void}){
 return <div className="toast" role="alert"><span>{message}</span>
  {retry&&<Button className="text" onClick={retry}>Retry save</Button>}
  {close&&<IconButton name="Dismiss" click={close}><X/></IconButton>}
 </div>
}
export function ExportDialog({p,s,layout,print,close,proposal}:Plan&{print:()=>void,close:()=>void,proposal:()=>void}){
 const options=[
  {title:'Customer proposal',hint:'Present, compare options or save a customer copy',icon:Presentation,action:proposal},
  {title:'Editable project',hint:'JSON · Resume work on another device',icon:FileJson,action:()=>saveFile(p,s,false,layout)},
  {title:'Equipment and circuits',hint:'CSV · Materials, wiring and checks',icon:Table2,action:()=>saveFile(p,s,true,layout)},
  {title:'Design report',hint:'Print or save as PDF',icon:Printer,action:print}
 ]
 return <Modal title="Export project" close={close}>
  <div className="exports">
   <small>{p.name} · {p.region}</small>
   {options.map(({icon:I,title,hint,action})=><Button key={title} className="actionRow" onClick={action}><I/><span>{title}<small>{hint}</small></span>{I!==Printer&&I!==Presentation&&<Download/>}</Button>)}
   <small>Project files and reports can include location data. Check the contents before sharing.</small>
  </div>
 </Modal>
}
