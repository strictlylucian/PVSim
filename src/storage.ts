import {demo,projectSchema,type Project} from './project'
import {migrateGeometry} from './planes'
import {validate} from './geometry'
const requested=new URLSearchParams(window.location.search).get('project')
export const storageKey='pvsim.planner.v1'+(requested?'.'+requested:'')

export function parseProject(value:unknown){
 const project=projectSchema.parse(migrateGeometry(value))
 validate(project.roofs,project.holes)
 return project
}
export async function loadProject():Promise<Project>{
 const saved=localStorage.getItem(storageKey)
 if(saved!==null)return parseProject(JSON.parse(saved))
 if(!requested)return demo
 if(!/^[a-z0-9_-]+$/i.test(requested))throw Error('Invalid local project ID.')
 if(!import.meta.env.DEV||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
  throw Error('Local project links are only available on the development server. Open a project file instead.')
 }
 const r=await fetch(import.meta.env.BASE_URL+'projects/'+requested+'.json')
 if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Cannot open the requested local project file.')
 return parseProject(await r.json())
}
