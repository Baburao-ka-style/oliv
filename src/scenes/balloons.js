import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* Balloons in the colours of Oliv's hall. They drift up, dodge the pointer and pop when pressed. */

// No near-white balloons: cream text sits on top of them and has to stay readable.
const COLOURS = ['#c9952a', '#8d4f86', '#7a5230', '#c9952a', '#6a3fa0', '#a5552e', '#54331f'];

export function createBalloons(canvasEl, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.75;
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = 14;

  const warm = new THREE.DirectionalLight('#ffd98a', 2.4);
  warm.position.set(-4, 6, 6);
  const violet = new THREE.DirectionalLight('#8a5bff', 3);
  violet.position.set(6, -3, 3);
  scene.add(warm, violet);

  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI;
    const y = Math.cos(a);
    const rad = Math.sin(a) * (1 + 0.1 * y);
    pts.push(new THREE.Vector2(Math.max(0.0001, rad * 0.86), (y < 0 ? y * 1.16 : y) + (i > 37 ? -0.02 : 0)));
  }
  pts.reverse();
  const bodyGeo = new THREE.LatheGeometry(pts, 48);
  const knotGeo = new THREE.ConeGeometry(0.09, 0.14, 16);
  const stringGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -1.28, 0), new THREE.Vector3(0.06, -1.8, 0),
      new THREE.Vector3(-0.07, -2.4, 0), new THREE.Vector3(0.04, -3, 0),
    ]), 24, 0.008, 5);
  const stringMat = new THREE.MeshBasicMaterial({ color: '#d9c48a', transparent: true, opacity: 0.6 });

  const small = window.innerWidth < 760;
  const N = small ? 7 : 13;
  let halfW = 5;
  let halfH = 4;
  let quality = 1;

  const balloons = Array.from({ length: N }, (_, i) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: COLOURS[i % COLOURS.length], roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1,
      metalness: i % 7 === 0 || i % 7 === 3 ? 0.5 : 0.05,
    });
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, mat);
    body.userData.index = i;
    const knot = new THREE.Mesh(knotGeo, mat);
    knot.position.y = -1.2;
    g.add(body, knot, new THREE.Mesh(stringGeo, stringMat));
    scene.add(g);
    return {
      g, body, mat,
      fx: ((i * 0.618) % 1) * 2 - 1,
      x: 0, y: 0, vx: 0,
      prog: (i * 0.37) % 1,
      s: (small ? 0.16 : 0.28) + ((i * 0.41) % 1) * (small ? 0.13 : 0.26),
      z: -1.5 + ((i * 0.73) % 1) * 3,
      speed: 0.026 + ((i * 0.29) % 1) * 0.026,
      pop: 0, ph: i * 1.7,
    };
  });

  const MAX = 160;
  const bits = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.11, 0.17),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    MAX,
  );
  bits.frustumCulled = false;
  scene.add(bits);
  const parts = Array.from({ length: MAX }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0 }));
  for (let i = 0; i < MAX; i++) bits.setColorAt(i, new THREE.Color('#fff'));
  let cursor = 0;

  const mouse = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();

  function ndc(e) {
    const b = canvasEl.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * 2 - 1, -(((e.clientY - b.top) / b.height) * 2 - 1)];
  }

  function popAt(e) {
    ray.setFromCamera(new THREE.Vector2(...ndc(e)), camera);
    const hit = ray.intersectObjects(balloons.filter((b) => !b.pop).map((b) => b.body))[0];
    if (!hit) return false;
    const b = balloons[hit.object.userData.index];
    b.pop = 0.001;
    for (let k = 0; k < 32; k++) {
      const i = cursor++ % MAX;
      const q = parts[i];
      q.life = 1;
      q.p.copy(b.g.position);
      q.v.set((Math.random() - 0.5) * 7, (Math.random() - 0.2) * 6, (Math.random() - 0.5) * 5);
      q.r = Math.random() * 6;
      bits.setColorAt(i, new THREE.Color(['#e2b53c', '#f7f0dd', '#c593d8'][k % 3]).lerp(b.mat.color, 0.25));
    }
    bits.instanceColor.needsUpdate = true;
    return true;
  }

  function resize() {
    const w = canvasEl.clientWidth;
    const h = canvasEl.clientHeight;
    if (!w || !h) return;
    // This canvas can be several screens tall, so cap its total pixel count.
    const cap = Math.sqrt(2.4e6 / (w * h));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6, cap) * quality);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    halfH = 14 * Math.tan(THREE.MathUtils.degToRad(15));
    halfW = halfH * camera.aspect;
  }

  const dummy = new THREE.Object3D();
  function frame(time, dt) {
    const mx = mouse.x * halfW;
    const my = mouse.y * halfH;
    for (const b of balloons) {
      if (!reduced) b.prog += b.speed * dt;
      if (b.prog > 1) {
        b.prog -= 1;
        b.pop = 0;
      }
      const y = lerpY(b.prog);
      const baseX = b.fx * halfW * 0.95 + Math.sin(time * 0.5 + b.ph) * 0.25 * (reduced ? 0 : 1);
      const dx = b.g.position.x - mx;
      const dy = b.g.position.y - my;
      const dist = Math.hypot(dx, dy);
      // A light nudge: enough to feel alive, slow enough to catch.
      if (dist < 1.1) b.vx += (dx / (dist + 0.2)) * dt * 1.6;
      b.vx *= 1 - Math.min(1, dt * 1.6);
      b.x += b.vx * dt;
      b.x *= 1 - Math.min(1, dt * 0.35);
      b.g.position.set(baseX + b.x, y, b.z);
      b.g.rotation.z = Math.sin(time * 0.8 + b.ph) * 0.1 - b.vx * 0.2;
      b.g.rotation.y = time * 0.2 + b.ph;
      if (b.pop) {
        b.pop = Math.min(1, b.pop + dt * 11);
        b.g.scale.setScalar(b.s * (1 + b.pop * 0.35));
        b.g.visible = b.pop < 1;
      } else {
        b.g.visible = true;
        b.g.scale.setScalar(b.s);
      }
    }
    for (let i = 0; i < MAX; i++) {
      const q = parts[i];
      if (q.life > 0) {
        q.life -= dt * 0.5;
        q.v.y -= dt * 5;
        q.v.multiplyScalar(1 - Math.min(1, dt * 1.4));
        q.p.addScaledVector(q.v, dt);
        dummy.position.copy(q.p);
        dummy.rotation.set(q.r + time * 5, q.r * 2 + time * 4, q.r);
        dummy.scale.setScalar(Math.max(0, Math.min(1, q.life * 3)));
      } else dummy.scale.setScalar(0);
      dummy.updateMatrix();
      bits.setMatrixAt(i, dummy.matrix);
    }
    bits.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function lerpY(p) {
    return -halfH - 1.6 + p * (halfH * 2 + 5);
  }

  resize();
  return {
    resize, frame, popAt, renderer,
    setQuality(q) {
      quality = q;
      resize();
    },
    move(e) { mouse.set(...ndc(e)); },
    leave() { mouse.set(9, 9); },
  };
}
