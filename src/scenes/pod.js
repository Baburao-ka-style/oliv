import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/*
  Oliv's round seating pod, rebuilt from photographs:
  walnut ring, pale inner cone, LED strip, grooved plaster disc, OLIV plaque,
  seat cushion and three pillows. The takeaway cup from the logo floats inside.
*/

const HALO = new THREE.Color('#f3f6b0');
const R_OUT = 2.3;
const R_IN = 2.0;
const R_DISC = 1.72;
const DEPTH = 1.1;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (v, a, b) => clamp01((v - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = THREE.MathUtils.lerp;

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

function tex(c, { srgb = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// Small seeded generator so the wood grain looks the same on every visit.
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function woodTexture(base, dark, light, seed) {
  const r = rng(seed);
  return tex(
    canvas(2048, 256, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        const y = r() * h;
        const amp = 2 + r() * 7;
        const k = Math.round(1 + r() * 3);
        const ph = r() * 6.28;
        g.strokeStyle = r() > 0.45 ? dark : light;
        g.globalAlpha = 0.05 + r() * 0.16;
        g.lineWidth = 0.5 + r() * 2.4;
        g.beginPath();
        // whole sine periods keep the seam invisible where the ring closes
        for (let x = 0; x <= w; x += 32) {
          const yy = y + Math.sin((x / w) * Math.PI * 2 * k + ph) * amp;
          if (x) g.lineTo(x, yy);
          else g.moveTo(x, yy);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    }),
    { repeat: [2, 1] },
  );
}

function discTextures() {
  const S = 2048;
  const c = S / 2;
  const colour = canvas(S, S, (g) => {
    g.fillStyle = '#e9eadf';
    g.fillRect(0, 0, S, S);
    for (const r of [0.13, 0.24, 0.35, 0.47, 0.6, 0.75, 0.9]) {
      const R = r * c;
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(96,98,80,.36)';
      g.beginPath();
      g.arc(c, c, R, 0, 7);
      g.stroke();
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(255,255,255,.95)';
      g.beginPath();
      g.arc(c, c, R + 5, 0, 7);
      g.stroke();
    }
    // fan-shaped plaque
    const a0 = -Math.PI / 2 - 0.72;
    const a1 = -Math.PI / 2 + 0.72;
    const r0 = c * 0.5;
    const r1 = c * 0.76;
    g.save();
    g.shadowColor = 'rgba(20,40,35,.45)';
    g.shadowBlur = 26;
    g.shadowOffsetY = 12;
    g.fillStyle = '#3f7a72';
    g.beginPath();
    g.arc(c, c, r1, a0, a1);
    g.arc(c, c, r0, a1, a0, true);
    g.closePath();
    g.fill();
    g.restore();
    g.fillStyle = '#f5f5ea';
    g.font = '176px "Young Serif", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const letters = ['O', 'L', 'I', 'V'];
    const angles = [-0.47, -0.15, 0.14, 0.46];
    letters.forEach((ch, i) => {
      g.save();
      g.translate(c, c);
      g.rotate(angles[i]);
      g.fillText(ch, 0, -(r0 + r1) / 2 + 8);
      g.restore();
    });
  });
  const glow = canvas(1024, 1024, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, w * 0.18, w / 2, w / 2, w / 2);
    gr.addColorStop(0, '#000');
    gr.addColorStop(0.45, '#15150c');
    gr.addColorStop(0.8, '#5b5c36');
    gr.addColorStop(0.95, '#d4d88c');
    gr.addColorStop(1, '#ffffd8');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
  return { map: tex(colour), emissiveMap: tex(glow) };
}

function pillowGeometry(w, h, t) {
  const N = 26;
  const pos = [];
  const uv = [];
  const idx = [];
  for (const side of [1, -1]) {
    const off = pos.length / 3;
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const x = (i / N) * 2 - 1;
        const y = (j / N) * 2 - 1;
        const px = x * (1 - 0.1 * (1 - y * y));
        const py = y * (1 - 0.1 * (1 - x * x));
        const pz = side * t * Math.pow(Math.max(0, (1 - x * x) * (1 - y * y)), 0.42);
        pos.push(px * w * 0.5, py * h * 0.5, pz);
        uv.push(i / N, j / N);
      }
    }
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = off + j * (N + 1) + i;
        const b = a + 1;
        const d = a + N + 1;
        const e = d + 1;
        if (side > 0) idx.push(a, b, e, a, e, d);
        else idx.push(a, e, b, a, d, e);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function fabric(base, mark) {
  return tex(
    canvas(512, 512, (g, w) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, w);
      const n = 9;
      const s = w / n;
      g.strokeStyle = mark;
      g.lineWidth = 4;
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          const x = i * s + (j % 2 ? s / 2 : 0);
          const y = j * s;
          g.beginPath();
          g.moveTo(x + s * 0.5, y + s * 0.18);
          g.lineTo(x + s * 0.86, y + s * 0.8);
          g.lineTo(x + s * 0.14, y + s * 0.8);
          g.closePath();
          if ((i + j) % 3 === 0) {
            g.fillStyle = mark;
            g.fill();
          } else g.stroke();
        }
      }
    }),
  );
}

function drawBean(g, x, y, s, rot, fill, line) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(0, 0, s, s * 0.7, 0, 0, 7);
  g.fill();
  g.strokeStyle = line;
  g.lineWidth = s * 0.11;
  g.beginPath();
  g.moveTo(-s, 0);
  g.bezierCurveTo(-s * 0.4, -s * 0.5, s * 0.3, s * 0.5, s, 0);
  g.stroke();
  g.restore();
}

function buildCup() {
  const cup = new THREE.Group();
  const paper = new THREE.MeshStandardMaterial({ color: '#f6f5ec', roughness: 0.62 });
  const plastic = new THREE.MeshPhysicalMaterial({
    color: '#fbfbf5', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3,
  });
  const H = 1.04;
  const rAt = (y) => lerp(0.335, 0.47, y / H);
  const lathe = (pts, mat) => {
    const me = new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 72), mat);
    me.castShadow = true;
    me.receiveShadow = true;
    cup.add(me);
    return me;
  };
  lathe([[0, 0.02], [0.31, 0.02], [0.325, 0], [0.335, 0.015], [rAt(H), H]], paper);

  const sleeveTex = tex(
    canvas(2048, 512, (g, w, h) => {
      g.fillStyle = '#045242';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e5c570';
      g.fillRect(0, 20, w, 5);
      g.fillRect(0, h - 25, w, 5);
      for (const cx of [w * 0.25, w * 0.75]) {
        drawBean(g, cx - 48, h / 2 - 8, 92, -1.0, '#e5c570', '#045242');
        drawBean(g, cx + 54, h / 2 + 12, 92, -0.45, '#e5c570', '#045242');
      }
      g.fillStyle = '#f4f4e6';
      g.font = '150px "Young Serif", Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.letterSpacing = '46px';
      g.fillText('OLIV', 23, h / 2 + 8);
      g.fillText('OLIV', w + 23, h / 2 + 8);
      g.fillText('OLIV', w / 2 + 23, h / 2 + 8);
    }),
  );
  sleeveTex.wrapS = THREE.RepeatWrapping;
  const y0 = 0.28;
  const y1 = 0.74;
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(rAt(y1) + 0.013, rAt(y0) + 0.013, y1 - y0, 72, 1, true),
    new THREE.MeshStandardMaterial({ map: sleeveTex, roughness: 0.7 }),
  );
  sleeve.position.y = (y0 + y1) / 2;
  sleeve.castShadow = true;
  cup.add(sleeve);

  lathe([
    [0.455, H - 0.05], [0.53, H - 0.04], [0.54, H - 0.02], [0.54, H + 0.07], [0.525, H + 0.09],
    [0.475, H + 0.095], [0.465, H + 0.11], [0.43, H + 0.23], [0.415, H + 0.25], [0.38, H + 0.255],
    [0.36, H + 0.235], [0, H + 0.23],
  ], plastic);

  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.1, 0.5, 0),
    new THREE.Vector3(0.1, H + 0.2, 0),
    new THREE.Vector3(0.1, H + 0.5, 0),
    new THREE.Vector3(0.075, H + 0.6, 0),
    new THREE.Vector3(-0.09, H + 0.72, 0),
  ], false, 'catmullrom', 0.12);
  const straw = new THREE.Mesh(
    new THREE.TubeGeometry(path, 60, 0.03, 16),
    new THREE.MeshPhysicalMaterial({ color: '#d9b350', metalness: 0.85, roughness: 0.26 }),
  );
  straw.castShadow = true;
  cup.add(straw);
  return cup;
}

function beanGeometry() {
  const g = new THREE.SphereGeometry(1, 28, 20);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    let y = p.getY(i);
    const z = p.getZ(i);
    if (y > 0) {
      y *= 0.62;
      const wob = Math.sin(z * 3) * 0.12;
      y -= 0.3 * Math.exp(-Math.pow((x - wob) / 0.14, 2)) * (1 - z * z * 0.75);
    }
    p.setXYZ(i, x * 0.68, y * 0.62, z);
  }
  g.computeVertexNormals();
  return g;
}

export function createPod(canvasEl, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#03392e');
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0;
  pm.dispose();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const pod = new THREE.Group();
  scene.add(pod);

  // Emerald plaster wall
  const r = rng(7);
  const plaster = tex(
    canvas(512, 512, (g, w) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, w);
      for (let i = 0; i < 5200; i++) {
        const v = Math.floor(90 + r() * 90);
        g.fillStyle = `rgba(${v},${v},${v},.22)`;
        g.beginPath();
        g.ellipse(r() * w, r() * w, 1 + r() * 7, 1 + r() * 3, r() * 3, 0, 7);
        g.fill();
      }
    }),
    { srgb: false, repeat: [14, 9] },
  );
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 26),
    new THREE.MeshStandardMaterial({ color: '#045242', roughness: 0.95, bumpMap: plaster, bumpScale: 1.6, envMapIntensity: 0.5 }),
  );
  wall.position.z = -DEPTH - 0.02;
  wall.receiveShadow = true;
  scene.add(wall);

  // Ring
  const walnut = new THREE.MeshPhysicalMaterial({
    map: woodTexture('#7d4524', '#2c1206', '#ad6d3c', 11),
    roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, side: THREE.DoubleSide,
  });
  const lathe = (pts, mat) => {
    const me = new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 160), mat);
    me.rotation.x = Math.PI / 2;
    me.castShadow = true;
    me.receiveShadow = true;
    pod.add(me);
    return me;
  };
  lathe([[R_OUT, -DEPTH], [R_OUT, -0.04], [R_OUT - 0.012, -0.012], [R_OUT - 0.04, 0], [R_IN + 0.03, 0], [R_IN + 0.008, -0.01], [R_IN, -0.03]], walnut);

  const coneGlow = tex(
    canvas(8, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#ffffd0');
      gr.addColorStop(0.12, '#c4c878');
      gr.addColorStop(0.5, '#3a3a20');
      gr.addColorStop(1, '#050503');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }),
  );
  const coneMat = new THREE.MeshStandardMaterial({
    map: woodTexture('#b79c80', '#7f654d', '#d7c3aa', 23),
    roughness: 0.6, side: THREE.DoubleSide, emissive: HALO, emissiveMap: coneGlow, emissiveIntensity: 0,
  });
  lathe([[R_IN, -0.03], [R_DISC + 0.02, -DEPTH + 0.06]], coneMat).castShadow = false;

  const discMat = new THREE.MeshStandardMaterial({
    ...discTextures(), roughness: 0.85, emissive: HALO, emissiveIntensity: 0,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R_DISC + 0.03, 128), discMat);
  disc.position.z = -DEPTH + 0.04;
  disc.receiveShadow = true;
  pod.add(disc);

  const ledMat = new THREE.MeshBasicMaterial({ color: HALO.clone().multiplyScalar(0.15), toneMapped: false });
  const led = new THREE.Mesh(new THREE.TorusGeometry(R_DISC, 0.022, 10, 200), ledMat);
  led.position.z = -DEPTH + 0.09;
  pod.add(led);

  const bloomMat = new THREE.MeshBasicMaterial({
    map: tex(
      canvas(1024, 1024, (g, w) => {
        const c = w / 2;
        const gr = g.createRadialGradient(c, c, 0, c, c, c);
        gr.addColorStop(0.5, 'rgba(243,246,176,0)');
        gr.addColorStop(0.7, 'rgba(243,246,176,.22)');
        gr.addColorStop(0.772, 'rgba(250,252,205,.75)');
        gr.addColorStop(0.84, 'rgba(243,246,176,.2)');
        gr.addColorStop(1, 'rgba(243,246,176,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, w);
      }),
    ),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const bloom = new THREE.Mesh(new THREE.PlaneGeometry((R_DISC / 0.772) * 2, (R_DISC / 0.772) * 2), bloomMat);
  bloom.position.z = -DEPTH + 0.14;
  pod.add(bloom);

  // Seat
  const a0 = -2.62;
  const a1 = -0.52;
  const seat = new THREE.Shape();
  seat.absarc(0, 0, 1.84, a0, a1, false);
  seat.quadraticCurveTo(0, -2.06, 1.84 * Math.cos(a0), 1.84 * Math.sin(a0));
  const seatMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(seat, { depth: 0.72, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.1, bevelSegments: 8, curveSegments: 60 }),
    new THREE.MeshPhysicalMaterial({ color: '#c9c4b0', roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color('#fffbe8'), sheenRoughness: 0.6 }),
  );
  seatMesh.position.z = -0.86;
  seatMesh.castShadow = true;
  seatMesh.receiveShadow = true;
  pod.add(seatMesh);

  // Same walnut, with the grain turned to run down the post
  const postMap = woodTexture('#7d4524', '#2c1206', '#ad6d3c', 31);
  postMap.center.set(0.5, 0.5);
  postMap.rotation = Math.PI / 2;
  postMap.repeat.set(1.4, 1);
  const postMat = walnut.clone();
  postMat.map = postMap;
  const post = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8, DEPTH * 0.86), postMat);
  post.position.set(0, -R_OUT - 3.94, -DEPTH / 2);
  post.castShadow = true;
  post.receiveShadow = true;
  pod.add(post);

  const pillowTeal = new THREE.MeshStandardMaterial({ map: fabric('#6fa5b0', '#b9d9dc'), roughness: 0.9 });
  const pillowGrey = new THREE.MeshStandardMaterial({ map: fabric('#e3e1d8', '#8d8c88'), roughness: 0.9 });
  [
    [pillowGrey, 0.8, 0.62, -1.02, -0.98, -0.42, 0.62],
    [pillowTeal, 0.84, 0.64, 0.02, -1.14, -0.66, -0.03],
    [pillowTeal, 0.8, 0.62, 1.02, -0.99, -0.42, -0.66],
  ].forEach(([mat, w, h, x, y, z, rot], i) => {
    const me = new THREE.Mesh(pillowGeometry(w, h, 0.16), mat);
    me.position.set(x, y, z);
    me.rotation.set(-0.22, (i - 1) * -0.3, rot);
    me.castShadow = true;
    me.receiveShadow = true;
    pod.add(me);
  });

  // Cup
  const cup = buildCup();
  const cupSpin = new THREE.Group();
  cup.position.y = -0.78;
  cupSpin.add(cup);
  cupSpin.scale.setScalar(0.98);
  pod.add(cupSpin);

  // Beans
  const small = window.innerWidth < 760;
  const COUNT = small ? 22 : 38;
  const beans = new THREE.InstancedMesh(
    beanGeometry(),
    new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.4 }),
    COUNT,
  );
  beans.castShadow = true;
  beans.frustumCulled = false;
  const rb = rng(99);
  const seeds = Array.from({ length: COUNT }, (_, i) => {
    beans.setColorAt(i, new THREE.Color(i % 4 === 0 ? '#e0b64f' : i % 3 === 0 ? '#3c2010' : '#5b3218'));
    return {
      a: (i / COUNT) * Math.PI * 2 + rb() * 0.4,
      rad: 0.85 + rb() * 0.75,
      y: (rb() - 0.45) * 1.5,
      s: 0.045 + rb() * 0.05,
      v: 0.1 + rb() * 0.12,
      rx: rb() * 6, ry: rb() * 6,
    };
  });
  pod.add(beans);

  // Lights
  const key = new THREE.SpotLight('#fff0d2', 0, 30, 0.5, 0.9, 1.4);
  key.position.set(-4.2, 5.4, 8.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 5;
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 20;
  pod.add(key, key.target);
  const inner = new THREE.PointLight(HALO, 0, 5, 1.6);
  inner.position.set(0, 0.5, -0.55);
  pod.add(inner);
  const hemi = new THREE.HemisphereLight('#dff0e4', '#07352b', 0.12);
  scene.add(hemi);

  // State
  const state = { power: reduced ? 1 : 0, progress: 0, arrive: reduced ? 1 : 0 };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let spin = -0.35;
  let spinV = 0;
  let dragging = false;
  let lastX = 0;
  const start = { z: 10, x: 0, y: 0 };
  let quality = 1;
  let tick = 0;

  function resize() {
    const w = canvasEl.clientWidth;
    const h = canvasEl.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.6 : 1.8) * quality);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const t = Math.tan(THREE.MathUtils.degToRad(16));
    if (camera.aspect > 1.05) {
      start.z = (R_OUT * 2) / 0.8 / (2 * t);
      const halfW = start.z * t * camera.aspect;
      start.x = -Math.max(0, Math.min(halfW - R_OUT - halfW * 0.07, halfW * 0.44));
      start.y = 0.06;
    } else {
      start.z = (R_OUT * 2) / 0.88 / (2 * t * camera.aspect);
      const halfH = start.z * t;
      start.x = 0;
      start.y = -(halfH - R_OUT) + halfH * 0.17;
    }
  }

  const dummy = new THREE.Object3D();
  function frame(time, dt) {
    const p = state.progress;
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3);

    const pw = state.power;
    ledMat.color.copy(HALO).multiplyScalar(0.12 + pw * 1.0);
    discMat.emissiveIntensity = pw * 0.4;
    coneMat.emissiveIntensity = pw * 0.62;
    bloomMat.opacity = pw * 0.62;
    inner.intensity = pw * 1.9;
    key.intensity = lerp(10, 104, state.arrive);
    scene.environmentIntensity = lerp(0.04, 0.3, state.arrive);
    hemi.intensity = lerp(0.06, 0.34, state.arrive);

    const dolly = smooth(range(p, 0, 0.78));
    const calm = 1 - smooth(range(p, 0, 0.5));
    camera.position.set(
      lerp(start.x, 0, smooth(range(p, 0, 0.5))) + pointer.x * 0.35 * calm,
      lerp(start.y, 0, smooth(range(p, 0, 0.5))) + pointer.y * 0.22 * calm,
      lerp(start.z + (1 - state.arrive) * 1.6, 0.55, dolly),
    );
    camera.rotation.set(0, 0, 0);
    pod.rotation.set(-pointer.y * 0.05 * calm, pointer.x * 0.09 * calm, 0);

    if (!dragging) {
      spinV += (0.28 - spinV) * Math.min(1, dt * 1.4);
      if (!reduced) spin += spinV * dt;
    }
    const lift = smooth(range(p, 0.06, 0.56));
    const bob = reduced ? 0 : Math.sin(time * 1.1) * 0.035;
    cupSpin.position.set(0, -0.22 + bob + lift * 3.6, 0.1 + lift * 0.9);
    cupSpin.rotation.set(0.06 + lift * 0.5, spin + lift * 4, Math.sin(time * 0.7) * 0.025 - lift * 0.45);

    const burst = smooth(range(p, 0.08, 0.6));
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      const a = s.a + time * s.v * (reduced ? 0 : 1) + burst * 1.2;
      const rad = s.rad * (1 + burst * 2.3);
      dummy.position.set(
        Math.cos(a) * rad,
        s.y * (1 + burst * 2) + Math.sin(a * 2 + i) * 0.1 - 0.1,
        0.36 + Math.sin(a) * rad * 0.5 + burst * 2.4,
      );
      dummy.rotation.set(s.rx + time * 0.4, s.ry + time * 0.3, a);
      dummy.scale.setScalar(s.s);
      dummy.updateMatrix();
      beans.setMatrixAt(i, dummy.matrix);
    }
    beans.instanceMatrix.needsUpdate = true;
    // Soft shadows don't need redrawing every frame; skipping some saves a full geometry pass.
    renderer.shadowMap.needsUpdate = reduced || tick++ % (quality < 1 ? 3 : 2) === 0;
    renderer.render(scene, camera);
  }

  const onMove = (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      spin += dx * 0.011;
      spinV = dx * 0.5;
    }
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  canvasEl.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    canvasEl.classList.add('is-dragging');
  });
  const stop = () => {
    dragging = false;
    canvasEl.classList.remove('is-dragging');
  };
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
  resize();

  return {
    state, resize, frame, renderer,
    setQuality(q) {
      quality = q;
      resize();
    },
  };
}
