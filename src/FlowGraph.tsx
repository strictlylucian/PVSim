import {createPortal} from 'react-dom'
import {useMemo,useState,useRef,useEffect} from 'react'
import {ReactFlow,Background,Position,Handle,useReactFlow,ReactFlowProvider,
 type Node,type Edge,type NodeProps,type NodeChangeset} from '@xyflow/react'
import {Maximize,Plus,Minus,LayoutGrid,LocateFixed} from 'lucide-react'
import '@xyflow/react/dist/style.css'
import {IconButton} from './shared'
import {PartSymbol} from './CircuitSymbols'
import type {Part,Circuit,Route} from './circuit'
import type {CircuitState} from './circuitState'
import {toggleRoute} from './circuit'

type Data={v:Part,c:Circuit,highlight:boolean,pair:string|null}
type DeviceNode=Node<Data,'equipment'>
type Props={locate:number,tools:HTMLDivElement|null,c:Circuit,selected:string,select:(id:string)=>void,save:(state:CircuitState)=>void,report:(msg:string)=>void}
function direction(v:Part,r:Route){
 if(r.role==='Surge review')return r.from===v.id?Position.Bottom:r.id==='AC-S'?Position.Right:Position.Left
 const point=r.from===v.id?r.points[0]:r.points[r.points.length-1]
 if(point[1]===v.y-v.h/2)return Position.Top
 if(point[1]===v.y+v.h/2)return Position.Bottom
 return point[0]<v.x?Position.Left:Position.Right
}
function Equipment({data:{v,c,highlight,pair}}:NodeProps<DeviceNode>){
 const strings=c.parts.filter(n=>n.kind==='array').length
 return <div className={'graphPart part '+v.family+' '+v.kind+(highlight?' highlight':'')}>
  <svg width={v.w} height={v.h} viewBox={[-v.w/2,-v.h/2,v.w,v.h].join(' ')} aria-hidden="true">
   <rect className="case" x={-v.w/2+1} y={-v.h/2+1} width={v.w-2} height={v.h-2} rx="7"/>
   <PartSymbol part={v} trackers={strings} auxiliary={c.state.auxiliary}/>
  </svg>
  {c.routes.filter(r=>r.from===v.id||r.to===v.id).map(r=>
   <Handle key={r.id} id={r.id} type={r.from===v.id?'source':'target'} position={direction(v,r)}
    title={r.id+' · '+r.start+' to '+r.end} className={'socket '+r.family+' socket-'+r.id+(r.linked?'':' open')+(pair===r.id?' paired':'')}/>)}
 </div>
}
const nodeTypes={equipment:Equipment}

function Canvas({locate,tools,c,selected,select,save,report}:Props){
 const {fitView,zoomIn,zoomOut}=useReactFlow()
 const wrap=useRef<HTMLDivElement>(null)
 const [drag,setDrag]=useState<Record<string,{x:number,y:number}>>({})
 const [pair,pairWith]=useState<string|null>(null)
 const related=c.routes.filter(r=>[r.from,r.to,r.id].includes(pair||selected))
 const active=new Set(related.flatMap(r=>[r.id,r.from,r.to]))
 const focused=active.size>0
 const nodes:DeviceNode[]=c.parts.map(v=>({
  id:v.id,type:'equipment',ariaLabel:v.id+' · '+v.name,
  position:drag[v.id]??c.state.positions?.[v.id]??{x:v.x-v.w/2,y:v.y-v.h/2},
  width:v.w,height:v.h,data:{v,c,pair,highlight:active.has(v.id)},
  className:focused&&!active.has(v.id)?'quiet':''
 }))
 const edges:Edge[]=c.routes.map(r=>({
  id:r.id,type:'smoothstep',pathOptions:{offset:r.role==='Surge review'?8:r.id==='GX'||r.id==='BAT-4'?10:24,stepPosition:r.id==='GX'?.75:r.id==='BAT-4'?.28:.5},source:r.from,target:r.to,sourceHandle:r.id,targetHandle:r.id,
  ariaLabel:r.id+' · '+r.start+' to '+r.end+(r.linked?'':' · Open'),
  className:['graphEdge',r.family,r.linked?'':'open',active.has(r.id)?'highlight':focused?'quiet':''].join(' ')
 }))
 const fit=()=>fitView(controls)
 useEffect(()=>{
  let frame=0
  const observer=new ResizeObserver(()=>{
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{void (latest.current.selected?latest.current.locatePart():fit())})
  })
  observer.observe(wrap.current!)
  return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
 },[c.parts.length,fitView])
 function locatePart(){
  if(!selected)return fit()
  const single=nodes.some(n=>n.id===selected)
  return fitView({nodes:nodes.filter(n=>single?n.id===selected:active.has(n.id)),padding:'52px',maxZoom:1.65})
 }
 const latest=useRef({selected,locatePart})
 latest.current={selected,locatePart}
 useEffect(()=>{
  if(!locate)return
  const frame=requestAnimationFrame(()=>void locatePart())
  return ()=>cancelAnimationFrame(frame)
 },[locate])
 function move(changes:NodeChangeset<DeviceNode>){
  const moved=nodes.flatMap(n=>changes.getForNode(n.id)).filter(ch=>ch.type==='position')
  if(!moved.length)return
  const positions=Object.fromEntries(moved.map(ch=>[ch.id,ch.position??nodes.find(n=>n.id===ch.id)!.position]))
  if(moved.some(ch=>ch.type==='position'&&ch.dragging))setDrag(positions)
  else{setDrag({});save({...c.state,positions:{...c.state.positions,...positions}})}
 }
 function start(id:string|null){pairWith(id);report('')}
 function finish(){pairWith(null)}
 const controls=useMemo(()=>({padding:{top:'32px',bottom:'48px',left:'24px',right:'40px'},maxZoom:1.45} as const),[])
 return <div className={'flowWrap'+(pair?' pairing':'')} ref={wrap}>
  <ReactFlow<DeviceNode,Edge> nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={move}
   fitView fitViewOptions={controls} minZoom={.12} maxZoom={3} forceColorMode="dark"
   deleteKeyCode={null} multiSelectionKeyCode={null} edgesReconnectable={false}
   onNodeClick={(_,n)=>select(n.id)} onEdgeClick={(_,e)=>select(e.id)} onPaneClick={()=>select('')}
   onConnectStart={(_,v)=>start(v.handleId)} onConnectEnd={finish}
   onClickConnectStart={(_,v)=>start(v.handleId)} onClickConnectEnd={finish}
   isValidConnection={link=>link.sourceHandle===link.targetHandle&&link.source!==link.target}
   onConnect={link=>{
    const r=c.routes.find(r=>r.id===link.sourceHandle)
    if(!r)return
    if(!r.linked)save(toggleRoute(c,r.id))
    select(r.id);finish()
   }}>
   <Background gap={19} size={1.1}/>
  </ReactFlow>
  {tools&&createPortal(<div className="graphTools">
   <IconButton name="Zoom out" click={()=>void zoomOut()}><Minus/></IconButton>
   <IconButton name="Zoom in" click={()=>void zoomIn()}><Plus/></IconButton>
   <IconButton name="Fit graph" click={()=>void fit()}><Maximize/></IconButton>
   <IconButton name="Locate selection" disabled={!focused} click={()=>void locatePart()}><LocateFixed/></IconButton>
   <IconButton name="Reset node positions" disabled={!Object.keys(c.state.positions??{}).length} click={()=>{save({...c.state,positions:{}});requestAnimationFrame(fit)}}><LayoutGrid/></IconButton>
  </div>,tools)}
  {pair&&<small className="connectHint" role="status">Match the highlighted ports · {pair}</small>}
 </div>
}
export function FlowGraph(props:Props){
 return <ReactFlowProvider><Canvas {...props}/></ReactFlowProvider>
}
