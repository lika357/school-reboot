import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';

const cache=new Map(),pending=new Map();
export async function prepareMascot(pet){
 const id=pet==='ginger'?'ginger':'gray';
 if(cache.has(id))return true;
 if(!pending.has(id)){
   pending.set(id,new GLTFLoader().loadAsync('/assets/mascot-'+id+'.glb').then(gltf=>{
     const root=gltf.scene.getObjectByName('MascotRoot');
     if(!root)throw Error('Missing mascot root');
     for(const name of ['Torso','Head','ArmL','ArmR','LegL','LegR','EyeL','EyeR','Mouth','Smile','Tail'])if(!root.getObjectByName(name))throw Error('Incomplete mascot rig: '+name);
     cache.set(id,root);return true;
   }).catch(error=>{console.warn('Mascot asset unavailable:',error);return false;}).finally(()=>pending.delete(id)));
 }
 return pending.get(id);
}
export function hasMascot(pet){return cache.has(pet==='ginger'?'ginger':'gray');}

export function createMascot(data){
 const id=data.pet==='ginger'?'ginger':'gray',source=cache.get(id);
 const gear=data.equipped||null;
 if(!source){
   // Never show the old primitive model if the new asset cannot load.
   const g=new T.Group(),torso=new T.Group(),head=new T.Group(),arms=[new T.Group(),new T.Group()],legs=[new T.Group(),new T.Group()],tailPivot=new T.Group(),eyes=[new T.Group(),new T.Group()],mouth=new T.Group(),smileMesh=new T.Group();
   g.add(torso,...legs,tailPivot);torso.add(head,...arms);head.add(...eyes,mouth,smileMesh);
   const texture=new T.TextureLoader().load('/assets/pet-'+id+'.webp');texture.colorSpace=T.SRGBColorSpace;
   const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));sprite.position.set(0,.92,0);sprite.scale.set(1.05,1.85,1);g.add(sprite);
   return {g,head,torso,arms,legs,tailPivot,eyes,mouth,smileMesh,ears:[],eyeRest:1};
 }
 const g=source.clone(true),materials=new Map(),geos=new Map();
 g.traverse(o=>{
   if(!o.isMesh)return;
   if(!geos.has(o.geometry))geos.set(o.geometry,o.geometry.clone());
   o.geometry=geos.get(o.geometry);
   const copy=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m);};
   o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);
   o.castShadow=true;o.receiveShadow=true;
 });
 const get=name=>g.getObjectByName(name);
 for(const [name,value] of [['GearHat','hat'],['GearGlasses','glasses'],['GearScarf','scarf'],['GearBag','bag'],['GearSport','sport']]){const group=get(name);if(group)group.visible=gear===value;}
 const polo=get('GearPoloDetail');if(polo)polo.visible=!gear;
 const palette=gear==='hat'?{sweater:'#bc3844',bottoms:'#bf3946',trim:'#f9eee2',stitches:'#a53842'}:
  gear==='glasses'?{sweater:'#f1f0e2',bottoms:'#637687',trim:'#d9e3dd',stitches:'#b4c4bf'}:
  gear==='bag'?{sweater:'#e7eddc',bottoms:'#4f7f78',trim:'#bccfbc',stitches:'#abc1a9'}:
  gear==='sport'?{sweater:'#1f8d62',bottoms:'#4d615d',trim:'#dceab7',stitches:'#29855b'}:null;
 if(palette) for(const [original,m] of materials){
   const key=({'Outfit sweater':'sweater','Outfit bottoms':'bottoms','Clothing trim':'trim','Knit stitches':'stitches'})[original.name];
   if(key)m.color.set(palette[key]);
 }
 const head=get('Head'),torso=get('Torso'),mouth=get('Mouth'),smileMesh=get('Smile');
 mouth.visible=false;smileMesh.visible=true;
 const arms=[get('ArmL'),get('ArmR')];arms[0].rotation.z=-.12;arms[1].rotation.z=.12;
 return {g,head,torso,arms,legs:[get('LegL'),get('LegR')],tailPivot:get('Tail'),eyes:[get('EyeL'),get('EyeR')],mouth,smileMesh,ears:[get('EarL'),get('EarR')].filter(Boolean),eyeRest:.72};
}
