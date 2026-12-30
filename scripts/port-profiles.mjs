// Axis, approximate centre (mm), dimension signature (null = unconstrained).
// Assign electrical functions only after reviewing the connector diagram for this revision.
const socket=(x,y,z,side)=>[side,[x,y,z],[15.24,18.1,14.8],'jack',.6,side==='+y'?'95501-2881':undefined]
const pv=(x,z,h)=>['-y',[x,-217,z],[18.9,h,18.9],'MC4',.6,x===26?'MC4part1':'MC4part2']
const gland=(x,z)=>['-y',[x,-219,z],[34,45,34],'gland']
const post=x=>['+y',[x,101,27],[20,37,20],'post',.6,'JZ-001_2']
const join=(x,y)=>['z',[x,y,32],[null,null,null],'bus joint',.6,x<100?'101006R1_M8 stud':'high-strength stud_pmm_PEM HFH-M10-30 X--N']
export const profiles={
 multi:{
  // Underside view, +X right and +Z up. Multi RS §4.3, D/E and J/I.
  pv1a:pv(26,45.8,50),pv1b:pv(53,45.8,52),pv2a:pv(26,18.8,50),pv2b:pv(53,18.8,52),
  input:gland(90,37),out2:gland(126,28),out1:gland(162,37),
  batteryA:['skin',[-152,-245,62.43],[39.5],'cover'],
  batteryB:['skin',[-112,-245,62.43],[39.5],'cover'],
  data:['skin',[-65,-245,62.43],[30.5],'cover']
 },
 battery:{left:post(-275),right:post(275),sense:['+y',[-52.5,112,36.5],[16.5,2.2,14.8],'entry']},
 gx:{network:['+y',[46,34,32],[16.15,25.4,17.3],'jack',.1],
  canA:socket(-8,39,13,'+y'),canB:socket(7,39,13,'+y')},
 meter:{network:['+z',[21,13,48],[14.6,13.1,20.2],'jack'],
  ct:['-y',[4,-35,16],[10,12,8.6],'entry']},
 bms:{can:socket(-11.5,-68,21,'-y'),sensor:['-y',[56,-73,21],[12.8,20.15,15.55],'jack'],
  sensorReturn:['-y',[38.3,-80,23],[10,10.83,11.55],'jack'],
  leftP:['hole',[-82,45,33],[11,11,8],'bus joint',.6,'Lynx Smart BMS - Busbar Positive Left_A_20200227-rev01'],
  leftN:['hole',[-82,-42,33],[11,11,8],'bus joint',.6,'Lynx Smart BMS - Busbar Negative_A_20200227-rev01'],
  rightP:join(71,45),rightN:join(71,-42)},
 fuse:{rightP:join(120,49),rightN:join(120,-38),
  leftA:['slot',[-37,-83,66],[28],'entry',1],leftB:['slot',[-37,-83,29],[26],'entry',3],
  rightA:['slot',[74,-83,66],[28],'entry',1],rightB:['slot',[74,-83,29],[26],'entry',3]},
 bus:{leftP:['hole',[-132,48,33],[11,11,8],'bus joint'],leftN:['hole',[-132,-39,33],[11,11,8],'bus joint'],
  outputA:['slot',[-43,-83,55],[24],'entry'],outputB:['slot',[-43,-83,29],[25],'entry']}
}
