import {validate} from './geometry'
import type {Point,Project} from './project'
import type {Tool} from './shared'

export function coordinatePair(value:string):Point{
 const parts=value.split(',').map(s=>s.trim())
 if(parts.length!==2||parts.some(s=>!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(s)))
  throw Error('Use two decimal numbers in latitude, longitude order.')
 const [lat,lon]=parts.map(Number)
 if(Math.abs(lat)>84||Math.abs(lon)>180)throw Error('Use latitude from −84 to 84 and longitude from −180 to 180.')
 return [lat,lon]
}
export function coordinateSearch(query:string){
 if(!query.trim())throw Error('Enter an address or coordinates.')
 if(/^[\d.,+\s-]+$/.test(query)&&query.includes(','))return coordinatePair(query)
}
export function withOutline(p:Pick<Project,'roofs'|'holes'>,points:Point[],hole:boolean){
 if(points.length<3)throw Error('Place at least three corners.')
 const patch=hole?{holes:[...p.holes,points]}:{roofs:[...p.roofs,points]}
 validate(patch.roofs??p.roofs,patch.holes??p.holes)
 return patch
}
export type Draft={points:Point[],future:Point[]}
export const emptyDraft:Draft={points:[],future:[]}
export function draftStep(d:Draft,event:'undo'|'redo'|'clear'|Point):Draft{
 const {points,future}=d
 if(event==='clear')return emptyDraft
 if(event==='undo')return points.length?{points:points.slice(0,-1),future:[points.at(-1)!,...future]}:d
 if(event==='redo')return future.length?{points:[...points,future[0]],future:future.slice(1)}:d
 return {points:[...points,event],future:[]}
}
export function toolLimit(t:Tool,p:Pick<Project,'roofs'|'holes'>){
 if((t==='draw'||t==='box')&&p.roofs.length>=8)return 'Up to 8 roof sections'
 if(t==='hole'&&!p.roofs.length)return 'Draw a roof first'
 if(t==='hole'&&p.holes.length>=40)return 'Up to 40 obstructions'
}
