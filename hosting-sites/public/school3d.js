import {isLearningRoom,hasStations,isTestRoom,stationPage,roomTitle,roomDestination,mountStudyDialog} from './lab-game.js';
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/geometries/RoundedBoxGeometry.js';
import {createMascot as createCat,hasMascot,prepareMascot,frameMascotCamera} from './mascots.js?v=62';
export {prepareMascot};

const FIRST=['board','desk','window','cabinet','study'];
const SECOND=['books','media-desk','pc1','pc2','pc3','reading'];
const descriptions={
 board:'На доске глубокая трещина. Замени повреждённую поверхность, чтобы снова можно было писать.',
 desk:'Парта покосилась, ножка сломана. Восстанови рабочее место ученика.',
 window:'Стекло треснуло, рама повреждена. Верни свет в класс.',
 cabinet:'Дверца шкафа слетела с петли. Почини шкаф и разложи учебники.',
 study:'Оборудуй учительское место, добавь свет и украшения.',
 books:'Верни книги на пустые полки библиотеки.',
 'media-desk':'Восстанови три стола в компьютерной зоне.',
 pc1:'Установи первый компьютер, монитор и клавиатуру.',
 pc2:'Установи второй компьютер, монитор и клавиатуру.',
 pc3:'Установи третий компьютер, монитор и клавиатуру.',
 reading:'Собери уютный уголок чтения с креслом и светом.',
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const X=6.4,Z=5.15,R=.34;
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const p2=(x,z)=>new T.Vector2(x,z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const color=(value)=>new T.Color(value);
function texCanvas(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');draw(ctx,w,h);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function makeTextures(){
 const wall=texCanvas(256,256,(c,w,h)=>{c.fillStyle='#f8f2df';c.fillRect(0,0,w,h);for(let i=0;i<4000;i++){const x=(i*67+i*i)%w,y=(i*113+Math.floor(i/17))%h;c.fillStyle=i%2?'#9b8e7710':'#ffffff30';c.fillRect(x,y,1,1);}});
 const chalk=texCanvas(512,256,(c,w,h)=>{c.fillStyle='#244e44';c.fillRect(0,0,w,h);for(let i=0;i<100;i++){c.strokeStyle='#b9e4d009';c.beginPath();c.moveTo((i*37)%w,(i*19)%h);c.lineTo((i*37)%w+80,(i*19)%h+8);c.stroke();}c.font='bold 34px sans-serif';c.fillStyle='#e7e9d8';c.fillText('АЛГЕБРА',33,80);c.font='26px sans-serif';c.fillText('3x + 6 = 15',45,137);c.fillText('x = 3',45,181);c.font='19px sans-serif';c.fillStyle='#cedcc7';c.fillText('Уравнения',320,61);c.beginPath();c.moveTo(319,72);c.lineTo(460,72);c.strokeStyle='#d9e3ce';c.lineWidth=1.5;c.stroke();c.fillText('Проверка:',320,114);c.font='18px sans-serif';c.fillText('3 · 3 + 6 = 15',320,148);});
 const crack=texCanvas(512,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.lineWidth=5;c.strokeStyle='#0c1c19';c.beginPath();c.moveTo(215,0);c.lineTo(198,45);c.lineTo(242,87);c.lineTo(211,142);c.lineTo(275,192);c.lineTo(255,256);c.moveTo(242,87);c.lineTo(320,55);c.lineTo(380,90);c.moveTo(211,142);c.lineTo(150,166);c.lineTo(124,229);c.stroke();c.lineWidth=1.5;c.strokeStyle='#d2dacf';c.stroke();});
 const poster=(title,lines,bg)=>texCanvas(256,320,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle='#174c44';c.font='bold 23px sans-serif';c.fillText(title,18,40);c.fillStyle='#5e7768';c.font='18px sans-serif';lines.forEach((s,i)=>c.fillText(s,18,82+i*36));c.fillStyle='#1da56b';c.beginPath();c.arc(207,275,24,0,Math.PI*2);c.fill();c.strokeStyle='white';c.lineWidth=4;c.beginPath();c.moveTo(195,275);c.lineTo(204,284);c.lineTo(220,265);c.stroke();});
 const loader=new T.TextureLoader();
 const realWood=loader.load('/assets/school-beech.webp');realWood.colorSpace=T.SRGBColorSpace;realWood.anisotropy=4;
 const realFloor=loader.load('/assets/school-parquet.webp');realFloor.colorSpace=T.SRGBColorSpace;realFloor.wrapS=realFloor.wrapT=T.RepeatWrapping;realFloor.repeat.set(3.1,2.7);realFloor.anisotropy=4;
 return {floor:realFloor,wood:realWood,wall,chalk,crack,poster};
}
function sceneMat(col,opts={}){return new T.MeshStandardMaterial({color:col,roughness:.78,metalness:0,...opts});}
class Room {
 constructor(scene,room,data,session={}){
  this.scene=scene;this.room=room;this.data=data;this.session=session;this.windowControls=new Map();this.done=id=>data.items.includes(id);this.targets=new Map();this.collisions=[];this.pickables=[];
  this.tex=makeTextures();this.materials={
   white:sceneMat('#f9f5e9',{map:this.tex.wall,roughness:.93,bumpMap:this.tex.wall,bumpScale:.005}),mint:sceneMat('#bdcfc1',{roughness:.91}),trim:sceneMat('#f0eee3',{roughness:.57}),dark:sceneMat('#5c625b'),metal:sceneMat('#66736c',{metalness:.23,roughness:.52}),
   wood:sceneMat('#f6e8d2',{map:this.tex.wood,roughness:.63}),woodDark:sceneMat('#9b7856',{roughness:.68}),woodLight:sceneMat('#f6e5ca',{map:this.tex.wood,roughness:.69}),green:sceneMat('#638776',{roughness:.68}),teal:sceneMat('#568478',{roughness:.65}),
   glass:sceneMat('#d7efff',{roughness:.16,metalness:.02,transparent:true,opacity:.12,depthWrite:false}),broken:sceneMat('#b4c4c6',{transparent:true,opacity:.30,depthWrite:false}),
   dusty:sceneMat('#976e50'),screen:sceneMat('#213d45',{emissive:'#11444c',emissiveIntensity:.35}),paper:sceneMat('#fef8de'),
  };
  this.base=new T.Group();scene.add(this.base);this.construct();
 }
 box(w,h,d,x,y,z,mat,parent=this.base,shadow=true){
   const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 }
 rounded(w,h,d,x,y,z,mat,parent=this.base,radius=.035){
   const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(radius,w/3,h/3,d/3)),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
 }
 tube(a,b,r,mat,parent=this.base){
   const A=vec(...a),B=vec(...b),dir=B.clone().sub(A);
   const o=new T.Mesh(new T.CylinderGeometry(r,r,dir.length(),12,1),mat);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(vec(0,1,0),dir.normalize());o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
 }
 chair(x,z,parent,rotation=0){
   const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;parent.add(g);
   const m=this.materials,legs=m.metal,rubber=sceneMat('#3c4642',{roughness:.95});
   const seat=this.rounded(.52,.065,.51,0,.52,0,m.woodLight,g,.030);seat.rotation.x=-.04;
   const back=this.rounded(.51,.32,.060,0,.87,.24,m.woodLight,g,.030);back.rotation.x=.10;
   // Four slightly splayed powder-coated steel tubes and a curved back support.
   for(const side of [-1,1]){
     this.tube([side*.20,.52,-.17],[side*.25,.06,-.22],.025,legs,g);
     this.tube([side*.20,.52,.18],[side*.25,.06,.24],.025,legs,g);
     this.tube([side*.20,.46,.17],[side*.198,.99,.25],.022,legs,g);
     this.tube([side*.20,.35,-.18],[side*.20,.35,.19],.018,legs,g);
     for(const a of [-1,1])this.rounded(.065,.065,.065,side*.25,.033,a*.23,rubber,g,.012);
   }
   for(const x of [-.16,.16])this.sphere(.012,x,.91,.201,legs,g,1,.75,.3);
   return g;
 }
 sphere(r,x,y,z,mat,parent=this.base,sx=1,sy=1,sz=1){const obj=new T.Mesh(new T.SphereGeometry(r,16,12),mat);obj.scale.set(sx,sy,sz);obj.position.set(x,y,z);obj.castShadow=true;obj.receiveShadow=true;parent.add(obj);return obj;}
 group(x=0,z=0){const g=new T.Group();g.position.set(x,0,z);this.base.add(g);return g;}
 block(x,z,w,d){this.collisions.push({x,z,w,d});}
 mark(id,group,position,approach,labelY=1.6){
    const target={id,group,x:approach[0],z:approach[1],point:vec(position[0],labelY,position[1])};
    this.targets.set(id,target);
    group.traverse(o=>{if(o.isMesh){o.userData.target=id;this.pickables.push(o);}});

 }
 plane(w,h,x,y,z,map,parent=this.base,ry=0){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide}));mesh.position.set(x,y,z);mesh.rotation.y=ry;parent.add(mesh);return mesh;
 }
 construct(){
   const m=this.materials,b=(...args)=>this.box(...args);
   const floor=b(13.45,.22,10.95,0,-.12,0,sceneMat('#fff5df',{map:this.tex.floor,roughness:.74,bumpMap:this.tex.floor,bumpScale:.007}),this.base,false);this.floor=floor;
   b(13.45,.25,.16,0,.1,5.42,m.trim);b(.15,.25,10.9,-6.67,.1,0,m.trim);b(.15,.25,10.9,6.67,.1,0,m.trim);
   // Enclosed rooms when seen at eye level; selectively remove near walls in overview.
   this.walls={back:new T.Group(),front:new T.Group(),left:new T.Group(),right:new T.Group()};
   Object.values(this.walls).forEach(w=>this.base.add(w));
   const wall=(g,w,d,x,z)=>{
     b(w,2.18,d,x,2.47,z,m.white,g,false);
     b(w,1.38,d,x,.69,z,m.mint,g,false);
     b(w+.025,.085,d+.075,x,1.39,z,m.trim,g,false);
     b(w+.025,.14,d+.075,x,.09,z,m.dark,g,false);
   };
   wall(this.walls.back,11.23,.24,-1.135,-5.43);
   wall(this.walls.back,.72,.24,6.39,-5.43);
   b(1.58,.82,.24,5.23,3.15,-5.43,m.white,this.walls.back,false);
   wall(this.walls.front,13.50,.24,0,5.43);
   {
     wall(this.walls.left,.24,7.36,-6.7,-1.67);wall(this.walls.left,.24,1.76,-6.7,4.47);
     b(.24,.91,1.58,-6.7,3.10,2.8,m.white,this.walls.left,false);
   }
   b(.24,1.10,10.7,6.7,.55,0,m.mint,this.walls.right,false);
   b(.27,.09,10.7,6.57,1.1,0,m.trim,this.walls.right,false);
   b(.24,.35,10.7,6.7,3.44,0,m.white,this.walls.right,false);
   for(const [z,d] of [[-5.06,.56],[-1.78,.76],[1.68,.76],[5.06,.56]]){
     b(.24,2.18,d,6.7,2.19,z,m.white,this.walls.right,false);
   }
   // An original photographic campus panorama sits beyond the right wall. All three openings share the scene.
   const landscape=new T.TextureLoader().load('/assets/classroom-courtyard.webp');
   landscape.colorSpace=T.SRGBColorSpace;landscape.anisotropy=4;
   this.exterior=new T.Group();this.base.add(this.exterior);
   const vista=new T.Mesh(new T.PlaneGeometry(38,15),new T.MeshBasicMaterial({map:landscape,toneMapped:false,side:T.DoubleSide}));
   vista.position.set(13.2,1.9,0);vista.rotation.y=-Math.PI/2;this.exterior.add(vista);
   // Three framed windows, with wide sills and solid wall between them.
   for(const z of [-3.5,-.05,3.38]){
     this.window(z,z===-.05&&this.room==='classroom'?'window':null);
     b(.24,.18,2.82,6.46,3.34,z,m.trim,this.walls.right,false);
   }
   // Soft golden daylight, fanning out from window openings across the real floor.
   const daylight=texCanvas(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);const grd=c.createRadialGradient(128,128,25,128,128,124);grd.addColorStop(0,'rgba(255,235,174,0.42)');grd.addColorStop(.70,'rgba(255,239,190,0.20)');grd.addColorStop(1,'rgba(255,239,190,0)');c.fillStyle=grd;c.fillRect(0,0,w,h);});
   for(const z of [-3.35,.13,3.56]){const light=new T.Mesh(new T.PlaneGeometry(5.3,2.85),new T.MeshBasicMaterial({map:daylight,transparent:true,depthWrite:false,opacity:.75,toneMapped:false}));light.rotation.x=-Math.PI/2;light.rotation.z=-.12;light.position.set(3.72,.004,z);this.base.add(light);}
   this.ceiling=new T.Group();this.base.add(this.ceiling);
   b(13.45,.14,10.82,0,3.65,0,sceneMat('#e9ede3'),this.ceiling,false);
   // Recessed beams and classroom LED fixtures, visible from inside.
   for(const z of [-3.5,0,3.5]){
     b(13.35,.13,.16,0,3.50,z,m.trim,this.ceiling,false);
     for(const x of [-3.2,3.2]){
       b(2.4,.09,.38,x,3.43,z,m.trim,this.ceiling,false);
       b(2.27,.045,.30,x,3.36,z,sceneMat('#fffae7',{emissive:'#fff1d2',emissiveIntensity:1.0}),this.ceiling,false);
     }
   }
   // Display boards on both side and rear walls, with frames and original artwork.
   const notice=this.tex.poster('РАСПИСАНИЕ',['09:00  Алгебра','10:00  Русский','11:00  История'],'#f7eed6');
   b(.075,1.32,1.85,-6.51,2.42,.9,m.woodDark,this.walls.left,false);
   this.plane(1.74,1.20,-6.46,2.42,.9,notice,this.walls.left,Math.PI/2);
   const classNotice=this.tex.poster('НАШ КЛАСС',['Учимся вместе','Помогаем друг','другу'],'#e2efe1');
   b(1.6,1.4,.075,1.3,2.4,5.25,m.woodDark,this.walls.front,false);
   this.plane(1.49,1.28,1.3,2.4,5.2,classNotice,this.walls.front,Math.PI);
   this.door();this.labDoor();
   const wallPoster=this.tex.poster(this.room==='classroom'?'УЧИМСЯ':['ЧИТАЕМ','И ТВОРИМ'][0],this.room==='classroom'?['Знай · Думай','Проверяй','Не сдавайся']:['Читай','Исследуй','Создавай'],'#e8efd5');
   b(1.34,1.5,.055,-4.95,2.35,-5.24,m.woodDark);this.plane(1.23,1.41,-4.95,2.35,-5.20,wallPoster);
   if(this.room==='classroom') {
     this.board();
     for(const z of [-1.4,1.02,3.46])for(const x of [-3.25,.25,3.6])this.desk(x,z,x===.25&&z===1.02?'desk':null);
     this.cabinet(-5.4,-4.05);this.study();
     this.plant(5.72,4.35);this.plant(-5.85,4.4);
   } else if(isLearningRoom(this.room)){
     this.labInterior();
   } else {
     this.shelves();
     for(let i=0;i<3;i++)this.computer(-2.8+i*2.9,-2.8,i+1);
     this.reading();
     const collaboration=this.group(-2.2,1.45);
     const rug=new T.Mesh(new T.CircleGeometry(1.75,48),sceneMat('#c2d7c3'));rug.rotation.x=-Math.PI/2;rug.position.set(0,.01,0);collaboration.add(rug);
     const roundTable=new T.Mesh(new T.CylinderGeometry(.83,.83,.11,40),m.wood);roundTable.position.set(0,.83,0);roundTable.castShadow=true;collaboration.add(roundTable);
     this.box(.12,.77,.12,0,.39,0,m.metal,collaboration);this.box(.86,.06,.10,0,.07,0,m.metal,collaboration);this.box(.10,.06,.86,0,.07,0,m.metal,collaboration);
     for(const a of [-1,1]){this.box(.52,.08,.51,a*1.03,.49,0,m.woodLight,collaboration);this.box(.075,.37,.52,a*1.25,.72,0,m.teal,collaboration);for(const d of [-.18,.18])this.box(.06,.48,.06,a*1.03,.24,d,m.metal,collaboration);}
     this.box(.38,.045,.29,-.25,.91,.08,m.paper,collaboration);this.box(.33,.041,.23,.27,.91,-.14,m.green,collaboration);this.block(-2.2,1.45,2.54,1.72);
     this.plant(-5.8,4.25);this.plant(5.8,4.3);
   }
   // Pendant fixtures above the classroom, kept high to leave the view unobstructed.
   const clock=texCanvas(128,128,(c,w,h)=>{c.fillStyle='#f9f4dc';c.beginPath();c.arc(64,64,59,0,Math.PI*2);c.fill();c.strokeStyle='#315b50';c.lineWidth=7;c.stroke();c.fillStyle='#315b50';for(let i=0;i<12;i++){const a=i*Math.PI/6;c.beginPath();c.arc(64+Math.sin(a)*45,64-Math.cos(a)*45,2.4,0,Math.PI*2);c.fill();}c.strokeStyle='#263c36';c.lineWidth=4;c.beginPath();c.moveTo(64,64);c.lineTo(39,51);c.moveTo(64,64);c.lineTo(83,31);c.stroke();});
   this.plane(.65,.65,3.15,2.93,-5.27,clock);
   for(const z of [-3.5,-.05,3.38])this.radiator(z);
   b(5.1,.10,.20,0,3.31,-5.16,m.trim);b(4.9,.05,.22,0,3.24,-5.12,sceneMat('#fff8d8',{emissive:'#fff2bf',emissiveIntensity:.8}));
 }
 radiator(z){
   const g=this.group(6.39,z),white=sceneMat('#e7e8e1',{roughness:.43}),gray=sceneMat('#aeb5af',{roughness:.52});
   this.rounded(.22,.62,2.35,0,.56,0,white,g,.045);
   for(let i=0;i<18;i++)this.rounded(.09,.55,.09,-.13,.56,-1.05+i*.123,white,g,.025);
   for(let i=0;i<18;i++)this.box(.18,.012,.033,0,.878,-1.05+i*.123,gray,g,false);
   this.tube([.04,.23,-1.24],[.04,.09,-1.24],.035,gray,g);
   this.tube([.04,.69,1.18],[.04,.69,1.30],.043,gray,g);
   const valve=new T.Mesh(new T.CylinderGeometry(.062,.062,.105,12),white);valve.rotation.x=Math.PI/2;valve.position.set(.04,.69,1.31);g.add(valve);
 }
 window(z,id){
   const m=this.materials,g=this.group(6.48,z),broken=id&&!this.done(id),b=(...a)=>this.box(...a,g);
   const key='window-control-'+(z< -1?0:z<1?1:2),saved=(this.session.windows??={})[this.room+':'+key]??={opened:false,blind:false};
   for(const at of [-1.28,1.28])b(.23,2.20,.095,0,2.21,at,m.trim);
   for(const y of [1.14,3.28])b(.23,.10,2.64,0,y,0,m.trim);
   b(.22,2.19,.075,-.13,2.21,0,m.trim);b(.38,.115,2.82,-.17,1.105,0,m.woodLight);
   const fixed=b(.024,2.05,1.17,-.075,2.22,-.65,m.glass);fixed.castShadow=false;fixed.renderOrder=1;
   b(.18,.075,1.24,-.12,2.22,-.65,m.trim);
   const sash=new T.Group();sash.position.set(-.12,0,1.23);g.add(sash);
   this.box(.022,2.05,1.17,0,2.22,-.60,broken?m.broken:m.glass,sash,false);
   for(const side of [-.02,-1.2])this.rounded(.15,2.08,.07,0,2.22,side,m.trim,sash,.012);
   for(const y of [1.19,2.22,3.24])this.rounded(.15,.07,1.2,0,y,-.60,m.trim,sash,.012);
   this.rounded(.10,.18,.065,-.11,2.17,-1.15,m.metal,sash,.018);
   if(broken){
    const glassCrack=texCanvas(512,512,(c,w,h)=>{
      c.clearRect(0,0,w,h);let seed=39;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
      const cx=290,cy=255;c.strokeStyle='rgba(55,69,67,.7)';c.lineWidth=1.6;
      for(let j=0;j<13;j++){const a=j*Math.PI*2/13+rand()*.32,r=150+rand()*210;let px=cx,py=cy;c.beginPath();c.moveTo(cx,cy);for(let k=1;k<=5;k++){const x=cx+Math.cos(a)*r*k/5+(rand()-.5)*17,y=cy+Math.sin(a)*r*k/5+(rand()-.5)*17;c.lineTo(x,y);if(k>1&&rand()>.42){c.moveTo(px,py);c.lineTo(x+Math.cos(a+.75)*35,y+Math.sin(a+.75)*35);c.moveTo(x,y);}px=x;py=y;}c.stroke();}
      c.strokeStyle='rgba(255,255,255,.82)';c.lineWidth=.85;for(let j=0;j<8;j++){const a=j*Math.PI/4;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*95,cy+Math.sin(a)*95);c.stroke();}
      c.fillStyle='rgba(255,255,255,.76)';c.beginPath();c.ellipse(cx,cy,9,5,.3,0,Math.PI*2);c.fill();
    });
    this.plane(1.16,2.02,-.018,2.22,-.6,glassCrack,sash,-Math.PI/2);
   }
   const roller=sceneMat('#ede8d6',{roughness:.94});
   b(.12,.22,2.48,-.22,3.18,0,roller);b(.022,.60,.022,-.24,2.78,1.12,m.woodDark);this.sphere(.034,-.24,2.48,1.12,m.trim,g);
   const shade=new T.Group();shade.position.set(-.24,3.10,0);g.add(shade);
   this.box(.025,1.91,2.43,0,-.955,0,roller,shade,false);this.box(.07,.05,2.46,0,-1.91,0,m.trim,shade,false);
   sash.rotation.y=saved.opened&&!broken?-Math.PI*.40:0;shade.scale.y=saved.blind?1:.045;
   this.windowControls.set(key,{sash,shade,saved,broken});
   const control=new T.Group();g.add(control);
   this.mark(key,control,[6.08,z+.72],[5.3,z],1.90);
   if(id)this.mark(id,g,[6.15,z-.45],[5.3,z],2.65);
   (this.windowGroups??=[]).push(g);
 }
 updateWindows(dt){for(const {sash,shade,saved,broken} of this.windowControls.values()){const a=saved.opened&&!broken?-Math.PI*.40:0,b=saved.blind?1:.045;const f=Math.min(1,dt*6);sash.rotation.y+=(a-sash.rotation.y)*f;shade.scale.y+=(b-shade.scale.y)*f;}}
 notebook(g,x,z,y=1.073,open=true){
   const paper=sceneMat('#faf7ed'),cover=sceneMat('#426f65'),edge=sceneMat('#e1dfd3');
   this.rounded(.39,.014,.28,x,y+.007,z,cover,g,.005);
   this.rounded(.372,.021,.263,x,y+.024,z,paper,g,.005);
   const lines=texCanvas(256,192,(c,w,h)=>{c.fillStyle='#fffcf1';c.fillRect(0,0,w,h);c.lineWidth=1;for(let j=12;j<h;j+=13){c.strokeStyle='#b9ccdb';c.beginPath();c.moveTo(0,j);c.lineTo(w,j);c.stroke();}c.strokeStyle='#d3a3a0';c.beginPath();c.moveTo(27,0);c.lineTo(27,h);c.stroke();c.fillStyle='#859caa';c.font='15px cursive';c.fillText('3x + 6 = 15',37,51);c.fillText('x = 3',37,77);});
   if(open){this.plane(.37,.26,x,y+.035,z,lines,g).rotation.x=-Math.PI/2;this.box(.008,.025,.27,x,y+.028,z,edge,g);}
   else this.rounded(.38,.01,.27,x,y+.04,z,cover,g,.005);
   const penMat=sceneMat('#2b536e',{metalness:.18,roughness:.32}),tip=sceneMat('#c7ccd0',{metalness:.6,roughness:.27});
   const p1=[x+.23,y+.013,z-.11],p2=[x+.26,y+.013,z+.10];this.tube(p1,p2,.012,penMat,g);this.tube(p2,[x+.264,y+.013,z+.126],.007,tip,g);this.tube([x+.224,y+.023,z-.1],[x+.233,y+.023,z-.04],.004,tip,g);
 }
 monitor(g,screen,y=1.073,scale=1){
   const black=sceneMat('#22292b',{roughness:.38}),back=sceneMat('#363e3e',{roughness:.53}),metal=sceneMat('#889190',{metalness:.48,roughness:.33}),keys=sceneMat('#454e50',{roughness:.72});
   const frame=new T.Group();frame.position.set(0,y,-.30);frame.scale.setScalar(scale);g.add(frame);
   this.rounded(1.20,.68,.069,0,.54,0,black,frame,.024);
   this.rounded(1.12,.60,.019,0,.54,.041,back,frame,.014);
   this.plane(1.105,.585,0,.54,.053,screen,frame);
   this.rounded(.43,.29,.035,0,.021,.06,black,frame,.015);
   this.rounded(.075,.25,.085,0,.19,-.015,metal,frame,.013);
   this.sphere(.008,.53,.224,.042,sceneMat('#95e1b4',{emissive:'#65bb86',emissiveIntensity:.65}),frame);
   for(let j=0;j<9;j++)this.box(.05,.009,.006,-.24+j*.06,.24,-.039,black,frame,false);
   const keyboard=new T.Group();keyboard.position.set(0,y,.27);g.add(keyboard);
   this.rounded(.66,.026,.23,0,.013,0,black,keyboard,.015);
   for(let row=0;row<5;row++)for(let col=0;col<14;col++){
    if(row===4&&col>=4&&col<=9){if(col===4)this.rounded(.245,.009,.032,-.01,.031,.084,keys,keyboard,.004);continue;}
    this.rounded(.036,.009,.031,-.292+col*.045,.031,-.084+row*.042,keys,keyboard,.004);
   }
   const mouse=this.sphere(.077,.545,y+.032,.27,black,g,.7,.40,1.1);this.tube([.545,y+.063,.24],[.545,y+.063,.28],.006,metal,g);
   this.tube([.545,y+.013,.19],[.48,y+.013,.03],.0045,black,g);
 }
 board(){
  const m=this.materials,g=this.group(0,-5.2),b=(...a)=>this.box(...a,g);
  const frame=sceneMat('#9ea9a4',{metalness:.5,roughness:.43});this.rounded(5.56,2.2,.15,0,2.07,0,frame,g,.028);
  this.rounded(5.35,1.99,.16,0,2.07,.07,sceneMat('#315648',{roughness:.95}),g,.018);
  this.plane(5.27,1.91,0,2.07,.16,this.tex.chalk,g);
  if(!this.done('board'))this.plane(5.27,1.91,0,2.07,.167,this.tex.crack,g);
  this.rounded(5.58,.075,.27,0,.985,.18,frame,g,.018);this.tube([.75,1.038,.25],[.94,1.038,.25],.023,m.paper,g);this.rounded(.22,.037,.12,-1.7,1.042,.21,m.woodDark,g,.008);
  this.mark('board',g,[0,-4.9],[0,-3.75],2.76);
 }
 desk(x,z,id){
  const m=this.materials,g=this.group(x,z),damaged=id&&!this.done(id),b=(...a)=>this.box(...a,g);
  // Real school desks: rounded laminated plywood on tubular steel frames.
  const table=this.rounded(2.08,.085,.86,0,1.03,0,damaged?m.dusty:m.wood,g,.036);
  if(damaged)table.rotation.z=-.12;
  const edge=this.rounded(2.065,.024,.848,0,.988,0,m.woodDark,g,.010);if(damaged)edge.rotation.z=-.12;
  const rubber=sceneMat('#454c45',{roughness:.94});
  for(const a of [-.86,.86])for(const d of [-.31,.31]){
   const broken=damaged&&a>.5&&d>.1;
   this.tube([a,.987,d],[a+(broken?.16:a*.04),broken?.29:.065,d*(broken?1.12:1.04)],.032,m.metal,g);
   if(!broken)this.rounded(.082,.065,.082,a+a*.04,.036,d*1.04,rubber,g,.017);
  }
  for(const a of [-.86,.86])this.tube([a,.32,-.32],[a,.32,.32],.023,m.metal,g);
  this.tube([-.86,.79,-.32],[.86,.79,-.32],.026,m.metal,g);
  this.rounded(1.76,.14,.045,0,.83,-.32,m.wood,g,.016);
  for(const a of [-.53,.53])this.chair(a,.70,g);
  if(!damaged){
   this.notebook(g,-.45,-.04,1.073,true);this.notebook(g,.43,.015,1.073,false);
  }else{b(.30,.05,.17,.12,1.09,.29,m.woodDark);this.plane(.62,.42,.34,1.10,-.04,this.tex.crack,g).rotation.x=-Math.PI/2;}
  this.block(x,z+.24,2.12,1.38);
  if(id)this.mark(id,g,[x,z],[x+1.54,z],1.65);
 }
 cabinet(x,z){
  const m=this.materials,g=this.group(x,z),b=(...a)=>this.box(...a,g),fixed=this.done('cabinet');
  b(1.66,2.52,.82,0,1.26,0,m.woodDark);b(1.50,2.40,.75,0,1.26,.04,m.woodLight);
  for(const a of [-.40,.40]){
   const door=this.rounded(.71,2.28,.075,a,1.26,.43,m.wood,g,.023);
   if(!fixed&&a>.1){door.rotation.y=-.55;door.rotation.z=-.18;door.position.y=1.04;}
   this.tube([a+(a<0?.21:-.21),1.16,.54],[a+(a<0?.21:-.21),1.34,.54],.018,m.metal,g);
  }
  if(fixed){b(.63,.12,.43,-.26,2.58,0,m.paper);}
  this.block(x,z,1.68,.92);this.mark('cabinet',g,[x,z],[x,z+1.05],2.85);
 }
 study(){
  const m=this.materials,g=this.group(3.55,-3.72),b=(...a)=>this.box(...a,g),fixed=this.done('study');
  b(1.94,.11,.76,0,1.02,0,m.wood);for(const x of [-.82,.82])for(const z of [-.28,.28])b(.08,.98,.08,x,.49,z,m.metal);
  b(.52,.46,.5,.5,.7,0,m.woodDark);this.chair(0,-.72,g,Math.PI);
  if(fixed){b(.48,.05,.36,-.46,1.1,.04,m.paper);b(.058,.37,.058,.69,1.22,-.18,m.metal);this.sphere(.23,.69,1.48,-.18,m.green,g,1,.45,1);b(.4,.08,.30,.7,1.09,-.18,m.woodDark);}
  else{b(.45,.035,.30,-.44,1.1,.04,m.dusty);b(.3,.08,.22,.52,1.1,-.12,m.woodDark);}
  this.block(3.55,-3.86,2.0,1.55);this.mark('study',g,[3.55,-3.72],[3.55,-2.54],1.65);
 }
 shelves(){
  const m=this.materials,g=this.group(-3.15,-4.41),b=(...a)=>this.box(...a,g),fixed=this.done('books');
  b(5.2,2.75,.65,0,1.38,0,m.woodDark);
  for(let n=0;n<3;n++){const x=-1.73+n*1.73;b(1.65,2.61,.62,x,1.38,.05,m.woodLight);
   for(let k=0;k<4;k++){const y=.12+k*.65;b(1.62,.085,.78,x,y,.13,m.wood);
    for(let j=0;j<(fixed?8:(k===1&&n===0?2:0));j++){
     const palette=['#bd775f','#406e77','#dac47c','#497f62','#837d9e'],h=.35+(j%3)*.05;
     b(.15,h,.38,x-.64+j*.175,y+.05+h/2,.27,sceneMat(palette[(j+n+k)%palette.length]));}
   }
  }
  this.block(-3.15,-4.41,5.3,.8);this.mark('books',g,[-3.15,-4.3],[-5.95,-3.35],2.95);
 }
 computer(x,z,n){
  const m=this.materials,g=this.group(x,z),b=(...a)=>this.box(...a,g),fixed=this.done('media-desk');
  b(2.1,.10,.97,0,1.02,0,fixed?m.wood:m.dusty);
  for(const a of [-.88,.88])for(const d of [-.38,.38]){const leg=b(.07,.96,.07,a,.48,d,m.metal);if(!fixed&&a>.5&&d>0)leg.rotation.z=.17;}
  this.chair(0,.86,g);
  if(n===1)this.mark('media-desk',g,[x,z],[x,z+1.75],1.15);
  const pc=new T.Group();g.add(pc);const p=(...a)=>this.box(...a,pc);
  const quest=stationPage(this.data,this.session,'library').items[n-1];
  if(quest){
   const screen=texCanvas(512,280,(c,w,h)=>{
    c.fillStyle='#153e39';c.fillRect(0,0,w,h);c.fillStyle='#97e3b2';c.font='bold 24px sans-serif';c.fillText('МЕДИАКАБИНЕТ 215 · ТЕСТ '+n,18,40);
    c.fillStyle='#f8ffe9';c.font='bold 29px sans-serif';let line='',y=103;
    for(const word of quest.title.split(' ')){if(c.measureText(line+' '+word).width>460&&line){c.fillText(line,20,y);line=word;y+=34;}else line+=(line?' ':'')+word;}c.fillText(line,20,y);
    c.fillStyle=quest.done?'#aaf1a0':'#f6d88c';c.font='bold 23px sans-serif';c.fillText(quest.done?'✓ Выполнено':'+'+quest.reward+' ★ · Открыть тест',20,246);
   });
   this.monitor(pc,screen,1.073,.82);
   this.mark('lab-'+quest.id,pc,[x,z-.2],[x,z+1.75],2.65);
   this.targets.get('lab-'+quest.id).seat=vec(x,.045,z+.86);
  }else if(this.done('pc'+n)){
   const screen=texCanvas(512,280,(c,w,h)=>{c.fillStyle='#183f43';c.fillRect(0,0,w,h);c.fillStyle='#64c59c';c.fillRect(12,13,488,46);c.fillStyle='#fffcec';c.font='bold 23px sans-serif';c.fillText('ШКОЛА 215 · ЖУРНАЛ',22,44);c.font='18px sans-serif';c.fillText('Учебные материалы',24,98);for(let i=0;i<5;i++){c.fillStyle='#477c6f';c.fillRect(24,118+i*27,100+i*25,11);}});this.monitor(pc,screen,1.073,.82);
  }else{
   const ghost=sceneMat('#86ab9c',{transparent:true,opacity:.34});p(.82,.55,.09,0,1.53,-.2,ghost);p(.08,.20,.06,0,1.17,-.2,ghost);p(.4,.035,.24,0,1.09,-.2,ghost);
  }
  this.mark('pc'+n,pc,[x,z],[x,z+1.75],1.92);
  this.block(x,z+.33,2.16,1.75);
 }
 reading(){
  const m=this.materials,g=this.group(3.75,2.55),b=(...a)=>this.box(...a,g),done=this.done('reading');
  const rug=new T.Mesh(new T.CircleGeometry(1.54,48),sceneMat(done?'#82af9c':'#b0a585'));rug.rotation.x=-Math.PI/2;rug.position.set(0,.012,0);g.add(rug);
  b(1.25,.35,1.07,0,.36,0,done?m.green:m.dusty);b(1.25,.90,.2,0,.76,-.44,done?m.green:m.dusty);b(.2,.52,1.0,-.56,.64,0,done?m.green:m.dusty);b(.2,.52,1.0,.56,.64,0,done?m.green:m.dusty);
  if(done){b(.68,.095,.54,0,.59,.05,sceneMat('#b4d7b9'));b(.95,.11,.60,-1.22,.55,0,m.wood);b(.075,.55,.075,-1.22,.27,0,m.metal);b(.38,.06,.27,-1.22,.64,0,m.paper);b(.055,1.60,.055,1.16,.8,-.25,m.metal);this.sphere(.32,1.16,1.55,-.25,sceneMat('#fff4cf',{emissive:'#eacb85',emissiveIntensity:.2}),g,1,.62,1);}
  else{b(.52,.12,.43,-.15,.59,.09,m.woodDark);}
  this.block(3.75,2.55,1.65,1.35);this.mark('reading',g,[3.75,2.55],[3.75,3.76],1.7);
 }
 plant(x,z){
   const g=this.group(x,z),pot=sceneMat('#c4ac92',{roughness:.82}),soil=sceneMat('#4a3828',{roughness:1}),stem=sceneMat('#697845',{roughness:.92});
   const planter=new T.Mesh(new T.CylinderGeometry(.31,.245,.47,36),pot);planter.position.y=.24;planter.castShadow=true;planter.receiveShadow=true;g.add(planter);
   const rim=new T.Mesh(new T.TorusGeometry(.302,.034,10,40),pot);rim.rotation.x=Math.PI/2;rim.position.y=.475;g.add(rim);
   const dirt=new T.Mesh(new T.CylinderGeometry(.278,.278,.025,32),soil);dirt.position.y=.455;g.add(dirt);
   const greens=['#3c633b','#4d814a','#69964f','#567e37','#2d5736'].map(c=>sceneMat(c,{side:T.DoubleSide,roughness:.78}));
   const leaf=(start,tip,width,index)=>{
     const A=vec(...start),B=vec(...tip),d=B.clone().sub(A),side=vec(-d.z,.05,d.x).normalize();
     const verts=[],indices=[],uv=[],n=12;
     for(let j=0;j<=n;j++){
       const t=j/n,w=Math.pow(Math.sin(Math.PI*t),.8)*width;
       const mid=A.clone().lerp(B,t);mid.y+=Math.sin(t*Math.PI)*.085;
       const L=mid.clone().addScaledVector(side,-w),R=mid.clone().addScaledVector(side,w);L.y-=w*.19;R.y-=w*.19;
       for(const P of [L,mid,R])verts.push(P.x,P.y,P.z);
       uv.push(0,t,.5,t,1,t);
       if(j<n){const k=j*3;indices.push(k,k+1,k+3,k+1,k+4,k+3,k+1,k+2,k+4,k+2,k+5,k+4);}
     }
     const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
     const o=new T.Mesh(geo,greens[index%greens.length]);o.castShadow=true;o.receiveShadow=true;g.add(o);
     const mid=A.clone().lerp(B,.50);mid.y+=.087;const vein=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([A,mid,B]),8,.004,5,false),stem);g.add(vein);
   };
   for(let i=0;i<8;i++){
     const a=i*2.39996,h=.75+(i%4)*.19,rad=.20+(i%3)*.035;
     const end=[Math.cos(a)*rad,h,Math.sin(a)*rad];this.tube([0,.46,0],end,.012,stem,g);
     for(let j=0;j<2;j++){const h2=h-.07-j*.18,dir=a+(j?1.45:-.7),start=[end[0]*(1-j*.35),h2,end[2]*(1-j*.35)],tip=[start[0]+Math.cos(dir)*(.35+j*.06),h2+.12+(i%2)*.10,start[2]+Math.sin(dir)*(.35+j*.06)];leaf(start,tip,.12+(i%3)*.018,i+j);}
   }
   this.block(x,z,.63,.63);
 }
 labInterior(){
   const m=this.materials,b=(...a)=>this.box(...a);
   const main=this.group(-.15,-5.17);
   this.rounded(5.1,1.85,.13,0,2.10,0,m.dark,main,.045);
   const poster=texCanvas(960,410,(c,w,h)=>{
     const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#123b35');g.addColorStop(1,'#245d50');c.fillStyle=g;c.fillRect(0,0,w,h);
     c.fillStyle='#87db9c';c.font='bold 34px sans-serif';c.fillText(this.room==='cases'?'КАБИНЕТ 217 · ТЕСТЫ':'КАБИНЕТ 216 · РАБОТА НАД ОШИБКАМИ',42,56);c.fillStyle='#f6ffe9';c.font='bold 60px sans-serif';c.fillText(this.room==='cases'?'РЕШАЙ И УЧИСЬ':'ИСПРАВЛЯЙ И УЧИСЬ',42,153);
     c.font='31px sans-serif';c.fillText('Выбери станцию. Реши задачу.',42,228);c.fillText(this.room==='cases'?'Тесты, назначенные учителем':'Верный ответ = 15 очков знаний',42,278);
     c.fillStyle='#b7d9c5';c.font='22px sans-serif';c.fillText('Математика · Работа над ошибками · Практика',42,365);
   });
   this.plane(4.91,1.66,0,2.1,.078,poster,main);
   this.rounded(4.95,.067,.25,0,1.18,.06,m.woodLight,main,.022);
   const positions=[[-3.4,-2.45],[1.25,-2.45],[-3.4,1.18],[1.25,1.18]];
   const skillNames={minus:'01 · СКОБКИ',transfer:'02 · ПЕРЕНОС',like:'03 · ПОДОБНЫЕ',linear:'04 · УРАВНЕНИЯ'};
   const quests=stationPage(this.data,this.session,this.room).items;
   quests.forEach((q,i)=>{
     const [x,z]=positions[i]||positions[0],g=this.group(x,z),trim=q.done?sceneMat('#8bc083',{emissive:'#5b9868',emissiveIntensity:.3}):sceneMat('#97c2ad',{emissive:'#46875f',emissiveIntensity:.12});
     this.rounded(2.4,.09,1.05,0,1.02,0,m.wood,g,.036);
     for(const a of [-1.04,1.04])for(const d of [-.40,.40])this.tube([a,.97,d],[a,.055,d],.037,m.metal,g);
     for(const a of [-1.04,1.04])this.tube([a,.31,-.40],[a,.31,.40],.025,m.metal,g);
     this.chair(0,.82,g);
     const screen=texCanvas(512,280,(c,w,h)=>{
       c.fillStyle=q.done?'#264f3d':'#163b38';c.fillRect(0,0,w,h);c.fillStyle='#b9e8ab';c.font='bold 26px sans-serif';c.fillText((q.category==='homework'?'ДЗ ':q.category?'КЕЙС ':'СТАНЦИЯ ')+(i+1),18,37);
       c.fillStyle='#fff9e4';c.font='bold 29px sans-serif';
       const words=q.title.split(' ');let line='',y=105;for(const word of words){if(c.measureText(line+' '+word).width>460){c.fillText(line,20,y);line=word;y+=36;}else line+=(line?' ':'')+word;}c.fillText(line,20,y);
       c.fillStyle=q.done?'#aaf1a0':'#f6d88c';c.font='bold 27px sans-serif';c.fillText(q.done?'✓ Миссия выполнена':'+'+q.reward+' ★ · Открыть задание',20,244);
     });
     this.monitor(g,screen,1.067,1.0);this.notebook(g,-.87,-.04,1.067,false);
     this.block(x,z+.20,2.4,1.72);this.mark('lab-'+q.id,g,[x,z-.22],[x+1.61,z+.77],2.21);
     const target=this.targets.get('lab-'+q.id);target.seat=vec(x,.045,z+.82);

   });
   // Books, teaching aids and greenery make this a real classroom instead of a menu.
   const shelf=this.group(-5.65,-4.4);
   this.rounded(1.25,2.36,.62,0,1.18,0,m.wood,shelf,.025);
   for(let j=0;j<4;j++){b(1.15,.07,.63,0,.2+j*.59,.06,m.woodLight,shelf);for(let n=0;n<6;n++)b(.13,.31+(n%3)*.045,.30,-.45+n*.17,.40+j*.59,.10,sceneMat(['#a66a56','#4e7778','#b38b51','#5c805d'][n%4]),shelf);}
   this.block(-5.65,-4.4,1.27,.68);
   this.plant(5.78,4.2);this.plant(-5.8,4.2);
 }
 doorLeaf(pivot){
  const m=this.materials,paint=sceneMat('#d7d0bc',{roughness:.46}),brass=sceneMat('#a3a49b',{metalness:.6,roughness:.32});
  this.rounded(1.30,2.44,.14,.65,1.25,0,m.wood,pivot,.022);
  for(const z of [-.083,.083]){this.rounded(1.12,.87,.045,.65,.58,z,paint,pivot,.025);this.rounded(1.12,.90,.045,.65,1.76,z,paint,pivot,.025);
   this.rounded(.91,.70,.05,.65,1.89,z+(z>0?.025:-.025),sceneMat('#718d83',{roughness:.22}),pivot,.018);}
  this.rounded(.11,.29,.024,1.12,1.15,.095,brass,pivot,.014);
  for(const y of [.35,2.17])this.rounded(.075,.17,.08,.04,y,.10,brass,pivot,.008);
 }
 previewDestination(passage,next){
  const m=this.materials,g=new T.Group();g.position.set(0,0,-3.15);passage.add(g);
  this.box(5.7,.12,4.35,0,-.08,0,sceneMat('#f5e8ce',{map:this.tex.floor}),g,false);
  this.box(5.7,1.18,.15,0,.59,-2.15,m.mint,g,false);this.box(5.7,1.57,.15,0,1.96,-2.15,m.white,g,false);
  this.box(.15,2.75,4.35,-2.85,1.375,0,m.white,g,false);this.box(.15,2.75,4.35,2.85,1.375,0,m.mint,g,false);
  this.box(5.75,.12,4.35,0,2.75,0,m.trim,g,false);
  this.box(2.6,1.25,.08,0,1.82,-2.04,m.green,g);this.plane(2.48,1.15,0,1.82,-1.99,this.tex.chalk,g);
  const label=texCanvas(512,96,(c,w,h)=>{c.fillStyle='#184d40';c.fillRect(0,0,w,h);c.fillStyle='#e7f8e6';c.font='bold 30px sans-serif';c.textAlign='center';c.fillText(roomTitle(next),w/2,58);});
  this.plane(2.8,.53,0,2.52,-2.02,label,g);
  for(const x of [-1.32,1.32]){this.rounded(1.62,.08,.72,x,.96,-.3,m.wood,g,.026);for(const d of [-.29,.29])for(const a of [-.65,.65])this.tube([x+a,.92,-.3+d],[x+a,.06,-.3+d],.027,m.metal,g);
   this.chair(x,.30,g);
   if(next!=='classroom'){this.rounded(.79,.48,.06,x,1.37,-.50,m.dark,g,.025);this.rounded(.70,.40,.02,x,1.37,-.46,m.screen,g,.012);this.box(.07,.20,.07,x,1.12,-.50,m.metal,g);}
  }
 }
 labDoor(){
   const m=this.materials,g=this.group(-6.48,2.8);g.rotation.y=Math.PI/2;
   const box=(...a)=>this.box(...a,g);
   box(.13,2.65,.25,-.71,1.325,0,m.woodDark);box(.13,2.65,.25,.71,1.325,0,m.woodDark);box(1.55,.14,.25,0,2.60,0,m.woodDark);
   const pivot=new T.Group();pivot.position.set(-.65,0,.15);g.add(pivot);this.labDoorPivot=pivot;
   this.doorLeaf(pivot);
   this.sphere(.06,1.12,1.19,.12,m.metal,pivot);this.box(.18,.045,.06,1.08,1.19,.17,m.metal,pivot);
   const corridor=this.group(-7.8,2.8);corridor.rotation.y=Math.PI/2;this.labCorridor=corridor;
   this.box(1.55,.10,2.5,0,-.08,0,m.woodLight,corridor,false);this.box(.12,2.75,2.5,-.83,1.37,0,m.white,corridor,false);this.box(.12,2.75,2.5,.83,1.37,0,m.white,corridor,false);this.previewDestination(corridor,roomDestination(this.room,'lab-door'));this.box(1.65,.12,2.5,0,2.75,0,m.trim,corridor,false);
   const label=texCanvas(400,136,(c,w,h)=>{c.fillStyle='#175b42';c.fillRect(0,0,w,h);c.fillStyle='#f1ffe9';c.font='bold 26px sans-serif';c.textAlign='center';c.fillText(this.room==='lab'?'215 · МЕДИАКАБИНЕТ':'216 · ОШИБКИ',200,54);c.font='20px sans-serif';c.fillText('КАБИНЕТ · ОТКРЫТ',200,91);});
   this.plane(1.45,.49,0,2.94,.13,label,g);
   this.mark('lab-door',g,[-6.12,2.8],[-5.34,2.8],2.1);
 }
 door(){
  const m=this.materials,g=this.group(5.23,-5.18),b=(...a)=>this.box(...a,g);
  // A real doorway and a short corridor replace the solid backing panel.
  b(.13,2.65,.25,-.71,1.325,0,m.woodDark);b(.13,2.65,.25,.71,1.325,0,m.woodDark);b(1.55,.14,.25,0,2.60,0,m.woodDark);
  const passage=this.group(5.23,-6.5);this.corridor=passage;
  this.box(1.55,.12,2.5,0,-.08,0,m.woodLight,passage,false);
  this.box(.14,2.75,2.5,-.83,1.37,0,m.white,passage,false);
  this.box(.14,2.75,2.5,.83,1.37,0,m.white,passage,false);
  this.box(1.72,.13,2.5,0,2.75,0,m.trim,passage,false);
  this.previewDestination(passage,roomDestination(this.room,'door'));
  this.box(1.24,.05,.27,0,2.66,-.28,sceneMat('#fff0c1',{emissive:'#ffedb9',emissiveIntensity:1.6}),passage,false);
  const pivot=new T.Group();pivot.position.set(-.65,0,.18);g.add(pivot);this.doorPivot=pivot;
  this.doorLeaf(pivot);
  this.sphere(.065,1.12,1.19,.12,m.metal,pivot);this.box(.18,.045,.06,1.08,1.19,.17,m.metal,pivot);
  const code=this.room==='classroom'?'215':'214';const tex=texCanvas(256,96,(c,w,h)=>{c.fillStyle='#1f6656';c.fillRect(0,0,w,h);c.fillStyle='white';c.font='bold 48px sans-serif';c.textAlign='center';c.fillText(code,128,64);});
  this.plane(.90,.32,0,2.9,.13,tex,g);
  this.mark('door',g,[5.23,-5.07],[5.23,-3.95],2.02);
 }
 setView(overview,yaw){
   this.ceiling.visible=!overview;this.corridor.visible=!overview;if(this.labCorridor)this.labCorridor.visible=!overview;
   this.walls.front.visible=!overview||Math.cos(yaw)<-.15;
   this.walls.back.visible=!overview||Math.cos(yaw)>.15;
   this.walls.left.visible=!overview||Math.sin(yaw)>.15;
   this.walls.right.visible=!overview||Math.sin(yaw)<.52;
   this.exterior.visible=!overview;
   // Window objects remain available to select in overview, but do not surround the player with walls.
 }
 blocked(x,z,r=R){
   if(x<-X+r||x>X-r||z<-Z+r||z>Z-r)return true;
   return this.collisions.some(a=>Math.abs(x-a.x)<a.w/2+r&&Math.abs(z-a.z)<a.d/2+r);
 }
}
// Lightweight independent character scene for story, wardrobe, repair and profile.
// Transparent canvas lets the original classroom/studio artwork remain visible.
export function mountHeroScene(host,data){
 const container=host.querySelector('[data-hero-canvas]'),mode=host.dataset.heroMode;
 if(!container||!hasMascot(data.pet,host.dataset.heroGear||null))return ()=>{};
 const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
 let renderer;
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'default'});}
 catch{return ()=>{};}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,30);
 const repair=mode==='repair',cat=createCat({...data,equipped:host.dataset.heroGear||null},{preserveShape:!repair});
 scene.add(cat.g);
 scene.add(new T.HemisphereLight('#fff9f3','#c1c5bd',1.65));
 const key=new T.DirectionalLight('#fff9f0',2.05);key.position.set(-3,4,5);scene.add(key);
 const rim=new T.DirectionalLight('#e7efff',.90);rim.position.set(3,3,-4);scene.add(rim);
 renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.outputColorSpace=T.SRGBColorSpace;
 container.append(renderer.domElement);
 // A tiny contact shadow anchors the moving mascot to the floor.
 const shadowTexture=texCanvas(128,64,(c,w,h)=>{const a=c.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);a.addColorStop(0,'rgba(28,55,43,.40)');a.addColorStop(1,'rgba(28,55,43,0)');c.scale(1,.5);c.fillStyle=a;c.fillRect(0,0,w,h*2);});
 const shadow=new T.Mesh(new T.PlaneGeometry(1.7,.85),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.006;scene.add(shadow);
 let hammer,work,workSpark;
 const mat=(c,opts)=>sceneMat(c,opts);
 const box=(parent,w,h,d,x,y,z,m)=>{const a=new T.Mesh(new T.BoxGeometry(w,h,d),m);a.position.set(x,y,z);parent.add(a);return a;};
 if(repair){
   const timber=mat('#b28d60'),metal=mat('#667f82',{metalness:.45,roughness:.36}),green=mat('#31845f'),paper=mat('#f3e7c7');
   hammer=new T.Group();hammer.position.set(0,0,.03);(cat.handSocket||cat.arms[1]).add(hammer);
   box(hammer,.055,.34,.055,0,-.12,.025,timber);box(hammer,.23,.09,.11,0,-.29,.025,metal);
   work=new T.Group();work.position.set(.57,0,.33);scene.add(work);
   box(work,1,.12,.52,0,.55,0,timber);for(const x of [-.40,.40])for(const z of [-.19,.19])box(work,.06,.52,.06,x,.26,z,metal);
   const id=host.dataset.repairTarget||'desk';
   if(id==='board'){box(work,.72,.47,.06,0,.87,-.08,timber);box(work,.66,.40,.02,0,.87,-.035,green);}
   else if(id==='window'){for(const x of [-.29,.29])box(work,.045,.45,.07,x,.88,0,paper);for(const y of [.65,1.1])box(work,.61,.045,.07,0,y,0,paper);box(work,.53,.39,.025,0,.88,0,mat('#a3d8e7',{transparent:true,opacity:.65}));box(work,.04,.45,.065,0,.88,0,paper);}
   else if(id==='cabinet'||id==='books'){box(work,.53,.48,.28,0,.87,0,timber);for(const x of [-.18,.03,.17])box(work,.095,.34,.08,x,.87,.16,id==='books'?green:paper);}
   else if(id.startsWith('pc')){box(work,.59,.37,.075,0,.92,-.10,metal);box(work,.53,.31,.015,0,.92,-.052,mat('#457d86'));box(work,.05,.15,.06,0,.70,-.09,metal);box(work,.35,.035,.15,0,.64,.14,metal);}
   else if(id==='reading'){box(work,.49,.18,.35,0,.74,0,green);box(work,.49,.35,.08,0,.93,-.14,green);for(const x of [-.22,.22])box(work,.08,.23,.35,x,.82,0,green);}
   else{box(work,.70,.075,.36,0,.91,0,paper);for(const x of [-.28,.28])for(const z of [-.13,.13])box(work,.04,.28,.04,x,.74,z,metal);}
   cat.g.position.x=-.47;shadow.position.x=-.47;
   workSpark=new T.Group();workSpark.position.set(.55,.95,.32);scene.add(workSpark);
   const star=mat('#ffe092',{emissive:'#ffb94a',emissiveIntensity:1});
   for(let i=0;i<6;i++)box(workSpark,.033,.075,.032,Math.cos(i)*.10,Math.abs(Math.sin(i))*.12,Math.sin(i)*.10,star);
 }
 const resize=()=>{const {width,height}=container.getBoundingClientRect();
   if(!frameMascotCamera(camera,width,height,mode,cat.silhouetteWidth))return;
   renderer.setSize(width,height,false);
 };
 const ro=new ResizeObserver(resize);ro.observe(container);resize();
 let frame=0,dead=false,first=performance.now();
 function cleanup(){
   if(dead)return;dead=true;cancelAnimationFrame(frame);ro.disconnect();host.removeAttribute('data-hero-ready');renderer.domElement.remove();
   const mats=new Set(),geos=new Set(),textures=new Set();
   scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
   geos.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());mats.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();
 }
 function tick(now){
   if(dead)return;if(!host.isConnected){cleanup();return;}
   const t=reduced?0:(now-first)/1000,phase=t%5.1,blink=Math.abs((t+.4)%3.7-3.4),open=blink<.16?Math.max(.06,blink/.16):1;
   cat.eyes.forEach(eye=>eye.scale.y=cat.eyeRest*open);
   cat.ears.forEach((ear,i)=>ear.rotation.z=Math.sin(t*1.7+i)*.035);
   cat.tailPivot.rotation.y=Math.sin(t*2.7)*.36;
   cat.torso.position.y=Math.sin(t*3)*.016;
   cat.head.rotation.z=Math.sin(t*1.5)*.064;
   cat.head.rotation.y=Math.sin(t*1.1)*.075;
   cat.arms[0].rotation.z=-.20;cat.arms[1].rotation.z=.20;
   cat.arms[0].rotation.x=Math.sin(t*2.4)*.09;cat.arms[1].rotation.x=-Math.sin(t*2.4)*.09;
   if(mode==='intro'){
     // First a wave, then expressive speech and an occasional little laugh.
     const wave=Math.max(0,1-Math.abs(phase-1.0)/.85),laugh=phase>3.7&&phase<4.6;
     cat.arms[0].rotation.z=-.20-wave*1.24;cat.arms[0].rotation.x=-wave*(.7+Math.sin(t*10)*.22);
     cat.g.rotation.y=Math.sin(t*1.3)*.12;
     const speaking=host.closest('.cinematic-intro')?.dataset.speaking==='true';
     cat.mouth.visible=speaking||laugh;cat.mouth.scale.y=.30+Math.abs(Math.sin(t*(laugh?15:9)))*.58;
     cat.smileMesh.visible=!cat.mouth.visible;
     if(laugh){cat.eyes.forEach(e=>e.scale.y=cat.eyeRest*(.48+open*.18));cat.torso.position.y+=Math.abs(Math.sin(t*12))*.05;}
   }else if(mode==='wardrobe'||mode==='profile'){
     const spin=mode==='wardrobe'?Math.min(1,t/4.2):0;
     cat.g.rotation.y=mode==='wardrobe'?Math.sin(spin*Math.PI*2)*.36+Math.sin(t*1.45)*.08:Math.sin(t*1.1)*.18;
     const pose=Math.sin(t*2);cat.arms[0].rotation.z=-.40-Math.max(0,pose)*.40;cat.arms[1].rotation.z=.37+Math.max(0,-pose)*.40;
     cat.head.rotation.z=Math.sin(t*1.3)*.11;
   }else if(repair){
     const beat=(Math.sin(t*9)+1)/2;
     cat.g.rotation.y=.78;cat.head.rotation.x=.14;cat.head.rotation.y=.20;
     cat.arms[1].rotation.z=.2;cat.arms[1].rotation.x=-.65-beat*1.31;cat.arms[0].rotation.x=-.45;
     cat.torso.rotation.z=-.07*Math.sin(t*9);cat.torso.position.y=.014+beat*.035;
     workSpark.scale.setScalar(.3+Math.pow(1-beat,5)*2);workSpark.visible=beat<.42&&!reduced;
   }
   if(reduced){cat.mouth.visible=false;cat.smileMesh.visible=true;}
   cat.applyPose?.();
   try{renderer.render(scene,camera);host.dataset.heroReady='true';}
   catch{cleanup();return;}
   if(!reduced)frame=requestAnimationFrame(tick);
 }
 tick(first);
 return cleanup;
}

function shortestPath(room,start,goal){
 const step=.38,nx=Math.floor((X-R)*2/step)+1,nz=Math.floor((Z-R)*2/step)+1, left=-(nx-1)*step/2, bottom=-(nz-1)*step/2;
 const coords=i=>({x:left+(i%nx)*step,z:bottom+Math.floor(i/nx)*step});
 const nearest=point=>{
   let smallest=Infinity,best=-1;
   for(let i=0;i<nx*nz;i++){const p=coords(i);if(room.blocked(p.x,p.z))continue;const d=distance(p,point);if(d<smallest){smallest=d;best=i;}}
   return best;
 };
 const from=nearest(start),to=nearest(goal);if(from<0||to<0)return [];
 const open=new Set([from]),came=new Map(),gScore=new Map([[from,0]]);
 const heuristic=i=>distance(coords(i),coords(to));
 let iterations=0;
 while(open.size&&iterations++<2000){
  let current=-1,value=Infinity;for(const i of open){const f=gScore.get(i)+heuristic(i);if(f<value){value=f;current=i;}}
  if(current===to){const nodes=[];let i=to;while(i!==from){nodes.unshift(coords(i));i=came.get(i);}if(!room.blocked(goal.x,goal.z)&&distance(coords(to),goal)<.7)nodes.push(goal);return nodes;}
  open.delete(current);const cx=current%nx,cz=Math.floor(current/nx);
  for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){
   const x=cx+a,z=cz+b;if(x<0||x>=nx||z<0||z>=nz)continue;const id=z*nx+x,p=coords(id);
   if(room.blocked(p.x,p.z))continue;
   if(a&&b){const q=coords(cz*nx+x),r=coords(z*nx+cx);if(room.blocked(q.x,q.z)||room.blocked(r.x,r.z))continue;}
   const score=gScore.get(current)+Math.hypot(a,b)*step;if(score>=(gScore.get(id)??Infinity))continue;gScore.set(id,score);came.set(id,current);open.add(id);
  }
 }
 return [];
}
function smoothPath(room,start,goal){
 const nodes=shortestPath(room,start,goal);
 if(!nodes.length)return nodes;
 const clear=(a,b)=>{const count=Math.ceil(distance(a,b)/.14);for(let i=1;i<=count;i++){const f=i/count;if(room.blocked(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f))return false;}return true;};
 const waypoints=[];let current=start,index=0;
 while(index<nodes.length){let end=index;for(let i=nodes.length-1;i>index;i--)if(clear(current,nodes[i])){end=i;break;}current=nodes[end];waypoints.push(current);index=end+1;}
 return waypoints;
}
function makeAudio(){
 let ctx=null,enabled=true;
 const ensure=()=>{if(!enabled)return null;try{ctx||=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx;}catch{return null;}};
 const thump=(gain=.07,frequency=135,duration=.08)=>{
  const c=ensure();if(!c)return;
  const length=Math.floor(c.sampleRate*duration),buffer=c.createBuffer(1,length,c.sampleRate),samples=buffer.getChannelData(0);
  for(let i=0;i<length;i++)samples[i]=(Math.random()*2-1)*Math.pow(1-i/length,3);
  const noise=c.createBufferSource(),filter=c.createBiquadFilter(),vol=c.createGain();noise.buffer=buffer;filter.type='lowpass';filter.frequency.value=frequency*5;vol.gain.value=gain;noise.connect(filter).connect(vol).connect(c.destination);noise.start();
  const osc=c.createOscillator(),env=c.createGain();osc.type='sine';osc.frequency.setValueAtTime(frequency,c.currentTime);osc.frequency.exponentialRampToValueAtTime(45,c.currentTime+duration);env.gain.setValueAtTime(gain*.55,c.currentTime);env.gain.exponentialRampToValueAtTime(.001,c.currentTime+duration);osc.connect(env).connect(c.destination);osc.start();osc.stop(c.currentTime+duration);
 };
 const chime=()=>{const c=ensure();if(!c)return;for(const [i,f] of [440,554,659].entries()){const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.08;o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.075,t+.018);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.35);}};
 return {ensure,step:()=>thump(.057,105,.085),door:()=>thump(.13,83,.19),chime,toggle(){enabled=!enabled;if(enabled)ensure();return enabled;},close(){ctx?.close().catch(()=>{});}};
}
// Choose a nearby card position without letting it escape the safe viewport.
export function positionObjectCard(x,y,w,h,viewW,viewH){
 const pad=10,gap=28;
 const candidates=[
   {side:'right',left:x+gap,top:y-h/2,free:viewW-x},
   {side:'left',left:x-gap-w,top:y-h/2,free:x},
   {side:'above',left:x-w/2,top:y-gap-h,free:y},
   {side:'below',left:x-w/2,top:y+gap,free:viewH-y},
 ];
 const fit=c=>c.side==='left'||c.side==='right'?c.free>=w+gap+pad:c.free>=h+gap+pad;
 const c=candidates.filter(fit).sort((a,b)=>b.free-a.free)[0]||candidates.sort((a,b)=>b.free-(b.side==='left'||b.side==='right'?w:h)-a.free+(a.side==='left'||a.side==='right'?w:h))[0];
 const left=clamp(c.left,pad,Math.max(pad,viewW-w-pad)),top=clamp(c.top,pad,Math.max(pad,viewH-h-pad));
 const pointer=c.side==='left'||c.side==='right'?clamp(y-top,16,Math.max(16,h-16)):clamp(x-left,16,Math.max(16,w-16));
 return {left,top,side:c.side,pointer};
}
export function normalizeStick(x,y,radius,deadZone=.12){
 const r=Math.max(1,radius),length=Math.hypot(x,y),amount=clamp(length/r,0,1);
 if(amount<=deadZone||!length)return {x:0,y:0,dx:0,dy:0};
 const scale=(amount-deadZone)/(1-deadZone),nx=x/length,ny=y/length;
 return {x:nx*scale,y:ny*scale,dx:nx*Math.min(r,length),dy:ny*Math.min(r,length)};
}
// Tools are attached to the actor's paw. The room stays visible throughout the repair.
function attachRepairTool(cat,id){
 const g=new T.Group();g.position.set(0,0,.03);(cat.handSocket||cat.arms[1]).add(g);
 const box=(w,h,d,x,y,z,mat)=>{const a=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.15),mat);a.position.set(x,y,z);a.castShadow=true;g.add(a);};
 const timber=sceneMat('#956c44'),metal=sceneMat('#687d80',{metalness:.45,roughness:.43}),green=sceneMat('#68a27a');
 if(id==='board'||id==='window'){box(.10,.18,.075,0,-.055,.035,green);box(.10,.045,.23,0,-.145,.04,sceneMat('#d9dbcb'));}
 else if(id.startsWith('pc')||id==='books'){box(.052,.22,.055,0,-.07,0,green);box(.027,.19,.028,0,-.25,0,metal);}
 else{box(.052,.28,.05,0,-.08,.015,timber);box(.22,.082,.095,0,-.228,.015,metal);}
 return g;
}
function disposeTool(tool){if(!tool)return;tool.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});tool.removeFromParent();}
function fillLabOptions(panel,quest,submit){
 const choices=panel.querySelector('[data-world-lab-choices]');choices.replaceChildren();choices.hidden=false;
 const prompt=document.createElement('p');prompt.className='lab-quiz-prompt';prompt.textContent=quest.question;choices.append(prompt);
 if(quest.last){
   const feedback=document.createElement('p');feedback.className='lab-quiz-feedback';feedback.dataset.correct=String(quest.last.correct);
   feedback.textContent=(quest.last.correct?'✓ +'+quest.reward+' очков знаний! ':'Попробуй ещё раз. ')+quest.last.feedback;choices.append(feedback);
 }
 quest.options.forEach((option,i)=>{
   const button=document.createElement('button');button.type='button';button.className='lab-option secondary';button.textContent=String.fromCharCode(1040+i)+'. '+option;button.disabled=quest.done;
   if(quest.last?.answer===i)button.dataset.result=quest.last.correct?'correct':'retry';
   button.addEventListener('click',()=>submit(i));choices.append(button);
 });
}
export function mountSchool3D(stage,data,handlers,session={}){
 const outside=stage.closest('.school-world');
 const $=selector=>outside.querySelector(selector);
 const host=$('[data-world-canvas]'),loading=$('[data-world-loading]');
 const quests=stationPage(data,session).items,questFor=id=>id?.startsWith('lab-')?quests.find(q=>'lab-'+q.id===id):null;
 let renderer;
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}
 catch(error){
  try{renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'default'});}
  catch{
   // A GPU-less browser can still complete the learning/rebuilding loop from the mission list.
   loading.innerHTML='<img class="fallback-picture" src="/assets/school-room.webp" alt=""><strong>Этот браузер не смог открыть 3D.</strong><p class="fallback-note">Попробуй включить аппаратное ускорение. Пока можно восстанавливать школу через список задач.</p><button class="fallback-open">Открыть задачи</button>';
   const missions=$('.play-missions'),status=loading.querySelector('.fallback-note'),open=()=>{missions.open=true;};
   loading.querySelector('.fallback-open').addEventListener('click',open);
   let pending=false,dead=false;
   const labPanel=$('[data-world-interaction]'),labAction=$('[data-world-action]');
   let disposeDialog=null;
   const showFallbackQuest=id=>{const q=questFor(id);if(!q)return;missions.open=false;disposeDialog?.();disposeDialog=mountStudyDialog(stage,q,data,handlers,{onClose:()=>handlers.refresh?.()});};
   const click=async e=>{const b=e.target.closest('[data-world-target]');if(!b||pending)return;const id=b.dataset.worldTarget,entry=data.itemsCatalog.find(x=>x.id===id);
     if(questFor(id)){showFallbackQuest(id);return;}
     if(id==='door'||id==='lab-door'){}
     else if(!entry||data.items.includes(id)||entry.cost>data.balance){status.textContent=data.items.includes(id)?'Этот предмет уже восстановлен.':'Недостаточно очков знаний.';missions.open=false;return;}
     if(id!=='door'&&id!=='lab-door'&&!window.confirm(entry.name+' за '+entry.cost+' очков знаний?'))return;
     pending=true;
     try{if(id==='door'||id==='lab-door'){session.labSelected=null;session.labPage=0;await handlers.room(roomDestination(data.room||'classroom',id));}else{
       missions.open=false;status.textContent='Восстанавливаем: '+entry.name+'…';
       await new Promise(resolve=>setTimeout(resolve,800));
       if(!dead)await handlers.buy(id);
     }}
     catch(error){status.textContent=error.message;missions.open=false;pending=false;}
     finally{if(!dead)pending=false;}
   };
   outside.addEventListener('click',click);return ()=>{dead=true;disposeDialog?.();outside.removeEventListener('click',click);};
  }
 }
 const scene=new T.Scene();scene.background=color('#c9dfd4');scene.fog=new T.Fog('#c9dfd4',22,45);
 const touch=window.matchMedia('(pointer:coarse)').matches;
 const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,touch?1.35:1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.outputColorSpace=T.SRGBColorSpace;
 host.append(renderer.domElement);
 scene.add(new T.HemisphereLight('#fff9ec','#9d9b8b',1.75));
 const sun=new T.DirectionalLight('#fff2d6',2.45);sun.position.set(9,8,2);sun.castShadow=true;sun.shadow.mapSize.set(touch?1024:1536,touch?1024:1536);sun.shadow.camera.left=-10;sun.shadow.camera.right=10;sun.shadow.camera.top=9;sun.shadow.camera.bottom=-9;sun.shadow.camera.near=.1;sun.shadow.camera.far=30;sun.shadow.bias=-.0002;sun.shadow.normalBias=.023;scene.add(sun);
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
 const fill=new T.DirectionalLight('#d9ebff',.85);fill.position.set(-5,5,-4);scene.add(fill);
 const mode=hasStations(data.room)?data.room:'classroom';
 const room=new Room(scene,mode,data,session),cat=createCat(data);scene.add(cat.g);
 const arrival=session.transition?.to===mode;
 const saved=session.room===mode?session.position:null, spawn=mode==='classroom'?{x:-5.05,z:3.75}:{x:5.15,z:-3.9};
 const safe=arrival?{x:5.23,z:-5.57}:saved&&!room.blocked(saved.x,saved.z)?saved:spawn;
 cat.g.position.set(safe.x,0,safe.z);cat.g.rotation.y=arrival?0:session.room===mode?(session.facing??0):0;
 const camera=new T.PerspectiveCamera(65,1,.06,80);
 let yaw=arrival?Math.PI:session.room===mode?(session.yaw??-.55):(mode==='classroom'?-.55:2.55),pitch=arrival?-.04:session.pitch??-.06,overview=session.overview??false;
 let overviewYaw=session.overviewYaw??.35;
 let repairShot=null,studyShot=null,disposeStudy=null;
 let path=[],selected=null,near=null,walkPhase=0,lastStep=-1,frame=0,last=0,dead=false,busy=false,drag=null,autoFocus=false,confirming=false,transiting=arrival;
 let vx=0,vz=0,lookDX=0,lookDY=0,viewW=0,viewH=0,preTransition=null;
 const keys=new Set(),audio=makeAudio();
 if(session.muted)audio.toggle();
 const soundBtn=$('[data-world-sound]'),cameraBtn=$('[data-world-camera]'),panel=$('[data-world-interaction]'),action=$('[data-world-action]');
 const cancelBtn=$('[data-world-cancel]'),closeBtn=$('[data-world-close]'),useBtn=$('[data-world-use]');
 const transition=$('[data-world-transition]'),transitionTitle=$('[data-world-transition-title]');
 const markerLayer=$('[data-world-markers]'),hint=$('[data-world-hint]'),repairStatus=$('[data-world-repair-status]');
 const originalTip=()=>hasStations(mode)?'Выбери компьютер с названием задания.':overview?'Нажми на оранжевый знак или на пол.':touch?'Нажми на оранжевый знак.':'WASD — движение · мышь — осмотр';
 const soundState=()=>{soundBtn.dataset.muted=String(Boolean(session.muted));soundBtn.title=session.muted?'Включить звук':'Выключить звук';soundBtn.setAttribute('aria-label',soundBtn.title);soundBtn.setAttribute('aria-pressed',String(!session.muted));};soundState();
 const targets=room.targets,done=id=>data.items.includes(id);
 const dependencies={'study':['board','desk'],'reading':['books'],'pc1':['media-desk'],'pc2':['media-desk'],'pc3':['media-desk']};
 const item=id=>data.itemsCatalog.find(row=>row.id===id);
 const isDoor=id=>id==='door'||id==='lab-door';
 const title=id=>isDoor(id)?roomTitle(roomDestination(mode,id)):id?.startsWith('window-control-')?'Окно и штора':questFor(id)?.title||item(id)?.name||'Предмет';
 const isWindow=id=>room.windowControls.has(id);
 const locked=()=>false;
 const projection=new T.Vector3(),forward=new T.Vector3(),delta=new T.Vector3();
 const markerElements=new Map();
 const marker=new T.Mesh(new T.RingGeometry(.24,.33,32),new T.MeshBasicMaterial({color:'#3be29a',transparent:true,opacity:.8,side:T.DoubleSide}));marker.rotation.x=-Math.PI/2;marker.position.y=.018;marker.visible=false;scene.add(marker);
 const focusRing=new T.Mesh(new T.RingGeometry(.39,.46,40),new T.MeshBasicMaterial({color:'#ffe7a2',transparent:true,opacity:.85,side:T.DoubleSide}));focusRing.rotation.x=-Math.PI/2;focusRing.position.y=.021;focusRing.visible=false;scene.add(focusRing);
 const state=()=>{session.room=mode;session.position={x:cat.g.position.x,z:cat.g.position.z};session.facing=cat.g.rotation.y;session.yaw=yaw;session.pitch=pitch;session.overview=overview;session.overviewYaw=overviewYaw;};
 const restoreFocus=()=>stage.focus({preventScroll:true});
 const stopPath=()=>{path=[];marker.visible=false;autoFocus=false;vx=vz=0;};
 const clearSelection=()=>{selected=null;confirming=false;autoFocus=false;focusRing.visible=false;panel.hidden=true;panel.dataset.positioned='false';hint.textContent=originalTip();};
 function choose(id,approachNow=false){
   const target=targets.get(id);if(!target||busy)return;
   stopPath();selected=target;confirming=false;
   focusRing.position.set(target.x,.021,target.z);focusRing.visible=true;
   showPanel(target,distance(cat.g.position,target)<1.07);
   hint.textContent='Выбран предмет: '+title(id);
   if(approachNow&&!locked(id)&&!done(id))approach(target);
 }
 function approach(target){
   if(busy||!target)return;
   selected=target;confirming=false;path=smoothPath(room,cat.g.position,target);autoFocus=true;vx=vz=0;
   marker.visible=path.length>0;
   if(path.length)marker.position.set(path.at(-1).x,.018,path.at(-1).z);
   hint.textContent=path.length?'Подхожу…':questFor(target.id)?'Я рядом. Нажми «Сделать задание».':isDoor(target.id)?'Я рядом. Нажми «Открыть дверь».':isWindow(target.id)?'Я рядом. Управляй окном и шторой.':'Я рядом. Нажми «Починить».';
   showPanel(target,distance(cat.g.position,target)<1.07);
 }
 function showPanel(target,arrived){
   if(!target){panel.hidden=true;return;}
   const id=target.id,entry=item(id),door=isDoor(id),isDone=done(id),isLocked=locked(id),q=questFor(id);
   const choices=$('[data-world-lab-choices]');choices.hidden=true;action.hidden=false;const blind=$('[data-world-blind]');blind.hidden=true;
   if(q){
     panel.hidden=false;panel.dataset.target=id;
     $('[data-world-label]').textContent=(isTestRoom(mode)?'ТЕСТ УЧИТЕЛЯ':'РАБОТА НАД ОШИБКАМИ')+' · '+(q.done?'ГОТОВО':'+'+q.reward+' ★');
     $('[data-world-title]').textContent=q.title;
     $('[data-world-description]').textContent=q.source||'Учебная миссия';
     cancelBtn.hidden=true;
     action.disabled=busy||q.done||(!arrived&&path.length>0);
     action.textContent=q.done?'Миссия выполнена ✓':arrived?'Сделать задание':path.length?'Подхожу…':'Подойти';
     return;
   }
   if(isWindow(id)){
     const control=room.windowControls.get(id);panel.hidden=false;panel.dataset.target=id;
     $('[data-world-label]').textContent='КОМФОРТ В КАБИНЕТЕ';$('[data-world-title]').textContent='Окно и штора';$('[data-world-description]').textContent=control.broken?'Сначала почини разбитую створку. Шторой можно пользоваться.':'Открой окно или отрегулируй свет.';
     cancelBtn.hidden=true;action.disabled=busy||(!arrived&&path.length>0)||(arrived&&control.broken);
     action.textContent=!arrived?(path.length?'Подхожу…':'Подойти'):control.saved.opened?'Закрыть окно':'Открыть окно';
     blind.hidden=!arrived;blind.disabled=busy;blind.textContent=control.saved.blind?'Поднять штору':'Опустить штору';return;
   }

   panel.hidden=false;panel.dataset.target=id;
   $('[data-world-label]').textContent=(data.pet==='ginger'?'СБЕРКОШКА':'СБЕРКОТ')+' · '+(door?'ПЕРЕХОД':isDone?'ГОТОВО':'РЕМОНТ');
   $('[data-world-title]').textContent=title(id);
   const dependency=(dependencies[id]||[]).find(x=>!done(x));
   $('[data-world-description]').textContent=confirming?'Подтвердить ремонт за '+entry.cost+' очков знаний?':isLocked?'Сначала восстанови все пять предметов кабинета 214.':isDone?'Ура! Наш класс стал уютнее.':dependency?'Сначала восстановим «'+item(dependency)?.name+'».':door?'Давай откроем дверь и перейдём в следующий кабинет.':descriptions[id]||'Давай восстановим этот предмет.';
   action.disabled=busy||isLocked||isDone||Boolean(dependency)||(!door&&arrived&&data.balance<entry.cost);
   action.textContent=isLocked?'Пока закрыто':isDone?'Готово ✓':dependency?'Сначала другое улучшение':!arrived?(path.length?'Подхожу…':'Подойти'):door?'Открыть дверь':data.balance<entry.cost?'Не хватает очков':confirming?'Подтвердить · '+entry.cost+' ★':'Починить · '+entry.cost+' ★';
   if(path.length&&!arrived)action.disabled=true;
   cancelBtn.hidden=!confirming;
 }
 for(const target of targets.values()){
   const el=document.createElement('button');el.type='button';el.className='play-marker';el.textContent=isDoor(target.id)?(locked(target.id)?'⌑':'➜'):questFor(target.id)?(questFor(target.id).done?'✓':'✦'):isWindow(target.id)?'☀':'!';
   const q=questFor(target.id);if(q){const label=document.createElement('span');label.className='station-marker-label';label.textContent=q.title;el.append(label);}el.dataset.window=String(isWindow(target.id));
   el.dataset.door=String(isDoor(target.id));el.dataset.lab=String(Boolean(questFor(target.id)));el.dataset.locked=String(locked(target.id));el.hidden=true;el.title=title(target.id);el.setAttribute('aria-label',title(target.id));
   el.addEventListener('click',e=>{e.stopPropagation();restoreFocus();audio.ensure();choose(target.id);});
   markerLayer.append(el);markerElements.set(target.id,el);
 }
 function project(point){
   if(!viewW||!viewH)return null;
   delta.copy(point).sub(camera.position);
   if(delta.dot(forward)<=.07)return null;
   projection.copy(point).project(camera);
   if(projection.z < -1||projection.z>1||Math.abs(projection.x)>1.05||Math.abs(projection.y)>1.05)return null;
   return {x:(projection.x+1)*viewW/2,y:(1-projection.y)*viewH/2};
 }
 function updateMarkers(t){
   camera.updateMatrixWorld();camera.getWorldDirection(forward);
   for(const target of targets.values()){
     const el=markerElements.get(target.id),door=isDoor(target.id);
     const at=project(target.point),visible=!transiting&&!repairShot&&!studyShot&&at&&(overview||distance(cat.g.position,target)<10.5||selected===target)&&(door||Boolean(questFor(target.id))||!done(target.id)||selected===target);
     el.hidden=!visible;
     if(visible){const margin=questFor(target.id)?(viewW<650?72:104):20;el.style.left=clamp(at.x,margin,viewW-margin)+'px';el.style.top=clamp(at.y+Math.sin(t*.0025+target.point.x)*2.5,questFor(target.id)?70:20,viewH-20)+'px';el.dataset.selected=String(selected===target);}
   }
   if(!selected||panel.hidden||transiting){panel.dataset.positioned='false';return;}
   const at=project(selected.point);
   if(!at){panel.dataset.positioned='false';return;}
   const w=panel.offsetWidth,h=panel.offsetHeight;
   const placement=positionObjectCard(clamp(at.x,20,viewW-20),clamp(at.y,20,viewH-20),w,h,viewW,viewH);
   panel.style.left=Math.round(placement.left)+'px';panel.style.top=Math.round(placement.top)+'px';panel.style.setProperty('--pointer-offset',Math.round(placement.pointer)+'px');panel.dataset.side=placement.side;panel.dataset.positioned='true';
 }
 const tween=(ms,fn)=>new Promise(resolve=>{
   const begin=performance.now(),duration=reduced?Math.min(ms,140):ms;
   const tick=t=>{if(dead){resolve(false);return;}const f=clamp((t-begin)/duration,0,1);fn(f,f*f*(3-2*f));if(f<1)requestAnimationFrame(tick);else resolve(true);};requestAnimationFrame(tick);
 });
 function setTransition(value,nextMode){
   transition.dataset.active=String(value);transition.setAttribute('aria-hidden',String(!value));
   if(nextMode)transitionTitle.textContent=roomTitle(nextMode);
 }
 async function passDoor(target){
   const toLab=target.id==='lab-door',next=roomDestination(mode,target.id),pos=cat.g.position;
   session.labSelected=null;session.labPage=0;
   if(toLab){
     const old=pos.clone(),oldYaw=yaw,oldPitch=pitch,pivot=room.labDoorPivot;
     transiting=true;stopPath();panel.hidden=true;clear();audio.door();
     const angle=Math.PI/2,turn=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw)),phase=walkPhase;
     if(!await tween(480,(_,e)=>{yaw=oldYaw+turn*e;pitch=oldPitch*(1-e);pivot.rotation.y=-e*Math.PI/2;sun.shadow.needsUpdate=true;}))return;
     if(!await tween(700,(_,e)=>{pos.x=old.x+(-7.20-old.x)*e;pos.z=old.z+(2.8-old.z)*e;cat.g.rotation.y=-Math.PI/2;walkPhase=phase+e*6;}))return;
     setTransition(true,next);if(!await tween(420,()=>{}))return;
     session.transition={to:next,from:mode};
     try{await handlers.room(next);}catch(error){session.transition=null;pos.copy(old);yaw=oldYaw;pitch=oldPitch;pivot.rotation.y=0;transiting=false;setTransition(false);throw error;}
     return;
   }
   preTransition={x:pos.x,z:pos.z,yaw,pitch};
   transiting=true;stopPath();panel.hidden=true;clear();
   hint.textContent='Открываю дверь…';audio.door();
   const beginYaw=yaw,turn=Math.atan2(Math.sin(-yaw),Math.cos(-yaw)),beginPitch=pitch;
   const startX=pos.x,startZ=pos.z,phaseStart=walkPhase;
   if(!await tween(480,(_,e)=>{yaw=beginYaw+turn*e;pitch=beginPitch*(1-e);room.doorPivot.rotation.y=-e*Math.PI/2;sun.shadow.needsUpdate=true;}))return;
   if(!await tween(820,(_,e)=>{pos.x=startX+(5.23-startX)*e;pos.z=startZ+(-6.18-startZ)*e;cat.g.rotation.y=Math.PI;walkPhase=phaseStart+e*7;sun.shadow.needsUpdate=true;}))return;
   setTransition(true,next);if(!await tween(420,()=>{}))return;
   session.transition={to:next,from:mode};
   try{await handlers.room(next);}
   catch(error){session.transition=null;room.doorPivot.rotation.y=0;pos.set(preTransition.x,0,preTransition.z);yaw=preTransition.yaw;pitch=preTransition.pitch;transiting=false;setTransition(false);throw error;}
 }
 async function enterRoom(){
   busy=true;transiting=true;room.doorPivot.rotation.y=-Math.PI/2;setTransition(true,mode);
   if(!await tween(120,()=>{}))return;
   setTransition(false);
   const pos=cat.g.position,phaseStart=walkPhase;
   if(!await tween(820,(_,e)=>{pos.z=-5.57+1.62*e;pos.x=5.23;walkPhase=phaseStart+e*6;sun.shadow.needsUpdate=true;}))return;
   audio.door();if(!await tween(440,(_,e)=>{room.doorPivot.rotation.y=-(1-e)*Math.PI/2;sun.shadow.needsUpdate=true;}))return;
   session.transition=null;transiting=false;busy=false;hint.textContent=originalTip();state();
 }
 async function startStudy(target,q){
   if(busy||q.done)return;busy=true;stage.dataset.studying='true';stopPath();clear();panel.hidden=true;focusRing.visible=false;audio.ensure();
   const pos=cat.g.position,from=pos.clone(),seat=target.seat.clone(),priorFacing=cat.g.rotation.y;
   const look=vec(seat.x,1.35,seat.z-.25);
   const candidates=[1,-1].map(sign=>vec(clamp(seat.x+sign*3.0,-6.1,6.1),2.4,clamp(seat.z+1.48,-4.8,4.8)));
   const shot=candidates.find(v=>!room.blocked(v.x,v.z,.18))||candidates[0];
   const front=look.clone().sub(shot).normalize(),right=front.cross(vec(0,1,0)).normalize();if(camera.aspect<.8)look.y-=.40;else look.addScaledVector(right,.72);
   studyShot={from:camera.position.clone(),shot,look,progress:0,sit:0};
   hint.textContent='Устраиваемся за компьютером…';
   if(!await tween(1000,(f,e)=>{studyShot.progress=e;studyShot.sit=Math.max(0,(e-.45)/.55);pos.lerpVectors(from,seat,e);cat.g.rotation.y=priorFacing+(Math.PI-priorFacing)*e;sun.shadow.needsUpdate=true;}))return;
   if(dead)return;hint.textContent='Выполни задание и нажми «Готово».';
   disposeStudy=mountStudyDialog(stage,q,data,handlers,{onPing:audio.chime,onClose:()=>{
      if(dead)return;cat.g.position.copy(from);cat.g.rotation.y=priorFacing;studyShot=null;busy=false;session.labSelected=null;state();handlers.refresh?.();
   }});
 }
 async function interact(){
   if(busy)return;
   const target=selected||near||centerTarget();
   if(!target){hint.textContent='Выбери оранжевый знак, чтобы открыть задание.';return;}
   if(selected!==target){choose(target.id);return;}
   const id=target.id,arrived=distance(cat.g.position,target)<1.07;
   showPanel(target,arrived);if(action.disabled)return;
   if(!arrived){approach(target);return;}
   if(questFor(id)){await startStudy(target,questFor(id));return;}
   if(isWindow(id)){const c=room.windowControls.get(id);if(!c.broken){c.saved.opened=!c.saved.opened;audio.door();showPanel(target,true);sun.shadow.needsUpdate=true;}return;}
   if(!isDoor(id)&&!confirming){confirming=true;showPanel(target,true);return;}
   busy=true;action.disabled=true;cancelBtn.hidden=true;state();stopPath();clear();
   try{
    if(isDoor(id)){await passDoor(target);}
    else{
      audio.ensure();hint.textContent='Ремонтируем…';panel.hidden=true;
      const pos=cat.g.position;
      const direction=vec(target.point.x-pos.x,0,target.point.z-pos.z).normalize();if(direction.lengthSq()<.01)direction.set(0,0,-1);
      const side=vec(direction.z,0,-direction.x),look=vec(pos.x+direction.x*.67,1.38,pos.z+direction.z*.67);
      // Find a clear side-on camera inside this very classroom; no mini scene or separate model.
      const options=[1,-1].map(sign=>vec(pos.x+side.x*sign*3.65+direction.x*1.45,2.48,pos.z+side.z*sign*3.65+direction.z*1.45));
      const shot=options.find(p=>Math.abs(p.x)<6.12&&Math.abs(p.z)<4.95&&!room.blocked(p.x,p.z,.12))||options.find(p=>Math.abs(p.x)<6.12&&Math.abs(p.z)<4.95)||vec(clamp(pos.x+side.x*2.85-direction.x*.75,-6.1,6.1),2.45,clamp(pos.z+side.z*2.85-direction.z*.75,-4.95,4.95));
      cat.g.rotation.y=Math.atan2(direction.x,direction.z);
      const tool=attachRepairTool(cat,id);
      repairShot={target,look,shot,from:camera.position.clone(),progress:0,tool};
      repairStatus.hidden=false;repairStatus.querySelector('strong').textContent=title(id);repairStatus.querySelector('progress').value=0;
      const sparks=new T.Group();scene.add(sparks);
      const starMat=new T.MeshBasicMaterial({color:'#fff1ad',transparent:true,opacity:.9});
      for(let i=0;i<12;i++){const spark=new T.Mesh(new T.OctahedronGeometry(.035+(i%3)*.016),starMat);sparks.add(spark);}
      try{
        await tween(3200,(f)=>{if(!repairShot)return;repairShot.progress=f;repairStatus.querySelector('progress').value=Math.round(f*90);
          const phase=(f*4)%1;starMat.opacity=Math.max(0,1-phase)*.82;
          sparks.children.forEach((v,i)=>{const a=i/12*Math.PI*2;v.position.set(pos.x+direction.x*.65+Math.cos(a)*phase*.4,Math.min(1.63,target.point.y)+phase*.45,pos.z+direction.z*.65+Math.sin(a)*phase*.4);v.rotation.set(f*4,i,f*3);});
        });
      } finally {sparks.children.forEach(v=>v.geometry.dispose());starMat.dispose();scene.remove(sparks);}
      if(dead)return;audio.chime();
      if(dead)return;session.justRepaired=id;await handlers.buy(id);
    }
   }catch(error){hint.textContent=error.message||'Не удалось выполнить действие';busy=false;transiting=false;session.justRepaired=null;confirming=false;showPanel(target,true);}
   finally{if(repairShot){disposeTool(repairShot.tool);repairShot=null;repairStatus.hidden=true;cat.head.rotation.x=0;cat.torso.rotation.z=0;cat.arms[1].rotation.z=.12;cat.arms[0].rotation.z=-.12;}}
 }
 const ray=new T.Raycaster(),pointer=new T.Vector2(),ground=new T.Plane(vec(0,1,0),0);
 function centerTarget(){
   ray.setFromCamera(new T.Vector2(0,0),camera);
   const hit=ray.intersectObjects(room.pickables,false)[0];return hit?targets.get(hit.object.userData.target):null;
 }
 function clickWorld(ev){
   if(busy)return;
   const b=renderer.domElement.getBoundingClientRect();pointer.set((ev.clientX-b.left)/b.width*2-1,-((ev.clientY-b.top)/b.height)*2+1);ray.setFromCamera(pointer,camera);
   const hits=ray.intersectObjects(room.pickables,false);
   if(hits.length){choose(hits[0].object.userData.target);return;}
   clearSelection();stopPath();
   // Tap-to-move is useful with the overview camera, but in first person use the analogue stick.
   if(!overview)return;
   const point=ray.ray.intersectPlane(ground,vec());
   if(point&&point.x>=-X&&point.x<=X&&point.z>=-Z&&point.z<=Z){path=smoothPath(room,cat.g.position,point);if(path.length){marker.visible=true;marker.position.set(path.at(-1).x,.018,path.at(-1).z);}hint.textContent=originalTip();}
 }
 const keyCodes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyQ','KeyR','KeyE','ShiftLeft','ShiftRight'];
 const down=e=>{
  if(studyShot||!stage.isConnected||!keyCodes.includes(e.code)||e.target.matches?.('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(outside.querySelector('.play-missions')?.open&&e.target.closest?.('.play-missions'))return;
  e.preventDefault();audio.ensure();
  if(e.code==='KeyE'&&!e.repeat){interact();return;}
  if(!busy)keys.add(e.code);
 };
 const up=e=>keys.delete(e.code);
 let stick={x:0,y:0},stickId=null;
 const joystick=$('[data-world-joystick]'),track=joystick.querySelector('.play-joystick-track'),knob=$('[data-world-knob]');
 function resetStick(){stickId=null;stick={x:0,y:0};joystick.dataset.active='false';knob.style.setProperty('--joy-x','0px');knob.style.setProperty('--joy-y','0px');}
 function clear(){keys.clear();resetStick();drag=null;lookDX=lookDY=0;}
 function stickMove(e){
   if(e.pointerId!==stickId||busy)return;
   const b=track.getBoundingClientRect(),r=b.width*.34,v=normalizeStick(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2,r);
   stick={x:v.x,y:v.y};knob.style.setProperty('--joy-x',v.dx+'px');knob.style.setProperty('--joy-y',v.dy+'px');
 }
 joystick.addEventListener('pointerdown',e=>{if(busy||stickId!==null)return;e.preventDefault();restoreFocus();audio.ensure();stickId=e.pointerId;joystick.dataset.active='true';joystick.setPointerCapture?.(e.pointerId);stickMove(e);});
 joystick.addEventListener('pointermove',stickMove);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(name,e=>{if(e.pointerId===stickId)resetStick();});
 const resize=()=>{const {width,height}=host.getBoundingClientRect();if(width&&height){viewW=width;viewH=height;renderer.setSize(width,height,false);camera.aspect=width/height;camera.fov=overview?49:(camera.aspect<.8?77:65);camera.updateProjectionMatrix();}};
 const resizeObs=new ResizeObserver(resize);resizeObs.observe(host);resize();
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 renderer.domElement.addEventListener('pointerdown',e=>{if(busy||drag||e.button>0)return;restoreFocus();audio.ensure();drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,lastY:e.clientY,moved:false};renderer.domElement.setPointerCapture?.(e.pointerId);});
 renderer.domElement.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||busy)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;if(drag.moved){autoFocus=false;lookDX+=(e.clientX-drag.last)*(touch?.007:.005);lookDY+=(e.clientY-drag.lastY)*(touch?.006:.0045);drag.last=e.clientX;drag.lastY=e.clientY;}});
 const endDrag=(e,click)=>{if(!drag||drag.id!==e.pointerId)return;if(click&&!drag.moved)clickWorld(e);drag=null;};
 renderer.domElement.addEventListener('pointerup',e=>endDrag(e,true));renderer.domElement.addEventListener('pointercancel',e=>endDrag(e,false));renderer.domElement.addEventListener('lostpointercapture',e=>endDrag(e,false));
 soundBtn.addEventListener('click',()=>{session.muted=!audio.toggle();soundState();});
 const cameraMode=()=>{
   stage.dataset.perspective=overview?'overview':'first';
   cameraBtn.querySelector('span').textContent=overview?'Глазами':'Сверху';
   cameraBtn.title=overview?'Вид глазами героя':'Вид сверху';cameraBtn.setAttribute('aria-label',cameraBtn.title);cameraBtn.setAttribute('aria-pressed',String(overview));
   $('[data-world-perspective]').textContent=overview?'Профиль · сверху':'Профиль →';hint.textContent=originalTip();resize();sun.shadow.needsUpdate=true;
 };
 cameraMode();cameraBtn.addEventListener('click',()=>{if(busy)return;overview=!overview;autoFocus=false;cameraMode();restoreFocus();});
 const fullBtn=$('[data-world-fullscreen]');
 const fullState=()=>{const active=document.fullscreenElement===document.documentElement;session.nativeFullscreen=active;document.documentElement.classList.toggle('school-expanded',active);fullBtn.title=active?'Выйти из полноэкранного режима':'На весь экран';fullBtn.setAttribute('aria-label',fullBtn.title);fullBtn.setAttribute('aria-pressed',String(active));};
 document.addEventListener('fullscreenchange',fullState);fullState();
 fullBtn.addEventListener('click',async()=>{if(document.fullscreenElement===document.documentElement){await document.exitFullscreen?.();}else if(document.documentElement.requestFullscreen){try{await document.documentElement.requestFullscreen();}catch{hint.textContent='Игра уже занимает весь экран страницы.';}}else{hint.textContent='Игра уже занимает весь экран страницы.';}fullState();restoreFocus();});
 action.addEventListener('click',interact);$('[data-world-blind]').addEventListener('click',()=>{if(busy||!selected||!isWindow(selected.id)||distance(cat.g.position,selected)>1.07)return;const c=room.windowControls.get(selected.id);c.saved.blind=!c.saved.blind;showPanel(selected,true);sun.shadow.needsUpdate=true;});useBtn?.addEventListener('click',()=>{restoreFocus();audio.ensure();interact();});
 closeBtn.addEventListener('click',()=>{if(!busy){clearSelection();stopPath();restoreFocus();}});
 cancelBtn.addEventListener('click',()=>{if(!busy&&selected){confirming=false;showPanel(selected,distance(cat.g.position,selected)<1.07);}});
 const listClick=e=>{const button=e.target.closest('[data-world-target]');if(!button)return;restoreFocus();audio.ensure();choose(button.dataset.worldTarget,true);const journal=$('.play-missions');if(journal)journal.open=false;};
 outside.addEventListener('click',listClick);
 const mission=$('.play-missions');mission?.addEventListener('toggle',()=>{if(mission.open)clear();});
 const fullEscape=e=>{if(e.key==='Escape'){if(mission?.open){mission.open=false;return;}if(!busy&&selected){clearSelection();stopPath();}}};
 window.addEventListener('keydown',fullEscape);
 let uiSignature='',shadowTick=0,stuckTime=0;
 function update(t){
  if(dead)return;
  if(!stage.isConnected){cleanup();return;}
  const dt=last?Math.min(.09,(t-last)/1000):.016;last=t;
  const pos=cat.g.position,ox=pos.x,oz=pos.z;
  let sx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+stick.x,sz=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+stick.y;
  const input=Math.hypot(sx,sz);if(input>1){sx/=input;sz/=input;}
  const turn=((keys.has('KeyQ')?1:0)-(keys.has('KeyR')?1:0))*dt*1.55;
  const easing=1-Math.exp(-dt*21),lx=lookDX*easing,ly=lookDY*easing;lookDX-=lx;lookDY-=ly;
  if(!transiting){if(overview)overviewYaw+=turn-lx;else{yaw+=turn-lx;pitch=clamp(pitch-ly,-1.03,.82);}}
  if(turn)autoFocus=false;
  let dx=0,dz=0,following=false;
  const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?3.9:2.85;
  if(!busy&&input>.015){
   if(path.length){path=[];marker.visible=false;autoFocus=false;}if(confirming)confirming=false;
   const angle=overview?overviewYaw:yaw,vtx=(Math.cos(angle)*sx+Math.sin(angle)*sz)*speed,vtz=(-Math.sin(angle)*sx+Math.cos(angle)*sz)*speed;
   const smooth=1-Math.exp(-dt*13);vx+=(vtx-vx)*smooth;vz+=(vtz-vz)*smooth;dx=vx*dt;dz=vz*dt;
  }else if(!busy&&path.length){
   following=true;vx=vz=0;
   const target=path[0],x=target.x-pos.x,z=target.z-pos.z,len=Math.hypot(x,z);
   if(len<.026){path.shift();if(!path.length){marker.visible=false;hint.textContent=selected?'Я рядом. Можно выполнить действие.':originalTip();}}
   else{const factor=Math.min(1,speed*dt/len);dx=x*factor;dz=z*factor;if(!overview&&autoFocus&&!drag){const desired=Math.atan2(-x,-z),diff=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));yaw+=diff*Math.min(1,dt*4.5);}}
  }else if(!busy){const friction=Math.exp(-dt*19);vx*=friction;vz*=friction;dx=vx*dt;dz=vz*dt;}
  if(!transiting){
   // Small collision substeps keep corners solid even on slower phones.
   const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065));
   for(let i=0;i<count;i++){
    const stepX=dx/count,stepZ=dz/count;
    if(!room.blocked(pos.x+stepX,pos.z+stepZ)){pos.x+=stepX;pos.z+=stepZ;}
    else{if(!room.blocked(pos.x+stepX,pos.z))pos.x+=stepX;else vx=0;if(!room.blocked(pos.x,pos.z+stepZ))pos.z+=stepZ;else vz=0;}
   }
  }
  const moved=Math.hypot(pos.x-ox,pos.z-oz)>.001;
  if(following&&!moved&&Math.hypot(dx,dz)>.005){
    stuckTime+=dt;
    if(stuckTime>.6){stopPath();stuckTime=0;hint.textContent='Подойди ближе с помощью джойстика.';}
  }else stuckTime=0;
  if(moved){
   const facing=Math.atan2(pos.x-ox,pos.z-oz),diff=Math.atan2(Math.sin(facing-cat.g.rotation.y),Math.cos(facing-cat.g.rotation.y));
   cat.g.rotation.y+=diff*Math.min(1,dt*13);
   walkPhase+=dt*(speed===3.9?12:9.5);
   const step=Math.floor(walkPhase/Math.PI);if(step!==lastStep){lastStep=step;audio.step();}
  }
  if(transiting){const step=Math.floor(walkPhase/Math.PI);if(step!==lastStep){lastStep=step;audio.step();}}
  const swing=(moved||transiting)?Math.sin(walkPhase)*.47:0;
  cat.legs[0].rotation.x+=(swing-cat.legs[0].rotation.x)*Math.min(1,dt*14);
  cat.legs[1].rotation.x+=(-swing-cat.legs[1].rotation.x)*Math.min(1,dt*14);
  cat.arms[0].rotation.x+=(-swing*.75-cat.arms[0].rotation.x)*Math.min(1,dt*14);
  cat.arms[1].rotation.x+=(swing*.75-cat.arms[1].rotation.x)*Math.min(1,dt*14);
  cat.torso.position.y=moved?Math.abs(Math.sin(walkPhase))*.045:Math.sin(t*.002)*.007;cat.tailPivot.rotation.y=Math.sin(t*.003)*.28;
  near=null;for(const target of targets.values()){const d=distance(pos,target);if(d<1.12&&(!near||d<distance(pos,near)))near=target;}
  if(!busy&&selected){
   const arrived=distance(pos,selected)<1.07,signature=selected.id+':'+arrived+':'+path.length+':'+confirming;
   if(signature!==uiSignature){uiSignature=signature;showPanel(selected,arrived);}
   if(arrived&&autoFocus&&!path.length&&!overview&&!drag&&!turn){
     const desired=Math.atan2(pos.x-selected.point.x,pos.z-selected.point.z);yaw+=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw))*Math.min(1,dt*3.5);
     const desiredPitch=clamp(Math.atan2(selected.point.y-1.42,Math.max(.5,distance(pos,selected.point))),-.58,.66);pitch+=(desiredPitch-pitch)*Math.min(1,dt*3.5);
   }
  }
  if(useBtn){useBtn.dataset.ready=String(Boolean(!busy&&(selected||near)));useBtn.disabled=busy;}
  room.updateWindows(dt);room.setView(overview&&!repairShot&&!studyShot,overviewYaw);cat.g.visible=overview||Boolean(repairShot)||Boolean(studyShot);
  if(studyShot){
    const sit=studyShot.sit;cat.legs.forEach(l=>l.rotation.x=-1.42*sit);cat.arms.forEach((a,i)=>a.rotation.x=-.8*sit+.07*Math.sin(t*.012+i*2)*sit);cat.head.rotation.x=.12*sit;cat.head.rotation.y=.035*Math.sin(t*.003);cat.tailPivot.rotation.y=.15*Math.sin(t*.003);
    camera.position.copy(studyShot.from).lerp(studyShot.shot,studyShot.progress);camera.lookAt(studyShot.look);if(t-shadowTick>90){sun.shadow.needsUpdate=true;shadowTick=t;}
  }else if(repairShot){
    const f=repairShot.progress,beat=(Math.sin(f*8*Math.PI)+1)/2;
    cat.arms[1].rotation.x=-.58-beat*.90;cat.arms[1].rotation.z=.10;cat.arms[0].rotation.x=-.35;
    cat.head.rotation.x=.10;cat.head.rotation.y=0;cat.torso.rotation.z=.035*Math.sin(f*8*Math.PI);cat.head.rotation.z=.025*Math.sin(f*8*Math.PI);
    cat.eyes.forEach(e=>e.scale.y=cat.eyeRest);
    const easing=Math.min(1,f*7),smooth=easing*easing*(3-2*easing);
    camera.position.copy(repairShot.from).lerp(repairShot.shot,smooth);camera.lookAt(repairShot.look);
    if(t-shadowTick>90){sun.shadow.needsUpdate=true;shadowTick=t;}
  }else if(overview){
    cat.head.rotation.x=-.24;
    const scale=Math.max(1,1.10/camera.aspect),focus=vec(0,.37,0),height=13.8*scale,dist=9.9*scale;
    camera.position.set(focus.x+Math.sin(overviewYaw)*dist,focus.y+height,focus.z+Math.cos(overviewYaw)*dist);camera.lookAt(focus.x,focus.y,focus.z);
  }else{
    const eyeHeight=1.42+(!reduced&&(moved||transiting)?Math.sin(walkPhase*2)*.018:0);camera.position.set(pos.x,eyeHeight,pos.z);const cp=Math.cos(pitch);camera.lookAt(pos.x-Math.sin(yaw)*cp,eyeHeight+Math.sin(pitch),pos.z-Math.cos(yaw)*cp);
  }
  // Update moving-character shadows at a lower rate to keep touch controls responsive.
  if((overview&&moved||transiting)&&t-shadowTick>70){sun.shadow.needsUpdate=true;shadowTick=t;}
  if(!transiting&&!studyShot)state();cat.applyPose?.();renderer.render(scene,camera);updateMarkers(t);frame=requestAnimationFrame(update);
 }
 function cleanup(){
   if(dead)return;dead=true;disposeStudy?.();disposeTool(repairShot?.tool);repairShot=null;cancelAnimationFrame(frame);resizeObs.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);outside.removeEventListener('click',listClick);document.removeEventListener('fullscreenchange',fullState);window.removeEventListener('keydown',fullEscape);audio.close();
   const mats=new Set(),geos=new Set(),textures=new Set();
   scene.traverse(obj=>{if(obj.geometry)geos.add(obj.geometry);if(obj.material)for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
   geos.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());mats.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
 }
 loading.hidden=true;stage.dataset.ready='true';
 if(hasStations(mode)&&session.labSelected&&targets.has(session.labSelected)&&!arrival){
   const id=session.labSelected;choose(id,false);autoFocus=true;
 }
 if(arrival){setTransition(true,mode);busy=true;room.doorPivot.rotation.y=-Math.PI/2;}
 else if(session.justRepaired){hint.textContent='Готово! Предмет восстановлен.';session.justRepaired=null;}
 else hint.textContent=originalTip();
 update(performance.now());if(arrival)enterRoom();
 return cleanup;
}
