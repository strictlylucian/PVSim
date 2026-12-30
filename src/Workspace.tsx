import {CircuitEditor} from './CircuitEditor'
import {cabinet,fitsRail} from './electrical'
import type {ElectricalProps} from './ElectricalPanel'
export default function Workspace(props:ElectricalProps&{undo?:()=>void,redo?:()=>void}){
 const {p,s,tab}=props,rail=cabinet(p,s)
 if(tab==='Cabinet')return <div className="sheet">
  <h2>Distribution cabinet</h2><p>2 × {p.slots} ways · nominal 18 mm positions · front view</p>
  {!fitsRail(p,rail)&&<p className="warn">Slot conflict. Auto-arrange before continuing.</p>}
  {[0,1].map(zone=><div key={zone}>
   <h3>{zone?'PV DC':'Grid and load AC'}</h3>
   <svg className="rail" viewBox={'0 0 '+(p.slots*36)+' 160'} role="img" aria-label={zone?'DC row':'AC row'}>
   <rect y="48" height="64" width="100%" fill="#565d68" rx="3"/>
   {Array.from({length:p.slots},(_,i)=><text key={i} x={i*36+18} y={154}>{i+1}</text>)}
   {rail.filter(d=>d.zone===zone).map(d=><g key={d.id} transform={'translate('+(d.pos%p.slots*36)+' 10)'}><title>{d.name}</title>
    <rect x="2" width={d.width*36-4} height="122" rx="5" fill="#e6e8eb"/>
    <rect x="10" y="40" width={d.width*36-20} height="44" rx="2" fill="#23272f"/>
    <text x={d.width*18} y="68">{d.id}</text>
    <rect x="10" y="98" width={d.width*36-20} height="7" fill={zone?'#de822c':'#536ec7'}/></g>)}
   </svg>
  </div>)}
 </div>
 return <CircuitEditor {...props}/>
}
