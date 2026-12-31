import type {EditorState} from './useWorkspace'
import {Box,ArrowLeftRight,MoveHorizontal,AlertTriangle} from 'lucide-react'
import {cabinet,fitsRail,type Device} from './railLayout'
import type {ElectricalProps} from './ElectricalPanel'
import {placementOptions} from './railMoves'
import {Button} from './ui'
import {Metrics} from './shared'
import {useRouting} from './useRouting'
import './cabinet.css'

type BankProps={rail:Device[],slots:number,zone:number,selected:string,select:(id:string)=>void}
function Bank({rail,slots,zone,selected,select}:BankProps){
 const bank=rail.filter(d=>d.zone===zone)
 const free=slots-bank.reduce((n,d)=>n+d.width,0)
 const indices=Array.from({length:slots},(_,i)=>i+1)
 return <div className={'bank '+(zone?'solar':'ac')}>
  <div className="sectionTitle"><h3>{zone?'Solar DC':'Grid and load AC'}</h3><small>{free} of {slots} ways free</small></div>
  <div className="trackScroll">
   <div className={'track ways'+slots}>
    <div className="trackSlots">
     {indices.map(number=>{
      const pos=number-1+zone*slots
      const d=bank.find(v=>pos>=v.pos&&pos<v.pos+v.width)
      if(!d)return <span className="freeWay" key={number}/>
      if(d.pos!==pos)return null
      return <Button key={d.id} className={'breaker span'+d.width} aria-pressed={selected===d.id}
       aria-label={d.id+' · '+d.name+' · ways '+number+' to '+(number+d.width-1)}
       onClick={()=>select(d.id)} title={d.name}>
       <span className="breakerHead">{d.id}</span><span className="breakerFace">{d.width===4?'kWh':d.width===3?'SPD':''}</span>
       <span className="breakerBar"/>
      </Button>
     })}
    </div>
    <div className="trackNumbers" aria-hidden="true">{indices.map(i=><span key={i}>{i}</span>)}</div>
   </div>
  </div>
 </div>
}

function Placement({d,rail,p,change}:Pick<ElectricalProps,'p'|'change'>&{d:Device,rail:Device[]}){
 const slot=d.pos%p.slots+1
 const choices=placementOptions(p,rail,d).filter(v=>v.allowed&&v.slot!==slot)
 return <div className="placement">
  <div role="status"><strong>{d.id} · {d.name}</strong>
   <small>Ways {slot}–{slot+d.width-1} · {18*d.width} mm{d.id==='M1'?' nominal':' reserved'}</small></div>
  <div className="moveActions">
   {choices.map(v=><Button className="secondary" key={v.slot} onClick={()=>change({positions:v.positions})}>
    {v.swap?<><ArrowLeftRight/>Swap {v.swap}</>:<><MoveHorizontal/>Move to {v.slot}–{v.slot+d.width-1}</>}
   </Button>)}
   {!choices.length&&<small>No compatible positions on this row. Choose a wider cabinet to make space.</small>}
  </div>
 </div>
}
export function Cabinet(props:ElectricalProps&EditorState){
 const {p,s,view}=props,rail=cabinet(p,s),ok=fitsRail(p,rail)
 const {selected,pick:select}=props
 const d=rail.find(v=>v.id===selected)
 const {plan}=useRouting(p,s)
 const used=rail.reduce((n,d)=>n+d.width,0)
 return <div className="sheet cabinetSheet">
  <div className="sectionTitle"><div><h2>Distribution cabinet</h2><small>Two DIN rails · {p.slots} ways each · 18 mm pitch</small></div>
   <Button className="secondary" onClick={()=>view('3D view')}><Box/>View in 3D</Button>
  </div>
  <Metrics items={[{label:'Devices',value:String(rail.length)},{label:'Occupied ways',value:used+' / '+2*p.slots},{label:'Free ways',value:String(2*p.slots-used)}]}/>
  {plan.issues.map(i=><p className="warn issue" key={i.id}><AlertTriangle/>{i.id} · {i.reason}</p>)}
  {!ok&&<p className="warn" role="alert">Devices overlap or extend beyond a rail. Adjust the positions or choose a wider cabinet.</p>}
  {ok&&<>
   <p>Select a device to move it or swap positions with another of the same width.</p>
   {[0,1].map(zone=><Bank key={zone} slots={p.slots} {...{zone,rail,select,selected}}/>)}
   {d&&<Placement d={d} rail={rail} p={p} change={props.change}/>}
  </>}
 </div>
}
