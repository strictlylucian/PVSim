import {routeRows,type Circuit,type Route} from './circuit'
import {Button} from './ui'

export function RouteSchedule({c,select}:{c:Circuit,select?:(route:Route)=>void}){
 return <div className="schedule"><table>
  <thead><tr>{['Link','From','To','Function','Plan','Run (m)'].map(h=><th key={h}>{h}</th>)}</tr></thead>
  <tbody>{routeRows(c).map(([id,from,to,role,status,length],i)=><tr key={id}>
   <td>{select?<Button className="text" aria-label={'Edit '+id} onClick={()=>select(c.routes[i])}>{id}</Button>:id}</td>
   <td>{from}</td><td>{to}</td><td>{role}</td><td className={status==='Open'?'warn':''}>{status}</td>
   <td>{length||'—'}</td>
  </tr>)}</tbody>
 </table></div>
}
