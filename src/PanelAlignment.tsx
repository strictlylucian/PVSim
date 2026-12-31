import {Label,Select} from './ui'
import {atFace,setFace} from './planes'
import type {Plan} from './shared'

export function PanelAlignment({p,layout,change}:Pick<Plan,'p'|'layout'|'change'>){
 if(!p.roofs.length)return null
 return <>
  {layout.parts.map(({alignment,orientation,panels},i)=>{
   const face=atFace(p,i)
   const {auto,edges}=alignment
   return <div key={i}>
    <Label>{p.roofs.length>1?'Roof '+(i+1)+' · Row alignment':'Row alignment'}
     <Select value={face.rowEdge??'auto'} onChange={e=>{
      const value=e.target.value
      change(setFace(p,i,{rowEdge:value==='auto'?undefined:Number(value)}))
     }}>
      <option value="auto">Auto · Edge {auto} · {edges[auto-1].length.toFixed(1)} m</option>
      <option value="0">{face.pitch?'Across the slope':'Perpendicular to azimuth'}</option>
      {edges.map(({id,length,bearing})=><option key={id} value={id}>
       Edge {id} · {length.toFixed(1)} m · {bearing.toFixed(1)}°
      </option>)}
     </Select>
    </Label>
    <small>{orientation?orientation+' · '+panels.length+(panels.length===1?' position':' positions'):'No panels fit this face'}</small>
   </div>
  })}
  <small>Click a roof edge to align rows. Portrait places the short side along the row.</small>
 </>
}
