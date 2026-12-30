import {useMemo} from 'react'
import {marginCapacity} from './geometry'
import type {Plan} from './shared'

export function FitCheck({p,s,layout}:Pick<Plan,'p'|'s'|'layout'>){
 // App creates a new layout whenever a packing input changes.
 const tighter=useMemo(()=>marginCapacity(p,.05),[layout])
 return <>{s.faces.map(({count},index)=>tighter[index]<count&&
  <p className="warn" key={index}>Roof {index+1} is a tight fit. With 5 cm more clearance around edges and obstructions, the grid fits {tighter[index]} of {count} selected panels.</p>)}</>
}
