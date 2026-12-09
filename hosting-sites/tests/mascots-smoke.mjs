import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {GLTFLoader} from '../public/vendor/loaders/GLTFLoader.js';
import * as T from '../public/vendor/three.module.min.js';
import {mascotKey,mascotKeys,availableWardrobe} from '../public/mascot-assets.js';
import {createRiggedMascot,frameMascotCamera} from '../public/mascots.js';
const require=createRequire(import.meta.url);
const {d}=await new Promise(resolve=>require('../public/vendor/draco/draco_decoder.js')({onModuleLoaded:d=>resolve({d})}));
const expectedSources={'gray':6,'ginger':2,'gray-hat':3,'ginger-hat':7,'gray-glasses':1,'ginger-glasses':5,'gray-sport':4};
// Ratios measured from the exact seven user-supplied source GLBs before optimization.
const sourceRatios={'gray':[.6693,.4201],'ginger':[.5832,.2549],'gray-glasses':[.6227,.3293],'ginger-glasses':[.4754,.3747],'gray-hat':[.8083,.4782],'ginger-hat':[.5968,.2132],'gray-sport':[.5719,.4639]};
// Real self-contained Draco payloads, decoded with the same library as the web.
const adapter={preload(){return this;},decodeDracoFile(buffer,success,attrs,types,color,fail){
 let db,mesh,dec;
 try{
 db=new d.DecoderBuffer();mesh=new d.Mesh();dec=new d.Decoder();
 db.Init(new Int8Array(buffer),buffer.byteLength);const status=dec.DecodeBufferToMesh(db,mesh);assert.ok(status.ok(),status.error_msg());
 const geom=new T.BufferGeometry(),face=new d.DracoInt32Array(),index=new Uint16Array(mesh.num_faces()*3);
 assert.ok(mesh.num_points()<65536&&mesh.num_faces()>24000);
 for(let i=0;i<mesh.num_faces();i++){dec.GetFaceFromMesh(mesh,i,face);for(let c=0;c<3;c++)index[i*3+c]=face.GetValue(c);}
 geom.setIndex(new T.BufferAttribute(index,1));d.destroy(face);
 for(const [name,id] of Object.entries(attrs)){
  const a=dec.GetAttributeByUniqueId(mesh,id),size=a.num_components(),joint=name==='skinIndex',arr=joint?new d.DracoInt32Array():new d.DracoFloat32Array();
  if(joint)dec.GetAttributeInt32ForAllPoints(mesh,a,arr);else dec.GetAttributeFloatForAllPoints(mesh,a,arr);
  const values=joint?new Uint8Array(arr.size()):new Float32Array(arr.size());
  for(let i=0;i<values.length;i++)values[i]=arr.GetValue(i);
  d.destroy(arr);geom.setAttribute(name,new T.BufferAttribute(values,size));
 }
 success(geom);
 }catch(e){fail(e);}finally{for(const obj of [db,mesh,dec])if(obj)d.destroy(obj);}
}};
const worker=(await import('../dist/server/index.js')).default;
const sha=new Set();
for(const key of mascotKeys){
 const file='mascot-'+key+'.glb',bytes=await readFile(new URL('../public/assets/'+file,import.meta.url));
 const response=await worker.fetch(new Request('https://school.test/assets/'+file+'?v=49'),{});
 assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'model/gltf-binary');
 assert.ok(Buffer.from(await response.arrayBuffer()).equals(bytes));
 const n=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+n)),body=bytes.subarray(28+n);
 assert.equal(doc.extras.sourceModel,expectedSources[key]);assert.match(doc.extras.source_sha256,/^[a-f0-9]{64}$/);sha.add(doc.extras.source_sha256);
 assert.equal(doc.skins[0].joints.length,8);assert.equal(doc.images.length,3);assert.ok(bytes.length<900000);
 // Test file has textures removed solely for Node's lack of a DOM image decoder.
 // All originals are independently checked for valid embedded JPEGs.
 for(const im of doc.images){const v=doc.bufferViews[im.bufferView];assert.equal(im.mimeType,'image/jpeg');assert.equal(body.readUInt16BE(v.byteOffset),0xffd8);}
 const thumbnail=await worker.fetch(new Request('https://school.test/assets/pet-'+key+'.webp?v=49'),{});
 assert.equal(thumbnail.status,200);
 doc.materials=[{name:'Geometry test'}];delete doc.images;delete doc.textures;delete doc.samplers;
 let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
 const header=Buffer.alloc(20),bheader=Buffer.alloc(8);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+body.length,8);header.writeUInt32LE(json.length,12);header.write('JSON',16);bheader.writeUInt32LE(body.length);bheader.write('BIN\0',4);
 const test=Buffer.concat([header,json,bheader,body]);
 const result=await new Promise((ok,fail)=>new GLTFLoader().setDRACOLoader(adapter).parse(test.buffer.slice(test.byteOffset,test.byteOffset+test.byteLength),'',ok,fail));
 const root=result.scene.getObjectByName('MascotRoot'),mesh=root.getObjectByName('ImportedMesh');assert.ok(mesh.isSkinnedMesh);
 const {skinIndex,skinWeight,position}=mesh.geometry.attributes;
 mesh.geometry.computeBoundingBox();const dims=mesh.geometry.boundingBox.getSize(new T.Vector3());
 assert.ok(Math.abs(dims.x/dims.y-sourceRatios[key][0])<.001,'source width proportion '+key);
 assert.ok(Math.abs(dims.z/dims.y-sourceRatios[key][1])<.001,'source depth proportion '+key);
 assert.equal(skinIndex.count,position.count);assert.equal(skinWeight.count,position.count);
 for(let i=0;i<position.count;i++){let sum=0;for(let j=0;j<4;j++){const v=skinIndex.array[i*4+j],w=skinWeight.array[i*4+j];assert.ok(v>=0&&v<8&&Number.isFinite(w)&&w>=0);sum+=w;}assert.ok(Math.abs(sum-1)<.0001);}
 const a=createRiggedMascot({root,restPose:doc.extras.restPose,sourceModel:doc.extras.sourceModel}),b=createRiggedMascot({root,restPose:doc.extras.restPose,sourceModel:doc.extras.sourceModel});
 const worldRoot=a.g.getObjectByName('MascotRoot');
 assert.equal(worldRoot.scale.x,root.scale.x);assert.equal(worldRoot.scale.y,root.scale.y);assert.ok(worldRoot.scale.z>=root.scale.z);
 assert.equal(worldRoot.scale.z,root.scale.z,'no global depth distortion');
 const reshaped=a.g.getObjectByName('ImportedMesh').geometry;
 const changed=reshaped.attributes.position;
 const repaired=['ginger','ginger-hat','ginger-glasses'].includes(key);
 for(let i=0;i<position.count;i++){const tail=key==='ginger-glasses'&&position.getX(i)<-.035&&position.getZ(i)<-.195&&position.getY(i)>.45&&position.getY(i)<.77;assert.ok(Math.abs(changed.getX(i)-position.getX(i)-(tail?.065:0))<1e-6&&Math.abs(changed.getY(i)-position.getY(i))<1e-6,'front proportions preserved outside tail repair');}
 if(!['ginger','ginger-glasses'].includes(key)){const tail=worldRoot.getObjectByName('RoundedTail');assert.ok(tail?.isMesh&&tail.parent.name==='Tail'&&tail.geometry.attributes.position.count>400);}
 if(repaired){const depth=geometry=>{const p=geometry.attributes.position;let min=Infinity,max=-Infinity;for(let i=0;i<p.count;i++)if(p.getY(i)>1.12&&p.getY(i)<1.40){min=Math.min(min,p.getZ(i));max=Math.max(max,p.getZ(i));}return max-min;};assert.ok(depth(reshaped)>depth(mesh.geometry)*1.5,'locally fuller head '+key);}

 const aMesh=a.g.getObjectByName('ImportedMesh'),bMesh=b.g.getObjectByName('ImportedMesh');
 assert.notEqual(aMesh.skeleton.bones[2],bMesh.skeleton.bones[2]);assert.notEqual(aMesh.skeleton.bones[2],mesh.skeleton.bones[2]);
 a.head.rotation.y=.15;a.legs[0].rotation.x=.45;a.arms[1].rotation.x=-1.2;a.applyPose();
 assert.ok(aMesh.skeleton.bones[2].quaternion.angleTo(bMesh.skeleton.bones[2].quaternion)>.04);
 a.g.updateMatrixWorld(true);aMesh.skeleton.update();const v=new T.Vector3();for(let i=0;i<position.count;i+=151){aMesh.getVertexPosition(i,v);assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z));assert.ok(v.length()<3);}
 // In an avatar showcase all vertices keep exactly their local coordinates
 // even at the strongest presentation pose; scaling is never applied.
 const show=createRiggedMascot({root,restPose:doc.extras.restPose,sourceModel:doc.extras.sourceModel},undefined,undefined,{preserveShape:true});
 const showMesh=show.g.getObjectByName('ImportedMesh');
 show.head.rotation.set(.7,.5,.5);show.torso.position.y=.12;show.arms[0].rotation.x=-1.5;show.legs[0].rotation.x=-1.4;show.applyPose();show.g.rotation.y=.4;
 show.g.updateMatrixWorld(true);showMesh.skeleton.update();const baseVertex=new T.Vector3(),posedVertex=new T.Vector3();
 for(let i=0;i<position.count;i++){baseVertex.fromBufferAttribute(showMesh.geometry.attributes.position,i);showMesh.getVertexPosition(i,posedVertex);assert.ok(baseVertex.distanceTo(posedVertex)<.00001,'showcase deformation '+key);}
 const camera=new T.OrthographicCamera(-1,1,1,-1,.05,30);
 for(const [w,h] of [[320,540],[390,400],[430,260],[800,390],[1280,720]]){
   assert.ok(frameMascotCamera(camera,w,h,'wardrobe',show.silhouetteWidth));
   const middle=camera.localToWorld(new T.Vector3(0,0,-5));
   const horizontal=camera.localToWorld(new T.Vector3(.5,0,-5));
   const vertical=camera.localToWorld(new T.Vector3(0,.5,-5));
   const mid=middle.project(camera),x=horizontal.project(camera),y=vertical.project(camera);
   const px=Math.abs(x.x-mid.x)*w/2,py=Math.abs(y.y-mid.y)*h/2;
   assert.ok(Math.abs(px/py-1)<.000001,'nonuniform projection '+w+'x'+h);
   for(let i=0;i<position.count;i+=29){showMesh.getVertexPosition(i,posedVertex).applyMatrix4(showMesh.matrixWorld).project(camera);assert.ok(Math.abs(posedVertex.x)<1.001&&Math.abs(posedVertex.y)<1.001,'cropped model '+key+' '+w+'x'+h);}
 }
 console.log('OK: exact supplied asset, local depth correction and rigid showcase at five screen sizes:',key);
 console.log('OK:',key,bytes.length,'bytes,',position.count,'vertices, real skinned mesh and independent pose');
}
assert.equal(sha.size,7);assert.equal(mascotKey('ginger','bag'),'ginger-glasses');assert.equal(mascotKey('gray','sport'),'gray-sport');
assert.equal(mascotKey('ginger','sport'),'ginger-glasses');assert.equal(mascotKey('ginger',null),'ginger-glasses');assert.equal(mascotKey('ginger','scarf'),'ginger');assert.equal(mascotKey('gray','scarf'),'gray');
console.log('OK: all seven distinct supplied source assets, Draco textures, pose isolation, old wardrobe aliases.');
