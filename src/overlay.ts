import {atFace,setFace} from './planes'
import {insertJoint,moveJoint,removeJoint,sharedLines} from './roofJoints'
import L from 'leaflet'
import {centerOf,projection} from './geometry'
import type {Point} from './project'
import type {Plan,Editor} from './shared'
export const outlineColour=()=>getComputedStyle(document.documentElement).getPropertyValue('--panel-line').trim()
const blend=(a:Point,b:Point,t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
export function drawOverlay(map:L.Map,plan:Plan,ed:Editor,showPanels:boolean,labels:boolean,aligning=false){
 const {p,change,s,layout}=plan
 const stroke=outlineColour()
 const layer=L.layerGroup().addTo(map)
 const editing=ed.tool==='select'&&!showPanels&&!aligning
 function tag(pt:Point,text:string,cls:string){
  L.marker(pt,{interactive:false,keyboard:false,icon:L.divIcon({className:'tag',html:'<div class="'+cls+'">'+text+'</div>',iconSize:[0,0]})}).addTo(layer)
 }
 function outline(r:Point[],idx:number,hole:boolean){
  const selected=idx===ed.index&&!hole
  L.polygon(r,{color:'#0a1a2c',weight:selected?4.5:3,opacity:.65,fill:false,interactive:false}).addTo(layer)
  const path=L.polygon(r,{color:hole?'#ffb971':selected||showPanels?stroke:'#ccd9e6',weight:hole?2:selected?2.5:1.8,fillColor:hole?'#ed7439':stroke,
   fillOpacity:hole?.34:showPanels?.09:selected?.16:.04,interactive:editing,bubblingMouseEvents:false}).addTo(layer)
  if(hole&&labels&&!showPanels)tag(centerOf(r),String(idx+1),'hole-tag')
  if(!hole)path.on('click',()=>ed.select(idx))
  if(selected&&!showPanels&&labels){
   const {local}=projection(atFace(p,idx),r)
   const middle=centerOf(r)
   tag(middle,layout.parts[idx].gross.toFixed(1)+' m²','area-tag')
   r.forEach((a,i)=>{
    const b=r[(i+1)%r.length],m=blend(a,b,.5)
    const [x,y]=local(a),[u,v]=local(b),len=Math.hypot(x-u,y-v)
    const span=map.latLngToContainerPoint(a).distanceTo(map.latLngToContainerPoint(b))
    if(span<104)return
    const point=map.latLngToLayerPoint(m)
    const d=map.latLngToLayerPoint(b).subtract(map.latLngToLayerPoint(a))
    const normal=L.point(d.y,-d.x).divideBy(span)
    const offset=Math.abs(normal.x)*30+Math.abs(normal.y)*21
    const pos=map.layerPointToLatLng(point.add(normal.multiplyBy(offset)))
    tag([pos.lat,pos.lng],len.toFixed(1)+' m','edge-tag')
   })
  }
  if(!editing||(!selected&&!hole))return
  function update(points:Point[]){
   const key=hole?'holes':'roofs'
   change({[key]:p[key].map((r,i)=>i===idx?points:r)})
  }
  r.forEach((pt,i)=>{
   const marker=L.marker(pt,{draggable:true,keyboard:false,icon:L.divIcon({className:hole?'vertex small':'vertex',iconSize:hole?[8,8]:[13,13]})}).addTo(layer)
   const moved=()=>{const {lat,lng}=marker.getLatLng();return r.map((v,j):Point=>i===j?[lat,lng]:v)}
   marker.on('drag',()=>path.setLatLngs(moved()))
   marker.on('dragend',()=>{
    const next=moved();marker.setLatLng(pt);path.setLatLngs(r)
    if(hole)update(next)
    else change({roofs:moveJoint(p.roofs,pt,next[i])})
   })
   marker.on('contextmenu',()=>{
    if(r.length<=3)return
    if(hole)update(r.filter((_,j)=>j!==i))
    else try{change({roofs:removeJoint(p.roofs,pt)})}
    catch(e){plan.report(e instanceof Error?e.message:String(e))}
   })
   const next=r[(i+1)%r.length]
   if(map.latLngToContainerPoint(pt).distanceTo(map.latLngToContainerPoint(next))>65){
    L.marker(blend(pt,next,.5),{icon:L.divIcon({className:'midpoint',iconSize:[9,9]}),title:'Insert corner on '+(hole?'obstruction ':'roof ')+(idx+1)}).addTo(layer)
     .on('click',()=>{
      const mid=blend(pt,next,.5)
      if(hole)update([...r.slice(0,i+1),mid,...r.slice(i+1)])
      else change({roofs:insertJoint(p.roofs,pt,next,mid)})
     })
   }
  })
 }
 p.roofs.forEach((r,i)=>{
  outline(r,i,false)
  if(showPanels&&!aligning&&ed.tool!=='measure'){
   const {edge}=layout.parts[i].alignment
   r.forEach((a,j)=>{
    const b=r[(j+1)%r.length],id=j+1
    const active=id===edge
    const line=L.polyline([a,b],{color:stroke,weight:4,opacity:active?1:0,interactive:false}).addTo(layer)
    const hit=L.polyline([a,b],{weight:16,opacity:0,bubblingMouseEvents:false}).addTo(layer)
    hit.bindTooltip('Align rows to '+(p.roofs.length>1?'roof '+(i+1)+', ':'')+'edge '+id,{sticky:true})
    hit.on('mouseover',()=>line.setStyle({opacity:1}))
    hit.on('mouseout',()=>line.setStyle({opacity:active?1:0}))
    hit.on('click',()=>{
     ed.select(i)
     if(atFace(p,i).rowEdge!==id)change(setFace(p,i,{rowEdge:id}))
    })
    if(active&&labels){
     const u=map.latLngToLayerPoint(a),v=map.latLngToLayerPoint(b)
     if(u.distanceTo(v)>94)tag(blend(a,b,.5),p.roofs.length>1?'Roof '+(i+1):'Edge '+id,'alignment-tag')
    }
   })
  }
  for(const line of layout.parts[i].lines)L.polyline(line,{color:'#fff',weight:1.4,opacity:.9,dashArray:'6 6',interactive:false}).addTo(layer)
 })
 for(const line of sharedLines(p.roofs)){
  L.polyline(line,{color:'#0a1a2c',weight:4,interactive:false}).addTo(layer)
  L.polyline(line,{color:'#ffcf90',weight:2.5,dashArray:'8 4',interactive:false}).addTo(layer)
 }
 p.holes.forEach((r,i)=>outline(r,i,true))
 if(showPanels)drawModules(layer,s,layout)
 return ()=>{layer.remove()}
}
export function drawModules(layer:L.LayerGroup,s:Plan['s'],layout:Plan['layout']){
  const lines:Point[][]=[]
  const faces=layout.parts.flatMap((part,i)=>part.panels.map(()=>i))
  s.indices.forEach(index=>{
   const box=layout.panels[index],[a,b,c,d]=box
   L.polygon(box,{color:'#d5e5f7',weight:1.25,fillOpacity:.96,fillColor:'#10264e',interactive:false}).addTo(layer)
   const across=layout.parts[faces[index]].orientation==='Landscape'
   const short=[.25,.5,.75],long=[1/6,2/6,.5,4/6,5/6]
   for(const t of across?long:short)lines.push([blend(a,b,t),blend(d,c,t)])
   for(const t of across?short:long)lines.push([blend(a,d,t),blend(b,c,t)])
  })
  L.polyline(lines,{weight:.65,color:'#789ac4',opacity:.8,interactive:false}).addTo(layer)
}
