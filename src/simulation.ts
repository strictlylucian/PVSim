import {buildCircuit} from './circuit'
import {pv,loadTotal,type Project} from './project'
import {planArray} from './arrayPlan'
import {production} from './production'
import type {Layout} from './geometry'
export function simulate(p:Project,layout:Layout|number){
 const demand=loadTotal(p),module=pv(p)
 const limit=Math.min(450*.9,p.float*8)
 const coldVoc=module.voc*(1+module.beta/100*(p.cold-25))
 const hotVoc=module.voc*(1+module.beta/100*(p.hot-25))
 const hotVmp=module.vmp*(1-.004*(p.hot-25))
 const minimum=Math.ceil(Math.max(120/hotVoc,65/hotVmp))
 const maximum=Math.min(Math.ceil(limit/coldVoc)-1,Math.floor(3000/module.watts))
 const goal=demand*p.target/100
 const plan=planArray(p,layout,minimum,maximum,goal)
 const {indices,first:a,capacity,required,requested,faces,yieldKwh,coherent}=plan
 const count=indices.length,b=count-a,power=count*module.watts/1000
 const strings=[a,b].filter(n=>n>0).map((size,i)=>({
  label:'PV'+(i+1),size,cold:size*coldVoc,
  hot:size*hotVoc,
  hotVmp:size*hotVmp,power:size*module.watts/1000
 }))
 const checks:[label:string,pass:boolean,step:1|2|3][]=[
  ['One series string per active MPPT, all panels assigned',count>0&&a>0&&b>=0,count?3:2],
  ['Cold Voc below '+limit.toFixed(0)+' V (10% headroom and float limit)',count>0&&strings.every(s=>s.cold<limit),3],
  ['Hot Voc ≥ 120 V start, estimated hot Vmp ≥ 65 V',count>0&&strings.every(s=>s.hot>=120&&s.hotVmp>=65),3],
  ['STC Imp ≤ 12 A and Isc ≤ 16 A per tracker',module.imp<=12&&module.isc<=16&&module.imp<module.isc&&module.vmp<module.voc,2],
  ['Within 3 kW per tracker without STC clipping',count>0&&strings.every(s=>s.power<=3),3],
  [requested>capacity?'Only '+capacity+' of '+requested+' requested panels fit within setbacks':requested?'Requested layout fits within setbacks':'Select panels to check fit',requested>0&&requested<=capacity,2],
  ['Hourly irradiance matches the site and tilt',!!yieldKwh,2],
  ['Each tracker serves a single pitch and direction',count>0&&coherent,3]
 ]
 const circuit=buildCircuit(strings,p.batteries,p.circuit)
 const openRoutes=circuit.routes.filter(r=>!r.linked)
 const arrayValid=coherent&&checks.slice(0,4).every(c=>c[1])
 const valid=arrayValid&&!openRoutes.length
 checks.push([openRoutes.length?openRoutes.length+' open circuit links · forecast paused':'All planned circuit links present',!openRoutes.length,3])
 const monthly:number[]=Array(12).fill(0)
 const months=Array.from({length:12},()=>({load:0,used:0,sold:0}))
 let energy=0,used=0,sold=0,soc=0,clipped=0,shaded=0
 if(yieldKwh&&valid){
  const result=production(p,layout,plan)
  clipped=result.clipped
  shaded=result.shaded
  const weights=Array.from({length:24},(_,h)=>{
   if(p.load==='Balanced')return 1
   if(p.load==='Daytime')return h>=9&&h<17?3:1
   return h>=17&&h<23?4:h>=6&&h<9?2:1
  })
  const total=weights.reduce((v,h)=>v+h,0)
  result.hourly.forEach((produced,i)=>{
   const hour=(i+Math.round(p.center[1]/15)+24)%24
   const load=weights[hour]/total*demand/366
   energy+=produced
   const month=new Date(Date.UTC(2024,0,1,i)).getUTCMonth()
   monthly[month]+=produced
   const direct=Math.min(load,produced)
   const charge=Math.min(produced-direct,(p.batteries*5.12*.8-soc)/.95,4)
   soc+=charge*.95
   const discharge=Math.min(load-direct,soc*.95,4)
   soc-=discharge/.95
   used+=direct+discharge
   sold+=produced-direct-charge
   months[month].load+=load
   months[month].used+=direct+discharge
   months[month].sold+=produced-direct-charge
  })
 }
 const meets=goal>0&&energy>=goal
 const targetCheck=meets?'Forecast meets the annual energy target':
  goal&&valid&&yieldKwh?'Forecast is '+Math.ceil(goal-energy).toLocaleString('en-GB')+' kWh below the annual target':'Complete the forecast to compare annual demand'
 checks.push([targetCheck,meets,demand?2:1])
 const savings=used*p.price+sold*p.feed
 return {capacity,arrayValid,circuit,openRoutes,coherent,indices,faces,shaded,minimum,maximum,demand,required,requested,count,power,strings,checks,valid,monthly,months,energy,used,sold,savings,clipped,yieldKwh}
}
export type Simulation=ReturnType<typeof simulate>
