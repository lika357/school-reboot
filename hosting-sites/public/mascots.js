import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {DRACOLoader} from './vendor/loaders/DRACOLoader.js';
import {mascotKey,mascotPortrait} from './mascot-assets.js?v=57';

const cache=new Map(),pending=new Map();
let loader;
function modelLoader(){
 if(!loader){
   const draco=new DRACOLoader().setDecoderPath('/vendor/draco/').setWorkerLimit(1);
   loader=new GLTFLoader().setDRACOLoader(draco);
 }
 return loader;
}
const names=['RootMotion','Torso','Head','ArmL','ArmR','LegL','LegR','Tail'];
export async function prepareMascot(pet,gear){
 const id=mascotKey(pet,gear);
 if(cache.has(id))return true;
 if(!pending.has(id)){
   pending.set(id,modelLoader().loadAsync('/assets/mascot-'+id+'.glb?v=49').then(gltf=>{
     const root=gltf.scene.getObjectByName('MascotRoot'),mesh=root?.getObjectByName('ImportedMesh');
     if(!root||!mesh?.isSkinnedMesh||names.some(name=>!root.getObjectByName(name))||!root.getObjectByName('HandSocket'))throw Error('Missing supplied mascot rig');
     cache.set(id,{root,restPose:gltf.parser.json.extras?.restPose||'wave'});return true;
   }).catch(error=>{console.warn('Mascot asset unavailable:',error);return false;}).finally(()=>pending.delete(id)));
 }
 return pending.get(id);
}
export function hasMascot(pet,gear){return cache.has(mascotKey(pet,gear));}
function controls(){
 const head=new T.Group(),torso=new T.Group(),arms=[new T.Group(),new T.Group()],legs=[new T.Group(),new T.Group()],tailPivot=new T.Group();
 // The supplied faces are baked textures, not separate meshes. Keep the
 // original smile/eyes intact instead of overlaying primitive features.
 return {head,torso,arms,legs,tailPivot,eyes:[],mouth:new T.Group(),smileMesh:new T.Group(),ears:[],eyeRest:1};
}
// Hero showcase uses the same orthographic projection as the approved
// original renders. Match projection to viewport on EVERY resize; setting
// renderer width/height alone stretches a square frustum on phones/tablets.
export function frameMascotCamera(camera,width,height,mode='profile',silhouetteWidth=1.48){
 if(!(width>1&&height>1))return false;
 const aspect=width/height,repair=mode==='repair';
 const frameHeight=Math.max(repair?2.16:mode==='intro'?2.02:2.13,(repair?2.53:Math.max(1.25,silhouetteWidth+.24))/aspect);
 const frameWidth=frameHeight*aspect;
 camera.left=-frameWidth/2;camera.right=frameWidth/2;camera.top=frameHeight/2;camera.bottom=-frameHeight/2;
 camera.position.set(repair?2.1:0,repair?1.30:1.04,5.6);camera.lookAt(repair?.08:0,.90,0);
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 return true;
}
export function createMascot(data,options={}){
 const id=mascotKey(data.pet,data.equipped),source=cache.get(id),pose=controls(),g=new T.Group();
 if(!source){
   const texture=new T.TextureLoader().load(mascotPortrait(data.pet,data.equipped));texture.colorSpace=T.SRGBColorSpace;
   const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));sprite.position.set(0,.88,0);sprite.scale.set(1.84,1.84,1);g.add(sprite);
   const socket=new T.Group();socket.position.set(.35,.52,.06);g.add(socket);
   return {g,...pose,handSocket:socket,applyPose(){}};
 }
 return createRiggedMascot(source,pose,g,options);
}
export function createRiggedMascot(source,pose=controls(),g=new T.Group(),options={}){
 const root=source.root.clone(true);g.add(root);
 const original=source.root.getObjectByName('ImportedMesh'),mesh=root.getObjectByName('ImportedMesh');
 // Object3D.clone does not clone a skeleton's joint references. Bind each
 // instance to its own bones so wardrobe, profile and walking never interfere.
 const boneRefs=original.skeleton.bones.map(b=>root.getObjectByName(b.name));
 mesh.bind(new T.Skeleton(boneRefs,original.skeleton.boneInverses.map(m=>m.clone())),original.bindMatrix.clone());
 mesh.normalizeSkinWeights();
 mesh.geometry=mesh.geometry.clone();mesh.geometry.computeBoundingBox();
 const dimensions=mesh.geometry.boundingBox.getSize(new T.Vector3());
 const silhouetteWidth=dimensions.x;
 // Restore depth of the supplied thin scans without touching frontal proportions.
 if(!options.preserveShape)root.scale.z*=T.MathUtils.clamp(dimensions.x*.78/Math.max(.001,dimensions.z),1,2.4);
 const textures=new Map();
 const copyMaterial=m=>{
   const copy=m.clone();
   for(const [key,value] of Object.entries(copy))if(value?.isTexture){
      if(!textures.has(value))textures.set(value,value.clone());
      copy[key]=textures.get(value);
   }
   return copy;
 };
 mesh.material=Array.isArray(mesh.material)?mesh.material.map(copyMaterial):copyMaterial(mesh.material);
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 const bones=Object.fromEntries(names.map(name=>[name,root.getObjectByName(name)]));
 const rest=Object.fromEntries(names.map(name=>[name,{p:bones[name].position.clone(),q:bones[name].quaternion.clone()}]));
 const tablet=source.restPose==='tablet';
 const q=new T.Quaternion(),e=new T.Euler();
 const drive=(name,control,rx,ry,rz,max=.85,dy=false)=>{
   const bone=bones[name],base=rest[name],r=control.rotation;
   const clamp=v=>T.MathUtils.clamp(v,-max,max);
   e.set(clamp(r.x*rx),clamp(r.y*ry),clamp(r.z*rz));q.setFromEuler(e);
   bone.quaternion.copy(base.q).multiply(q);
   bone.position.copy(base.p);if(dy)bone.position.y+=T.MathUtils.clamp(control.position.y,-.08,.08)*.55;
 };
 const applyPose=()=>{
   if(options.preserveShape){
     // Approved meshes are scanned static poses with baked facial textures.
     // Showcase the actual asset as one rigid piece; use rotations and subtle
     // vertical motion rather than stretching its face, sleeves or shoulders.
     root.position.y=T.MathUtils.clamp(pose.torso.position.y,-.02,.04);
     root.rotation.z=T.MathUtils.clamp(pose.head.rotation.z*.38,-.045,.045);
     root.rotation.x=T.MathUtils.clamp(pose.head.rotation.x*.18,-.035,.035);
     return;
   }
   drive('Torso',pose.torso,.3,.3,.36,.19,true);
   drive('Head',pose.head,.40,.52,.45,.17);
   // Rest poses include raised paws and tablets. Keep movement deliberately
   // restrained, separate from the original mesh silhouette.
   drive('ArmL',pose.arms[0],tablet?.06:.28,.16,tablet?.05:.17,.28);
   drive('ArmR',pose.arms[1],tablet?.08:.38,.18,tablet?.05:.20,.48);
   drive('LegL',pose.legs[0],.53,.25,.25,.68);
   drive('LegR',pose.legs[1],.53,.25,.25,.68);
   drive('Tail',pose.tailPivot,.35,.4,.35,.23);
 };
 return {g,...pose,silhouetteWidth,handSocket:root.getObjectByName('HandSocket'),applyPose};
}
