import * as THREE from 'three';

/*
  Real photographs of Oliv's plates, cut out and pushed into relief with a
  depth map, so the food has volume when it tilts. A moving light is
  calculated from the same depth map.
*/

const vert = /* glsl */ `
  uniform sampler2D uDepth;
  uniform float uAmp;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float h = texture2D(uDepth, uv).r;
    vec3 p = position;
    p.z += h * uAmp;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uDepth;
  uniform vec2 uLight;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (c.a < 0.01) discard;
    float e = 1.0 / 256.0;
    float dx = texture2D(uDepth, vUv + vec2(e, 0.0)).r - texture2D(uDepth, vUv - vec2(e, 0.0)).r;
    float dy = texture2D(uDepth, vUv + vec2(0.0, e)).r - texture2D(uDepth, vUv - vec2(0.0, e)).r;
    vec3 n = normalize(vec3(-dx * 5.0, -dy * 5.0, 1.0));
    vec3 l = normalize(vec3(uLight, 0.9));
    float d = dot(n, l);
    float flatD = l.z;
    float s = pow(max(0.0, dot(reflect(-l, n), vec3(0.0, 0.0, 1.0))), 22.0);
    vec3 col = c.rgb * (1.0 + (d - flatD) * 0.5) + s * 0.1 * c.rgb;
    gl_FragColor = vec4(col, c.a * uOpacity);
    #include <colorspace_fragment>
  }
`;

// The shadow reuses the cut-out's alpha from a small mip level, which blurs it for free.
const shadowFrag = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 q = (vUv - 0.5) * 1.3 + 0.5;
    float a = 0.0;
    for (int i = -2; i <= 2; i++) {
      for (int j = -2; j <= 2; j++) {
        vec2 o = vec2(float(i), float(j)) * 0.018;
        vec2 u = q + o;
        float inside = step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0);
        a += textureLod(uMap, clamp(u, 0.0, 1.0), 5.0).a * inside;
      }
    }
    gl_FragColor = vec4(0.03, 0.02, 0.0, (a / 25.0) * 0.42 * uOpacity);
  }
`;

const plainVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export function createPlates(canvasEl, dishes, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.z = 9;
  const loader = new THREE.TextureLoader();
  const small = window.innerWidth < 760;
  const seg = small ? 110 : 190;
  const geo = new THREE.PlaneGeometry(3, 3, seg, seg);
  const shadowGeo = new THREE.PlaneGeometry(3.9, 3.9);

  const plates = dishes.map((dish) => {
    const map = loader.load(dish.img);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const depth = loader.load(dish.depth);
    const group = new THREE.Group();
    const uniforms = {
      uMap: { value: map },
      uDepth: { value: depth },
      uAmp: { value: 0.46 },
      uLight: { value: new THREE.Vector2(-0.4, 0.5) },
      uOpacity: { value: 1 },
    };
    const mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, transparent: true, depthWrite: true }),
    );
    const shadow = new THREE.Mesh(
      shadowGeo,
      new THREE.ShaderMaterial({
        vertexShader: plainVert, fragmentShader: shadowFrag,
        uniforms: { uMap: { value: map }, uOpacity: { value: 1 } },
        transparent: true, depthWrite: false,
      }),
    );
    shadow.position.set(0.1, -0.22, -0.4);
    shadow.renderOrder = -1;
    group.add(shadow, mesh);
    scene.add(group);
    return { dish, group, mesh, shadow, uniforms };
  });

  const state = { t: 0 };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let fit = 1;
  let quality = 1;
  let viewW = 6;
  let shiftX = 0;
  let shiftY = 0;

  function resize() {
    const w = canvasEl.clientWidth;
    const h = canvasEl.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8) * quality);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const viewH = 2 * 9 * Math.tan(THREE.MathUtils.degToRad(15));
    viewW = viewH * camera.aspect;
    // Same breakpoint as the stacked layout in CSS.
    const stacked = window.innerWidth <= 860;
    fit = Math.min((viewH * (stacked ? 0.5 : 0.86)) / 3, (viewW * (stacked ? 0.98 : 0.49)) / 3);
    shiftX = stacked ? 0 : viewW * 0.205;
    shiftY = stacked ? -viewH * 0.03 : -viewH * 0.02;
  }

  function frame(time, dt) {
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4);
    plates.forEach((pl, i) => {
      const raw = i - state.t;
      // Hold each plate still in the middle of its turn, then roll it away.
      const mag = Math.max(0, Math.abs(raw) - 0.22) / 0.78;
      const d = Math.sign(raw) * (mag * mag * (3 - 2 * Math.min(1, mag)));
      pl.group.visible = Math.abs(d) < 1.05;
      if (!pl.group.visible) return;
      const s = fit * pl.dish.scale;
      const idle = reduced ? 0 : 1;
      pl.group.position.set(shiftX + d * (viewW * 0.5 + s * 1.75 + shiftX), shiftY - Math.abs(d) * 0.5 + Math.sin(time * 0.9 + i) * 0.03 * idle, 0);
      pl.group.scale.setScalar(s);
      pl.group.rotation.set(
        -pointer.y * 0.3 - 0.12 + Math.sin(time * 0.6 + i) * 0.04 * idle,
        pointer.x * 0.38 + Math.cos(time * 0.5 + i) * 0.06 * idle + d * 0.3,
        -d * 3.1 * pl.dish.roll,
      );
      pl.uniforms.uLight.value.set(pointer.x * 0.9 + Math.sin(time * 0.5) * 0.25, 0.45 + pointer.y * 0.6);
    });
    renderer.render(scene, camera);
  }

  window.addEventListener('pointermove', (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });
  resize();
  return {
    state, resize, frame, renderer,
    setQuality(q) {
      quality = q;
      resize();
    },
  };
}
