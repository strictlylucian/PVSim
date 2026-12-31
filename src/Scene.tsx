import {assemblyLinks,cadParts,picking,release} from './sceneCircuit'
import {modelFrame} from './modelFrame'
import {terminalView} from './terminalView'
import {hardware,world} from './sceneHardware'
import {useRouting} from './useRouting'
import {LocateFixed,Cable,Maximize,PanelsTopLeft,ScanSearch} from 'lucide-react'
import {IconButton} from './shared'
import {Button,Select} from './ui'
import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import models from './models.json'
import type {Plan} from './shared'
export default function Scene({p,s,selected,locate,select}:Plan&{locate:number,selected:string,select:(id:string)=>void}){
 const [wires,show]=useState(true)
 const {frame,plan}=useRouting(p,s)
 const draw=useRef<((mode?:'home'|'focus'|'cabinet'|'terminal')=>void)|null>(null)
 const [detail,describe]=useState('')
 const [attempt,retry]=useState(0)
 const [failed,fail]=useState(false)
 const live=useRef({s,selected,wires,select,locate,plan})
 live.current={s,selected,wires,select,locate,plan}
 useEffect(()=>{if(locate)draw.current?.(selected?'focus':'home')},[locate])
 useEffect(()=>{draw.current?.()},[selected,s.circuit,wires])
 const root=useRef<HTMLDivElement>(null)
 const [status,set]=useState('Loading manufacturer CAD…'),[target,aim]=useState('Assembly')
 useEffect(()=>{
  if(target!=='Assembly'&&selected!==cadParts[target])aim('Assembly')
 },[selected,target])
 useEffect(()=>{
  const node=root.current!
  if(typeof WebGL2RenderingContext==='undefined'){set('WebGL 2 required');return}
  const canvas=document.createElement('canvas')
  if(!canvas.getContext('webgl2')){set('WebGL 2 is unavailable on this device.');return}
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  renderer.setPixelRatio(Math.min(Math.max(1.5,devicePixelRatio),2))
  node.append(canvas)
  canvas.tabIndex=0
  canvas.setAttribute('aria-label','3D model. Arrow keys orbit, plus and minus zoom.');
  const camera=new T.PerspectiveCamera(36,1,.005,40)
  const scene=new T.Scene()
  scene.background=new T.Color(0x17191c)
  const ctrl=new OrbitControls(camera,canvas)
  const render=()=>renderer.render(scene,camera)
  ctrl.addEventListener('change',render)
  canvas.onkeydown=e=>{
   const delta=camera.position.clone().sub(ctrl.target)
   const orbit=new T.Spherical().setFromVector3(delta)
   switch(e.key){
    case 'ArrowLeft':orbit.theta-=.13;break
    case 'ArrowRight':orbit.theta+=.13;break
    case 'ArrowUp':orbit.phi-=.13;break
    case 'ArrowDown':orbit.phi+=.13;break
    case '+':case '=':orbit.radius*=.9;break
    case '-':orbit.radius*=1.1;break
    default:return
   }
   e.preventDefault()
   camera.position.setFromSpherical(orbit.makeSafe()).add(ctrl.target)
   ctrl.update()
  }
  const resize=new ResizeObserver(()=>{
   const {clientWidth:w,clientHeight:h}=node
   if(!w||!h)return
   camera.aspect=w/h;camera.updateProjectionMatrix()
   renderer.setSize(w,h,false);render()
  })
  resize.observe(node)
  scene.add(new T.HemisphereLight(0xffffff,0x8995ad,1.68))
  const key=new T.DirectionalLight(0xffffff,1.88);key.position.set(4,3,6);scene.add(key)
  const objects=new Map<string,T.Object3D[]>()
  function register(id:string,obj:T.Object3D){
   objects.set(id,[...(objects.get(id)??[]),obj])
   obj.userData.circuitId=id
  }
  function focus(x:number,y:number,z:number,distance:number){
   ctrl.target.set(x,y,z);camera.position.set(x+distance*.17,y+distance*.11,z+distance);ctrl.update()
  }
  camera.aspect=node.clientWidth/node.clientHeight;camera.updateProjectionMatrix()
  focus(0,.91,.12,Math.max(3.65,3.6/camera.aspect))
  const assembly=target==='Assembly'
  if(assembly)hardware(scene,frame,register)
  let disposed=false
  const loader=new GLTFLoader()
  fail(false);describe('');set('Loading manufacturer CAD…')
  async function load(){
   let size=''
   await Promise.all(Object.keys(models).filter(id=>assembly||target===id).map(async id=>{
    const obj=(await loader.loadAsync(import.meta.env.BASE_URL+'cad/'+id+'.glb')).scene
    if(disposed){release(obj);return}
    const v=modelFrame(id,obj)
    if(assembly){
     obj.position.add(world(frame.origins[id as keyof typeof models]))
     if(id==='battery'&&p.batteries===2){const second=obj.clone();second.position.x+=.74;scene.add(second);register('BAT',second)}
    }else{
     obj.position.z-=v.z/2
     size=v.toArray().map(x=>(x*1000).toFixed(1)).join(' × ')+' mm'
     focus(0,0,0,Math.max(v.x/camera.aspect,v.y,v.z)*2.3)
    }
    if(assembly)register(cadParts[id],obj)
    scene.add(obj);render()
   }))
   if(!disposed&&assembly){
    const links=assemblyLinks(scene,objects,live.current.s.circuit,frame)
    for(const [id,group] of objects)for(const item of group)item.userData.circuitId=id
    picking(canvas,camera,objects,links.overlay,id=>live.current.select(id))
    let step=0
    draw.current=mode=>{
     const state=live.current
     const region=links.draw(state.s.circuit,state.plan,state.selected,state.wires)
     if(mode==='terminal'){
      const runs=state.plan.wires.filter(w=>w.id===state.selected)
      if(runs.length)describe(terminalView(camera,ctrl,runs,step++))
     }else{step=0;describe('')}
     if(mode==='cabinet')focus(frame.cx/1000,frame.cy/1000,.08,Math.max(1.22,(frame.width+200)*.0017/camera.aspect))
     if(mode==='home')focus(0,.91,.12,Math.max(3.65,3.6/camera.aspect))
     if(mode==='focus'&&!region.isEmpty()){
      const v=region.getSize(new T.Vector3()),centre=region.getCenter(new T.Vector3())
      focus(centre.x,centre.y,centre.z,Math.max(v.x/camera.aspect,v.y,v.z,.22)*2.9)
     }
     render()
    }
    draw.current(live.current.locate&&live.current.selected?'focus':undefined)
   }
   if(!disposed)set(assembly?'Click to trace · Drag to orbit · Scroll to zoom':size+' · CAD bounds')
  }
  load().catch(e=>{
   if(!disposed){fail(true);set('Unable to load the 3D model. '+String(e))}
  })
  return ()=>{disposed=true;resize.disconnect();ctrl.dispose();draw.current=null;release(scene);renderer.dispose();canvas.remove()}
 },[p.mount,p.slots,p.positions,p.batteries,p.circuit.auxiliary,s.strings.length,target,attempt])
 return <div className="sceneFrame"><div className="sceneBar"><Select aria-label="3D component" value={target} onChange={e=>{
  const id=e.target.value
  aim(id)
  if(id!=='Assembly')select(cadParts[id])
 }}><option>Assembly</option>{Object.entries(models).map(([id,m])=><option key={id} value={id}>{m.name}</option>)}</Select>
 {target==='Assembly'&&<>
  <IconButton name="Show links" active={wires} click={()=>show(!wires)}><Cable/></IconButton>
  {wires&&plan.wires.some(w=>w.id===selected)&&<IconButton name="Inspect next cable end" click={()=>draw.current?.('terminal')}><ScanSearch/></IconButton>}
  <IconButton name="Cabinet close-up" click={()=>draw.current?.('cabinet')}><PanelsTopLeft/></IconButton>
  <IconButton name="Focus selected part" disabled={!selected} click={()=>draw.current?.('focus')}><LocateFixed/></IconButton>
  <IconButton name="Fit assembly" click={()=>draw.current?.('home')}><Maximize/></IconButton>
 </>}
 </div>
 <div className="scene" ref={root}/><small role="status" className={failed?'warn':''}>{target==='Assembly'&&detail?detail:status}
  {failed&&<Button className="text" onClick={()=>retry(v=>v+1)}>Retry loading</Button>}
 </small></div>
}
