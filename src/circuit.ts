import type {CircuitState,RouteId} from './circuitState'
import type {Simulation} from './simulation'
export type Family='solar'|'ac'|'storage'|'control'
export type Icon='array'|'switch'|'breaker'|'surge'|'grid'|'house'|'aux'|'inverter'|'bank'|'fuse'|'bms'|'bus'|'meter'|'controller'
export type Part={id:string,name:string,detail:string,kind:Icon,family:Family,x:number,y:number,w:number,h:number}
export type XY=[number,number]
export type Route={id:RouteId,from:string,to:string,start:string,end:string,family:Family,role:string,points:XY[],linked:boolean,length?:number}
export type Circuit={parts:Part[],routes:Route[],state:CircuitState}
export const isBusbarJoint=(r:Pick<Route,'id'>)=>r.id==='BAT-2'||r.id==='BAT-3'
export const families={solar:'Solar DC',ac:'AC',storage:'Battery DC',control:'Control'}

// One logical route per line. Coordinates are schematic anchors, never physical terminals.
export function buildCircuit(strings:Simulation['strings'],bank:number,state:CircuitState):Circuit{
 const parts:Part[]=[],routes:Route[]=[]
 function part(id:string,name:string,detail:string,kind:Icon,family:Family,x:number,y:number,w:number,h:number){
  parts.push({id,name,detail,kind,family,x,y,w,h})
 }
 function wire(id:RouteId,from:string,to:string,family:Family,role:string,points:XY[],start=from,end=to){
  routes.push({id,from,to,start,end,family,role,points,linked:state.links===null||state.links.includes(id),length:isBusbarJoint({id})?undefined:state.lengths[id]})
 }
 part('INV','Multi RS Solar','Victron · 2 MPPT','inverter','ac',500,210,208,340)
 strings.forEach(({label,size,power},i)=>{
  const y=94+164*i,n=i+1,d='D'+n,spd='P'+n
  part(label,label+' · '+size+' modules',power.toFixed(2)+' kWp','array','solar',93,y,146,112)
  part(d,'Isolator','PV '+n,'switch','solar',288,y,82,78)
  part(spd,'Surge','Review','surge','solar',222,y+74,110,38)
  wire(i?'PV2-A':'PV1-A',label,d,'solar','DC + / −',[[166,y],[247,y]],label+' · '+size+' modules')
  wire(i?'PV2-B':'PV1-B',d,'INV','solar','DC + / −',[[329,y],[396,y]],d,'MPPT '+n)
  wire(i?'PV2-S':'PV1-S',label,spd,'solar','Surge review',[[222,y],[222,y+55]],label+' branch')
 })
 part('GRID','Grid','230 V · 50 Hz','grid','ac',969,94,120,104)
 part('Q1','Input','Protection','breaker','ac',800,94,76,78)
 part('S1','Isolator','AC input','switch','ac',680,94,76,78)
 part('F1','Surge','Review','surge','ac',856,169,110,38)
 wire('AC-1','GRID','Q1','ac','L / N / PE',[[909,94],[838,94]],'Grid / main board')
 wire('AC-2','Q1','S1','ac','L / N / PE',[[762,94],[718,94]])
 wire('AC-3','S1','INV','ac','L / N / PE',[[642,94],[604,94]],'S1','AC IN')
 wire('AC-S','GRID','F1','ac','Surge review',[[856,94],[856,150]],'AC board')
 function output(aux:boolean){
  const id=aux?'Q3':'Q2',name=aux?'AUX':'LOAD',y=aux?338:232
  part(id,'Protection','RCD review','breaker','ac',738,y,100,76)
  part(name,aux?'Grid-only':'Backup',aux?'Non-critical':'Selected loads',aux?'aux':'house','ac',945,y,152,84)
  wire(aux?'AUX-1':'OUT-1','INV',id,'ac','L / N / PE',[[604,y],[688,y]],aux?'AC OUT 2':'AC OUT 1')
  wire(aux?'AUX-2':'OUT-2',id,name,'ac','L / N / PE',[[788,y],[869,y]],id,aux?'Grid-only loads':'Backup loads')
 }
 output(false)
 if(state.auxiliary)output(true)
 part('BAT','Lithium NG',bank+' × 5.12 kWh','bank','storage',93,484,146,100)
 part('T1','Class-T','Fuse / isolation','fuse','storage',264,484,110,86)
 part('BMS1','Lynx BMS','Smart NG','bms','storage',415,484,110,86)
 part('BUS','Distributor','Fused bus','bus','storage',567,484,110,86)
 wire('BAT-1','BAT','T1','storage','Battery DC',[[166,484],[209,484]],'Battery bank','Class-T / isolation')
 wire('BAT-2','T1','BMS1','storage','Battery DC',[[319,484],[360,484]],'Class-T / isolation','BMS')
 wire('BAT-3','BMS1','BUS','storage','Battery DC',[[470,484],[512,484]],'BMS','Fused bus')
 wire('BAT-4','BUS','INV','storage','Battery DC',[[567,441],[567,419],[447,419],[447,380]],'Fused bus','Inverter battery')
 part('GX1','Cerbo GX','Controller','controller','control',767,484,132,86)
 part('M1','Grid meter','VM-3P75CT','meter','control',966,484,132,86)
 wire('CT','GRID','M1','control','Measurement',[[1029,94],[1054,94],[1054,484],[1032,484]],'Grid CTs','M1')
 wire('METER','M1','GX1','control','Meter data',[[900,484],[833,484]],'M1','GX')
 wire('SENSE','BAT','BMS1','control','Battery sensors',[[93,534],[93,564],[389,564],[389,527]],'Battery bank','BMS')
 wire('BMS','BMS1','GX1','control','BMS data',[[441,527],[441,564],[767,564],[767,527]],'BMS','GX')
 wire('GX','GX1','INV','control','System data',[[767,441],[767,400],[553,400],[553,380]],'GX','Inverter')
 return {parts,routes,state}
}

export function toggleRoute(c:Circuit,id:RouteId):CircuitState{
 const links=c.routes.filter(r=>r.id===id?!r.linked:r.linked).map(r=>r.id)
 return {...c.state,links}
}
export function routeLength(c:Circuit,id:RouteId,length?:number){
 const lengths={...c.state.lengths}
 if(length===undefined)delete lengths[id]
 else lengths[id]=length
 return {...c.state,lengths}
}
export function routeRows(c:Circuit){
 return c.routes.map(r=>[r.id,r.start,r.end,r.role,r.linked?'Linked':'Open',r.length===undefined?'':String(r.length)])
}
