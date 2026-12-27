import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1080, H = 1920, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TL = await (await fetch('/work/timeline.json')).json();
const POSES = await (await fetch('/work/poses.json')).json();
const L = Object.fromEntries(TL.lines.map(l => [l.key, l]));
/** instante en que se dice la palabra que empieza con `s` dentro de la frase `k` */
const at = (k, s) => { const w = L[k].words.find(w => w[0].toLowerCase().startsWith(s)); if (!w) throw new Error(`sin palabra ${k}/${s}`); return w[1]; };

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const prog = (t, a, b) => ease((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const camera = new THREE.PerspectiveCamera(32, W / H, .02, 60);

/* ---------- materiales ---------- */
const uTime = { value: 0 };
function holo(color, strength = 1, power = 2.2) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime, uColor: { value: new THREE.Color(color) }, uS: { value: strength }, uP: { value: power },
      uNumb: { value: 0 }, uNumbPos: { value: V() } },
    vertexShader: `varying vec3 vN, vV, vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz;
      vN = normalize(mat3(modelMatrix)*normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime, uS, uP, uNumb; uniform vec3 uColor, uNumbPos; varying vec3 vN, vV, vW;
      void main(){ vec3 n = normalize(vN); float f = pow(1.-abs(dot(n, normalize(vV))), uP);
        float scan = .85 + .15*sin(vW.y*420. - uTime*5.);
        float sweep = smoothstep(.05,0., abs(fract(vW.y*.55 - uTime*.22)-.5))*.35;
        float key = max(dot(n, normalize(vec3(-.6,.7,.5))),0.);
        vec3 c = uColor*(f*1.25 + .035 + key*.07 + sweep*f)*scan;
        float numb = uNumb*smoothstep(.34,.10, distance(vW,uNumbPos));
        float grain = step(.55, fract(sin(dot(floor(vW*260.)+floor(uTime*18.), vec3(12.9,78.2,37.7)))*43758.5));
        c = mix(c, vec3(.62,.34,.95)*(f*1.4+.10+grain*.22), numb);
        gl_FragColor = vec4(c*uS, 1.); }` });
}
const glow = (color, i = 2.2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i) });
const solid = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .42, metalness: 0, clearcoat: .6, clearcoatRoughness: .35, ...o });

const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
function sprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color(color).multiplyScalar(1.6),
    transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); return s;
}
function dust(scene, n, spread, size, color, seed) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const s = sprite(color, size * (.4 + rnd(i + seed) * (i % 11 ? 1 : 5)), i % 11 ? .55 : .12);
    s.userData.p = V((rnd(i * 3 + seed) - .5) * spread.x, (rnd(i * 5 + seed) - .5) * spread.y, (rnd(i * 7 + seed) - .5) * spread.z);
    scene.add(s); list.push(s);
  }
  return (t, c = V()) => list.forEach((s, i) => s.position.copy(s.userData.p).add(c)
    .add(V(Math.sin(t * .3 + i) * .02, (t * .012 * (1 + rnd(i))) % .2, Math.cos(t * .25 + i) * .02)));
}
function backdrop(scene, top, mid, bottom) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 a,b,c; varying vec3 p; void main(){ float y = normalize(p).y; gl_FragColor = vec4(y>0. ? mix(b,a,smoothstep(0.,.8,y)) : mix(b,c,smoothstep(0.,-.6,y)),1.); }' });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), m));
}
function lights(scene, center, size) {
  scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x1a0f22, .7));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.6);
  key.position.copy(center).add(V(-1.2, 2.2, 1.4).multiplyScalar(size));
  key.target.position.copy(center); scene.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 7; key.shadow.bias = -.0006;
  const c = key.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.far = size * 8;
  const rim = new THREE.DirectionalLight(0x3fa9ff, 2.2); rim.position.copy(center).add(V(1.5, .4, -1.5)); scene.add(rim);
  const warm = new THREE.PointLight(0xff5c8a, .5, size * 4); warm.position.copy(center).add(V(size, -size * .3, size)); scene.add(warm);
}

/* ======================= ESCENA 1: CUERPO ======================= */
const body = new THREE.Scene();
backdrop(body, 0x02040c, 0x081430, 0x010208);
lights(body, V(0, .6, .2), 1.2);
const skin = holo(0x3d9dff, .92, 2.1);
const geos = [];
for (let i = 0; i < POSES.length; i++) {
  const b = await (await fetch(`/work/body${i}.bin`)).arrayBuffer();
  const [nv, nf] = new Uint32Array(b, 0, 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 8, nv * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, 8 + nv * 12, nv * 3), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, 8 + nv * 24, nf * 3), 1));
  geos.push(g);
}
const human = new THREE.Mesh(geos[0], skin); human.castShadow = true; human.renderOrder = 5; body.add(human);

// silla y piso
const metal = solid(0x1b2740, { metalness: .3, roughness: .6, clearcoat: .1 });
const box = (w, h, d, x, y, z, m = metal) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; body.add(o); return o; };
box(.44, .035, .34, 0, .455, -.04);
box(.44, .46, .03, 0, .80, -.235, solid(0x1c2740, { metalness: .7, transparent: true, opacity: .55 }));
for (const x of [-.19, .19]) { box(.025, .45, .025, x, .22, .1); box(.025, 1.0, .025, x, .5, -.22); }
const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64), solid(0x0a1226, { roughness: .95, metalness: 0, clearcoat: 0 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; body.add(floor);
const rings = [.55, .75, 1.05].map((r, i) => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + .004 + (i == 0) * .004, 128),
  glow(0x2f8cff, 1.2)); m.rotation.x = -Math.PI / 2; m.position.set(0, .002, .2); body.add(m); return m; });
const bodyDust = dust(body, 160, V(2.4, 2, 2), .012, 0x5fb4ff, 1);

// huesos, nervios y arterias se reconstruyen por pose
const boneM = holo(0xbfe4ff, .30, 1.7);
const nerveM = glow(0xffb300, 1.0), arteryM = glow(0xff2448, .9);
const P = a => V(...a);
function skeleton(j) {
  const g = new THREE.Group(), bones = new THREE.Group(), nerves = new THREE.Group(), arts = new THREE.Group();
  g.add(bones, nerves, arts);
  const rod = (a, b, r, grp = bones, m = boneM) => { const d = b.clone().sub(a);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10, 1, true), m);
    o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); grp.add(o); };
  const ball = (p, r) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), boneM); o.position.copy(p); bones.add(o); };
  const info = {};
  for (const [s, sx] of [['L', 1], ['R', -1]]) {
    const h = P(j['hip' + s]), k = P(j['knee' + s]), a = P(j['ank' + s]), toe = P(j['toe' + s]);
    const shin = a.clone().sub(k).normalize();
    const side = V(sx, 0, 0).addScaledVector(shin, -shin.x * sx).normalize(); // hacia afuera
    const front = V(0, .35, 1).addScaledVector(shin, -V(0, .35, 1).dot(shin)).normalize();
    const fibHead = k.clone().addScaledVector(shin, .055).addScaledVector(side, .036).addScaledVector(front, -.008);
    const fibEnd = a.clone().addScaledVector(side, .022);
    rod(h, k, .016); ball(h, .028); ball(k, .030); rod(k.clone().addScaledVector(shin, .02), a, .014);
    ball(fibHead, .0135); rod(fibHead, fibEnd, .006); ball(a, .018); ball(k.clone().addScaledVector(front, .048), .019);
    for (let i = -1; i <= 1; i++) rod(a, toe.clone().addScaledVector(side, i * .016), .0045);
    const thigh = x => h.clone().lerp(k, x).add(V(0, -.028, -.012));
    const path = new THREE.CatmullRomCurve3([V(j['hip' + s][0] * .5, .66, -.06), thigh(.08), thigh(.45), thigh(.82),
      k.clone().addScaledVector(side, .025).addScaledVector(front, -.045),
      fibHead.clone().addScaledVector(side, .017).addScaledVector(front, -.012),
      fibHead.clone().addScaledVector(shin, .03).addScaledVector(front, .026).addScaledVector(side, .006),
      k.clone().lerp(a, .5).addScaledVector(front, .038).addScaledVector(side, .014),
      a.clone().addScaledVector(front, .030), toe.clone().add(V(0, .022, 0))]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 160, .0062, 8), nerveM); nerves.add(tube);
    const art = new THREE.CatmullRomCurve3([V(j['hip' + s][0] * .3, .72, -.02), h.clone().lerp(k, .35).add(V(-sx * .03, .02, .01)),
      h.clone().lerp(k, .75).add(V(-sx * .02, -.02, -.01)), k.clone().add(V(0, -.01, -.035)),
      k.clone().lerp(a, .4).add(V(-sx * .015, 0, -.012)), a.clone().add(V(0, .01, -.01)), toe]);
    arts.add(new THREE.Mesh(new THREE.TubeGeometry(art, 120, .0052, 8), arteryM));
    for (const u of [.25, .5, .72]) { const p0 = art.getPointAt(u);
      for (const q of [-1, 1]) arts.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        [p0, p0.clone().add(V(q * .028, -.02, .01)), p0.clone().add(V(q * .04, -.065, .025))]), 16, .0022, 5), arteryM)); }
    info[s] = { path, art, fibHead, knee: k, ankle: a, toe, tube };
  }
  g.userData = { bones, nerves, arts, info }; return g;
}
const rigs = POSES.map(j => { const r = skeleton(j); r.visible = false; body.add(r); return r; });
let rig = rigs[0];
function setPose(k) {
  const i = Math.round(clamp(k) * (POSES.length - 1));
  rig.visible = false; rig = rigs[i]; rig.visible = true; human.geometry = geos[i];
  return rig.userData.info;
}
const pulses = Array.from({ length: 26 }, () => { const s = sprite(0xffe680, .045); body.add(s); return s; });
const sparks = Array.from({ length: 220 }, (_, i) => { const s = sprite([0xffe05a, 0xffffff, 0x6fd6ff, 0xff7ab8][i % 4], .02); body.add(s); return s; });
// cerebro
const brainGeo = new THREE.SphereGeometry(1, 128, 96);
{ const p = brainGeo.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
    const w = Math.sin(v.x * 13 + Math.sin(v.y * 9)) * Math.sin(v.y * 12 + Math.sin(v.z * 11)) * Math.sin(v.z * 10 + Math.sin(v.x * 12));
    const fold = 1 - Math.abs(w) * 1.3; const gap = 1 - .10 * Math.exp(-v.x * v.x * 90);
    v.multiplyScalar((.9 + .13 * fold) * gap); p.setXYZ(i, v.x * .066, v.y * .055, v.z * .082); }
  brainGeo.computeVertexNormals(); }
const brainM = holo(0xff5fa8, 1.0, 1.6);
const brain = new THREE.Mesh(brainGeo, brainM); brain.position.set(0, 1.40, -.005); brain.renderOrder = 4; body.add(brain);
const target = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.TorusGeometry(.052 + i * .02, .0016, 8, 80),
  glow(i ? 0xffffff : 0xffd23a, 1.6)); m.material.transparent = true; m.material.depthTest = false; m.renderOrder = 9; body.add(m); return m; });

/* ======================= ESCENA 2: NERVIO Y VASO (corte) ======================= */
const micro = new THREE.Scene();
backdrop(micro, 0x1a0410, 0x3a0c22, 0x0d0208);
micro.fog = new THREE.FogExp2(0x2a0818, .11);
lights(micro, V(0, 0, 0), 3.2);
const sq = { value: 0 };
/** aplasta la geometria alrededor de x=0, empujando desde arriba */
function squeezable(m, k = 1) {
  m.onBeforeCompile = s => { s.uniforms.uSq = sq;
    s.vertexShader = 'uniform float uSq;\n' + s.vertexShader.replace('#include <project_vertex>',
      `vec4 wp = modelMatrix*vec4(transformed,1.);
       #ifdef USE_INSTANCING
       wp = modelMatrix*instanceMatrix*vec4(transformed,1.);
       #endif
       float g = uSq*${k.toFixed(2)}*exp(-pow(wp.x/.62,2.));
       wp.y = wp.y - g*(wp.y + .25)*.62 - g*.16; wp.z *= 1. + g*.18;
       vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;`); };
  return m;
}
const squash = (x, y, k = 1) => { const g = sq.value * k * Math.exp(-((x / .62) ** 2)); return y - g * (y + .25) * .62 - g * .16; };
const straight = (y, z, wob, seed, x0 = -4.5, x1 = 4.5) => new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) =>
  V(mix(x0, x1, i / 12), y + Math.sin(i * 1.3 + seed) * wob, z + Math.cos(i * 1.1 + seed) * wob)));
const tubeM = (curve, r, m, seg = 220) => { const o = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 20), m);
  o.castShadow = o.receiveShadow = true; micro.add(o); return o; };
// haz de fibras
const fiberM = squeezable(solid(0xf2b632, { emissive: 0x3a2400, roughness: .35, sheen: 1, sheenColor: 0xfff0b0 }));
const fibers = [];
[[0, 0], [.17, .02], [-.17, -.02], [.09, .17], [-.09, .16], [.08, -.16], [-.09, -.17], [.0, .31], [.27, .17], [-.27, .15]]
  .forEach(([y, z], i) => { const c = straight(-.62 + y, z, .03, i); fibers.push(c); tubeM(c, .082, fiberM); });
const sheathM = squeezable(new THREE.MeshPhysicalMaterial({ color: 0xffdf8a, transparent: true, opacity: .16, roughness: .15,
  clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
{ const o = tubeM(straight(-.57, .02, .012, 3), .47, sheathM); o.castShadow = false; }
// capilar abierto por delante y globulos rojos
const wallM = squeezable(new THREE.MeshPhysicalMaterial({ color: 0xd4385c, transparent: true, opacity: .27, roughness: .2,
  clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
{ const o = tubeM(straight(.28, .12, .02, 1), .27, wallM); o.castShadow = false; }
const rbcGeo = new THREE.LatheGeometry(Array.from({ length: 25 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / 24;
  const r = Math.cos(a) * .125, h = Math.sin(a) * .045 * (.55 + .75 * Math.min(1, r / .09) ** 2); return new THREE.Vector2(r, h); }), 32);
const NR = 64;
const rbc = new THREE.InstancedMesh(rbcGeo, squeezable(solid(0xc8102e, { emissive: 0x2a0006, roughness: .32 }), .9), NR);
rbc.castShadow = true; rbc.frustumCulled = false; micro.add(rbc);
function flowRBC(t, travel) {
  const o = new THREE.Object3D();
  for (let i = 0; i < NR; i++) {
    let x = ((i / NR * 9 + rnd(i) * .1 + travel) % 9) - 4.5;
    // al estar apretado no pasan por el centro: quedan acumulados a los lados
    const block = clamp(sq.value * 1.4 - .3);
    const stuck = Math.sign(x || 1) * (.5 + Math.abs(x) * .89);
    x = mix(x, stuck, block);
    o.position.set(x, .28 + (rnd(i + 9) - .5) * .26, .12 + (rnd(i + 17) - .5) * .26);
    o.rotation.set(rnd(i + 2) * 6 + t * (rnd(i) - .5) * 2 * (1 - block), rnd(i + 3) * 6, rnd(i + 4) * 6 + t * .7 * (1 - block));
    o.scale.setScalar(.8 + rnd(i + 5) * .25); o.updateMatrix(); rbc.setMatrixAt(i, o.matrix);
  }
  rbc.instanceMatrix.needsUpdate = true;
}
// la otra rodilla: la superficie que aplasta
const press = new THREE.Group(); micro.add(press);
{ const bone = new THREE.Mesh(new THREE.SphereGeometry(1.05, 96, 64), solid(0x3b5f9e, { transparent: true, opacity: .93, roughness: .25, emissive: 0x0a1c3c }));
  bone.scale.set(1.05, .78, .8); bone.castShadow = true; press.add(bone);
  const rim = new THREE.Mesh(bone.geometry, holo(0x6fc0ff, .9, 2)); rim.scale.copy(bone.scale).multiplyScalar(1.02); press.add(rim); }
// musculo de fondo
for (let i = 0; i < 26; i++) {
  const o = tubeM(straight(-1.9 + rnd(i) * 3.8, -1.6 - rnd(i + 40) * 1.6, .12, i * 2, -6, 6), .12 + rnd(i + 7) * .16,
    solid(0x6e1a33, { roughness: .6, clearcoat: .2 }), 60); o.castShadow = false;
}
const o2 = Array.from({ length: 46 }, (_, i) => { const s = sprite(0x6fd8ff, .085); micro.add(s); return s; });
const microDust = dust(micro, 140, V(5, 6, 4), .035, 0xff8fa8, 5);

/* ======================= ESCENA 3: FIBRAS (axones) ======================= */
const axon = new THREE.Scene();
backdrop(axon, 0x03041a, 0x0c1240, 0x020210);
axon.fog = new THREE.FogExp2(0x080c2c, .12);
lights(axon, V(), 3.5);
const axons = [-1.05, 0, 1.05].map((y, i) => {
  const g = new THREE.Group(); axon.add(g); g.position.set(0, y, i == 1 ? 0 : -.7);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, 12, 24, 1, true),
    solid(0xd99a2b, { emissive: 0x402800 })); core.rotation.z = Math.PI / 2; g.add(core);
  const segs = [];
  for (let k = -7; k <= 7; k++) {
    const m = solid(0x8fb4ff, { transparent: false, roughness: .28, emissive: 0x000000, sheen: 1, sheenColor: 0xbfe0ff });
    m.emissiveIntensity = 1;
    const s = new THREE.Mesh(new THREE.CapsuleGeometry(.215, .34, 12, 32), m);
    s.rotation.z = Math.PI / 2; s.position.x = k * .66; s.castShadow = s.receiveShadow = true; g.add(s); segs.push(s);
    const halo = sprite(0xffd24a, .9, 0); halo.position.set(k * .66 + .33, 0, .1); g.add(halo); s.userData.halo = halo;
  }
  return { g, segs };
});
const axSparks = Array.from({ length: 200 }, (_, i) => { const s = sprite([0xffe05a, 0xffffff, 0x6fd6ff, 0xff7ab8][i % 4], .09); axon.add(s); return s; });
const axDust = dust(axon, 160, V(6, 8, 4), .04, 0x7aa0ff, 9);
/** mode: 'block' (la senal se corta al medio en `cut`) o 'chaos' */
function fireAxons(t, mode, cut) {
  axons.forEach((a, ai) => a.segs.forEach((s, i) => {
    const k = i - 7; let e = 0, dead = 0;
    if (mode === 'block') {
      dead = cut * clamp(1.6 - Math.abs(k) / 1.6);
      const head = ((t * 11 + ai * 5) % 19) - 9;
      e = Math.exp(-((k - head) ** 2) * 1.4);
      if (k > 0) e *= 1 - cut;               // pasado el punto apretado no llega nada
      e *= 1 - dead;
    } else {
      const slot = Math.floor(t * 14);
      e = rnd(slot * 31 + i * 7 + ai * 101) > .76 ? rnd(slot + i) * .85 : 0;
    }
    s.material.color.set(0x8fb4ff).lerp(new THREE.Color(0x4a3a6a), dead);
    s.material.emissive.setRGB(e * 1.5 + .025 + dead * .06, e * 1.0 + .06, e * .12 + .17 + dead * .05);
    s.userData.halo.material.opacity = e * .65;
    s.scale.set(1 - dead * .18, 1, 1 - dead * .18);
  }));
}

/* ======================= postproceso ======================= */
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 2 });
const composer = new EffectComposer(renderer, rt);
const renderPass = new RenderPass(body, camera);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .62, .55, .72);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uT: uTime, uZoom: { value: 0 }, uFlash: { value: 0 }, uAb: { value: .0016 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT,uZoom,uFlash,uAb; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec2 d = v-.5;
      float tilt = smoothstep(.27,.5,abs(d.y+.01));      // desenfoque de borde (profundidad de campo)
      vec3 c = vec3(0.); float n = (uZoom>.002) ? 10. : 1.;
      for(float i=0.;i<n;i++){ vec2 p = .5 + d*(1.-uZoom*(i+h(v+i))/n);
        c += vec3(texture2D(tDiffuse,p+d*uAb*3.).r, texture2D(tDiffuse,p).g, texture2D(tDiffuse,p-d*uAb*3.).b); }
      c /= n;
      if(tilt>0.){ vec3 b = vec3(0.); for(float i=0.;i<10.;i++){ float a = i*2.399, r = sqrt((i+.5)/10.)*tilt*.008;
          b += texture2D(tDiffuse, v + vec2(cos(a)*1.78, sin(a))*r).rgb; } c = mix(c, b/10., tilt); }
      c *= 1. - .55*pow(length(d*vec2(1.1,.9)),2.2);
      c += (h(v*vec2(1080.,1920.)+fract(uT*7.))-.5)*.028;
      c = mix(c, vec3(.9,.95,1.), uFlash);
      gl_FragColor = vec4(c,1.); }` });
composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(grade);

/* ======================= direccion ======================= */
const anchors = {};
const look = V();
function cam(a, b, k, fov = 32, shake = 0, t = 0) {
  camera.position.lerpVectors(V(...a[0]), V(...b[0]), k); look.lerpVectors(V(...a[1]), V(...b[1]), k);
  camera.position.x += Math.sin(t * .9) * .008 + (rnd(Math.floor(t * 30)) - .5) * shake;
  camera.position.y += Math.cos(t * .7) * .006 + (rnd(Math.floor(t * 30) + 3) - .5) * shake;
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
}
function shotAt(t) {
  if (t < L.nerve.start) return t < L.myth.start ? 'hook' : 'myth';
  if (t < L.knee.start) return 'nerve';
  if (t < L.crush.start) return 'knee';
  if (t < L.block.start) return 'crush';
  if (t < at('block', 'tu')) return 'block';
  if (t < L.free.start) return 'brain';
  if (t < at('free', 'vuelve')) return 'uncross';
  if (t < at('free', 'y')) return 'flow';
  if (t < L.storm.start) return 'chaos';
  return t < L.end.start ? 'storm' : 'end';
}
const CUTS = () => [L.crush.start, L.block.start, at('block', 'tu'), L.free.start, at('free', 'vuelve'), at('free', 'y'), L.storm.start];

function draw(t) {
  uTime.value = t;
  const shot = shotAt(t), l = k => prog(t, L[k].start, L[k].end);
  for (const k in anchors) delete anchors[k];
  grade.uniforms.uZoom.value = 0; grade.uniforms.uFlash.value = 0;
  for (const c of CUTS()) { const d = t - c; if (Math.abs(d) < .22) {
    grade.uniforms.uZoom.value = .22 * (1 - Math.abs(d) / .22); grade.uniforms.uFlash.value = .28 * Math.max(0, 1 - Math.abs(d) / .09); } }

  if (['hook', 'myth', 'nerve', 'knee', 'brain', 'uncross', 'storm', 'end'].includes(shot)) {
    renderPass.scene = body;
    let pose = 1;
    if (shot === 'hook') pose = prog(t, .15, 1.15);
    if (shot === 'uncross') pose = 1 - prog(t, L.free.start + .1, at('free', 'vuelve') - .1);
    if (shot === 'storm' || shot === 'end') pose = 0;
    const I = setPose(pose), R = I.R;
    const U = rig.userData;
    U.nerves.visible = !['hook', 'myth', 'brain'].includes(shot);
    U.arts.visible = shot === 'myth' || (shot === 'nerve' && t < L.nerve.start + .25);
    U.bones.visible = true; nerveM.color.set(0xffc41f).multiplyScalar(shot === 'end' ? .8 : 1.05);
    brain.visible = ['brain', 'storm', 'end'].includes(shot);
    skin.uniforms.uNumb.value = 0; skin.uniforms.uNumbPos.value.copy(R.toe).lerp(R.ankle, .45);
    skin.uniforms.uS.value = .82; target.forEach(m => m.visible = false);
    pulses.forEach(s => s.visible = false); sparks.forEach(s => s.visible = false);
    rings.forEach((r, i) => r.scale.setScalar(1 + .03 * Math.sin(t * 2 + i * 2)));
    bodyDust(t, V(0, .9, 0));
    const fh = R.fibHead;

    if (shot === 'hook') {
      const k = prog(t, 0, L.hook.end);
      cam([[1.75, 1.25, 3.7], [0, .86, .1]], [[.75, .78, 1.95], [.08, .52, .28]], k, 30, 0, t);
      skin.uniforms.uNumb.value = prog(t, at('hook', 'no') - .1, at('hook', 'no') + .5);
      if (skin.uniforms.uNumb.value > .5) anchors.foot = R.toe.clone().lerp(R.ankle, .3);
    } else if (shot === 'myth') {
      cam([[.75, .72, 1.85], [.08, .50, .30]], [[-.35, .80, 1.95], [0, .44, .25]], l('myth'), 30, 0, t);
      skin.uniforms.uNumb.value = .8; skin.uniforms.uS.value = .6;
      arteryM.color.set(0xff2448).multiplyScalar(.75 + .45 * Math.pow(Math.max(0, Math.sin(t * 7.5)), 6));
      for (let i = 0; i < 24; i++) { const s = pulses[i]; const c = (i % 2 ? I.L : I.R).art;
        s.visible = true; s.material.color.set(0xff4a66).multiplyScalar(2); s.scale.setScalar(.035);
        s.position.copy(c.getPointAt((t * .45 + i / 24) % 1)); }
    } else if (shot === 'nerve') {
      const k = l('nerve');
      cam([[-.35, .80, 1.95], [0, .44, .25]], [[-1.05, .92, 1.45], [0, .52, .24]], k, 30, 0, t);
      skin.uniforms.uS.value = .55;
      const grow = prog(t, L.nerve.start, L.nerve.start + 1.2);
      for (const n of U.nerves.children) n.geometry.setDrawRange(0, Math.floor(n.geometry.index.count * grow / 48) * 48);
      const s = pulses[0]; s.visible = grow < 1; s.material.color.set(0xffffff); s.scale.setScalar(.14); s.position.copy(R.path.getPointAt(grow));
      for (let i = 1; i < 14; i++) { const q = pulses[i]; q.visible = grow >= 1; q.material.color.set(0xffe680); q.scale.setScalar(.05);
        q.position.copy(R.path.getPointAt((t * .5 + i / 13) % 1)); }
      if (t > at('nerve', 'el') ) anchors.nerve = R.path.getPointAt(.36);
    } else if (shot === 'knee') {
      for (const n of U.nerves.children) n.geometry.setDrawRange(0, Infinity);
      const k = prog(t, L.knee.start, L.knee.start + 1.5), k2 = prog(t, L.knee.start + 1.4, L.knee.end);
      const end = [[fh.x - .46 - .05 * k2, fh.y + .12, fh.z + .50 - .06 * k2], [fh.x, fh.y - .012, fh.z]];
      cam([[-1.05, .92, 1.45], [0, .52, .24]], end, k, 30, 0, t);
      skin.uniforms.uS.value = .5;
      target.forEach((m, i) => { m.visible = k > .6; m.position.copy(fh); m.quaternion.copy(camera.quaternion);
        const p = (t * 1.6 + i * .5) % 1; m.scale.setScalar(.45 + p * .7); m.material.opacity = 1 - p; });
      if (k > .6) anchors.fib = fh.clone();
      for (let i = 0; i < 8; i++) { const q = pulses[i]; q.visible = true; q.material.color.set(0xfff0a0); q.scale.setScalar(.022);
        q.position.copy(R.path.getPointAt((t * .35 + i / 8) % 1)); }
    } else if (shot === 'brain') {
      const k = prog(t, at('block', 'tu'), L.block.end);
      cam([[.34, 1.50, 1.15], [0, 1.30, 0]], [[.16, 1.45, .66], [0, 1.36, 0]], k, 30, 0, t);
      brainM.uniforms.uS.value = mix(1.15, .45 + .15 * Math.sin(t * 9), prog(t, at('block', 'se'), at('block', 'se') + .5));
      anchors.brain = V(.035, 1.43, .06);
    } else if (shot === 'uncross') {
      cam([[-1.25, .85, 1.55], [0, .46, .28]], [[-.95, .8, 1.75], [-.02, .42, .28]], prog(t, L.free.start, at('free', 'vuelve')), 31, 0, t);
      skin.uniforms.uNumb.value = .85;
    } else if (shot === 'storm') {
      const k = prog(t, L.storm.start, L.storm.end);
      cam([[-.85, .75, 1.25], [-.08, .36, .34]], [[.55, .95, 2.35], [0, .72, .12]], k, 31, .012 * (1 - k * .6), t);
      brainM.uniforms.uS.value = .9 + .9 * rnd(Math.floor(t * 16));
      skin.uniforms.uNumb.value = .65;
      sparks.forEach((s, i) => { s.visible = true; const slot = Math.floor(t * 15 + i * .37);
        const u = i < 190 ? .42 + rnd(i) * .58 : rnd(i);
        const p = R.path.getPointAt(u); const j = .045;
        s.position.set(p.x + (rnd(slot + i * 7) - .5) * j * 2, p.y + (rnd(slot + i * 11) - .5) * j * 2, p.z + (rnd(slot + i * 13) - .5) * j * 2);
        s.scale.setScalar(.005 + rnd(slot + i) ** 3 * .022); s.visible = i % 2 === 0; });
      for (let i = 0; i < 26; i++) { const q = pulses[i]; q.visible = true; q.material.color.set(0xffd23a); q.scale.setScalar(.028);
        q.position.copy(R.path.getPointAt(1 - (t * 1.4 + i / 26) % 1)); }
    } else {
      cam([[.55, .95, 2.35], [0, .72, .12]], [[1.55, 1.15, 3.15], [0, .74, .1]], prog(t, L.end.start, TL.total), 30, 0, t);
      brainM.uniforms.uS.value = .8;
      for (let i = 0; i < 12; i++) { const q = pulses[i]; q.visible = true; q.material.color.set(0xffe680); q.scale.setScalar(.035);
        q.position.copy(R.path.getPointAt(1 - (t * .35 + i / 12) % 1)); }
    }
    bloom.strength = shot === 'storm' ? .5 : .55;
  } else if (shot === 'crush' || shot === 'flow') {
    renderPass.scene = micro; bloom.strength = .42;
    const crush = shot === 'crush';
    let s, travel;
    if (crush) {
      const hit = at('crush', 'aplast');
      s = prog(t, L.crush.start + .3, hit + .9);
      travel = (t - L.crush.start) * 1.35;
      const k = prog(t, L.crush.start, L.crush.end);
      cam([[2.6, 1.1, 6.4], [0, .1, 0]], [[.55, .35, 4.7], [0, -.08, 0]], k, 36, .02 * prog(t, hit + .7, hit + .9) * (1 - prog(t, hit + .9, hit + 1.3)), t);
    } else {
      const a = at('free', 'vuelve');
      s = 1 - prog(t, a, a + .4);
      travel = Math.max(0, t - a - .1) * 2.6;
      cam([[-1.3, .5, 4.6], [0, -.05, 0]], [[-.5, .3, 5.0], [0, -.05, 0]], prog(t, a, a + 1), 36, 0, t);
    }
    sq.value = s;
    press.position.set(0, mix(2.75, 1.16, s), .05);
    flowRBC(t, travel);
    o2.forEach((p, i) => { const x = ((i / 46 * 8 + t * (.5 + rnd(i) * .3)) % 8) - 4;
      const near = Math.exp(-((x / .9) ** 2));
      const y = mix(.2, -.62, (Math.sin(t * 1.4 + i) + 1) / 2);
      p.position.set(x, squash(x, y), .42 + rnd(i + 3) * .2); p.material.opacity = .9 * (1 - near * s); });
    microDust(t);
    anchors.vessel = V(-1.15, squash(-1.15, .55), .25); anchors.nerve2 = V(1.0, squash(1.0, -.74), .4);
    anchors.other = V(-.35, press.position.y - .55, .8);
  } else {
    renderPass.scene = axon; bloom.strength = .62;
    axDust(t);
    if (shot === 'block') {
      const cut = prog(t, at('block', 'sus') - .1, at('block', 'transmitir'));
      fireAxons(t, 'block', cut);
      cam([[2.3, .9, 6.2], [0, 0, 0]], [[-.4, .25, 5.0], [.1, 0, 0]], prog(t, L.block.start, at('block', 'tu')), 38, 0, t);
      axSparks.forEach(s => s.visible = false);
      anchors.gap = V(0, .17, .18);
    } else {
      fireAxons(t, 'chaos', 0);
      cam([[1.2, .4, 4.4], [0, 0, 0]], [[-1.0, -.2, 5.6], [0, 0, 0]], prog(t, at('free', 'y'), L.free.end), 40, .03, t);
      axSparks.forEach((s, i) => { s.visible = true; const slot = Math.floor(t * 12 + rnd(i));
        const a = axons[i % 3].g.position;
        s.position.set((rnd(slot * 3 + i) - .5) * 6, a.y + (rnd(slot * 5 + i) - .5) * .7, a.z + (rnd(slot * 7 + i) - .5) * .7);
        s.scale.setScalar(.02 + rnd(slot + i) * .09); });
      bloom.strength = .6;
    }
  }
  camera.updateMatrixWorld();
  composer.render();
}

/* ======================= textos ======================= */
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const g = out.getContext('2d');
await Promise.all([new FontFace('Anton', 'url(/fonts/anton.woff2)'), new FontFace('Mont', 'url(/fonts/mont900.woff2)', { weight: '900' }),
  new FontFace('Mont', 'url(/fonts/mont700.woff2)', { weight: '700' })].map(async f => { await f.load(); document.fonts.add(f); }));

const YEL = '#ffd23a', RED = '#ff3b5c', CYAN = '#6fd8ff', WHT = '#ffffff';
const pop = x => { x = clamp(x); return 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; }; // rebote corto
function txt(s, x, y, font, color, { scale = 1, alpha = 1, shadow = 26, stroke = 0, align = 'center', spacing = 0 } = {}) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(scale, scale); g.font = font; g.textAlign = align; g.textBaseline = 'middle';
  g.letterSpacing = spacing + 'px'; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = shadow; g.shadowOffsetY = 6;
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = 'rgba(4,6,18,.92)'; g.lineJoin = 'round'; g.strokeText(s, 0, 0); g.shadowColor = 'transparent'; }
  g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}
function title(main, kicker, t, t0, color = WHT, size = 150) {
  if (t < t0) return;
  const k = (t - t0) / .28;
  g.font = `${size}px Anton`; size = Math.min(size, 170); g.font = `${size}px Anton`; size *= Math.min(1, 940 / g.measureText(main).width);
  if (kicker) txt(kicker, 540, 196, '700 38px Mont', CYAN, { alpha: clamp(k), spacing: 9 });
  txt(main, 540, 352, `${size}px Anton`, color, { scale: .7 + .3 * pop(k), alpha: clamp(k * 2) });
  const w = 300 * ease(k); g.fillStyle = color; g.fillRect(540 - w / 2, 452, w, 7);
}
function project(p) { const v = p.clone().project(camera); return [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H]; }
function callout(key, label, lx, ly, t, t0, color = WHT, sub = '') {
  if (!anchors[key] || t < t0) return;
  const [x, y] = project(anchors[key]), k = prog(t, t0, t0 + .35);
  g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 4; g.shadowColor = color; g.shadowBlur = 14;
  g.beginPath(); g.arc(x, y, 11 * pop(k), 0, 7); g.fill();
  const ex = mix(x, lx, k), ey = mix(y, ly, k); g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); g.restore();
  if (k < .7) return;
  g.font = '900 40px Mont'; let w = g.measureText(label).width; g.font = '700 28px Mont'; w = Math.max(w, g.measureText(sub).width) + 56;
  const h = sub ? 112 : 72, bx = clamp(lx - w / 2, 30, W - 30 - w);
  g.fillStyle = 'rgba(6,10,28,.82)'; g.beginPath(); g.roundRect(bx, ly - 36, w, h, 16); g.fill();
  g.fillStyle = color; g.fillRect(bx, ly - 36, 8, h);
  txt(label, bx + w / 2 + 4, ly + 2, '900 40px Mont', color, { shadow: 0 });
  if (sub) txt(sub, bx + w / 2 + 4, ly + 48, '700 28px Mont', '#cfe0ff', { shadow: 0 });
}
function meter(label, value, color, t, t0) {
  if (t < t0) return;
  const a = prog(t, t0, t0 + .25);
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(6,10,28,.82)'; g.beginPath(); g.roundRect(140, 1190, 800, 150, 24); g.fill(); g.restore();
  txt(label, 184, 1232, '700 32px Mont', '#cfe0ff', { align: 'left', alpha: a, shadow: 0, spacing: 4 });
  txt(Math.round(value) + '%', 896, 1232, '900 48px Mont', color, { align: 'right', alpha: a, shadow: 0 });
  g.save(); g.globalAlpha = a;
  for (let i = 0; i < 28; i++) { g.fillStyle = i < value / 100 * 28 ? color : 'rgba(255,255,255,.12)';
    g.fillRect(184 + i * 25.6, 1272, 17, 40); }
  g.restore();
}
/* subtitulos palabra por palabra */
const chunks = [];
for (const line of TL.lines) {
  let cur = [];
  line.words.forEach((w, i) => { cur.push(w);
    const chars = cur.map(x => x[0]).join(' ').length, next = line.words[i + 1];
    if (!next || /[,.:?]$/.test(w[0]) || cur.length >= 4 || chars + next[0].length > 17) { chunks.push({ words: cur, end: line.end }); cur = []; }
  });
}
chunks.forEach((c, i) => { const n = chunks[i + 1]; if (n) c.end = Math.min(c.end, n.words[0][1]); });
function captions(t) {
  const c = chunks.find(c => t >= c.words[0][1] - .05 && t < c.end);
  if (!c) return;
  g.font = '900 74px Mont';
  const words = c.words.map(w => w[0].replace(/[,.:]$/, '').toUpperCase());
  const rows = [[]];
  words.forEach((w, i) => { const r = rows[rows.length - 1];
    if (r.length && g.measureText([...r.map(j => words[j]), w].join(' ')).width > 900) rows.push([i]); else r.push(i); });
  const intro = pop((t - c.words[0][1] + .05) / .18);
  rows.forEach((r, ri) => {
    g.font = '900 74px Mont';
    const sp = 26, ws = r.map(i => g.measureText(words[i]).width);
    let x = 540 - (ws.reduce((a, b) => a + b, 0) + sp * (r.length - 1)) / 2;
    r.forEach((i, k) => {
      const t0 = c.words[i][1], nextT = i + 1 < c.words.length ? c.words[i + 1][1] : c.end;
      const on = t >= t0 - .03 && t < nextT - .03;
      txt(words[i], x + ws[k] / 2, 1465 + ri * 96, '900 74px Mont', on ? YEL : WHT,
        { stroke: 16, scale: intro * (on ? 1 + .09 * pop((t - t0) / .14) : 1), alpha: t < t0 - .05 ? .5 : 1 });
      x += ws[k] + sp;
    });
  });
}
function overlay(t) {
  const shot = shotAt(t);
  const shade = g.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(1,3,12,.72)'); shade.addColorStop(.3, 'rgba(1,3,12,0)');
  shade.addColorStop(.68, 'rgba(1,3,12,0)'); shade.addColorStop(.86, 'rgba(1,3,12,.62)'); shade.addColorStop(1, 'rgba(1,3,12,.85)');
  g.fillStyle = shade; g.fillRect(0, 0, W, H);
  if (shot === 'hook') {
    title('¿SE TE DURMIÓ?', 'TU CUERPO, POR DENTRO', t, -1, WHT, 160);
    callout('foot', 'SIN SENSIBILIDAD', 300, 1180, t, at('hook', 'no'), '#c89bff');
  } else if (shot === 'myth') {
    const no = at('myth', 'es');
    title('¿CIRCULACIÓN?', 'EL MITO', t, L.myth.start, t > no + .5 ? '#8b93ad' : RED);
    const k = prog(t, no + .45, no + .75);
    if (k > 0) { g.save(); g.strokeStyle = RED; g.lineWidth = 22; g.lineCap = 'round'; g.shadowColor = RED; g.shadowBlur = 24;
      g.beginPath(); g.moveTo(130, 385); g.lineTo(130 + 820 * k, 385 - 75 * k); g.stroke(); g.restore(); }
  } else if (shot === 'nerve') {
    title('ES UN NERVIO', 'LA VERDAD', t, L.nerve.start, YEL);
    callout('nerve', 'NERVIO PERONEO', 760, 640, t, at('nerve', 'el'), YEL, 'rama del ciático');
  } else if (shot === 'knee') {
    title('CASI SIN DEFENSA', 'EL PUNTO DÉBIL', t, L.knee.start, WHT);
    callout('fib', 'CABEZA DEL PERONÉ', 700, 1230, t, L.knee.start + 1.0, YEL, 'solo piel entre el hueso y la presión');
  } else if (shot === 'crush') {
    title('APLASTADO', 'EN EL PUNTO DE APOYO', t, at('crush', 'aplast'), RED);
    const hit = at('crush', 'aplast');
    callout('other', 'LA OTRA RODILLA', 300, 570, t, L.crush.start + .25, CYAN);
    callout('vessel', 'VASITOS DEL NERVIO', 290, 1085, t, at('crush', 'vasitos') - .2, RED);
    callout('nerve2', 'NERVIO', 850, 1085, t, hit + .2, YEL);
    meter('OXÍGENO EN EL NERVIO', mix(100, 11, prog(t, hit + .4, L.crush.end - .1)), CYAN, t, at('crush', 'vasitos'));
  } else if (shot === 'block') {
    title('SIN ENERGÍA', 'LAS FIBRAS', t, L.block.start, WHT);
    callout('gap', 'ZONA APRETADA', 540, 700, t, at('block', 'sus'), '#c89bff');
    meter('SEÑAL QUE PASA', mix(100, 0, prog(t, at('block', 'sus') - .1, at('block', 'transmitir') + .2)), YEL, t, L.block.start + .2);
  } else if (shot === 'brain') {
    title('SIN SEÑAL', 'TU CEREBRO', t, at('block', 'tu'), '#ff7ab8');
    callout('brain', '¿Y EL PIE?', 800, 640, t, at('block', 'se'), '#ff7ab8');
  } else if (shot === 'uncross') {
    title('SOLTÁS', 'PASO SIGUIENTE', t, L.free.start, WHT, 170);
  } else if (shot === 'flow') {
    title('VUELVE LA SANGRE', 'AL SOLTAR', t, at('free', 'vuelve'), RED);
    meter('OXÍGENO EN EL NERVIO', mix(11, 100, prog(t, at('free', 'vuelve') + .1, at('free', 'vuelve') + 1)), CYAN, t, at('free', 'vuelve'));
  } else if (shot === 'chaos') {
    title('DISPARAN SOLAS', 'LAS FIBRAS', t, at('free', 'y'), YEL);
  } else if (shot === 'storm') {
    const j = (rnd(Math.floor(t * 24)) - .5) * 14 * (1 - prog(t, L.storm.start, L.storm.end));
    g.save(); g.translate(j, -j * .6); title('HORMIGUEO', 'CAOS ELÉCTRICO', t, at('storm', 'horm') - .25, YEL, 200); g.restore();
  } else {
    title('1 A 2 MINUTOS', 'NORMALMENTE DURA', t, L.end.start, WHT);
    const c = at('end', 'si');
    if (t > c) { const k = pop((t - c) / .3);
      g.save(); g.translate(540, 1240); g.scale(k, k); g.fillStyle = 'rgba(255,59,92,.94)'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40;
      g.beginPath(); g.roundRect(-440, -88, 880, 176, 30); g.fill(); g.restore();
      txt('¿NO SE VA O PASA SIN MOTIVO?', 540, 1214, '900 44px Mont', WHT, { shadow: 0, scale: k });
      txt('Consultá a un médico', 540, 1274, '700 40px Mont', WHT, { shadow: 0, scale: k }); }
  }
  captions(t);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, W, 9);
  g.fillStyle = YEL; g.fillRect(0, 0, W * t / TL.total, 9);
}

/** cuadro n con desenfoque de movimiento: promedia `sub` instantes dentro del obturador */
window.renderFrame = (n, sub = 3) => {
  const t = n / TL.fps;
  for (let i = 0; i < sub; i++) {
    const ts = t + (sub > 1 ? (i / sub) * (.55 / TL.fps) : 0);
    draw(ts);
    g.globalAlpha = 1 / (i + 1); g.drawImage(renderer.domElement, 0, 0); g.globalAlpha = 1;
  }
  overlay(t);
  return out.toDataURL('image/jpeg', .95).slice(23);
};
window.TOTAL = TL.total; window.ready = true;
