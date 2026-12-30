import {profiles,type Project} from './project'
import type {Simulation} from './simulation'
import models from './models.json'
export const manufacturer='https://www.victronenergy.com/upload/documents/'
export const manual='https://www.victronenergy.com/media/pg/Multi_RS_Solar/en/installation.html'
export const trina='https://static.trinasolar.com/sites/default/files/Datasheet%20NEG9R.28.pdf'
export function review(p:Project){
 return [
  'Survey each roof plane. Verify dimensions, pitch, shading, obstructions, load capacity, fire access, wind and mounting zones.',
  'Confirm module revision, cold and hot cell extremes, voltage tolerances and design currents with the manufacturer sizing tool.',
  'Check isolated tracker inputs, DC isolation, genuine Stäubli MC4 compatibility, polarity and PV insulation monitoring.',
  'Select conductor sizes and protective devices from fault levels, routing, temperature, grouping, voltage drop and disconnection times.',
  'Verify earthing and bonding, surge protection assessment, RCD type, bidirectional ratings, anti-islanding and neutral switching.',
  'Check battery fuse and isolation, BMS, GX integration, charge limits, fire separation and emergency access.',
  'Confirm dry, non-combustible mounting, upright inverter, 300 mm clear above and below, enclosure heat, rail fit and cable bends.',
  profiles[p.region].standard,
  'Record protection coordination, permissions, commissioning tests, labels and handover documents.'
 ]
}
import {cabinet} from './railLayout'
export {cabinet,fitsRail,type Device} from './railLayout'
export function circuits(s:Simulation){
 return s.circuit.routes.map(r=>[r.start,r.end,r.role,r.linked?'Linked':'Open'])
}
export function materials(p:Project,s:Simulation){
 return [[p.module+' modules',s.count],[models.multi.name,1],[models.battery.name,p.batteries],[models.bms.name,1],
 [models.gx.name+' · '+p.mount.controller,1],[models.fuse.name,1],[models.bus.name,1],['Battery protection and distribution · design required',1],['2 × '+p.slots+' way enclosure · segregated rows',1],
 ...cabinet(p,s).map(d=>[d.id+' '+d.name+' · '+(d.zone?'DC':'AC')+' slot '+(d.pos%p.slots+1)+(d.id==='M1'?'':' · space only'),1])]
}
