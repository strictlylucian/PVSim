import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import fs from 'node:fs/promises'
import {createRequire} from 'node:module'
import init from 'occt-import-js'
import * as THREE from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
const models = createRequire(import.meta.url)('../src/models.json')
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const cad = await init()
await fs.mkdir('output',{recursive:true})
await fs.mkdir('public/cad',{recursive:true})
for(const [id,{file}] of Object.entries(models)){
  if(process.argv.length>2 && !process.argv.slice(2).includes(id)) continue
  const path='output/'+id+'.step'
  if(!existsSync(path)){
    const response=await fetch('https://www.victronenergy.com/upload/documents/'+file)
    if(!response.ok) throw new Error(file+' '+response.status)
    await fs.writeFile(path,new Uint8Array(await response.arrayBuffer()))
  }
  console.log('Converting',file)
  const data=cad.ReadStepFile(await fs.readFile(path),{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:0.35,angularDeflection:0.45})
  if(!data.success || !data.meshes.length) throw new Error('CAD read failed '+file)
  const group = new THREE.Group()
  for(const mesh of data.meshes){
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(mesh.attributes.position.array,3))
    geo.setIndex(mesh.index.array)
    if(mesh.attributes.normal) geo.setAttribute('normal',new THREE.Float32BufferAttribute(mesh.attributes.normal.array,3))
    else geo.computeVertexNormals()
    const mat=new THREE.MeshStandardMaterial({roughness:.59,metalness:.12})
    if(mesh.color) mat.color.fromArray(mesh.color)
    const part=new THREE.Mesh(geo,mat)
    if(mesh.name)part.userData.stepName=mesh.name
    group.add(part)
  }
  group.scale.setScalar(.001)
  const result=await new GLTFExporter().parseAsync(group,{binary:true})
  await fs.writeFile('public/cad/'+id+'.glb',new Uint8Array(result))
  console.log(id,result.byteLength,new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3()))
}
execFileSync(process.execPath,['--import','tsx','scripts/ports.mjs'],{stdio:'inherit'})
