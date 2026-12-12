import * as T from './vendor/three.module.min.js';

const colors = { archive: 0xb7ea9f, atelier: 0xffb2da, arcade: 0xaecaff, garden: 0xfadb8e };

export function enterRoom(host, school, onAction, onFloor, { hero, repaired = false, exhibited = false }) {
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
  const portrait = loader.load(hero.portrait);
  portrait.colorSpace = T.SRGBColorSpace;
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
  const wall = { archive: 0x4d6355, atelier: 0x765060, arcade: 0x314969, garden: 0x716955 }[school];
  for (const x of [-5.98, 5.98]) {
    box(.16, 5.85, 16, x, 2.92, -3, wall);
    box(.22, .2, 16, x, .1, -3, 0x645055);
    for (const z of [-8.4, -5.3, -2.2, .9, 4]) box(.24, 5.75, .21, x, 2.9, z, 0x705e59);
  }
  box(12, .17, 16, 0, 5.85, -3, 0x443d45);
  for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) box(.21, .22, 16, x, 5.69, -3, 0x65534f);
  box(4.4, 5.85, .14, -3.8, 2.92, -10.02, wall);
  box(2.7, 5.85, .14, 4.6, 2.92, -10.02, wall);
  for (const y of [.29, 3.1, 5.6]) box(3.4, .44, .14, 1.6, y, -10.02, wall);
  const warmLamp = new T.PointLight(0xffcb98, 35, 18, 2);
  warmLamp.position.set(-2.2, 4.7, -1.5);
  scene.add(warmLamp);
  for (const [x, direction] of [[-5.86, 1], [5.86, -1]]) {
    textured(box(.10, 1.03, 15.8, x, .52, -3, 0x72605b), wood);
    box(.16, .08, 15.8, x, 1.05, -3, 0x957c69);
    const pane = new T.Mesh(new T.PlaneGeometry(2.6, 1.64), new T.MeshBasicMaterial({ map: viewOutside }));
    pane.position.set(x + direction * .09, 2.13, -.15);
    pane.rotation.y = direction * Math.PI / 2;
    scene.add(pane);
    for (const y of [1.31, 2.13, 2.95]) textured(box(.14, .072, 2.68, x + direction * .14, y, -.15, 0xb18a70), wood);
    for (const z of [-1.47, -.15, 1.17]) textured(box(.14, 1.69, .08, x + direction * .14, 2.13, z, 0xb18a70), wood);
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
  // The rail runs across the room behind the small setup table.
  const carts = [];
  for (const [lane, z] of [-4.65, -5.3].entries()) {
    textured(box(5.4, .12, .49, .15, 1.18, z, 0x837475), wood);
    for (const offset of [-.16, .16]) box(5.4, .035, .035, .15, 1.26, z + offset, 0xc3bfc6);
    for (const x of [-2.3, .15, 2.6]) box(.12, 1.13, .24, x, .57, z, 0x63535b);
    const cart = new T.Group();
    scene.add(cart);
    cart.position.set(-2.19, 1.34, z);
    const body = box(.58, .22, .32, 0, .13, 0, lane ? tint : 0x82c4ff);
    cart.add(body);
    for (const x of [-.21, .21]) for (const side of [-.17, .17]) cart.add(box(.11, .13, .045, x, .01, side, 0x27232c));
    carts.push(cart);
  }
  const cargo = box(.28, .23, .28, 0, .34, 0, 0xcda26b);
  carts[1].add(cargo);
  cargo.visible = false;
  const setupModel = box(.72, .24, .45, .35, 1.17, -3, tint);
  const setupCargo = box(.26, .22, .25, .35, 1.4, -3, 0xcda26b);
  setupCargo.visible = false;
  box(.38, .12, .34, -1.21, 1.12, -3, 0x302a31);
  const starter = box(.19, .08, .19, -1.21, 1.21, -2.96, 0x99f6a0);
  for (const x of [-4.33, -2.97]) textured(box(.10, 2.22, .53, x, 1.13, -2.6, 0xa18489), wood);
  textured(box(1.38, 2.2, .06, -3.65, 1.13, -2.86, 0x7d636e), wood);
  for (const y of [.08, .73, 1.25, 1.85, 2.22]) textured(box(1.39, .07, .54, -3.65, y, -2.59, 0x967985), wood);
  const door = new T.Group();
  door.position.set(-4.3, 0, -2.30);
  door.add(textured(box(1.26, 2.1, .055, .63, 1.15, 0, 0x907681), wood));
  door.add(box(.1, .065, .065, 1.10, 1.12, .04, tint));
  scene.add(door);
  const weight = box(.33, .29, .26, -3.61, 1.44, -2.42, 0xcda26b);
  function sign(x, y, z, w, h, color) {
    return box(w, h, .11, x, y, z, color);
  }
  sign(0, 1.68, -.50, .98, 1.48, tint);
  const heroArt = new T.Mesh(new T.PlaneGeometry(.86, 1.34), new T.MeshBasicMaterial({ map: portrait, transparent: true }));
  heroArt.position.set(0, 1.68, -.436);
  scene.add(heroArt);
  box(.76, .13, .54, 0, .08, -.5, 0x3c393d);
  sign(-3.85, 1.65, -4.46, 1.98, 1.27, 0x976f55);
  sign(-3.85, 1.65, -4.39, 1.82, 1.13, 0x1d3d37);
  sign(2, 1.68, -4.48, 1.44, 1.66, tint);
  sign(2, 1.68, -4.41, 1.31, 1.5, 0x304e62);
  textured(box(1.45, .87, .87, -3.45, 3.25, -7.6, 0xb2919b), wood);
  const exhibit = box(.42, .42, .42, -3.45, 3.9, -7.6, tint);
  exhibit.rotation.y = .52;
  exhibit.visible = exhibited;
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
    ['guide', hero.hero + ' · поговорить', 0, 1.28, -.32, 1],
    ['cabinet', 'Открыть шкаф', -3.65, 1.48, -2.12, 1],
    ['weight', 'Взять груз · 4 кг', -3.62, 1.49, -2.20, 1],
    ['bench', 'Правая тележка', .43, 1.46, -2.65, 1],
    ['switch', 'Запустить тележки', -1.25, 1.38, -2.69, 1],
    ['mirror', 'Посмотреть в зеркало', 2, 1.68, -4.18, 1],
    ['board', 'Записать на доске', -3.85, 1.67, -4.20, 1],
    ['ascend', '↑ Лестница в музей', 4.11, 1.32, -.45, 1],
    ['museum', 'Витрины и мастерская', -2.2, 4.27, -7.17, 2],
    ['descend', '↓ Первый этаж', 4.11, 4.07, -5.45, 2],
  ].map(([id, label, x, y, z, floor]) => ({ id, label, marker: new T.Vector3(x, y, z), floor, stairs: id === 'ascend' || id === 'descend' }));
  let state = { active: {}, phase: 'guide' };
  let runStart = null;
  const arrow = host.querySelector('#quest-arrow');
  const distanceReadout = host.querySelector('#walk-distance');
  const arrowShape = new T.Shape();
  arrowShape.moveTo(-.15, -.17);
  arrowShape.lineTo(0, -.34);
  arrowShape.lineTo(.15, -.17);
  arrowShape.lineTo(.075, -.12);
  arrowShape.lineTo(0, -.23);
  arrowShape.lineTo(-.075, -.12);
  arrowShape.closePath();
  const trailMaterial = new T.MeshBasicMaterial({ color: tint, transparent: true, opacity: .46, depthWrite: false, side: T.DoubleSide });
  const trail = Array.from({ length: 3 }, () => {
    const mark = new T.Mesh(new T.ShapeGeometry(arrowShape), trailMaterial);
    mark.rotation.order = 'YXZ';
    scene.add(mark);
    return mark;
  });
  for (const point of points) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'world-marker';
    element.dataset.object = point.id;
    element.hidden = true;
    element.textContent = point.label;
    if (point.stairs) {
      element.setAttribute('aria-hidden', 'true');
      element.tabIndex = -1;
    }
    element.addEventListener('click', () => interact(point));
    host.append(element);
    point.element = element;
  }

  const keys = new Set();
  let x = 0, z = 2.9, y = 1.5, yaw = 0, pitch = -.09;
  let pointer = null, frame, last = 0, floor = 1, disposed = false;
  let nearest;
  const distance = point => Math.hypot(point.marker.x - x, point.marker.z - z);
  const blocked = (px, pz) => Math.abs(px + .5) < 1.53 && Math.abs(pz + 3.4) < .83 ||
    Math.abs(px + 3.65) < .78 && Math.abs(pz + 2.6) < .34;
  function waypoint(target) {
    const goal = [target.marker.x, target.marker.z];
    if (floor === 2 || target.id === 'bench' || target.id === 'switch') return goal;
    const clear = ([ax, az], [bx, bz]) => {
      const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / .16);
      for (let i = 1; i < steps; i++) {
        if (blocked(T.MathUtils.lerp(ax, bx, i / steps), T.MathUtils.lerp(az, bz, i / steps))) return false;
      }
      return true;
    };
    const here = [x, z];
    if (clear(here, goal)) return goal;
    let best = goal;
    let shortest = Infinity;
    for (const corner of [[-4.64, -2.04], [-4.62, -3.08], [-2.26, -2.33], [-2.26, -4.43], [1.28, -2.35], [1.3, -4.44]]) {
      if (!clear(here, corner) || !clear(corner, goal)) continue;
      const length = Math.hypot(corner[0] - x, corner[1] - z) + Math.hypot(corner[0] - goal[0], corner[1] - goal[1]);
      if (length < shortest) { best = corner; shortest = length; }
    }
    return best;
  }
  const reachable = point => !point.stairs && distance(point) < 1.95 && point.floor === floor && state.active[point.id];
  function interact(point) {
    if (host.querySelector('dialog').open || !reachable(point)) return;
    keys.clear();
    onAction(point.id);
    if (!host.querySelector('dialog').open) renderer.domElement.focus({ preventScroll: true });
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  function key(event, down) {
    if (!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.code)) return;
    if (down && (!host.contains(document.activeElement) || host.querySelector('dialog').open || event.altKey || event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    if (down) keys.add(event.code);
    else keys.delete(event.code);
  }
  const keydown = event => {
    if (event.code === 'KeyE' && !event.repeat && nearest && host.contains(document.activeElement) && !host.querySelector('dialog').open) {
      event.preventDefault();
      interact(nearest);
    } else key(event, true);
  };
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
    const leavingSteps = floor === 2 && Math.abs(x - 4.1) < .96 && !onSteps && nz > -5.48 && nz < -.25;
    if (!(floor === 1 && blocked(nx, nz)) && !leavingSteps && (floor === 1 || nz <= -5.47 || onSteps)) { x = nx; z = nz; }
    const atStair = Math.abs(x - 4.1) < .96;
    if (atStair && z < -5.48 && floor === 1) { floor = 2; onFloor(2); }
    if (atStair && z > -.25 && floor === 2) { floor = 1; onFloor(1); }
    const elevation = onSteps && z < -.3 && z > -5.6 ? Math.min(2.8, (-z - .3) / 5.2 * 2.8) : floor === 2 ? 2.8 : 0;
    y = T.MathUtils.lerp(y, 1.58 + elevation, .17);
    camera.position.set(x, y, z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    nearest = null;
    const target = points.find(point => point.id === state.target && point.floor === floor);
    for (const point of points) {
      vector.copy(point.marker).project(camera);
      const near = reachable(point);
      const visible = point.floor === floor && state.active[point.id] && vector.z > -1 && vector.z < 1 &&
        Math.abs(vector.x) < .88 && Math.abs(vector.y) < .67 && (point === target || near || point.stairs && distance(point) < 5);
      point.element.hidden = !visible;
      // Distant labels stay visible as landmarks. Only nearby objects can be used.
      point.element.classList.toggle('is-near', near);
      point.element.classList.toggle('is-target', point === target);
      point.element.disabled = !near;
      if (visible) point.element.style.transform = `translate(${(vector.x + 1) * host.clientWidth / 2}px,${(1 - vector.y) * host.clientHeight / 2}px) translate(-50%, -50%)`;
      if (near && (point === target || visible && (!nearest || nearest !== target && distance(point) < distance(nearest)))) nearest = point;
    }
    arrow.hidden = !target;
    const [targetX, targetZ] = target ? waypoint(target) : [x, z];
    const pathDistance = Math.hypot(targetX - x, targetZ - z);
    for (const [index, mark] of trail.entries()) {
      const step = (index + 1) * .68;
      mark.visible = Boolean(target && pathDistance > step + .28 && (state.level === 'practice' || index === 0));
      if (!mark.visible) continue;
      const ratio = step / pathDistance;
      const mx = T.MathUtils.lerp(x, targetX, ratio);
      const mz = T.MathUtils.lerp(z, targetZ, ratio);
      const stairHeight = Math.abs(mx - 4.1) < .96 && mz < -.3 && mz > -5.6 ? Math.min(2.8, Math.ceil((-mz - .3) / .51) * .28) : floor === 2 ? 2.85 : 0;
      mark.position.set(mx, stairHeight + .026, mz);
      mark.rotation.set(Math.PI / 2, -Math.atan2(targetX - x, z - targetZ), 0);
    }
    if (target) {
      const bearing = -Math.atan2(targetX - x, z - targetZ);
      arrow.style.setProperty('--bearing', `${yaw - bearing}rad`);
      const meters = distance(target);
      const hint = !target.stairs && meters < 1.95 ? 'Рядом · нажми метку или E' : `Примерно ${Math.max(1, Math.round(meters))} м`;
      if (distanceReadout.textContent !== hint) distanceReadout.textContent = hint;
    } else if (distanceReadout.textContent) distanceReadout.textContent = '';
    door.rotation.y = T.MathUtils.lerp(door.rotation.y, state.phase === 'weight' ? -1.45 : 0, .12);
    const loaded = ['prediction', 'power', 'running', 'reflection', 'boardWalk', 'challengeWalk', 'complete'].includes(state.phase) && state.hasCargo;
    cargo.visible = setupCargo.visible = loaded;
    setupModel.visible = !['running', 'reflection'].includes(state.phase);
    starter.material = material(state.phase === 'power' ? 0x99f6a0 : 0x81907f);
    weight.visible = state.phase === 'weight';
    if (state.phase === 'running' && runStart === null) runStart = time;
    const t = runStart === null ? 0 : state.phase === 'running' ? Math.min((time - runStart) / 1000, 2) : 2;
    for (const [index, cart] of carts.entries()) {
      const measurement = index ? state.result?.second : state.result?.first;
      cart.position.x = -2.19 + .73 * (measurement?.acceleration ?? 0) * t ** 2 / 2;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return {
    update(next) {
      state = next;
      exhibit.visible = next.exhibited;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controller.abort();
      scene.traverse(obj => {
        obj.geometry?.dispose();
        if (obj.material?.map) obj.material.dispose();
      });
      surfaces.forEach(s => s.dispose());
      trailMaterial.dispose();
      for (const texture of [floorTexture, wood, viewOutside, portrait]) texture.dispose();
      light.shadow.map?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      points.forEach(point => point.element.remove());
    },
  };
}
