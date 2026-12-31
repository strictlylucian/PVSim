import type {Point} from './project'

const same=(a:Point,b:Point)=>a[0]===b[0]&&a[1]===b[1]
const edge=(a:Point,b:Point)=>[String(a),String(b)].sort().join('|')

export function sharedLines(roofs:Point[][]){
 const seen=new Set<string>(),lines:Point[][]=[]
 for(const ring of roofs)ring.forEach((a,i)=>{
  const b=ring[(i+1)%ring.length],key=edge(a,b)
  if(seen.has(key))lines.push([a,b])
  seen.add(key)
 })
 return lines
}

export function moveJoint(roofs:Point[][],from:Point,to:Point){
 return roofs.map(r=>r.some(pt=>same(pt,from))?r.map(pt=>same(pt,from)?to:pt):r)
}

export function insertJoint(roofs:Point[][],a:Point,b:Point,mid:Point){
 const key=edge(a,b)
 return roofs.map(r=>{
  const i=r.findIndex((p,i)=>edge(p,r[(i+1)%r.length])===key)
  return i===-1?r:[...r.slice(0,i+1),mid,...r.slice(i+1)]
 })
}
export function removeJoint(roofs:Point[][],point:Point){
 const owners=roofs.filter(r=>r.some(pt=>same(pt,point)))
 if(owners.length>1)throw Error('This corner joins several slopes. Move the shared point or edit the face coordinates.')
 return roofs.map(r=>r===owners[0]?r.filter(pt=>!same(pt,point)):r)
}
