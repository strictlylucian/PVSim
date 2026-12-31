import {proposalSchema} from './proposalSchema'
import {automatic,circuitSchema} from './circuitState'
import {z} from 'zod'
import {catalog,appliance,annual} from './devices'
import sun from './solar2024.json'
export const profiles={
 UK:{name:'United Kingdom',currency:'£',standard:'Check current BS 7671, Section 712, battery rules and DNO G98/G99 route. Verify type tests, aggregate capacity and export limits.',link:'https://electrical.theiet.org/bs-7671-18th-edition-wiring-regulations'},
 EU:{name:'Europe · IEC reference',currency:'€',standard:'Confirm national adoption of HD 60364-7-712, local battery rules, grid code and network operator permission.',link:'https://webstore.iec.ch/en/publication/110893'}
}
const n=(min:number,max:number)=>z.number().min(min).max(max)
const point=z.tuple([n(-84,84),n(-180,180)])
export type Point=z.infer<typeof point>
const ring=z.array(point).min(3).max(100)
const panel=z.object({watts:n(100,800),width:n(.5,2),height:n(.5,3),voc:n(10,100),vmp:n(5,99),isc:n(1,30),imp:n(1,30),beta:n(-1,-.01)})
export const modules:Record<string,z.infer<typeof panel>>=Object.fromEntries([
 [420,42.5,9.89,50.5,10.53],[440,44,10.01,52.2,10.67],[450,44.6,10.09,52.9,10.74]
].map(([watts,vmp,imp,voc,isc])=>['Vertex S+ · '+watts+' W',{watts,vmp,imp,voc,isc,width:1.134,height:1.762,beta:-.24}]))
const hourly=z.array(n(0,2500)).length(8784)
const resource=z.object({key:z.string(),hours:hourly,dni:hourly.optional()}).nullable()
// Missing selects the dominant edge, zero uses the cross-slope axis, positive values are 1-based edge IDs.
const rowEdge=n(0,100).int().optional()
const plane=z.object({rowEdge,pitch:n(0,70),azimuth:n(0,360),setback:n(.05,5),weather:resource})
export type Plane=z.infer<typeof plane>
export const projectSchema=z.object({
 proposal:proposalSchema.optional(),annualKwh:n(1,1000000).optional(),standing:n(0,20).optional(),
 version:z.literal(1),circuit:circuitSchema,name:z.string().trim().min(1).max(60),region:z.enum(Object.keys(profiles) as (keyof typeof profiles)[]),site:z.string().max(500),center:point,
 roofs:z.array(ring).max(8),rowEdge,holes:z.array(ring).max(40),pitch:n(0,70),azimuth:n(0,360),setback:n(.05,5),
 devices:z.array(appliance).refine(items=>items.every(d=>catalog.some(c=>c.id===d.id)||d.id.startsWith('custom-'))&&new Set(items.map(d=>d.id)).size===items.length),target:n(1,200),price:n(0,5),feed:n(0,5),cost:n(0,500000),
 load:z.enum(['Evenings','Daytime','Balanced']),loss:n(0,80),
 module:z.string().refine(x=>Object.hasOwn(modules,x)||x==='Custom'),custom:panel,
 orientation:z.enum(['Auto','Portrait','Landscape']),gap:n(10,500),mode:z.enum(['Demand','Fill roof','Manual']),count:n(1,5000).int(),
 weather:resource,sections:z.array(plane).max(7),heights:z.array(n(0,30)).max(40),
 cold:n(-50,25),hot:n(25,90),float:n(43,58),split:n(0,5000).int().nullable(),batteries:z.union([z.literal(1),z.literal(2)]),
 mount:z.object({inverter:n(900,1270),cabinet:n(1000,1450),controller:z.enum(['Wall','DIN adapter'])}),slots:z.union([z.literal(12),z.literal(18),z.literal(24)]),swaps:z.array(z.tuple([n(0,5000).int(),n(0,5000).int()])).max(5000),positions:z.record(z.string(),z.number().int().min(0).max(47)),
 reviewed:z.array(z.string()),notes:z.string().max(5000)
}).refine(p=>p.sections.length===Math.max(0,p.roofs.length-1)&&p.heights.length===p.holes.length,
 'Check roof and obstruction settings.').refine(p=>[p,...p.sections].every((f,i)=>!f.rowEdge||f.rowEdge<=(p.roofs[i]?.length??0)),
 'Row alignment references a missing roof edge.')
export type Project=z.infer<typeof projectSchema>
export type Change=(patch:Partial<Project>)=>void
export const location:Point=[46.30434,6.17318]
export const weatherKey=(p:Pick<Project,'center'|'pitch'|'azimuth'>)=>[...p.center.map(x=>x.toFixed(4)),p.pitch,p.azimuth].join('/')
function geo(...points:number[][]):Point[]{
 return points.map(([x,y])=>[location[0]+(425-y)*40/850/111320,location[1]+(x-425)*40/850/111320/Math.cos(location[0]*Math.PI/180)])
}
const site={center:location,pitch:25,azimuth:157}
export const demo:Project={
 ...site,sections:[],heights:[0,0],circuit:automatic,version:1,name:'Lakeside House',region:'EU',site:'Mies, Vaud, Switzerland',
 roofs:[geo([254,476],[572,335],[620,442],[545,475],[590,566],[447,631],[409,539],[301,583])],
 holes:[geo([345,480],[372,467],[385,494],[357,507]),geo([515,400],[542,388],[554,415],[526,427])],
 setback:.5,devices:catalog,target:100,price:.28,feed:.08,cost:12500,load:'Evenings',loss:14,
 module:'Vertex S+ · 440 W',custom:modules['Vertex S+ · 440 W'],orientation:'Auto',gap:20,mode:'Demand',count:10,
 weather:{key:weatherKey(site),hours:sun},cold:-10,hot:70,float:54,split:null,batteries:2,mount:{inverter:1180,cabinet:1200,controller:'Wall'},slots:12,swaps:[],positions:{},reviewed:[],notes:''
}
export const blank:Project={...demo,cost:0,devices:catalog.map(d=>({...d,qty:0})),name:'New project',region:'UK',site:'London, United Kingdom',center:[51.5074,-.1278],roofs:[],holes:[],heights:[],weather:null}
export const pv=(p:Project)=>p.module==='Custom'?p.custom:modules[p.module]
export const format=(value:number)=>Math.round(value).toLocaleString('en-GB')
export const loadTotal=(p:Project)=>p.annualKwh??annual(p.devices)
export const archiveURL=(p:Project)=>'https://archive-api.open-meteo.com/v1/archive?'+new URLSearchParams({
 latitude:String(p.center[0]),longitude:String(p.center[1]),start_date:'2024-01-01',end_date:'2024-12-31',
 hourly:'global_tilted_irradiance,direct_normal_irradiance',tilt:String(p.pitch),azimuth:String(p.azimuth-180)
})
export async function getWeather(p:Project,cancel?:AbortSignal){
 const timeout=AbortSignal.timeout(25000)
 const r=await fetch(archiveURL(p),{signal:cancel?AbortSignal.any([cancel,timeout]):timeout})
 if(!r.ok)throw Error('Open-Meteo returned '+r.status+'. Check coverage and try again.')
 const data=(await r.json()).hourly
 const hours=hourly.parse(data.global_tilted_irradiance)
 const dni=hourly.parse(data.direct_normal_irradiance)
 return {key:weatherKey(p),hours:hours.map(Math.round),dni:dni.map(Math.round)}
}
