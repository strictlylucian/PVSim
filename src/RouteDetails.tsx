import models from './vendorPorts.json'
import {Section,Link} from './ui'
import {Row,type Plan} from './shared'
import type {Route} from './circuit'
import {useRouting} from './useRouting'
import {surgePath} from './routePlan'
import type {Cable} from './cableGeometry'

const bmsManual='https://www.victronenergy.com/media/pg/Lynx_Smart_BMS_NG/en/installation.html'
function JointCheck(){
 const names=[models.bms.ports.rightP.stepName,models.bms.ports.rightN.stepName]
 if(!names.some(name=>name.includes('M8')))return null
 return <small className="warn">BAT-3 · The STEP file labels the studs M8. The <Link href={bmsManual} target="_blank">NG manual</Link> specifies M10. Verify the actual joint.</small>
}
const guidance='https://www.electrical-installation.org/enwiki/Cabling_rules_of_Surge_Protection_Device'
const notes:Partial<Record<Route['id'],string>>={
 'BAT-1':'Check lug fit and parallel path resistance.',
 'BAT-4':'Amber marks the cover. Internal DC studs are hidden.',
 'PV1-B':'D (−) and E (+) · Confirm MPPT 1 markings.',
 'PV2-B':'J (−) and I (+) · Confirm MPPT 2 markings.',
 'METER':'Check the jack type and network configuration.',
 'BMS':'Confirm VE.Can ports and end termination.',
 'GX':'Amber marks the cover. Verify the internal VE.Can port.',
 'SENSE':'Verify sensor plugs and daisy chain.'
}
function endLabel(run:Cable){
 return run.ends.join(' → ')
}
type Inputs=Pick<Plan,'p'|'s'>
export function RouteDetails({p,s,route}:Inputs&{route:Route}){
 const {plan}=useRouting(p,s)
 if(!route.linked)return null
 const id=route.id
 if(plan.joints.some(j=>j.id===id))return <><small>Lynx busbar joint · No cable run</small>{id==='BAT-3'&&<JointCheck/>}</>
 const runs=plan.wires.filter(w=>w.id===id)
 if(!runs.length)return <small className="warn">{plan.issues.find(v=>v.id===id||v.id==='DIN')?.reason}</small>
 const surge=surgePath(runs)
 const length=surge?Math.ceil(surge):Math.round(Math.max(...runs.map(w=>w.length)))
 return <>
  <small>{Array.from(new Set(runs.map(endLabel))).join(' · ')} · {length} mm {surge?'to PE':runs.length>1?'longest path':'in model'}</small>
  {notes[id]&&<small>{notes[id]}</small>}
  {!!surge&&<small>Include any external protection in the <Link href={guidance} target="_blank">500 mm check</Link>.</small>}
 </>
}
export function RoutingChecks({p,s}:Inputs){
 const {plan}=useRouting(p,s)
 const {wires,issues,joints}=plan
 const covered=wires.some(w=>w.ends.includes('Covered'))
 const spds=s.circuit.routes.map(r=>surgePath(wires.filter(w=>w.id===r.id))).filter(Boolean)
 return <Section><h3>Routing checks</h3>
  {issues.map(i=><p className="warn" key={i.id}>{i.id} · {i.reason}</p>)}
  <Row label="Cable paths">{wires.length}</Row>
  <Row label="Busbar joints">{joints.length}</Row>
  {joints.some(j=>j.id==='BAT-3')&&<JointCheck/>}
  {!!spds.length&&<Row label="Longest surge path to PE">{Math.ceil(Math.max(...spds))} mm</Row>}
  {!!spds.length&&<small>Check the <Link href={guidance} target="_blank">500 mm path</Link> again with the selected protection and earth block.</small>}
  {covered&&<p>Amber ends mark the inverter cover. Check the DC studs and VE.Can socket underneath.</p>}
  <p>Check GX auxiliary power, the distributor RJ10 link and the PE bonds. These runs are absent from the model.</p>
  <small>Confirm socket functions, polarity, DIN terminals, cable diameters and bend limits with the selected parts.</small>
 </Section>
}
