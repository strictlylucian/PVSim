import {useEffect,useRef,useState} from 'react'
import {LocateFixed,MapPin,Search,X} from 'lucide-react'
import {Button,Input,Form} from './ui'
import {Modal} from './Modal'
import {IconButton,type Plan,type Editor} from './shared'
import {detect,search,type Place} from './mapData'
import {validate} from './geometry'
import type {Point} from './project'

type Props=Pick<Plan,'p'|'change'|'report'>&Pick<Editor,'go'|'select'|'start'|'tool'>
type Site={point:Point,name:string,ring?:Point[],message?:string}
const describe=(e:unknown)=>e instanceof Error?e.message:String(e)
function currentLocation(){
 return new Promise<Point>((resolve,reject)=>{
  if(!navigator.geolocation)return reject(Error('Location access requires a secure connection and browser support.'))
  navigator.geolocation.getCurrentPosition(
   ({coords:c})=>resolve([c.latitude,c.longitude]),e=>reject(Error(e.message)),{timeout:12000}
  )
 })
}
export function RoofSearch({p,change,report,go,select,start,tool}:Props){
 const [query,set]=useState(p.site),[places,list]=useState<Place[]>([])
 const [busy,wait]=useState(''),[error,warn]=useState('')
 const [proposal,preview]=useState<Site>()
 const request=useRef<AbortController|null>(null)
 function reset(){
  request.current?.abort()
  wait('');list([]);warn('');preview(undefined)
 }
 useEffect(()=>{
  reset()
  return ()=>request.current?.abort()
 },[p,tool])
 function cancel(){reset();set(p.site)}
 async function run(message:string,work:(signal:AbortSignal)=>Promise<void>){
  reset()
  const job=new AbortController()
  request.current=job
  wait(message)
  try{await work(job.signal)}
  catch(e){if(!job.signal.aborted)warn(describe(e))}
  finally{if(!job.signal.aborted)wait('')}
 }
 function applySite(site:Site){
  reset();set(site.name)
  go(site.point,site.name,site.ring)
  report(site.message??'OSM footprint found. Check the outline against the roof.')
 }
 async function find(signal:AbortSignal,point:Point,name:string,street=false){
  if(signal.aborted)return
  wait('Finding a building…')
  const site:Site={point,name}
  if(street)site.message='Street match only. Use Auto-detect to select your building.'
  else{
   try{
    const ring=await detect(point,signal)
    validate([ring],[])
    site.ring=ring
   }catch(e){if(signal.aborted)return;site.message=describe(e)}
  }
  if(signal.aborted)return
  if(p.roofs.length||site.message||tool!=='select')preview(site)
  else applySite(site)
 }
 function lookup(){
  run('Searching OpenStreetMap…',async signal=>{
   const results=await search(query,signal)
   if(!signal.aborted)list(results)
  })
 }
 function locate(){
  run('Locating your device…',async signal=>{
   const point=await currentLocation()
   if(Math.abs(point[0])>84)throw Error('Location outside map coverage.')
   await find(signal,point,point.map(n=>n.toFixed(5)).join(', '))
  })
 }
 function atAddress(){
  run('Finding a building…',async signal=>{
   const ring=await detect(p.center,signal)
   if(signal.aborted)return
   validate([ring],[])
   change({roofs:[ring],holes:[],rowEdge:undefined});select(0);start('select')
  })
 }
 return <div className="siteSearch" onKeyDown={e=>{
  if(e.key==='Escape'&&(busy||places.length||query!==p.site||error)){e.stopPropagation();cancel()}
 }}>
  <Form className="location" role="search" onSubmit={e=>{e.preventDefault();lookup()}}>
   <span className="input"><MapPin/><Input aria-label="Property address" placeholder="Address or coordinates" required value={query} maxLength={500}
    onFocus={e=>e.target.select()} onChange={e=>{reset();set(e.target.value)}}/>
    <Button title="Search address" aria-label="Search address" className="icon" disabled={!!busy}><Search/></Button></span>
   <Button className="secondary icon" type="button" title="Use my location" aria-label="Use my location" disabled={!!busy} onClick={locate}><LocateFixed/></Button>
  </Form>
  {(busy||!!places.length||error)&&<div className="siteResults">
   <div className="sectionTitle">
    {error?<small className="warn" role="alert">{error}</small>:<small role="status">{busy||'Search results'}</small>}
    <IconButton name="Dismiss search" click={cancel}><X/></IconButton>
   </div>
   {places.map(v=><Button key={v.lat+','+v.lon+v.display_name} className="siteMatch" onClick={()=>{
    run('Finding a building…',signal=>find(signal,[+v.lat,+v.lon],v.display_name,v.addresstype==='road'))
   }}>{v.addresstype==='road'?'Street only · ':''}{v.display_name}</Button>)}
   {!!places.length&&<small>© OpenStreetMap contributors</small>}
  </div>}
  {!p.roofs.length&&!busy&&p.site===query&&!places.length&&<Button className="text" onClick={atAddress}>Detect at address</Button>}
  {proposal&&<Modal title={p.roofs.length?'Replace current site?':'Use this location?'} close={cancel}>
   <div className="settings">
    <h3>{proposal.name}</h3>
    <p>{proposal.message||'A mapped building was found. Check its outline against the roof.'}</p>
    {!!p.roofs.length&&<p>This will replace the roof sections, obstructions and sunlight data. Your appliances and equipment settings will stay.</p>}
    <div className="pair">
     <Button className="secondary" onClick={cancel}>Cancel</Button>
     <Button className="primary" onClick={()=>applySite(proposal)}>{proposal.ring?'Use building':'Use location'}</Button>
    </div>
   </div>
  </Modal>}
 </div>
}
