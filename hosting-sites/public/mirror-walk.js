import * as T from './vendor/three.module.min.js';

const colors = { archive: 0xb7ea9f, atelier: 0xffb2da, arcade: 0xaecaff, garden: 0xfadb8e };

export function enterRoom(host, school, onAction, onFloor, { initialFloor = 1, repaired = false, exhibited = false } = {}) {
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0x171729, 0.045);
  const camera = new T.PerspectiveCamera(69, 1, .05, 54);
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setClearColor(0, 0);
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', 'Вид от первого лица. Для движения используй WASD или кнопки на экране');
  host.prepend(renderer.domElement);
  const tint = colors[school];
  scene.add(new T.HemisphereLight(tint, 0x32304e, school === 'garden' ? 1.95 : 1.18));
  const light = new T.DirectionalLight(0xffe6c6, 2.35);
  light.position.set(-5, 7, -9);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.camera.left = -11;
  light.shadow.camera.right = 11;
  light.shadow.camera.top = 10;
  light.shadow.camera.bottom = -10;
  light.shadow.normalBias = .045;
  scene.add(light);
  const meshes = [];
  const surfaces = new Map();
  const loader = new T.TextureLoader();
  const floorTexture = loader.load('/assets/investigation-floor.webp');
  floorTexture.colorSpace = T.SRGBColorSpace;
  floorTexture.wrapS = floorTexture.wrapT = T.RepeatWrapping;
  floorTexture.repeat.set(5, 6);
  const wood = loader.load('/assets/investigation-wood.webp');
  wood.colorSpace = T.SRGBColorSpace;
  const viewOutside = loader.load('/assets/investigation-forest.webp');
  viewOutside.colorSpace = T.SRGBColorSpace;
  function material(color) {
    if (!surfaces.has(color)) surfaces.set(color, new T.MeshStandardMaterial({ color, roughness: .83, metalness: .17 }));
    return surfaces.get(color);
  }
  function box(w, h, d, x, y, z, color) {
    const obj = new T.Mesh(new T.BoxGeometry(w, h, d), material(color));
    obj.position.set(x, y, z);
    obj.castShadow = h > .18;
    obj.receiveShadow = true;
    scene.add(obj);
    return obj;
  }
  function textured(mesh, map) {
    mesh.material = mesh.material.clone();
    mesh.material.map = map;
    return mesh;
  }
  textured(box(12, .19, 16, 0, -.1, -3, 0x92878e), floorTexture);
  textured(box(12, .2, 5.2, 0, 2.75, -7.7, 0x948599), floorTexture);
  for (let i = 0; i < 10; i++) {
    const height = (i + 1) * .28;
    box(1.92, height, .52, 4.1, height / 2, -.57 - i * .51, i % 2 ? 0x594954 : 0x493d46);
    box(2, .035, .025, 4.1, height + .02, -.35 - i * .51, repaired ? tint : 0x74677b);
  }
  for (let i = 0; i < 12; i++) {
    box(.025, .02, 15, -5.7 + i, .004, -2.7, 0x5c4d58);
    box(.65, .12, .11, -5.7 + i, 2.91, -5.2, tint);
  }
  textured(box(2.8, .14, 1.45, -.5, .99, -3.4, 0xb49193), wood);
  for (const x of [-1.6, .6]) for (const z of [-3.9, -2.9]) box(.12, 1, .13, x, .5, z, 0x594350);
  box(.9, .26, .44, -.6, 1.18, -3.4, tint);
  textured(box(1.4, 2.25, .48, -3.65, 1.13, -2.6, 0xa18489), wood);
  textured(box(1.19, 1.88, .055, -3.65, 1.14, -2.33, 0x907681), wood);
  box(.1, .05, .06, -3.28, 1.11, -2.28, tint);
  textured(box(1.45, .87, .87, -3.45, 3.25, -7.6, 0xb2919b), wood);
  if (exhibited) box(.42, .42, .42, -3.45, 3.9, -7.6, tint).rotation.y = .52;
  box(1.3, .81, .78, -.9, 3.22, -7.6, 0x604550);
  for (const height of [0, 2.8]) {
    const pane = new T.Mesh(new T.PlaneGeometry(3.2, 2.2), new T.MeshBasicMaterial({ map: viewOutside }));
    pane.position.set(1.6, height + 1.8, -9.93);
    scene.add(pane);
    for (const x of [0, 1.6, 3.2]) textured(box(.105, 2.34, .15, x, height + 1.8, -9.85, 0x7d6a64), wood);
    for (const y of [.65, 1.8, 2.95]) textured(box(3.4, .105, .16, 1.6, height + y, -9.84, 0x7d6a64), wood);
    textured(box(3.54, .12, .36, 1.6, height + .6, -9.81, 0xa27871), wood);
  }
  for (const x of [-4.6, -2.2, 4.8]) {
    textured(box(.18, 3.05, .2, x, 1.54, -9.8, 0x93786c), wood);
    textured(box(.18, 2.8, .2, x, 4.19, -9.8, 0x93786c), wood);
  }
  for (const x of [-4.6, -2.7, -.8, 1.1, 3]) {
    for (const y of [2.91, 3.65]) textured(box(1.9, .06, .08, x, y, -5.12, 0xad8870), wood);
    textured(box(.07, .78, .08, x - .88, 3.29, -5.12, 0xad8870), wood);
  }

  const points = [
    { action: 'walk:cabinet', label: 'Шкаф', marker: new T.Vector3(-3.65, 1.48, -2.22), floor: 1 },
    { action: 'walk:bench', label: 'Стенд опыта', marker: new T.Vector3(-.5, 1.48, -2.8), floor: 1 },
    { action: 'walk:ascend', label: 'Подняться по лестнице', marker: new T.Vector3(4.1, 1.3, -.62), floor: 1 },
    { action: 'walk:window', label: 'Посмотреть из окна', marker: new T.Vector3(1.6, 2.12, -9.48), floor: 1 },
    { action: 'walk:museum', label: 'Витрины музея', marker: new T.Vector3(-3.45, 4.35, -7.22), floor: 2 },
    { action: 'walk:museum', label: 'Стол мастерской', marker: new T.Vector3(-.9, 3.98, -7.22), floor: 2 },
    { action: 'walk:descend', label: 'Спуститься по лестнице', marker: new T.Vector3(4.1, 3.9, -5.65), floor: 2 },
    { action: 'walk:window', label: 'Вид с верхнего этажа', marker: new T.Vector3(1.6, 4.8, -9.48), floor: 2 },
  ];
  points.forEach(point => {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'world-marker';
    element.textContent = point.label;
    element.addEventListener('click', () => {
      if (point.action === 'walk:ascend') moveFloor(2);
      else if (point.action === 'walk:descend') moveFloor(1);
      else onAction(point.action);
    });
    host.append(element);
    point.element = element;
    meshes.push(element);
  });

  const keys = new Set();
  let x = 0, z = 2.9, y = 1.5, yaw = 0, pitch = -.09;
  let pointer = null, frame, last = 0, floor = 1, disposed = false;
  function moveFloor(next) {
    x = 4.1;
    z = next === 2 ? -6.1 : .22;
    y = next === 2 ? 4.38 : 1.58;
    yaw = next === 2 ? Math.PI / 2 : 0;
    floor = next;
    onFloor(next);
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  if (initialFloor === 2) { z = -6.5; floor = 2; y = 4.38; }
  function key(event, down) {
    if (!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.code)) return;
    if (!host.contains(document.activeElement)) return;
    event.preventDefault();
    if (down) keys.add(event.code);
    else keys.delete(event.code);
  }
  const keydown = event => key(event, true);
  const keyup = event => key(event, false);
  const clearKeys = () => keys.clear();
  const down = event => {
    pointer = [event.clientX, event.clientY];
    renderer.domElement.setPointerCapture(event.pointerId);
  };
  const up = () => { pointer = null; };
  const look = event => {
    if (!pointer) return;
    yaw -= (event.clientX - pointer[0]) * .005;
    pitch = Math.max(-1.1, Math.min(1.1, pitch - (event.clientY - pointer[1]) * .004));
    pointer = [event.clientX, event.clientY];
  };
  const controller = new AbortController();
  const options = { signal: controller.signal };
  window.addEventListener('keydown', keydown, options);
  window.addEventListener('keyup', keyup, options);
  window.addEventListener('blur', clearKeys, options);
  renderer.domElement.addEventListener('pointerdown', down, options);
  renderer.domElement.addEventListener('pointerup', up, options);
  renderer.domElement.addEventListener('pointercancel', up, options);
  renderer.domElement.addEventListener('pointermove', look, options);
  for (const button of host.querySelectorAll('[data-move]')) {
    const code = button.dataset.move;
    button.addEventListener('pointerdown', event => { button.setPointerCapture(event.pointerId); keys.add(code); }, options);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, () => keys.delete(code), options);
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const vector = new T.Vector3();
  function tick(time) {
    if (disposed) return;
    const dt = last ? Math.min((time - last) / 1000, .04) : 0;
    last = time;
    yaw += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * dt * 1.6;
    const speed = 3.7 * dt;
    const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
    const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const nx = Math.max(-5.3, Math.min(5.3, x + (side * Math.cos(yaw) - forward * Math.sin(yaw)) * speed));
    const nz = Math.max(-9.8, Math.min(4.25, z + (-side * Math.sin(yaw) - forward * Math.cos(yaw)) * speed));
    const onSteps = Math.abs(nx - 4.1) < .96;
    const behindBench = floor === 1 && Math.abs(nx + .5) < 1.53 && Math.abs(nz + 3.4) < .83;
    const insideCabinet = floor === 1 && Math.abs(nx + 3.65) < .78 && Math.abs(nz + 2.6) < .34;
    if (!behindBench && !insideCabinet && (floor === 1 || nz <= -5.47 || onSteps)) { x = nx; z = nz; }
    if (onSteps && z < -5.48 && floor === 1) { floor = 2; onFloor(2); }
    if (onSteps && z > -.25 && floor === 2) { floor = 1; onFloor(1); }
    const elevation = onSteps && z < -.3 && z > -5.6 ? Math.min(2.8, (-z - .3) / 5.2 * 2.8) : floor === 2 ? 2.8 : 0;
    y = T.MathUtils.lerp(y, 1.58 + elevation, .17);
    camera.position.set(x, y, z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    for (const point of points) {
      vector.copy(point.marker).project(camera);
      const visible = point.floor === floor && vector.z > -1 && vector.z < 1 && Math.abs(vector.x) < .93 && Math.abs(vector.y) < .76;
      point.element.hidden = !visible;
      if (visible) point.element.style.transform = `translate(${(vector.x + 1) * host.clientWidth / 2}px,${(1 - vector.y) * host.clientHeight / 2}px) translate(-50%, -50%)`;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    controller.abort();
    scene.traverse(obj => {
      obj.geometry?.dispose();
      if (obj.material?.map) obj.material.dispose();
    });
    surfaces.forEach(s => s.dispose());
    floorTexture.dispose();
    wood.dispose();
    viewOutside.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    meshes.forEach(e => e.remove());
  };
}
