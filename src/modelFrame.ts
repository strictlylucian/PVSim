import {Box3,Vector3,type Object3D} from 'three'

// Both the extractor and viewer use the back face as Z=0 and centre X/Y.
export function modelFrame(id:string,obj:Object3D){
 obj.rotation.x=['bms','fuse','bus','gx'].includes(id)?0:-Math.PI/2
 if(id==='meter')obj.rotation.z=Math.PI
 if(id==='battery')obj.rotation.set(Math.PI/2,0,Math.PI/2)
 const bounds=new Box3().setFromObject(obj,true)
 const size=bounds.getSize(new Vector3())
 obj.position.sub(bounds.getCenter(new Vector3()))
 obj.position.z+=size.z/2
 obj.updateMatrixWorld(true)
 return size
}
