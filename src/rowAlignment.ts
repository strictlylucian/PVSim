import type {Project} from './project'

const rad=Math.PI/180
export function rowAlignment(outline:number[][],face:Pick<Project,'rowEdge'|'pitch'|'azimuth'>){
 const edges=outline.map(([x,y],i)=>{
  const [u,v]=outline[(i+1)%outline.length]
  const dx=u-x,dy=v-y
  // Opposite directions describe the same axis, irrespective of winding.
  const angle=Math.atan2(dy,dx)
  const axis=angle>=Math.PI/2?angle-Math.PI:angle< -Math.PI/2?angle+Math.PI:angle
  const bearing=(face.azimuth+90+Math.atan2(dy*Math.cos(face.pitch*rad),dx)/rad+360)%180
  return {id:i+1,length:Math.hypot(dx,dy),axis,bearing}
 })
 // Reinforce runs of parallel eaves even if a notch divides one into several edges.
 // Use a real segment, not an averaged direction that misses every edge.
 const ranked=edges.map(edge=>{
  let score=0
  for(const other of edges){
   const diff=edge.axis-other.axis
   const parallel=Math.max(0,1-Math.abs(Math.sin(diff))/Math.sin(5*rad))
   const square=Math.max(0,1-Math.abs(Math.cos(diff))/Math.sin(5*rad))
   score+=other.length*(parallel+.25*square)
  }
  return {...edge,score}
 }).sort((a,b)=>Math.round((b.score-a.score)*1e5)||Math.round((b.length-a.length)*1e5)||
  (face.pitch?Math.round((Math.abs(a.axis)-Math.abs(b.axis))*1e6):0)||a.bearing-b.bearing)
 const auto=ranked[0].id
 const edge=face.rowEdge??auto
 if(edge!==0&&!edges[edge-1])throw Error('Choose an existing roof edge for the panel rows.')
 const angle=edge===0?0:edges[edge-1].axis
 const cos=Math.cos(angle),sin=Math.sin(angle)
 const toGrid=([x,y]:number[])=>[x*cos+y*sin,y*cos-x*sin]
 const toPlane=([x,y]:number[])=>[x*cos-y*sin,y*cos+x*sin]
 return {edges,auto,edge,toGrid,toPlane}
}
