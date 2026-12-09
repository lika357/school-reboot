import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {DRACOLoader} from './vendor/loaders/DRACOLoader.js';
import {mascotKey,mascotPortrait} from './mascot-assets.js?v=64';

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
   pending.set(id,modelLoader().loadAsync('/assets/mascot-'+id+'.glb?v=64').then(gltf=>{
     const root=gltf.scene.getObjectByName('MascotRoot'),mesh=root?.getObjectByName('ImportedMesh');
     if(!root||!mesh?.isSkinnedMesh||names.some(name=>!root.getObjectByName(name))||!root.getObjectByName('HandSocket'))throw Error('Missing supplied mascot rig');
     cache.set(id,{root,restPose:gltf.parser.json.extras?.restPose||'wave',sourceModel:gltf.parser.json.extras?.sourceModel});return true;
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
function idFromRoot(source,dimensions){
 const model=source.sourceModel;
 if(model===2)return 'base';
 if(model===5)return 'glasses';
 if(model===7)return 'hat';
 // Compatibility for callers that supply a decoded asset without metadata.
 const ratio=dimensions.z/dimensions.y;
 if(ratio<.24)return 'hat';
 if(ratio<.29)return 'base';
 if(ratio>.36&&ratio<.39)return 'glasses';
 return null;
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
 // The supplied cat scans have a particularly shallow skull, even when
 // their sweater is volumetric. Reconstruct head depth locally, not by
 // scaling the entire figure (which also distorts feet and accessories).
 // X/Y and the original UV coordinates remain unchanged.
 const position=mesh.geometry.attributes.position;
 const rearWeights=new Float32Array(position.count);
 const ginger=idFromRoot(source,dimensions);
 if(ginger){
   const kind=ginger;
   const neck=root.getObjectByName('Head').getWorldPosition(new T.Vector3()).y;
   const smooth=(a,b,x)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
   const center=kind==='base'?.03:kind==='hat'?-.015:0;
   for(let i=0;i<position.count;i++){
     const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
     const blend=smooth(neck-.02,neck+.22,y);
     const top=1-smooth(1.47,1.70,y);
     let depth;
     if(kind==='glasses'){
       const factor=T.MathUtils.lerp(1.04,3.0,blend*top);
       depth=(z-center)*factor+center-.035*blend*top;
     }else{
       // Inflate the head shell smoothly along its depth instead of multiplying
       // nose/eye relief. The target roundness comes from the scientist model.
       const classic=kind==='base',cx=classic?.06:.035,cy=classic?1.22:1.15,rx=classic?.47:.49,ry=classic?.36:.35;
       const core=smooth(neck+.02,neck+.17,y)*(1-smooth(1.43,1.65,y));
       const ell=Math.sqrt(Math.max(0,1-Math.pow((x-cx)/rx,2)-Math.pow((y-cy)/ry,2)));
       depth=center+(z-center)*1.13+core*(classic?.175:.10)*ell*Math.tanh((z-center)/.035)-.025*core;
       if(classic){
         const rear=core*(1-smooth(center-.035,center+.005,z))*(1-smooth(.70,1.03,Math.abs((x-cx)/rx)));
         depth=T.MathUtils.lerp(depth,center-.275*ell-.025,rear);rearWeights[i]=rear;
       }
     }
     position.setXYZ(i,x,y,depth);
     // The scientist's original tail is a disconnected mesh island. Seat its root in the coat.
     if(kind==='glasses'&&x<-.035&&z<-.195&&y>.45&&y<.77){
       position.setX(i,x+.065);position.setZ(i,depth+.115);
     }
   }
   position.needsUpdate=true;
   mesh.geometry.computeVertexNormals();
   // Analytic normals across the repaired rear skull prevent UV seams and
   // the original projected eye grooves from reappearing as dark dents.
   if(kind==='base'){
     const normals=mesh.geometry.attributes.normal,originalNormal=new T.Vector3(),rounded=new T.Vector3();
     for(let i=0;i<position.count;i++){
       const w=rearWeights[i];if(w<.001)continue;
       originalNormal.fromBufferAttribute(normals,i);
       rounded.set((position.getX(i)-.06)/(.47*.47),(position.getY(i)-1.22)/(.36*.36),(position.getZ(i)-center+.025)/(.275*.275)).normalize();
       originalNormal.lerp(rounded,w).normalize();normals.setXYZ(i,originalNormal.x,originalNormal.y,originalNormal.z);
     }
     normals.needsUpdate=true;
   }
   mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();
 }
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
 if(source.sourceModel!==2&&source.sourceModel!==5)addRoundedTail(root,bones.Tail,source.sourceModel);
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
 return {g,...pose,silhouetteWidth:Math.max(silhouetteWidth,1.05),handSocket:root.getObjectByName('HandSocket'),applyPose};
}

// One gently curved, tapered tail silhouette in the same scale as the scientist.
// The base starts inside the coat, and the whole tail follows its existing rig joint.
function addRoundedTail(root,bone,model){
 root.updateMatrixWorld(true);
 const origin=root.worldToLocal(bone.getWorldPosition(new T.Vector3()));
 const ginger=model===7,back=model===6||model===3?-.29:model===4?-.24:-.16;
 const points=[[0,.43,back+.08],[0,.43,back-.08],[-.07,.46,back-.23],[-.19,.58,back-.31],[-.31,.72,back-.27],[-.39,.76,back-.16]];
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p).sub(origin)),false,'centripetal');
 const segments=32,sides=16,frames=curve.computeFrenetFrames(segments,false),vertices=[],indices=[],uv=[];
 for(let i=0;i<=segments;i++){
   const t=i/segments,center=curve.getPointAt(t),r=.068*(1-.28*t)*Math.sqrt(Math.max(.001,1-Math.pow(Math.max(0,(t-.82)/.18),2)));
   for(let j=0;j<=sides;j++){
     const a=j/sides*Math.PI*2,v=center.clone().addScaledVector(frames.normals[i],Math.cos(a)*r).addScaledVector(frames.binormals[i],Math.sin(a)*r);
     vertices.push(v.x,v.y,v.z);uv.push(j/sides,t);
     if(i<segments&&j<sides){const k=i*(sides+1)+j,l=k+sides+1;indices.push(k,l,k+1,l,l+1,k+1);}
   }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:ginger?'#db936b':model===4?'#858ba4':model===1?'#8c8d94':'#a6a8b5',roughness:.84,side:T.DoubleSide}));
 mesh.name='RoundedTail';mesh.castShadow=true;mesh.receiveShadow=true;bone.add(mesh);
}
