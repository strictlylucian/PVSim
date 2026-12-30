import {families,type Circuit} from './circuit'
import {PartSymbol} from './CircuitSymbols'

export function SingleLine({c}:{c:Circuit}){
 return <svg className="singleLine" viewBox="0 0 1080 600" role="img" aria-label="Single-line diagram">
  {c.routes.map(r=><g key={r.id} className={'conductor '+r.family+(r.linked?'':' open')}>
   <polyline className="trace" points={r.points.map(pt=>pt.join(',')).join(' ')}/>
   {[r.points[0],r.points[r.points.length-1]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4"/>)}
  </g>)}
  {c.parts.map(v=><g key={v.id} transform={'translate('+v.x+' '+v.y+')'} className={'part '+v.kind+' '+v.family}>
   <rect className="case" x={-v.w/2} y={-v.h/2} width={v.w} height={v.h} rx="7"/>
   <PartSymbol part={v} trackers={c.parts.filter(n=>n.kind==='array').length} auxiliary={c.state.auxiliary}/>
  </g>)}
 </svg>
}
export function Legend(){
 return <div className="legend">{Object.entries(families).map(([key,name])=>
  <span key={key} className={key}><i/>{name}</span>)}</div>
}
