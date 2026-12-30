import {useState,useEffect,lazy,Suspense} from 'react'
import {Redo2,Undo2,Workflow,Link2,TriangleAlert} from 'lucide-react'
import type {ElectricalProps} from './ElectricalPanel'
import {IconButton,Switch} from './shared'
import {Button,Select} from './ui'
import {Legend} from './SingleLine'
import {FlowGraph} from './FlowGraph'
const Scene=lazy(()=>import('./Scene'))
import {useRouting} from './useRouting'
import {RouteInspector} from './RouteInspector'
import {BuildCircuit} from './BuildCircuit'
import {RouteSchedule} from './RouteSchedule'
import {StringView} from './StringView'
import {Checks} from './Review'
import {cabinet,fitsRail} from './electrical'

type Props=ElectricalProps&{undo?:()=>void,redo?:()=>void}
export function CircuitEditor(props:Props){
 const {p,s,change,report,undo,redo}=props
 const [page,show]=useState(()=>new URLSearchParams(location.search).get('view')==='split'?'Split':'Graph'),[selected,pick]=useState<string>(()=>{
  const requested=new URLSearchParams(location.search).get('link')
  return s.circuit.routes.find(r=>r.id===requested)?.id??''
 })
 const [locate,focus]=useState(selected?1:0)
 const [building,build]=useState(false)
 const [tools,toolbar]=useState<HTMLDivElement|null>(null)
 const full=props.tab==='3D view'
 const c=s.circuit,open=s.openRoutes.length,total=c.routes.length
 const {plan}=useRouting(p,s)
 const railOK=fitsRail(p,cabinet(p,s))
 const clear=()=>{pick('');report('');focus(v=>v+1)}
 const events={selected,pick,clear}
 useEffect(()=>{
  if(selected&&![...c.parts,...c.routes].some(v=>v.id===selected))pick('')
 },[c,selected])
 function navigate(value:string){
  show(value);report('')
 }
 const measured=c.routes.filter(r=>r.linked&&r.length)
 return <div className="circuitEditor" onKeyDown={e=>{if(e.key==='Escape'&&!building)clear()}}>
  <div className="circuitHead">
   <div><h2>{full?'3D assembly':'Circuit workspace'}</h2><small>230 V · 50 Hz · Single phase · {s.power.toFixed(2)} kWp</small></div>
   <div className="actions">
    <IconButton name="Undo" click={()=>{clear();undo?.()}} disabled={!undo}><Undo2/></IconButton>
    <IconButton name="Redo" click={()=>{clear();redo?.()}} disabled={!redo}><Redo2/></IconButton>
    <Button className="primary" onClick={()=>build(true)}><Workflow/>Build circuit</Button>
   </div>
  </div>
  {!full&&<div className="boardTabs">
   <Switch items={['Graph','Split','Strings','Schedule','Checks']} value={page} choose={navigate}/>
   <small role="status" className={open?'warn':''}><Link2/>{total-open} / {total} linked</small>
  </div>}
  {(!railOK||!s.arrayValid||!!open)&&<div className="issue warn"><TriangleAlert/>
   {!railOK?'Cabinet slots overlap or exceed row capacity. Auto-arrange the rails. ':''}
   {!s.arrayValid?'Check panel count, string assignment and inverter limits. ':''}
   {!!open&&<>{open} open links. Forecast paused. <Button className="text" onClick={()=>{clear();change({circuit:{...p.circuit,links:null}})}}>Connect all</Button></>}
  </div>}
  {railOK&&plan.issues.map(i=><div className="issue warn" key={i.id}><TriangleAlert/>{i.id} · {i.reason}
   <Button className="text" onClick={()=>props.view('Cabinet')}>Check positions</Button></div>)}
  {(full||page==='Graph'||page==='Split')&&<div className="board">
   <div className={full?"boardTools assemblyLegend":"boardTools"}>
    <Legend/>
    <Select className="findPart" aria-label="Locate device or link" value={selected}
     onChange={e=>{pick(e.target.value);focus(v=>v+1)}}>
     <option value="">Find device or link</option>
     <optgroup label="Devices">{c.parts.map(v=><option key={v.id} value={v.id}>{v.id} · {v.name}</option>)}</optgroup>
     <optgroup label="Links">{c.routes.map(r=><option key={r.id} value={r.id}>{r.id} · {r.start} → {r.end}{!r.linked?' · Open':''}</option>)}</optgroup>
    </Select>
    {!full&&<div ref={toolbar} className="toolsMount"/>}
    <Button className="text" onClick={()=>{show('Graph');props.view(full?'Circuit':'3D view')}}>{full?'View graph':'View in 3D'}</Button>
   </div>
   <div className={!full&&page==='Split'?'pairedView':'oneView'}>
    {!full&&<FlowGraph locate={locate} tools={tools} c={c} selected={selected} select={pick} save={circuit=>change({circuit})} report={report}/>}
    {railOK&&plan.issues.map(i=><div className="issue warn" key={i.id}><TriangleAlert/>{i.id} · {i.reason}
   <Button className="text" onClick={()=>props.view('Cabinet')}>Check positions</Button></div>)}
  {(full||page==='Split')&&<Suspense fallback={<p>Loading 3D…</p>}><Scene {...props} locate={locate} selected={selected} select={id=>{pick(id);if(page==='Split')focus(v=>v+1)}}/></Suspense>}
   </div>
   <RouteInspector {...props} events={events}/>
  </div>}
  {!full&&page==='Strings'&&<div className="sheet diagramSheet"><StringView {...props}/></div>}
  {!full&&page==='Schedule'&&<div className="sheet diagramSheet">
   <h3>Connection schedule</h3>
   <p>Select a link to edit its one-way route length. {measured.length} measured · {measured.reduce((n,r)=>n+r.length!,0).toFixed(2)} m recorded. Runs exclude conductor counts and slack.</p>
   <RouteSchedule c={c} select={r=>{show('Graph');pick(r.id);focus(v=>v+1)}}/>
  </div>}
  {!full&&page==='Checks'&&<div className="sheet diagramSheet"><Checks s={s}/></div>}
  {building&&<BuildCircuit {...props} close={()=>{build(false);clear();navigate('Graph')}}/>}
 </div>
}
