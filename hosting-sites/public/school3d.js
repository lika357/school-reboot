import * as T from './vendor/three.module.min.js';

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
 const floor=texCanvas(768,768,(c,w,h)=>{
   let seed=1479;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
   c.fillStyle='#75553a';c.fillRect(0,0,w,h);
   for(let j=0;j<12;j++){
    const y=j*64,offset=(j%3)*85;
    for(let i=-1;i<=3;i++){
     const x=i*256+offset,light=43+rand()*12;const grad=c.createLinearGradient(x,y,x,y+64);
     grad.addColorStop(0,`hsl(32 40% ${light+10}%)`);grad.addColorStop(.45,`hsl(35 40% ${light+16}%)`);grad.addColorStop(1,`hsl(29 37% ${light+7}%)`);
     c.fillStyle=grad;c.fillRect(x+1.5,y+1.5,253,61);
     c.save();c.beginPath();c.rect(x+2,y+2,252,60);c.clip();
     for(let k=0;k<34;k++){const a=y+rand()*61,b=rand()*6-3;c.strokeStyle=k%2?'#63422d16':'#ffe6c52a';c.lineWidth=.5+rand()*1.1;c.beginPath();c.moveTo(x,a);c.bezierCurveTo(x+65,a+b,x+160,a-b,x+256,a+.8);c.stroke();}
     if(rand()>.74){c.strokeStyle='#8c5a372e';for(let k=0;k<4;k++){c.beginPath();c.ellipse(x+140,y+30,9+k*7,2+k*1.1,.03,0,Math.PI*2);c.stroke();}}c.restore();
    }
   }
 });
 floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(3.2,2.7);floor.anisotropy=4;
 const wood=texCanvas(512,256,(c,w,h)=>{c.fillStyle='#c39868';c.fillRect(0,0,w,h);for(let i=0;i<140;i++){const y=(i*17.273)%h;c.strokeStyle=i%3?'#5c38221b':'#f3d9b540';c.lineWidth=.6+i%3*.35;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(95,y+5,340,y-7,w,y+1);c.stroke();}for(let i=0;i<8;i++){c.strokeStyle='#865b3930';c.beginPath();c.ellipse(340,92,16+i*7,2+i*1.65,.016,0,Math.PI*2);c.stroke();}});
 const wall=texCanvas(256,256,(c,w,h)=>{c.fillStyle='#f8f2df';c.fillRect(0,0,w,h);for(let i=0;i<4000;i++){const x=(i*67+i*i)%w,y=(i*113+Math.floor(i/17))%h;c.fillStyle=i%2?'#9b8e7710':'#ffffff30';c.fillRect(x,y,1,1);}});
 const chalk=texCanvas(512,256,(c,w,h)=>{c.fillStyle='#244e44';c.fillRect(0,0,w,h);for(let i=0;i<100;i++){c.strokeStyle='#b9e4d009';c.beginPath();c.moveTo((i*37)%w,(i*19)%h);c.lineTo((i*37)%w+80,(i*19)%h+8);c.stroke();}c.font='bold 34px sans-serif';c.fillStyle='#e7e9d8';c.fillText('АЛГЕБРА',33,80);c.font='26px sans-serif';c.fillText('3x + 6 = 15',45,137);c.fillText('x = 3',45,181);c.strokeStyle='#f3f5de';c.lineWidth=2;c.strokeRect(440,38,25,25);});
 const crack=texCanvas(512,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.lineWidth=5;c.strokeStyle='#0c1c19';c.beginPath();c.moveTo(215,0);c.lineTo(198,45);c.lineTo(242,87);c.lineTo(211,142);c.lineTo(275,192);c.lineTo(255,256);c.moveTo(242,87);c.lineTo(320,55);c.lineTo(380,90);c.moveTo(211,142);c.lineTo(150,166);c.lineTo(124,229);c.stroke();c.lineWidth=1.5;c.strokeStyle='#d2dacf';c.stroke();});
 const poster=(title,lines,bg)=>texCanvas(256,320,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle='#174c44';c.font='bold 23px sans-serif';c.fillText(title,18,40);c.fillStyle='#5e7768';c.font='18px sans-serif';lines.forEach((s,i)=>c.fillText(s,18,82+i*36));c.fillStyle='#1da56b';c.beginPath();c.arc(207,275,24,0,Math.PI*2);c.fill();c.strokeStyle='white';c.lineWidth=4;c.beginPath();c.moveTo(195,275);c.lineTo(204,284);c.lineTo(220,265);c.stroke();});
 return {floor,wood,wall,chalk,crack,poster};
}
function sceneMat(col,opts={}){return new T.MeshStandardMaterial({color:col,roughness:.78,metalness:0,...opts});}
class Room {
 constructor(scene,room,data){
  this.scene=scene;this.room=room;this.data=data;this.done=id=>data.items.includes(id);this.targets=new Map();this.collisions=[];this.pickables=[];
  this.tex=makeTextures();this.materials={
   white:sceneMat('#faf3df',{map:this.tex.wall}),mint:sceneMat('#9fcbaf'),trim:sceneMat('#f5f0e2'),dark:sceneMat('#304946'),metal:sceneMat('#596965',{metalness:.45,roughness:.45}),
   wood:sceneMat('#fff0d6',{map:this.tex.wood}),woodDark:sceneMat('#8b6045'),woodLight:sceneMat('#d7b583'),green:sceneMat('#37886b'),teal:sceneMat('#327f75'),
   glass:sceneMat('#d7efff',{roughness:.16,metalness:.02,transparent:true,opacity:.12,depthWrite:false}),broken:sceneMat('#b4c4c6',{transparent:true,opacity:.30,depthWrite:false}),
   dusty:sceneMat('#976e50'),screen:sceneMat('#213d45',{emissive:'#11444c',emissiveIntensity:.35}),paper:sceneMat('#fef8de'),
  };
  this.base=new T.Group();scene.add(this.base);this.construct();
 }
 box(w,h,d,x,y,z,mat,parent=this.base,shadow=true){
   const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);return mesh;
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
   const floor=b(13.45,.22,10.95,0,-.12,0,sceneMat('#fff5df',{map:this.tex.floor,roughness:.58,bumpMap:this.tex.floor,bumpScale:.014}),this.base,false);this.floor=floor;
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
   wall(this.walls.left,.24,10.7,-6.7,0);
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
   this.door();
   const wallPoster=this.tex.poster(this.room==='classroom'?'УЧИМСЯ':['ЧИТАЕМ','И ТВОРИМ'][0],this.room==='classroom'?['Знай · Думай','Проверяй','Не сдавайся']:['Читай','Исследуй','Создавай'],'#e8efd5');
   b(1.34,1.5,.055,-4.95,2.35,-5.24,m.woodDark);this.plane(1.23,1.41,-4.95,2.35,-5.20,wallPoster);
   if(this.room==='classroom') {
     this.board();
     for(const z of [-1.4,1.02,3.46])for(const x of [-3.25,.25,3.6])this.desk(x,z,x===.25&&z===1.02?'desk':null);
     this.cabinet(-5.4,-4.05);this.study();
     this.plant(5.72,4.35);this.plant(-5.85,4.4);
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
   for(const z of [-3.5,-.05,3.38]){b(.20,.68,2.04,6.43,.57,z,m.trim);for(let i=0;i<10;i++)b(.08,.57,.10,6.28,.57,z-.86+i*.19,m.woodLight);}
   b(5.1,.10,.20,0,3.31,-5.16,m.trim);b(4.9,.05,.22,0,3.24,-5.12,sceneMat('#fff8d8',{emissive:'#fff2bf',emissiveIntensity:.8}));
 }
 window(z,id){
   const m=this.materials,g=this.group(6.48,z),broken=id&&!this.done(id),b=(...a)=>this.box(...a,g);
   // No opaque backing: the courtyard is genuinely behind the wall, visible through the frames.
   for(const at of [-1.28,1.28])b(.23,2.20,.095,0,2.21,at,m.trim);
   for(const y of [1.14,3.28])b(.23,.10,2.64,0,y,0,m.trim);
   const glazing=b(.024,2.05,2.49,-.09,2.22,0,broken?m.broken:m.glass);glazing.castShadow=false;glazing.renderOrder=1;
   b(.22,2.19,.075,-.13,2.21,0,m.trim);b(.22,.075,2.56,-.13,2.22,0,m.trim);
   b(.38,.115,2.82,-.17,1.105,0,m.woodLight);
   // Raised fabric roller blinds and pull cord.
   b(.08,.27,2.48,-.18,3.115,0,sceneMat('#ede8d6'));
   b(.10,.055,2.53,-.19,2.98,0,m.trim);
   b(.022,.60,.022,-.24,2.78,1.12,m.woodDark);
   this.sphere(.034,-.24,2.48,1.12,m.trim,g);
   if(broken){this.plane(2.43,2.04,-.165,2.22,0,this.tex.crack,g,-Math.PI/2);b(.18,.07,.45,-.22,1.21,.6,m.dusty);}
   if(id)this.mark(id,g,[6.15,z],[5.3,z],2.65);
   (this.windowGroups??=[]).push(g);
 }
 board(){
  const m=this.materials,g=this.group(0,-5.2),b=(...a)=>this.box(...a,g);
  b(5.56,2.2,.15,0,2.07,0,m.woodDark);b(5.35,1.99,.16,0,2.07,.07,sceneMat('#326454'));
  this.plane(5.27,1.91,0,2.07,.16,this.tex.chalk,g);
  if(!this.done('board'))this.plane(5.27,1.91,0,2.07,.167,this.tex.crack,g);
  b(5.78,.09,.38,0,1.0,.14,m.woodLight);b(.23,.05,.10,.9,1.08,.27,m.paper);b(.25,.05,.13,-1.7,1.08,.25,m.woodDark);
  this.mark('board',g,[0,-4.9],[0,-3.75],2.76);
 }
 desk(x,z,id){
  const m=this.materials,g=this.group(x,z),damaged=id&&!this.done(id),b=(...a)=>this.box(...a,g);
  // One two-person desk and two chairs.
  const table=b(2.08,.11,.86,0,1.03,0,damaged?m.dusty:m.wood);
  if(damaged)table.rotation.z=-.12;
  for(const a of [-.85,.85])for(const d of [-.3,.3]){
   const leg=b(.075,.98,.075,a,.49,d,m.metal);
   if(damaged&&a>.5&&d>.1){leg.rotation.z=.38;leg.position.y=.36;}
  }
  b(1.88,.18,.07,0,.80,-.31,m.woodDark);
  for(const a of [-.53,.53]){
   b(.55,.085,.48,a,.52,.70,m.woodLight);
   b(.54,.42,.075,a,.83,.94,m.green);
   for(const dx of [-.21,.21])for(const dz of [.5,.9])b(.056,.52,.056,a+dx,.26,dz,m.metal);
  }
  if(!damaged){b(.39,.035,.28,-.45,1.11,-.04,m.paper);b(.31,.035,.25,.43,1.11,.02,sceneMat('#5c9680'));b(.27,.025,.027,.02,1.12,.29,sceneMat('#d7a63c'));}
  if(!damaged){
   b(.38,.012,.27,-.45,1.132,-.04,sceneMat('#f5f0de'));
   const notebook=texCanvas(128,96,(c,w,h)=>{c.fillStyle='#faf8e9';c.fillRect(0,0,w,h);c.strokeStyle='#a7c7d3';c.lineWidth=1;for(let j=9;j<h;j+=9){c.beginPath();c.moveTo(0,j);c.lineTo(w,j);c.stroke();}c.strokeStyle='#da8888';c.beginPath();c.moveTo(15,0);c.lineTo(15,h);c.stroke();});
   this.plane(.37,.26,-.45,1.140,-.04,notebook,g).rotation.x=-Math.PI/2;
   b(.024,.024,.24,-.17,1.13,.16,sceneMat('#2f5c80')).rotation.y=.34;
   b(.024,.027,.24,.68,1.126,.21,sceneMat('#a65d3c')).rotation.y=-.3;
  }
  else{b(.30,.05,.17,.12,1.09,.29,m.woodDark);this.plane(.62,.42,.34,1.10,-.04,this.tex.crack,g).rotation.x=-Math.PI/2;}
  this.block(x,z+.24,2.12,1.38);
  if(id)this.mark(id,g,[x,z],[x+1.54,z],1.65);
 }
 cabinet(x,z){
  const m=this.materials,g=this.group(x,z),b=(...a)=>this.box(...a,g),fixed=this.done('cabinet');
  b(1.66,2.52,.82,0,1.26,0,m.woodDark);b(1.50,2.40,.75,0,1.26,.04,m.woodLight);
  for(const a of [-.40,.40]){
   const door=b(.71,2.28,.07,a,1.26,.43,m.wood);
   if(!fixed&&a>.1){door.rotation.y=-.55;door.rotation.z=-.18;door.position.y=1.04;}
   b(.065,.19,.09,a+(a<0?.21:-.21),1.25,.51,m.metal);
  }
  if(fixed){b(.63,.12,.43,-.26,2.58,0,m.paper);}
  this.block(x,z,1.68,.92);this.mark('cabinet',g,[x,z],[x,z+1.05],2.85);
 }
 study(){
  const m=this.materials,g=this.group(3.55,-3.72),b=(...a)=>this.box(...a,g),fixed=this.done('study');
  b(1.94,.11,.76,0,1.02,0,m.wood);for(const x of [-.82,.82])for(const z of [-.28,.28])b(.08,.98,.08,x,.49,z,m.metal);
  b(.52,.46,.5,.5,.7,0,m.woodDark);b(.64,.08,.54,0,.52,-.72,m.woodLight);b(.64,.5,.08,0,.83,-.93,m.green);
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
  b(.65,.09,.61,0,.51,.86,m.woodLight);b(.65,.5,.09,0,.79,1.14,m.teal);for(const a of [-.25,.25])for(const d of [.63,1.07])b(.07,.5,.07,a,.25,d,m.metal);
  if(n===1)this.mark('media-desk',g,[x,z],[x,z+1.75],1.15);
  const pc=new T.Group();g.add(pc);const p=(...a)=>this.box(...a,pc);
  if(this.done('pc'+n)){
   p(.83,.57,.10,0,1.53,-.23,m.dark);p(.76,.49,.018,0,1.53,-.171,m.screen);p(.08,.23,.09,0,1.16,-.23,m.metal);p(.38,.045,.30,0,1.12,-.18,m.dark);
   const screen=texCanvas(200,120,(c,w,h)=>{c.fillStyle='#184e51';c.fillRect(0,0,w,h);c.fillStyle='#5fd6a4';c.fillRect(12,13,176,19);c.fillStyle='#e8f4dc';c.font='13px monospace';c.fillText('ШКОЛА 215',22,28);for(let i=0;i<4;i++)c.fillRect(20,47+i*14,40+i*20,5);});
   this.plane(.74,.47,0,1.53,-.155,screen,pc);p(.64,.035,.22,0,1.095,.27,m.dark);p(.13,.04,.20,.53,1.09,.22,m.dark);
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
 plant(x,z){const g=this.group(x,z),m=this.materials,b=(...a)=>this.box(...a,g);b(.57,.53,.57,0,.26,0,sceneMat('#ae8568'));b(.46,.036,.46,0,.54,0,m.woodDark);for(let i=0;i<6;i++){const t=i*1.047;this.sphere(.31,Math.cos(t)*.23,.8+(i%2)*.24,Math.sin(t)*.23,sceneMat(i%2?'#72a16c':'#477e59'),g,.75,1.55,.65);}this.block(x,z,.63,.63);}
 door(){
  const m=this.materials,g=this.group(5.23,-5.18),b=(...a)=>this.box(...a,g);
  // A real doorway and a short corridor replace the solid backing panel.
  b(.13,2.65,.25,-.71,1.325,0,m.woodDark);b(.13,2.65,.25,.71,1.325,0,m.woodDark);b(1.55,.14,.25,0,2.60,0,m.woodDark);
  const passage=this.group(5.23,-6.5);this.corridor=passage;
  this.box(1.55,.12,2.5,0,-.08,0,m.woodLight,passage,false);
  this.box(.14,2.75,2.5,-.83,1.37,0,m.white,passage,false);
  this.box(.14,2.75,2.5,.83,1.37,0,m.white,passage,false);
  this.box(1.72,.13,2.5,0,2.75,0,m.trim,passage,false);
  this.box(1.72,2.75,.12,0,1.37,-1.25,sceneMat('#38695b'),passage,false);
  this.box(1.24,.05,.27,0,2.66,-.28,sceneMat('#fff0c1',{emissive:'#ffedb9',emissiveIntensity:1.6}),passage,false);
  const pivot=new T.Group();pivot.position.set(-.65,0,.18);g.add(pivot);this.doorPivot=pivot;
  this.box(1.3,2.44,.14,.65,1.25,0,m.wood,pivot);
  this.box(.86,.64,.035,.65,1.87,.08,m.glass,pivot);
  this.sphere(.065,1.12,1.19,.12,m.metal,pivot);this.box(.18,.045,.06,1.08,1.19,.17,m.metal,pivot);
  const code=this.room==='classroom'?'215':'214';const tex=texCanvas(256,96,(c,w,h)=>{c.fillStyle='#1f6656';c.fillRect(0,0,w,h);c.fillStyle='white';c.font='bold 48px sans-serif';c.textAlign='center';c.fillText(code,128,64);});
  this.plane(.90,.32,0,2.9,.13,tex,g);
  this.mark('door',g,[5.23,-5.07],[5.23,-3.95],2.02);
 }
 setView(overview,yaw){
   this.ceiling.visible=!overview;this.corridor.visible=!overview;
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
function createCat(data){
 const g=new T.Group();const ginger=data.pet==='ginger';
 const fur=sceneMat(ginger?'#ed9c70':'#b8b8cf'),white=sceneMat('#fff7e6'),pink=sceneMat('#f5a3b4'),dark=sceneMat('#303039'),eye=sceneMat(ginger?'#c79328':'#c4a24e',{roughness:.29}),green=sceneMat('#18875c'),sweater=sceneMat(ginger?'#e9d8b6':'#aaaabf'),pants=sceneMat(ginger?'#862f39':'#9699b1');
 const shape=(parent,r,x,y,z,sx,sy,sz,mat)=>{const a=new T.Mesh(new T.SphereGeometry(r,24,16),mat);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.castShadow=true;parent.add(a);return a;};
 const block=(parent,w,h,d,x,y,z,mat)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;};
 const torso=new T.Group();g.add(torso);
 shape(torso,.38,0,.70,0,.83,1.08,.67,sweater);
 // A ribbed hem and cuffs give the original knit sweaters a tactile shape.
 for(let i=0;i<8;i++){const a=i*Math.PI/4;shape(torso,.07,Math.sin(a)*.29,.43,Math.cos(a)*.22,.62,1.8,.55,sweater);}
 const head=new T.Group();head.position.y=1.20;torso.add(head);
 shape(head,.44,0,0,0,1.12,.91,.88,fur);
 function ear(side){
  const outer=new T.Shape();outer.moveTo(-.16,0);outer.lineTo(.10,.38);outer.quadraticCurveTo(.16,.39,.18,.30);outer.lineTo(.29,-.06);outer.closePath();
  const geo=new T.ExtrudeGeometry(outer,{depth:.085,bevelEnabled:true,bevelSize:.034,bevelThickness:.024,bevelSegments:2,steps:1});
  const mesh=new T.Mesh(geo,fur);mesh.castShadow=true;mesh.rotation.z=side*-.20;mesh.scale.x=side;mesh.position.set(side*.24,.24,-.02);head.add(mesh);
  const inner=new T.Shape();inner.moveTo(-.09,.025);inner.lineTo(.095,.28);inner.lineTo(.20,-.01);inner.closePath();
  const inMesh=new T.Mesh(new T.ShapeGeometry(inner),pink);inMesh.scale.x=side;inMesh.rotation.z=side*-.20;inMesh.position.set(side*.24,.24,.093);head.add(inMesh);
 }
 ear(-1);ear(1);
 shape(head,.18,-.13,-.11,.29,1.07,.75,.73,white);shape(head,.18,.13,-.11,.29,1.07,.75,.73,white);shape(head,.18,0,-.22,.24,1.15,.42,.68,white);
 const eyes=[];
 for(const side of [-1,1]){
  const x=side*.19,eyeg=new T.Group();eyeg.position.set(x,.11,.31);head.add(eyeg);eyes.push(eyeg);
  // Large, glossy, expressive eyes with warm sclera, iris and two catchlights.
  shape(eyeg,.159,0,-.005,.005,.92,1.06,.55,dark);
  shape(eyeg,.148,0,-.002,.042,.92,1.04,.49,white);
  shape(eyeg,.121,0,.007,.092,.87,1.03,.49,eye);
  shape(eyeg,.084,0,.01,.135,.83,1.08,.42,dark);
  shape(eyeg,.032,-.030,.053,.169,1,1,.65,white);
  shape(eyeg,.016,.025,-.019,.170,1,1,.70,white);
  const brow=new T.CatmullRomCurve3([vec(x-.084,.285,.319),vec(x,.315,.324),vec(x+.084,.28,.317)]);
  head.add(new T.Mesh(new T.TubeGeometry(brow,10,.014,6,false),sceneMat(ginger?'#9c5e46':'#88849e')));
  shape(head,.066,side*.30,-.10,.365,1.05,.44,.28,sceneMat('#f5b5b1'));
  for(let i=0;i<3;i++){const line=new T.Line(new T.BufferGeometry().setFromPoints([vec(side*.27,-.11-i*.035,.35),vec(side*(.49+i*.008),-.07-i*.057,.28)]),new T.LineBasicMaterial({color:'#695f66'}));head.add(line);}
 }
 shape(head,.066,0,-.085,.435,1.12,.74,.72,pink);
 const smile=new T.CatmullRomCurve3([vec(-.11,-.165,.397),vec(0,-.195,.402),vec(.11,-.165,.397)]);
 const smileMesh=new T.Mesh(new T.TubeGeometry(smile,12,.013,6,false),dark);head.add(smileMesh);
 const mouth=new T.Group();mouth.position.set(0,-.188,.407);head.add(mouth);
 shape(mouth,.075,0,0,0,1.12,.78,.28,dark);shape(mouth,.040,0,-.026,.018,1.05,.48,.35,pink);mouth.visible=false;
 if(ginger){shape(head,.116,0,.38,.07,.5,1.45,.52,fur);const a=shape(head,.105,-.095,.35,.17,1.1,.56,.45,green);a.rotation.z=.35;const b=shape(head,.105,.095,.35,.17,1.1,.56,.45,green);b.rotation.z=-.35;shape(head,.057,0,.35,.19,1,1,.65,green);}
 else{shape(head,.105,-.095,-.37,.25,1.1,.75,.46,green).rotation.z=.22;shape(head,.105,.095,-.37,.25,1.1,.75,.46,green).rotation.z=-.22;shape(head,.053,0,-.37,.28,1,1,.65,green);}
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const leg=new T.Group();leg.position.set(side*.15,.42,0);g.add(leg);legs.push(leg);
  shape(leg,.13,0,-.15,0,.78,1.45,.84,pants);shape(leg,.125,0,-.32,.035,.94,.55,1.30,white);
  const arm=new T.Group();arm.position.set(side*.30,.89,0);torso.add(arm);arm.rotation.z=side*.20;arms.push(arm);
  shape(arm,.115,side*.025,-.15,0,.84,1.62,.83,sweater);shape(arm,.10,side*.04,-.31,.035,1,1,.97,white);
 }
 if(ginger){const skirt=new T.Mesh(new T.CylinderGeometry(.24,.34,.23,28),pants);skirt.position.y=.43;torso.add(skirt);for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const stripe=block(torso,.022,.21,.045,Math.sin(a)*.31,.43,Math.cos(a)*.31,sceneMat('#ad6657'));stripe.rotation.y=a;}}
 const tailPivot=new T.Group();tailPivot.position.set(0,.40,-.18);g.add(tailPivot);
 const tailPath=new T.CatmullRomCurve3([vec(0,0,0),vec(.15,.06,-.22),vec(.35,.25,-.36),vec(.41,.44,-.36),vec(.23,.55,-.36)]);
 const tail=new T.Mesh(new T.TubeGeometry(tailPath,20,.075,10,false),fur);tail.castShadow=true;tailPivot.add(tail);
 shape(tailPivot,.08,.23,.55,-.36,1.2,1.1,1.05,white);
 if(data.equipped==='hat'){sweater.color.set('#cf5058');pants.color.set('#9a454d');const hat=new T.Mesh(new T.ConeGeometry(.25,.36,20),sceneMat('#d25057'));hat.position.set(.03,.54,0);hat.rotation.z=-.19;head.add(hat);shape(head,.078,.07,.72,0,1,1,1,white);}
 if(data.equipped==='scarf'){const ring=new T.Mesh(new T.TorusGeometry(.24,.067,12,32),sceneMat('#e6ad58'));ring.rotation.x=Math.PI/2;ring.position.y=.96;torso.add(ring);shape(torso,.09,.19,.82,.24,.62,1.75,.4,sceneMat('#e6ad58'));}
 if(data.equipped==='glasses'){for(const side of [-1,1]){const frame=new T.Mesh(new T.TorusGeometry(.151,.021,8,24),green);frame.position.set(side*.19,.07,.42);head.add(frame);}block(head,.12,.028,.03,0,.10,.41,green);}
 if(data.equipped==='bag'){sweater.color.set('#edf0db');pants.color.set('#71938d');shape(torso,.22,0,.73,-.27,1.05,1.22,.60,sceneMat('#e9efcd'));}
 if(data.equipped==='sport'){sweater.color.set('#268b62');pants.color.set('#33745e');shape(torso,.392,0,.70,.01,.83,1.04,.67,sceneMat('#37a37b'));}
 return {g,head,torso,arms,legs,tailPivot,eyes,mouth,smileMesh};
}
// Lightweight independent character scene for story, wardrobe, repair and profile.
// Transparent canvas lets the original classroom/studio artwork remain visible.
export function mountHeroScene(host,data){
 const container=host.querySelector('[data-hero-canvas]'),mode=host.dataset.heroMode;
 if(!container)return ()=>{};
 const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
 let renderer;
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'default'});}
 catch{return ()=>{};}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.05,30);
 const repair=mode==='repair',cat=createCat({...data,equipped:host.dataset.heroGear||null});
 scene.add(cat.g);
 scene.add(new T.HemisphereLight('#fff8e9','#87a59a',2.2));
 const key=new T.DirectionalLight('#fff1d7',3.2);key.position.set(-3,4,5);scene.add(key);
 const rim=new T.DirectionalLight('#c0f5da',2.1);rim.position.set(3,3,-4);scene.add(rim);
 renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.27;renderer.outputColorSpace=T.SRGBColorSpace;
 container.append(renderer.domElement);
 // A tiny contact shadow anchors the moving mascot to the floor.
 const shadowTexture=texCanvas(128,64,(c,w,h)=>{const a=c.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);a.addColorStop(0,'rgba(28,55,43,.40)');a.addColorStop(1,'rgba(28,55,43,0)');c.scale(1,.5);c.fillStyle=a;c.fillRect(0,0,w,h*2);});
 const shadow=new T.Mesh(new T.PlaneGeometry(1.7,.85),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.006;scene.add(shadow);
 let hammer,work,workSpark;
 const mat=(c,opts)=>sceneMat(c,opts);
 const box=(parent,w,h,d,x,y,z,m)=>{const a=new T.Mesh(new T.BoxGeometry(w,h,d),m);a.position.set(x,y,z);parent.add(a);return a;};
 if(repair){
   const timber=mat('#b28d60'),metal=mat('#667f82',{metalness:.45,roughness:.36}),green=mat('#31845f'),paper=mat('#f3e7c7');
   hammer=new T.Group();hammer.position.set(.03,-.31,.04);cat.arms[1].add(hammer);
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
 const resize=()=>{const {width,height}=container.getBoundingClientRect();if(width<2||height<2)return;camera.aspect=width/height;
   const heightFit=repair?2.16:2.12,widthFit=repair?2.35:1.55,dist=Math.max(heightFit,widthFit/camera.aspect)/(2*Math.tan(camera.fov*Math.PI/360));
   camera.position.set(repair?2.1:0,1.20,dist);camera.lookAt(repair?.08:0,.90,0);
   renderer.setSize(width,height,false);};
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
   cat.eyes.forEach(eye=>eye.scale.y=open);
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
     cat.mouth.visible=phase<3.2||laugh;cat.mouth.scale.y=.35+Math.abs(Math.sin(t*(laugh?16:8)))*.85;
     cat.smileMesh.visible=!cat.mouth.visible;
     if(laugh){cat.eyes.forEach(e=>e.scale.y=.25+open*.18);cat.torso.position.y+=Math.abs(Math.sin(t*12))*.05;}
   }else if(mode==='wardrobe'||mode==='profile'){
     const spin=mode==='wardrobe'?Math.min(1,t/3.3):0;
     cat.g.rotation.y=mode==='wardrobe'?(spin*spin*(3-2*spin))*Math.PI*2+Math.sin(t*1.45)*.19:Math.sin(t*1.1)*.26;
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
function repairPresentation(stage,data,id,name){
 const overlay=stage.querySelector('[data-world-repair]'),hero=overlay.querySelector('[data-hero-scene]'),progress=overlay.querySelector('[data-repair-progress]');
 const object=overlay.querySelector('[data-repair-object]'),message=overlay.querySelector('[data-repair-message]');
 const subject={board:'▤',desk:'▰',window:'⊞',cabinet:'▥',study:'✎',books:'▥','media-desk':'▰',pc1:'▣',pc2:'▣',pc3:'▣',reading:'▰'};
 hero.dataset.repairTarget=id;object.textContent=subject[id]||'⚒';
 overlay.querySelector('[data-repair-title]').textContent=name;
 message.textContent=(data.pet==='ginger'?'СберКошка':'СберКот')+' взял'+(data.pet==='ginger'?'ась':'ся')+' за работу!';
 overlay.hidden=false;progress.value=0;
 const dispose=mountHeroScene(hero,data);
 return {update(f){progress.value=Math.round(f*90);if(f>.7)message.textContent='Проверяем результат…';},close(){dispose();overlay.hidden=true;}};
}
export function mountSchool3D(stage,data,handlers,session={}){
 const outside=stage.closest('.school-world');
 const $=selector=>outside.querySelector(selector);
 const host=$('[data-world-canvas]'),loading=$('[data-world-loading]');
 let renderer;
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}
 catch(error){
  try{renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'default'});}
  catch{
   // A GPU-less browser can still complete the learning/rebuilding loop from the mission list.
   loading.innerHTML='<img class="fallback-picture" src="/assets/school-room.webp" alt=""><strong>Этот браузер не смог открыть 3D.</strong><p class="fallback-note">Попробуй включить аппаратное ускорение. Пока можно восстанавливать школу через список задач.</p><button class="fallback-open">Открыть задачи</button>';
   const missions=$('.play-missions'),status=loading.querySelector('.fallback-note'),open=()=>{missions.open=true;};
   loading.querySelector('.fallback-open').addEventListener('click',open);
   let pending=false,dead=false,presentation=null;
   const click=async e=>{const b=e.target.closest('[data-world-target]');if(!b||pending)return;const id=b.dataset.worldTarget,entry=data.itemsCatalog.find(x=>x.id===id);
     if(id==='door'){if(data.room!=='library'&&!FIRST.every(x=>data.items.includes(x))){status.textContent='Дверь откроется после всех пяти улучшений.';missions.open=false;return;}}
     else if(!entry||data.items.includes(id)||entry.cost>data.balance){status.textContent=data.items.includes(id)?'Этот предмет уже восстановлен.':'Недостаточно очков знаний.';missions.open=false;return;}
     if(id!=='door'&&!window.confirm(entry.name+' за '+entry.cost+' очков знаний?'))return;
     pending=true;
     try{if(id==='door')await handlers.room(data.room==='library'?'classroom':'library');else{
       missions.open=false;presentation=repairPresentation(stage,data,id,entry.name);
       const start=performance.now(),duration=window.matchMedia('(prefers-reduced-motion:reduce)').matches?140:2050;
       await new Promise(resolve=>{const step=t=>{if(dead){resolve();return;}const f=Math.min(1,(t-start)/duration);presentation.update(f);if(f<1)requestAnimationFrame(step);else resolve();};requestAnimationFrame(step);});
       if(!dead)await handlers.buy(id);
     }}
     catch(error){status.textContent=error.message;missions.open=false;pending=false;}
     finally{presentation?.close();presentation=null;if(!dead)pending=false;}
   };
   outside.addEventListener('click',click);return ()=>{dead=true;presentation?.close();outside.removeEventListener('click',click);};
  }
 }
 const scene=new T.Scene();scene.background=color('#c9dfd4');scene.fog=new T.Fog('#c9dfd4',22,45);
 const touch=window.matchMedia('(pointer:coarse)').matches;
 const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,touch?1.35:1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;renderer.outputColorSpace=T.SRGBColorSpace;
 host.append(renderer.domElement);
 scene.add(new T.HemisphereLight('#fff8ed','#78867c',1.8));
 const sun=new T.DirectionalLight('#fff0cb',3.3);sun.position.set(9,8,2);sun.castShadow=true;sun.shadow.mapSize.set(touch?1024:1536,touch?1024:1536);sun.shadow.camera.left=-10;sun.shadow.camera.right=10;sun.shadow.camera.top=9;sun.shadow.camera.bottom=-9;sun.shadow.camera.near=.1;sun.shadow.camera.far=30;sun.shadow.bias=-.0002;sun.shadow.normalBias=.023;scene.add(sun);
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
 const fill=new T.DirectionalLight('#d9ebff',.85);fill.position.set(-5,5,-4);scene.add(fill);
 const mode=FIRST.every(id=>data.items.includes(id))&&data.room==='library'?'library':'classroom';
 const room=new Room(scene,mode,data),cat=createCat(data);scene.add(cat.g);
 const arrival=session.transition?.to===mode;
 const saved=session.room===mode?session.position:null, spawn=mode==='classroom'?{x:-5.05,z:3.75}:{x:5.15,z:-3.9};
 const safe=arrival?{x:5.23,z:-5.57}:saved&&!room.blocked(saved.x,saved.z)?saved:spawn;
 cat.g.position.set(safe.x,0,safe.z);cat.g.rotation.y=arrival?0:session.room===mode?(session.facing??0):0;
 const camera=new T.PerspectiveCamera(65,1,.06,80);
 let yaw=arrival?Math.PI:session.room===mode?(session.yaw??-.55):(mode==='classroom'?-.55:2.55),pitch=arrival?-.04:session.pitch??-.06,overview=session.overview??false;
 let overviewYaw=session.overviewYaw??.35;
 let presentation=null;
 let path=[],selected=null,near=null,walkPhase=0,lastStep=-1,frame=0,last=0,dead=false,busy=false,drag=null,autoFocus=false,confirming=false,transiting=arrival;
 let vx=0,vz=0,lookDX=0,lookDY=0,viewW=0,viewH=0,preTransition=null;
 const keys=new Set(),audio=makeAudio();
 if(session.muted)audio.toggle();
 const soundBtn=$('[data-world-sound]'),cameraBtn=$('[data-world-camera]'),panel=$('[data-world-interaction]'),action=$('[data-world-action]');
 const cancelBtn=$('[data-world-cancel]'),closeBtn=$('[data-world-close]'),useBtn=$('[data-world-use]');
 const transition=$('[data-world-transition]'),transitionTitle=$('[data-world-transition-title]');
 const markerLayer=$('[data-world-markers]'),hint=$('[data-world-hint]');
 const originalTip=()=>overview?'Нажми на оранжевый знак или на пол.':touch?'Джойстик — ходьба · пальцем — осмотр':'WASD — ходьба · потяни мышью, чтобы осмотреться';
 const soundState=()=>{soundBtn.dataset.muted=String(Boolean(session.muted));soundBtn.title=session.muted?'Включить звук':'Выключить звук';soundBtn.setAttribute('aria-label',soundBtn.title);soundBtn.setAttribute('aria-pressed',String(!session.muted));};soundState();
 const targets=room.targets,done=id=>data.items.includes(id),unlocked=FIRST.every(done);
 const dependencies={'study':['board','desk'],'reading':['books'],'pc1':['media-desk'],'pc2':['media-desk'],'pc3':['media-desk']};
 const item=id=>data.itemsCatalog.find(row=>row.id===id);
 const title=id=>id==='door'?(mode==='classroom'?'Дверь в кабинет 215':'Дверь в кабинет 214'):item(id)?.name||'Предмет';
 const locked=id=>id==='door'&&mode==='classroom'&&!unlocked;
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
   hint.textContent=path.length?'Подхожу к предмету…':'Я рядом. Нажми действие.';
   showPanel(target,distance(cat.g.position,target)<1.07);
 }
 function showPanel(target,arrived){
   if(!target){panel.hidden=true;return;}
   const id=target.id,entry=item(id),door=id==='door',isDone=done(id),isLocked=locked(id);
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
   const el=document.createElement('button');el.type='button';el.className='play-marker';el.textContent=target.id==='door'?(locked(target.id)?'⌑':'➜'):'!';
   el.dataset.door=String(target.id==='door');el.dataset.locked=String(locked(target.id));el.hidden=true;el.title=title(target.id);el.setAttribute('aria-label',title(target.id));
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
     const el=markerElements.get(target.id),door=target.id==='door';
     const at=project(target.point),visible=!transiting&&at&&(overview||distance(cat.g.position,target)<10.5||selected===target)&&(door||!done(target.id)||selected===target);
     el.hidden=!visible;
     if(visible){el.style.left=clamp(at.x,20,viewW-20)+'px';el.style.top=clamp(at.y+Math.sin(t*.0025+target.point.x)*2.5,20,viewH-20)+'px';el.dataset.selected=String(selected===target);}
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
   if(nextMode)transitionTitle.textContent=nextMode==='library'?'Медиакабинет 215':'Кабинет 214';
 }
 async function passDoor(){
   const next=mode==='classroom'?'library':'classroom',pos=cat.g.position;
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
 async function interact(){
   if(busy)return;
   const target=selected||near||centerTarget();
   if(!target){hint.textContent='Выбери оранжевый знак, чтобы открыть задание.';return;}
   if(selected!==target){choose(target.id);return;}
   const id=target.id,arrived=distance(cat.g.position,target)<1.07;
   showPanel(target,arrived);if(action.disabled)return;
   if(!arrived){approach(target);return;}
   if(id!=='door'&&!confirming){confirming=true;showPanel(target,true);return;}
   busy=true;action.disabled=true;cancelBtn.hidden=true;state();stopPath();clear();
   try{
    if(id==='door'){await passDoor();}
    else{
      audio.chime();hint.textContent='Ремонтируем…';panel.hidden=true;presentation=repairPresentation(stage,data,id,title(id));
      const sparks=new T.Group();scene.add(sparks);
      const starMat=new T.MeshBasicMaterial({color:'#fff09b',transparent:true,opacity:1});
      for(let i=0;i<14;i++){const spark=new T.Mesh(new T.OctahedronGeometry(.075+(i%3)*.018),starMat);sparks.add(spark);}
      await tween(2050,(f)=>{presentation?.update(f);sparks.children.forEach((v,i)=>{const a=i/14*Math.PI*2;v.position.set(target.point.x+Math.cos(a)*f*1.1,Math.min(2.8,target.point.y)+f*.65,target.point.z+Math.sin(a)*f*1.1);v.rotation.set(f*4,i,f*3);});starMat.opacity=1-f;});
      sparks.children.forEach(v=>v.geometry.dispose());starMat.dispose();scene.remove(sparks);
      if(dead)return;session.justRepaired=id;await handlers.buy(id);
    }
   }catch(error){hint.textContent=error.message||'Не удалось выполнить действие';busy=false;transiting=false;session.justRepaired=null;confirming=false;showPanel(target,true);}
   finally{presentation?.close();presentation=null;}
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
  if(!stage.isConnected||!keyCodes.includes(e.code)||e.target.matches?.('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;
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
 action.addEventListener('click',interact);useBtn.addEventListener('click',()=>{restoreFocus();audio.ensure();interact();});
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
  useBtn.dataset.ready=String(Boolean(!busy&&(selected||near)));useBtn.disabled=busy;
  room.setView(overview,overviewYaw);cat.g.visible=overview;
  if(overview){
    cat.head.rotation.x=-.24;
    const scale=Math.max(1,1.10/camera.aspect),focus=vec(0,.37,0),height=13.8*scale,dist=9.9*scale;
    camera.position.set(focus.x+Math.sin(overviewYaw)*dist,focus.y+height,focus.z+Math.cos(overviewYaw)*dist);camera.lookAt(focus.x,focus.y,focus.z);
  }else{
    const eyeHeight=1.42+(!reduced&&(moved||transiting)?Math.sin(walkPhase*2)*.018:0);camera.position.set(pos.x,eyeHeight,pos.z);const cp=Math.cos(pitch);camera.lookAt(pos.x-Math.sin(yaw)*cp,eyeHeight+Math.sin(pitch),pos.z-Math.cos(yaw)*cp);
  }
  // Update moving-character shadows at a lower rate to keep touch controls responsive.
  if((overview&&moved||transiting)&&t-shadowTick>70){sun.shadow.needsUpdate=true;shadowTick=t;}
  if(!transiting)state();renderer.render(scene,camera);updateMarkers(t);frame=requestAnimationFrame(update);
 }
 function cleanup(){
   if(dead)return;dead=true;presentation?.close();presentation=null;cancelAnimationFrame(frame);resizeObs.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);outside.removeEventListener('click',listClick);document.removeEventListener('fullscreenchange',fullState);window.removeEventListener('keydown',fullEscape);audio.close();
   const mats=new Set(),geos=new Set(),textures=new Set();
   scene.traverse(obj=>{if(obj.geometry)geos.add(obj.geometry);if(obj.material)for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
   geos.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());mats.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
 }
 loading.hidden=true;stage.dataset.ready='true';
 if(arrival){setTransition(true,mode);busy=true;room.doorPivot.rotation.y=-Math.PI/2;}
 else if(session.justRepaired){hint.textContent='Готово! '+title(session.justRepaired)+' восстановлено.';session.justRepaired=null;}
 else hint.textContent=originalTip();
 update(performance.now());if(arrival)enterRoom();
 return cleanup;
}
