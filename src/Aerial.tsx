import {createContext,useContext,useEffect,useRef,useState,type ReactNode,type RefObject} from 'react'
import {Check,ImagePlus,SlidersHorizontal,Trash2} from 'lucide-react'
import L from 'leaflet'
import {Button,Input} from './ui'
import {Field} from './shared'
import type {Point} from './project'
import './aerial.css'

type Photo={url:string,width:number,aspect:number,rotation:number,opacity:number,center:Point,visible:boolean}
type Context={photo?:Photo,set:(photo?:Photo)=>void}
const Images=createContext<Context|null>(null)
export function AerialProvider({children}:{children:ReactNode}){
 const [photo,set]=useState<Photo>()
 const url=photo?.url
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url])
 return <Images.Provider value={{photo,set}}>{children}</Images.Provider>
}
export const useAerial=()=>useContext(Images)!

function position(map:L.Map):Point{
 const {lat,lng}=map.getCenter()
 return [lat,lng]
}
function draw(map:L.Map,photo:Photo){
 const {center,width,aspect,url,rotation,opacity}=photo
 const height=width*aspect
 const ns='http://www.w3.org/2000/svg'
 const svg=document.createElementNS(ns,'svg'),image=document.createElementNS(ns,'image')
 const diagonal=Math.hypot(width,height)
 svg.setAttribute('viewBox',[-diagonal/2,-diagonal/2,diagonal,diagonal].join(' '))
 svg.setAttribute('aria-hidden','true')
 image.setAttribute('href',url)
 image.setAttribute('x',String(-width/2));image.setAttribute('y',String(-height/2))
 image.setAttribute('width',String(width));image.setAttribute('height',String(height))
 image.setAttribute('transform','rotate('+rotation+')')
 svg.append(image)
 const bounds=L.latLng(center).toBounds(diagonal)
 const layer=L.svgOverlay(svg,bounds,{opacity:opacity/100,pane:'tilePane',zIndex:12,interactive:false}).addTo(map)
 return ()=>{layer.remove()}
}
type Props={mapRef:RefObject<L.Map|null>,edit:boolean,toggle:(v:boolean)=>void,report:(msg:string)=>void}
export function AerialLayer({mapRef,edit,toggle,report}:Props){
 const {photo,set}=useAerial()
 useEffect(()=>{
  if(photo?.visible)return draw(mapRef.current!,photo)
 },[photo,mapRef])
 useEffect(()=>{
  if(!edit||!photo?.visible)return
  const map=mapRef.current!
  const pin=L.marker(photo.center,{draggable:true,title:'Move image centre',icon:L.divIcon({className:'imagePin',iconSize:[26,26]})}).addTo(map)
  pin.on('dragend',()=>{const {lat,lng}=pin.getLatLng();set({...photo,center:[lat,lng]})})
  return ()=>{pin.remove()}
 },[edit,photo,mapRef])
 if(!edit||!photo)return null
 return <div className="floating imageEditor">
  <div className="sectionTitle"><strong>Align image</strong><Button className="text" onClick={()=>toggle(false)}>Done <Check/></Button></div>
  <small>Drag the centre pin. Enter the ground width of the full image and check a known distance.</small>
  <div className="pair">
   <Field label="Width" unit="m" value={photo.width} min={1} max={2000} onChange={width=>set({...photo,width})}/>
   <Field label="Rotation" unit="°" value={photo.rotation} min={-360} max={360} onChange={rotation=>set({...photo,rotation})}/>
  </div>
  <Field label="Opacity" unit="%" value={photo.opacity} min={5} max={100} onChange={opacity=>set({...photo,opacity})}/>
  <Button className="secondary" onClick={()=>{set({...photo,center:position(mapRef.current!)});report('')}}>Move to map centre</Button>
  <small>Local to this project tab until reload. Use an overhead image or scaled plan.</small>
 </div>
}
export function AerialMenu({mapRef,toggle,report}:Omit<Props,'edit'>){
 const {photo,set}=useAerial()
 const file=useRef<HTMLInputElement>(null)
 async function open(f:File){
  const url=URL.createObjectURL(f)
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error('Use a JPG, PNG or WebP aerial image.')
   const img=new Image()
   img.src=url
   await img.decode()
   if(!mapRef.current||!file.current){URL.revokeObjectURL(url);return}
   const map=mapRef.current
   const width=Math.min(2000,Math.max(1,Math.round(map.getBounds().getSouthWest().distanceTo(map.getBounds().getSouthEast())*.6)))
   set({url,width,rotation:0,opacity:70,aspect:img.naturalHeight/img.naturalWidth,center:position(map),visible:true})
   toggle(true);report('')
  }catch(e){URL.revokeObjectURL(url);report('Cannot open image. '+String(e))}
 }
 return <>
  <Input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label="Aerial image file" onChange={e=>{
   const f=e.target.files?.[0];e.target.value='';if(f)void open(f)
  }}/>
  {!photo?<Button onClick={()=>file.current?.click()}>Add aerial image <ImagePlus/></Button>:<>
   <Button aria-pressed={photo.visible} onClick={()=>set({...photo,visible:!photo.visible})}>Local image {photo.visible&&<Check/>}</Button>
   <Button onClick={()=>{set({...photo,visible:true});toggle(true)}}>Align image <SlidersHorizontal/></Button>
   <Button onClick={()=>{set();toggle(false)}}>Remove image <Trash2/></Button>
  </>}
 </>
}
