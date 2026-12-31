import {useState,useEffect,lazy,Suspense,useRef} from 'react'
import {Workflow,Link2,TriangleAlert,Expand,Shrink,ArrowRight} from 'lucide-react'
import type {ElectricalProps} from './ElectricalPanel'
import {IconButton,Switch} from './shared'
import {Button,Select} from './ui'
import {Legend} from './SingleLine'
import {FlowGraph} from './FlowGraph'
import {useRouting} from './useRouting'
import {RouteInspector} from './RouteInspector'
import {BuildCircuit} from './BuildCircuit'
import {ScheduleEditor} from './RouteSchedule'
import {StringView} from './StringView'
import {Checks} from './Review'
import {RoutingChecks} from './RouteDetails'
import {cabinet,fitsRail} from './electrical'
import {nextOpen,noFilters} from './circuitMeasures'
import type {Circuit} from './circuit'
import type {EditorState} from './useWorkspace'

const Scene=lazy(()=>import('./Scene'))
const views=['Graph','Split','3D view','Strings','Schedule','Checks']

function Locator({c,selected,locate}:{c:Circuit,selected:string,locate:(id:string)=>void}){
 return <Select className="findPart" aria-label="Locate device or link" value={selected} onChange={e=>locate(e.target.value)}>
  <option value="">Find device or link</option>
  <optgroup label="Devices">{c.parts.map(v=><option key={v.id} value={v.id}>{v.id} · {v.name}</option>)}</optgroup>
  <optgroup label="Links">{c.routes.map(r=><option key={r.id} value={r.id}>{r.id} · {r.start} → {r.end}{!r.linked?' · Open':''}</option>)}</optgroup>
 </Select>
}

type Props=ElectricalProps&EditorState&{undo?:()=>void,redo?:()=>void}
export function CircuitEditor(props:Props){
 const {p,s,change,report,view}=props
 const {page,show,selected,pick}=props
 const [locate,focus]=useState(selected?1:0)
 const [camera,aim]=useState(locate)
 const [building,build]=useState(false)
 const [filter,update]=useState(noFilters)
 const [tools,toolbar]=useState<HTMLDivElement|null>(null)
 const board=useRef<HTMLDivElement>(null)
 const [fullScreen,expand]=useState(false)
 const full=props.tab==='3D view',active=full?'3D view':page
 const display=full||active==='Graph'||active==='Split'
 const c=s.circuit,open=s.openRoutes.length,total=c.routes.length
 const {plan}=useRouting(p,s)
 const railOK=fitsRail(p,cabinet(p,s))
 const next=nextOpen(c,selected)
 // Keep the view being edited at its current zoom. Reframe only its peer.
 const fromGraph=(id:string)=>{pick(id);aim(v=>v+1)}
 const fromModel=(id:string)=>{pick(id);focus(v=>v+1)}
 const find=(id:string)=>{fromGraph(id);focus(v=>v+1)}
 const clear=()=>{find('');report('')}
 useEffect(()=>{
  const sync=()=>expand(document.fullscreenElement===board.current&&!!board.current)
  document.addEventListener('fullscreenchange',sync)
  return ()=>document.removeEventListener('fullscreenchange',sync)
 },[])
 async function toggleFullScreen(){
  try{
   if(fullScreen)await document.exitFullscreen()
   else await board.current!.requestFullscreen()
  }catch(error){report('Cannot change full screen. '+String(error))}
 }
 function navigate(value:string){
  if(value!=='3D view')show(value)
  if(value==='Split'&&full)focus(v=>v+1)
  if((value==='3D view')!==full)view(full?'Circuit':'3D view')
  report('')
 }
 function inspect(id:string){
  if(!display)navigate('Graph')
  find(id)
 }
 return <div className="circuitEditor" onKeyDown={e=>{
  if(e.key==='Escape'&&!building&&!fullScreen&&!(e.target instanceof HTMLInputElement))clear()
 }}>
  <div className="circuitHead">
   <div><h2>Circuit workspace</h2><small>{s.power.toFixed(2)} kWp · 230 V · 50 Hz · Single phase</small></div>
   <Button className="primary" onClick={()=>build(true)}><Workflow/>Build circuit</Button>
  </div>
  <div className="boardTabs">
   <Switch items={views} value={active} choose={navigate}/>
   <small role="status" className={open?'warn':''}><Link2/>{total-open} / {total} linked</small>
  </div>
  {!railOK&&<div className="issue warn"><TriangleAlert/>Overlapping devices or insufficient rail space.
   <Button className="text" onClick={()=>view('Cabinet')}>Check positions</Button></div>}
  {!s.arrayValid&&<div className="issue warn"><TriangleAlert/>Review panel count, string assignment and inverter limits.
   {active!=='Checks'&&<Button className="text" onClick={()=>navigate('Checks')}>View checks</Button>}</div>}
  {!!open&&<div className="issue warn"><TriangleAlert/>{open} open {open===1?'link':'links'} · Forecast paused
   {next&&<Button className="text" onClick={()=>inspect(next.id)}>Next open link<ArrowRight/></Button>}
   <Button className="text" onClick={()=>{clear();change({circuit:{...p.circuit,links:null}})}}>Connect all</Button>
  </div>}
  {railOK&&!full&&active!=='Checks'&&plan.issues.length>0&&<div className="issue warn">
   <TriangleAlert/>{plan.issues.length} routing {plan.issues.length===1?'conflict':'conflicts'}
   <Button className="text" onClick={()=>navigate('Checks')}>View checks</Button>
   <Button className="text" onClick={()=>view('Cabinet')}>Check positions</Button>
  </div>}
  {display&&<div className="board" ref={board}>
   <div className={full?'boardTools assemblyLegend':'boardTools'}>
    <Locator c={c} selected={selected} locate={find}/>
    <Legend/>
    {!full&&<div ref={toolbar} className="toolsMount"/>}
    {document.fullscreenEnabled&&<IconButton name={fullScreen?'Exit full screen':'Full screen'} click={toggleFullScreen}>{fullScreen?<Shrink/>:<Expand/>}</IconButton>}
   </div>
   <div className={active==='Split'?'pairedView':'oneView'}>
    {!full&&<FlowGraph locate={locate} tools={tools} c={c} selected={selected} select={fromGraph} save={circuit=>change({circuit})} report={report}/>}
    {(full||active==='Split')&&<Suspense fallback={<p>Loading 3D…</p>}><Scene {...props} locate={camera} selected={selected} select={fromModel}/></Suspense>}
   </div>
   <RouteInspector {...props} events={{selected,pick:find,clear}}/>
  </div>}
  {active==='Strings'&&<div className="sheet diagramSheet"><StringView {...props}/></div>}
  {active==='Schedule'&&<ScheduleEditor {...props} events={{selected,pick,clear}} filter={filter} update={update} jump={target=>{navigate(target);find(selected)}}/>}
  {active==='Checks'&&<div className="sheet diagramSheet electricalChecks">
   <div><h3>Array and system</h3><Checks s={s}/></div>
   <RoutingChecks p={p} s={s}/>
  </div>}
  {building&&<BuildCircuit {...props} change={patch=>{clear();navigate('Graph');change(patch)}} close={()=>build(false)}/>}
 </div>
}
