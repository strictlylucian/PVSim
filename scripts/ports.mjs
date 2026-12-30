import {Box3,Vector3,Raycaster,DoubleSide} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFile,writeFile} from 'node:fs/promises'
import {modelFrame} from '../src/modelFrame.ts'
import {profiles} from './port-profiles.mjs'

const mm=v=>v.toArray().map(x=>Math.round(x*1e5)/100)
const xyz=v=>['x','y','z'].map(k=>Math.round(v[k]*100)/100)
function extract(meshes,[face,hint,dims,feature,tolerance=.6,stepName],label){
 const points=new Box3(),near=new Vector3(...hint)
 const candidates=[]
 // Use a face hit for a closed cover. For an aperture, measure both
 // opposing edges through the specified section of the housing.
 if(face==='skin'||face==='slot'){
  function probe(dx,dy){
   const ray=new Raycaster(near.clone().addScaledVector(new Vector3(dx,0,0),5).multiplyScalar(.001),new Vector3(dx,dy,0))
   const hit=ray.intersectObjects(meshes,false)[0]
   if(!hit)throw Error(label+' missing housing surface')
   return hit.point.multiplyScalar(1000)
  }
  const a=face==='slot'?probe(-1,0):near,b=face==='slot'?probe(1,0):probe(0,1)
  const span=a.distanceTo(b)
  if(Math.abs(span-dims[0])>tolerance)throw Error(label+' unexpected section of '+span.toFixed(2)+' mm')
  return {point:xyz(face==='slot'?a.lerp(b,.5):b),face:'-y',feature}
 }
 for(const mesh of meshes){
  if(stepName&&mesh.userData.stepName!==stepName)continue
  const box=new Box3().setFromObject(mesh,true)
  const centre=box.getCenter(new Vector3()).multiplyScalar(1000)
  const size=mm(box.getSize(new Vector3()))
  if(face==='hole'){
   const a=mesh.geometry.getAttribute('position')
   for(let i=0;i<a.count;i++){
    const pt=new Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).multiplyScalar(1000)
    if(Math.abs(pt.x-near.x)<6&&Math.abs(pt.y-near.y)<6&&Math.abs(pt.z-near.z)<5)points.expandByPoint(pt)
   }
  }else if(face==='z'){
   // A stack of coaxial washers and studs. Select the mounting axis, not the cap.
   if(Math.hypot(centre.x-near.x,centre.y-near.y)<1&&size[2]>25) candidates.push({centre,size})
  }else if(centre.distanceTo(near)<3&&dims.every((d,i)=>d===null||Math.abs(size[i]-d)<=tolerance)){
   candidates.push({centre,size})
  }
 }
 if(face==='hole'&&!points.isEmpty()){
  const size=xyz(points.getSize(new Vector3()))
  if(dims.every((d,i)=>Math.abs(size[i]-d)<.35))candidates.push({centre:points.getCenter(new Vector3()),size})
 }
 if(candidates.length!==1)throw Error(label+' matched '+candidates.length+' features. Recheck the vendor revision and port profile.')
 const {centre,size}=candidates[0]
 if(face.length===2){
  const k=face[1]
  centre[k]+=(face[0]==='-'?-1:1)*size['xyz'.indexOf(k)]/2
 }
 return {point:xyz(centre),face,feature,stepName}
}

const catalog=JSON.parse(await readFile('src/models.json','utf8'))
for(const name of Object.keys(catalog))if(!Object.hasOwn(profiles,name))throw Error('Missing port profile for '+name)
const result={}
for(const [id,profile] of Object.entries(profiles)){
 const file=await readFile('public/cad/'+id+'.glb')
 const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
 const size=mm(modelFrame(id,scene))
 const meshes=[]
 scene.traverse(o=>{if(o.isMesh){o.material.side=DoubleSide;meshes.push(o)}})
 const ports={}
 for(const [key,match] of Object.entries(profile))ports[key]=extract(meshes,match,id+'.'+key)
 result[id]={size,ports}
}
const data=JSON.stringify(result,null,1).replace(/\[\s+([-\d.]+),\s+([-\d.]+),\s+([-\d.]+)\s+\]/g,'[$1,$2,$3]')
const target='src/vendorPorts.json'
if(process.argv.includes('--check')){
 if((await readFile(target,'utf8')).replaceAll('\r\n','\n')!==data+'\n')throw Error('CAD ports changed. Review the model before regenerating.')
}else await writeFile(target,data+'\n')
console.log(Object.values(result).reduce((n,v)=>n+Object.keys(v.ports).length,0)+' features resolved on '+Object.keys(result).length+' models.')
