import {useState} from 'react'
import {Sparkles,Unplug} from 'lucide-react'
import {Modal} from './Modal'
import {Button,Link} from './ui'
import {Row,Switch,type Plan} from './shared'
import {manual,cabinet,fitsRail} from './electrical'
import {simulate} from './simulation'

export function BuildCircuit({p,s,layout,change,close}:Plan&{close:()=>void}){
 const [mode,choose]=useState<'Automatic'|'By hand'>('Automatic')
 const [auxiliary,set]=useState(p.circuit.auxiliary)
 const [reset,resetStrings]=useState(false)
 const auto=mode==='Automatic'
 const circuit={...p.circuit,auxiliary,links:auto?null:[]}
 const next={...p,circuit,...(reset?{split:null,swaps:[]}:{}),positions:auxiliary===p.circuit.auxiliary?p.positions:{}}
 const preview=reset?simulate(next,layout):s
 const rail=cabinet(next,preview)
 const ac=rail.filter(d=>!d.zone).reduce((n,d)=>n+d.width,0)
 const slots=ac>p.slots?18:p.slots
 const reorganise=slots!==p.slots||auxiliary!==p.circuit.auxiliary||!fitsRail(next,rail)
 return <Modal title="Build circuit" close={close}>
  <div className="settings buildSettings">
   <p>Multi RS Solar · {s.count} panels · {p.batteries*5.12} kWh storage</p>
   <h4>Connections</h4>
   <Switch value={mode} choose={choose} items={['Automatic','By hand']}/>
   <small>{auto?'Connect all planned routes using the current equipment.':'Start with open links. Pair matching ports or add routes from the schedule.'} This replaces the current links and keeps recorded lengths.</small>
   <h4>AC outputs</h4>
   <Switch value={auxiliary?'Backup + grid-only':'Backup only'} items={['Backup only','Backup + grid-only']} choose={v=>set(v==='Backup + grid-only')}/>
   <small>{auxiliary?'OUT 2 disconnects on battery-only operation. Q3 reserves two AC ways.':'OUT 1 serves the backup loads.'}</small>
   <h4>Solar strings</h4>
   <Switch value={reset?'Recalculate':'Keep assignment'} items={['Keep assignment','Recalculate']} choose={v=>resetStrings(v==='Recalculate')}/>
   <Row label="Series layout">{preview.strings.map(t=>t.size).join(' + ')||'No panels'}</Row>
   <Row label="AC rail">{ac} of {slots} ways</Row>
   {reorganise&&<small className="warn">The cabinet will be auto-arranged with {slots} ways per row.</small>}
   {!preview.arrayValid&&<small className="warn">The array needs review. Check panel count, string assignment and inverter limits.</small>}
   <small><Link href={manual} target="_blank">Victron manual</Link></small>
  </div>
  <div className="dialogFoot">
   <Button onClick={close}>Cancel</Button>
   <Button className="primary" onClick={()=>{
    change({circuit,slots,positions:reorganise?{}:p.positions,...(reset?{split:null,swaps:[]}:{} )})
    close()
   }}>{auto?<Sparkles/>:<Unplug/>}{auto?'Generate circuit':'Start wiring'}</Button>
  </div>
 </Modal>
}
