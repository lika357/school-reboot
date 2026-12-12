import * as T from './vendor/three.module.min.js';

const palettes = {
  archive: [0x273c3d,0xc0ad7b,0x457568,0xffddb4],
  arcade: [0x192644,0x9caebd,0x4ab8bf,0xc6f3ff],
  atelier: [0x4b3340,0xdec0ad,0xb05a83,0xffd5e0],
  garden: [0x293d32,0xc2b38b,0x7d9563,0xe9ffbd],
};
const clamp = (x, max=1) => Math.min(max,Math.max(0,x));

export function mountQuickWorld(host, {school,plan,onCargo,cinema=false}) {
  const [dark,trim,accent,light] = palettes[school] || palettes.archive;
  const renderer = new T.WebGLRenderer({antialias:true,alpha:false});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(54,1,.1,65);
  const target = new T.Vector3(), eye = new T.Vector3();
  const ray = new T.Raycaster(), cursor = new T.Vector2();
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  scene.background = new T.Color(dark);
  scene.fog = new T.Fog(dark,15,34);
  host.append(canvas);

  const material = (color,roughness=.68,metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
  const ink=material(0x191b1d), porcelain=material(0xffeddb), wood=material(trim,.55), darkWood=material(dark), chrome=material(0x718082,.42,.52);
  const white=material(0xf1eddf), trail=material(accent,.48), paper=material(0xf2d88e), glass=material(0x53a999,.28,.18);
  const line=material(0xc5ede1), frameMaterial=material(trim,.45,.32);
  const textures = new Set();
  let disposed=false, width=0, height=0, cargoAvailable=false, cargoOffset=0, sim=0, shot=0;
  let shortBranch='unsure', activeSpeaker=-1, mouth=0, clock=0, focus='predict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make=(g,m,parent=scene,x=0,y=0,z=0)=>{
    const obj=new T.Mesh(g,m);
    obj.position.set(x,y,z);
    obj.castShadow=true;
    obj.receiveShadow=true;
    parent.add(obj);
    return obj;
  };
  const block=(x,y,z,w,h,d,m,parent=scene)=>make(new T.BoxGeometry(w,h,d),m,parent,x,y,z);
  const sphere=(x,y,z,r,m,parent=scene)=>make(new T.SphereGeometry(r,20,14),m,parent,x,y,z);
  const tube=(x,y,z,r,h,m,parent=scene)=>make(new T.CylinderGeometry(r,r,h,18),m,parent,x,y,z);
  const arm=(radius,length,m,parent)=>make(new T.CapsuleGeometry(radius,length,4,8),m,parent);
  function group(x,y,z,parent=scene) {
    const obj=new T.Group();
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  function mapTexture(name,m,repeat=1) {
    const texture = new T.TextureLoader().load(`/assets/${name}.webp`, loaded=>{
      if (disposed) { loaded.dispose(); return; }
      loaded.colorSpace=T.SRGBColorSpace;
      loaded.wrapS=loaded.wrapT=T.RepeatWrapping;
      loaded.repeat.set(repeat,repeat);
      m.map=loaded;
      m.needsUpdate=true;
      render();
    },undefined,()=>{});
    textures.add(texture);
  }
  mapTexture('mirror-pbr-wood',wood,2);
  const floor=material(0xa6a6a0,.73);
  mapTexture('mirror-pbr-parquet',floor,4);
  block(0,-.28,0,29,.48,29,floor);
  block(0,4,-5.5,26,8,.35,darkWood);
  block(-9,4,0,.4,8,15,darkWood);
  for (const x of [-7,-2.4,2.4,7]) block(x,3.8,-5.24,.17,7.6,.24,frameMaterial);
  for (const y of [.48,2.3,6.6]) block(0,y,-5.24,21,.11,.21,frameMaterial);
  const windowMat=material(0xf6efde);
  windowMat.emissive=new T.Color(light);
  windowMat.emissiveIntensity=.33;
  mapTexture(school==='archive'?'investigation-forest':`mirror-window-${school}`,windowMat);
  block(0,4.35,-5.19,7.9,3.62,.14,windowMat);
  for (const x of [-4,-2,0,2,4]) block(x,4.35,-5.04,.08,3.7,.1,frameMaterial);
  for (const y of [2.55,4.35,6.15]) block(0,y,-5.04,8,.08,.1,frameMaterial);
  const lampshade=tube(0,6.1,1,.52,.18,white);
  lampshade.material=material(0xfff0da,.45);
  lampshade.material.emissive=new T.Color(light);
  lampshade.material.emissiveIntensity=1;
  tube(0,6.8,1,.032,1.4,chrome);
  const sky=new T.HemisphereLight(light,dark,.95);
  const key=new T.DirectionalLight(light,3.2);
  key.position.set(1,7,5);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:23});
  key.shadow.mapSize.set(1024,1024);
  key.shadow.bias=-.0002;
  const fill=new T.DirectionalLight(0xbdeaff,1.2);
  fill.position.set(-5,3,-4);
  scene.add(sky,key,fill);

  block(0,.82,0,8.5,.28,3.62,wood);
  block(0,.66,0,8.15,.18,3.42,darkWood);
  for (const x of [-3.88,3.88]) for (const z of [-1.52,1.52]) block(x,.35,z,.29,.74,.29,chrome);
  const lanes=[-.69,.69];
  for (const z of lanes) {
    block(0,1.005,z,7.8,.075,1.05,darkWood);
    for (const offset of [-.38,.38]) block(0,1.06,z+offset,7.76,.045,.045,chrome);
    block(-2.87,1.055,z,.055,.018,.92,line);
    for (const x of [-1.9,-.85,.2,1.23,2.27,3.23]) block(x,1.061,z,.023,.013,.26,frameMaterial);
  }
  const carts = lanes.map((z,index)=>{
    const cart=group(-2.87,1.08,z), wheels=[];
    block(0,.35,0,1.03,.22,.74,index?trail:white,cart);
    block(0,.49,0,.92,.075,.65,index?trail:white,cart);
    block(.5,.36,0,.06,.12,.46,frameMaterial,cart);
    for (const x of [-.34,.34]) for (const edge of [-.37,.37]) {
      const wheel=tube(x,.145,edge,.158,.085,ink,cart);
      wheel.rotation.x=Math.PI/2;
      wheels.push(wheel);
    }
    return {cart,wheels};
  });
  const cargo=group(-2.87,1.68,lanes[1]);
  block(0,.06,0,.78,.12,.66,wood,cargo);
  for (const x of [-.2,.2]) {
    tube(x,.29,0,.125,.36,glass,cargo);
    tube(x,.52,0,.057,.12,glass,cargo);
    tube(x,.6,0,.071,.047,paper,cargo);
  }
  const cargoHit=block(0,.27,0,1.18,.88,1.04,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),cargo);
  cargoHit.castShadow=cargoHit.receiveShadow=false;
  const arrows=lanes.map(z=>{
    const arrow = new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(-1.92,1.77,z),.87,0xcbf9d6,.18,.13);
    scene.add(arrow);
    return arrow;
  });
  const cookie=tube(0,2.25,0,.2,.08,material(0xd79853));
  cookie.rotation.x=Math.PI*.48;
  for (const [x,z] of [[-.08,.02],[.06,-.07],[.1,.07],[-.04,-.11]]) sphere(x,.047,z,.023,ink,cookie);
  const medals = [-3.03,-1.98].map(x=>{
    const medal=tube(x,2.35,-1.08,.14,.045,paper);
    medal.rotation.x=Math.PI*.48;
    return medal;
  });

  function boy(x,z,second) {
    const figure=group(x,1.06,z), head=group(0,1.08,0,figure);
    const bodyMaterial=material(second ? 0x293941 : 0x42322c);
    const chest=arm(.17,.28,bodyMaterial,figure);
    chest.position.y=.66;
    const headMesh=sphere(0,0,0,.27,porcelain,head);
    headMesh.scale.set(.92,1.04,.94);
    const eyes=[-.09,.09].map(i=>sphere(i,.045,.232,.027,ink,head));
    const jaw=sphere(0,-.09,.242,.051,ink,head);
    jaw.scale.set(1,.17,.22);
    if (second) {
      for (const side of [-1,1]) {
        const rim=make(new T.TorusGeometry(.073,.012,8,16),ink,head,side*.091,.052,.247);
        rim.rotation.y=side*.09;
      }
      block(0,.057,.25,.052,.018,.019,ink,head);
      block(0,.155,-.028,.24,.048,.155,ink,head);
    } else {
      const hat=sphere(0,.16,-.03,.23,bodyMaterial,head);
      hat.scale.set(1,.46,1);
      block(.07,.174,.167,.28,.034,.22,bodyMaterial,head);
    }
    const arms=[-1,1].map(side=>{
      const pivot=group(side*.175,.82,0,figure);
      arm(.04,.31,bodyMaterial,pivot).position.y=-.2;
      sphere(0,-.42,0,.063,porcelain,pivot);
      pivot.rotation.z=side*.31;
      return pivot;
    });
    const legs=[-1,1].map(side=>{
      const pivot=group(side*.095,.49,0,figure);
      arm(.042,.29,ink,pivot).position.y=-.17;
      block(0,-.36,.044,.124,.081,.18,ink,pivot);
      return pivot;
    });
    return {figure,head,arms,legs,eyes,jaw};
  }
  const actors=[boy(-3.17,-1.43,false),boy(-1.9,-1.52,true)];
  const pan = new T.Vector3(), look = new T.Vector3();
  const projection = new T.Vector3();
  const follow={predict:[6.5,5.1,8.8,.05,.22,0],unload:[4.4,4.4,7.2,-1.05,.34,.12],ready:[5.6,4.5,8.1,-.38,.31,0],running:[6.7,5.9,9.2,.55,.39,.02],result:[6.1,5,8.9,.76,.35,.04]};

  function render() {
    if (disposed||!width||!height) return;
    const wide=width/height>1.12;
    const angle=cinema&&shot===0?[-1.28,2.83,2.45,-2.43,1.85,-1.17]
      : cinema&&shot===4?[-.82,2.9,3.0,-2.6,1.7,-.85]
      : cinema?[6.6,5.7,8.5,.28,.55,0]
      : follow[focus]||follow.result;
    pan.set(angle[0],angle[1],angle[2]);
    look.set(angle[3],angle[4],angle[5]);
    if (cinema && !reduced) pan.x += (clock % 4) * .075;
    if (!cinema && !wide) look.y -= .35;
    eye.copy(pan);
    target.copy(look);
    const fov=cinema&&shot===0 ? (wide?42:49) : width/height<.72?70:width/height<1?61:48;
    if(camera.fov!==fov) {camera.fov=fov;camera.updateProjectionMatrix();}
    camera.position.copy(eye);
    camera.lookAt(target);
    const distance=sim ** 2 * 1.21;
    const ratio=cargoOffset>=1?1:plan.mass/(plan.mass+plan.weight);
    for (const [index,{cart,wheels}] of carts.entries()) {
      const shift=distance*(index?ratio:1);
      cart.position.x=-2.87+shift;
      for (const wheel of wheels) wheel.rotation.y=-shift/.158;
      arrows[index].position.x=cart.position.x+.8;
      arrows[index].visible=!cinema || shot===1 || shot===2 || (shortBranch==='same'&&shot===4);
    }
    cargo.position.set(carts[1].cart.position.x-cargoOffset*.35,1.67+Math.sin(cargoOffset*Math.PI)*.86,lanes[1]+cargoOffset*.83);
    cargo.visible=cargoOffset<.98;
    const stageProp=cinema&&shot===0;
    cookie.visible=stageProp&&(shortBranch==='faster'||shortBranch==='ready');
    cookie.position.set(-2.98,2.32+Math.sin(clock*4)*.045,-1.08);
    medals.forEach((medal,index)=>{
      medal.visible=stageProp&&shortBranch==='same';
      medal.rotation.z=reduced?0:Math.sin(clock*6+index)*.2;
    });
    actors.forEach(({figure,head,arms,legs,eyes,jaw},index)=>{
      const speaking=index===activeSpeaker;
      const motion=reduced?0:Math.sin(clock*8+index);
      figure.rotation.y=.3 + (index===0?.12:-.17);
      figure.position.y=1.05 + (speaking?Math.abs(motion)*.035:0);
      head.rotation.z=motion*(speaking?.075:.03);
      head.rotation.y=(speaking?.08:-.14)*(index===0?1:-1);
      jaw.scale.y=.18+(speaking?mouth*1.35:0);
      for (const ball of eyes) ball.scale.y=!reduced&&clock%3.4>3.32?.16:1;
      for (const [i,limb] of arms.entries()) {
        limb.rotation.x=-(speaking?.78:shot===2?.35:.1)+(speaking?motion*.42:0);
        limb.rotation.z=(i===0?1:-1)*(speaking?.67:.28);
      }
      for (const [i,limb] of legs.entries()) limb.rotation.x=motion*(i===0?.08:-.08);
    });
    renderer.render(scene,camera);
    if (cargoAvailable && cargo.visible) {
      scene.updateMatrixWorld(true);
      cargoHit.getWorldPosition(projection).project(camera);
      host.style.setProperty('--cargo-x',`${(projection.x+1)*50}%`);
      host.style.setProperty('--cargo-y',`${(1-projection.y)*50}%`);
    }
  }
  function resize() {
    width=host.clientWidth;
    height=host.clientHeight;
    if (!width||!height) return;
    camera.aspect=width/height;
    camera.fov=camera.aspect<.72?70:camera.aspect<1?61:48;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    render();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  canvas.addEventListener('click',event=>{
    if (!cargoAvailable||!onCargo) return;
    const bounds=canvas.getBoundingClientRect();
    cursor.set((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2);
    ray.setFromCamera(cursor,camera);
    if (ray.intersectObject(cargoHit).length) onCargo();
  });
  resize();
  return {
    frame(values) {
      ({sim=sim,shot=shot,branch:shortBranch=shortBranch,cargo:cargoOffset=cargoOffset,speaker:activeSpeaker=activeSpeaker,mouth:mouth=mouth,time:clock=clock,phase:focus=focus,canTouch:cargoAvailable=cargoAvailable}=values);
      cargoOffset=clamp(cargoOffset);
      render();
    },
    dispose() {
      if (disposed) return;
      disposed=true;
      observer.disconnect();
      const resources=new Set();
      scene.traverse(obj=>{
        if (obj.geometry) resources.add(obj.geometry);
        if (obj.material) resources.add(obj.material);
      });
      for (const item of resources) item.dispose();
      for (const item of textures) item.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
