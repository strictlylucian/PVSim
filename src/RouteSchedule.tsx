import {Search,RotateCcw,ChevronDown,ChevronRight,Workflow,Box} from 'lucide-react'
import {Fragment,useEffect,useRef} from 'react'
import {families,type Circuit,type Route} from './circuit'
import {filterSchedule,isBusbarJoint,measurements,noFilters,type ScheduleFilter} from './circuitMeasures'
import {Button,Input,Select} from './ui'
import {IconButton} from './shared'
import {RouteInspector,type BoardEvents} from './RouteInspector'
import type {ElectricalProps} from './ElectricalPanel'

type ScheduleProps=ElectricalProps&{
 events:BoardEvents,filter:ScheduleFilter,update:(next:ScheduleFilter)=>void,
 jump:(page:'Graph'|'3D view')=>void
}
function ScheduleSearch({filter,update}:Pick<ScheduleProps,'filter'|'update'>){
 const active=filter.query!==''||filter.family!=='all'||filter.status!=='all'
 return <div className="scheduleSearch" role="search" aria-label="Connection schedule">
  <div className="input"><Search aria-hidden="true"/>
   <Input type="search" placeholder="Link, device or function" aria-label="Search connections"
    value={filter.query} onChange={e=>update({...filter,query:e.target.value})}/>
  </div>
  <Select aria-label="Circuit type" value={filter.family}
   onChange={e=>update({...filter,family:e.target.value as ScheduleFilter['family']})}>
   <option value="all">All circuits</option>
   {Object.entries(families).map(([id,label])=><option key={id} value={id}>{label}</option>)}
  </Select>
  <Select aria-label="Connection status" value={filter.status}
   onChange={e=>update({...filter,status:e.target.value as ScheduleFilter['status']})}>
   <option value="all">All connections</option>
   <option value="open">Open</option>
   <option value="linked">Linked</option>
   <option value="missing">Needs length</option>
   <option value="measured">Measured</option>
  </Select>
  <IconButton name="Reset filters" disabled={!active} click={()=>update(noFilters)}><RotateCcw/></IconButton>
 </div>
}

function RouteRow({r,onEdit,selected}:{r:Route,onEdit?:()=>void,selected:boolean}){
 return <tr className={'connectionRow '+r.family+(selected?' expanded':'')}>
  <td>{onEdit?<Button className="text" aria-label={'Edit '+r.id} aria-expanded={selected} onClick={onEdit}>
   {selected?<ChevronDown/>:<ChevronRight/>}{r.id}</Button>:r.id}{onEdit&&<span className="scheduleEndpoints">{r.start} → {r.end}</span>}</td>
  <td>{r.start}</td><td>{r.end}</td><td>{r.role}</td>
  <td className={r.linked?'':'warn'}>{r.linked?'Linked':'Open'}</td>
  <td>{isBusbarJoint(r)?'Busbar':r.length===undefined?'—':r.length}</td>
 </tr>
}

function RouteTable({routes,editor}:{routes:Route[],editor?:ScheduleProps}){
 const panel=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(editor?.events.selected)panel.current?.querySelector('.scheduleEditor')?.scrollIntoView({block:'nearest'})
 },[editor?.events.selected])
 return <div className="schedule" ref={panel}><table aria-label="Connection schedule">
  <thead><tr>{['Link','From','To','Function','Status','Run (m)'].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
  <tbody>{routes.map(r=>{
   const selected=r.id===editor?.events.selected
   return <Fragment key={r.id}>
    <RouteRow r={r} selected={selected} onEdit={editor?()=>editor.events.pick(selected?'':r.id):undefined}/>
    {selected&&editor&&<tr className="scheduleEditor"><td colSpan={6}>
     <RouteInspector {...editor}/>
     <div className="scheduleJump">
      <Button className="text" onClick={()=>editor.jump('Graph')}><Workflow/>Show in graph</Button>
      <Button className="text" onClick={()=>editor.jump('3D view')}><Box/>Show in 3D</Button>
     </div>
    </td></tr>}
   </Fragment>
  })}</tbody>
 </table></div>
}

// Reports always show every link, independent of the interactive filters.
export function RouteSchedule({c}:{c:Circuit}){return <RouteTable routes={c.routes}/>}

export function ScheduleEditor(props:ScheduleProps){
 const {s,filter,update}=props
 const visible=filterSchedule(s.circuit,filter)
 const counts=measurements(s.circuit.routes)
 return <div className="sheet diagramSheet scheduleSheet">
  <div className="sectionTitle"><h3>Connection schedule</h3>
   <small role="status">{visible.length} of {s.circuit.routes.length} connections</small>
  </div>
  <small>{counts.measured} of {counts.total} connected runs measured · {counts.metres.toFixed(2)} m one way, excluding slack and conductor count</small>
  <ScheduleSearch filter={filter} update={update}/>
  {visible.length?<RouteTable routes={visible} editor={props}/>:<div className="emptySchedule">
   <p>No connections match these filters.</p>
   <Button className="secondary" onClick={()=>update(noFilters)}>Show all connections</Button>
  </div>}
 </div>
}
