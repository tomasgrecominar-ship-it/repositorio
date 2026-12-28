import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadPlayers, makeAthlete, DATA, MYST, RIM } from './players.js';

const W = 1080, H = 1920, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TL = await (await fetch('/work/timeline.json')).json();
const { T, V: VO } = TL;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const prog = (t, a, b) => ease((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** interpola una lista [[t, v...], ...] con curva suave (Catmull-Rom) */
function track(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (t > keys[i + 1][0]) i++;
  const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(n - 1, i + 2)];
  const u = (t - b[0]) / (c[0] - b[0]), dt = c[0] - b[0];
  return b.slice(1).map((_, j) => {
    const m1 = (c[j + 1] - a[j + 1]) / Math.max(1e-3, c[0] - a[0]) * dt, m2 = (d[j + 1] - b[j + 1]) / Math.max(1e-3, d[0] - b[0]) * dt;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b[j + 1] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c[j + 1] + (u3 - u2) * m2;
  });
}
const linear = (keys, t) => { if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
  return keys[keys.length - 1][1]; };

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const camera = new THREE.PerspectiveCamera(40, W / H, .1, 600);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060a1c);
scene.fog = new THREE.Fog(0x0b1030, 60, 210);

/* ---------- luces ---------- */
const hemi = new THREE.HemisphereLight(0xb8d0ff, 0x24402a, 1.5); scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff2dc, 2.3); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.radius = 4;
Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 90 });
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x6aa8ff, .55); rim.position.set(30, 14, -30); scene.add(rim);

/* ---------- materiales estilo dibujo ---------- */
const grad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
const inkColor = { value: new THREE.Color(0x0a0814) };
const ink = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: inkColor, w: { value: .022 } },
  vertexShader: 'uniform float w; void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position + normalize(normal)*w, 1.); }',
  fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.); }' });
function part(geo, mat, parent, x = 0, y = 0, z = 0, outline = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m);
  if (outline) m.add(new THREE.Mesh(geo, ink));
  return m;
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
await Promise.all([new FontFace('Anton', 'url(/fonts/anton.woff2)'), new FontFace('Mont', 'url(/fonts/mont900.woff2)', { weight: '900' }),
  new FontFace('Mont', 'url(/fonts/mont700.woff2)', { weight: '700' })].map(async f => { await f.load(); document.fonts.add(f); }));

const dotTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const sprite = (color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color(color), transparent: true,
  opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); scene.add(s); return s; };
/* ======================= ESTADIO ======================= */
const pitch = new THREE.Mesh(new THREE.PlaneGeometry(76, 116), new THREE.MeshStandardMaterial({ roughness: .96, map: canvasTex(1520, 2320, (g, w, h) => {
  const S = 20; // pixeles por metro; x=-38..38, z=-8..108
  const X = x => (x + 38) * S, Z = z => (z + 8) * S;
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#2f7d32' : '#388f39'; g.fillRect(0, Z(-8 + i * 5), w, 5 * S); }
  for (let i = 0; i < 26000; i++) { g.fillStyle = rnd(i) > .5 ? 'rgba(10,40,10,.22)' : 'rgba(190,230,120,.13)'; g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2, 5); }
  g.strokeStyle = 'rgba(245,250,240,.9)'; g.lineWidth = 3;
  const rect = (x0, z0, x1, z1) => g.strokeRect(X(x0), Z(z0), (x1 - x0) * S, (z1 - z0) * S);
  rect(-34, 0, 34, 105); rect(-20.16, 0, 20.16, 16.5); rect(-9.16, 0, 9.16, 5.5);
  g.beginPath(); g.moveTo(X(-34), Z(52.5)); g.lineTo(X(34), Z(52.5)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(52.5), 9.15 * S, 0, 7); g.stroke();
  g.beginPath(); g.arc(X(0), Z(11), 9.15 * S, .65, Math.PI - .65); g.stroke();
  g.fillStyle = '#eee'; g.beginPath(); g.arc(X(0), Z(11), 5, 0, 7); g.fill();
  // barro donde mas se juega
  for (const [x, z, r] of [[0, 3, 6], [-4, 10, 4], [0, 52, 7], [5, 18, 3]]) { const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * S);
    gr.addColorStop(0, 'rgba(105,80,40,.55)'); gr.addColorStop(1, 'rgba(105,80,40,0)'); g.fillStyle = gr; g.fillRect(X(x - r), Z(z - r), 2 * r * S, 2 * r * S); }
}) }));
pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0, 50); pitch.receiveShadow = true; scene.add(pitch);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x080d18 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -.05; scene.add(ground);
// papelitos en el pasto y en el aire
const paperGeo = new THREE.PlaneGeometry(.05, .18), paperM = new THREE.MeshBasicMaterial({ color: 0xaab2c8, side: THREE.DoubleSide });
const dummy = new THREE.Object3D();
const litter = new THREE.InstancedMesh(paperGeo, paperM, 1400); scene.add(litter);
for (let i = 0; i < 1400; i++) { const nearGoal = i < 700;
  dummy.position.set((rnd(i) - .5) * (nearGoal ? 26 : 66), .02 + rnd(i + 1) * .02, nearGoal ? -3 + rnd(i + 2) * 7 * rnd(i + 3) * 2 : rnd(i + 2) * 70 - 3);
  dummy.rotation.set(-Math.PI / 2, 0, rnd(i + 4) * 7); dummy.scale.set(1, .5 + rnd(i + 5) * 1.6, 1); dummy.updateMatrix(); litter.setMatrixAt(i, dummy.matrix); }
const COLORS = [0xffcb05, 0x1b47b8, 0xffffff, 0xffcb05, 0x0d2a72];
const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(.11, .2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 900);
confetti.frustumCulled = false; scene.add(confetti);
for (let i = 0; i < 900; i++) confetti.setColorAt(i, new THREE.Color(COLORS[i % COLORS.length]));
// lluvia
const rain = new THREE.InstancedMesh(new THREE.PlaneGeometry(.012, .55), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false }), 2200);
rain.frustumCulled = false; scene.add(rain);
// carteles
const ad = (text, bg, fg) => canvasTex(1024, 96, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = '64px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3); });
const ADS = [ad('LA BOMBONERA · 1981', '#ffcb05', '#0d2a72'), ad('METROPOLITANO', '#0d2a72', '#fff'), ad('SUPERCLÁSICO', '#c8102e', '#fff')];
function board(x, z, ry, i) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.15), new THREE.MeshBasicMaterial({ map: ADS[i % 3], color: 0xbbbbbb, side: THREE.DoubleSide }));
  m.position.set(x, .6, z); m.rotation.y = ry; scene.add(m); }
for (let i = -3; i <= 3; i++) board(i * 12.1, -6.2, 0, i + 3);
for (let i = 0; i < 9; i++) { board(-37, i * 12.1 - 1, Math.PI / 2, i); board(37, i * 12.1 - 1, -Math.PI / 2, i + 1); }
/* ======================= HINCHADA, BANDERAS Y BENGALAS ======================= */
const SHIRTS = ['#ffc400', '#1747b5', '#0e2a6b', '#ffc400', '#e9ecf5', '#1747b5'];
const SKINS = ['#c98d63', '#e0ac82', '#9c6a48', '#d9a077'];
function fanTex(shirtC, skin, hair, up, scarf) {
  return canvasTex(128, 192, g => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const arm = (sx, ex, ey, hx, hy) => { g.strokeStyle = shirtC; g.lineWidth = 17; g.beginPath(); g.moveTo(sx, 104); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = skin; g.lineWidth = 12; g.beginPath(); g.moveTo(ex, ey); g.lineTo(hx, hy); g.stroke(); };
    if (up) { arm(40, 18, 66, 26, 24); arm(88, 110, 66, 102, 24); } else { arm(40, 26, 142, 46, 160); arm(88, 102, 142, 82, 160); }
    g.fillStyle = shirtC; g.beginPath(); g.roundRect(34, 88, 60, 104, [26, 26, 6, 6]); g.fill();
    g.fillStyle = shirtC === '#ffc400' ? '#0e2a6b' : '#ffc400'; g.fillRect(34, 122, 60, 15);
    g.fillStyle = skin; g.beginPath(); g.arc(64, 62, 25, 0, 7); g.fill();
    g.fillStyle = hair; g.beginPath(); g.arc(64, 55, 27, Math.PI * .95, Math.PI * 2.05); g.fill();
    g.fillStyle = '#2a1208'; g.beginPath(); g.ellipse(64, 74, 8, up ? 9 : 3, 0, 0, 7); g.fill();
    g.fillRect(52, 58, 6, 6); g.fillRect(70, 58, 6, 6);
    if (scarf && up) { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#ffc400' : '#0e2a6b'; g.fillRect(14 + i * 17, 12, 17, 18); } }
    const s = g.createLinearGradient(0, 0, 0, 192); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.45)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = s; g.fillRect(0, 0, 128, 192);
  });
}
const concrete = new THREE.MeshLambertMaterial({ color: 0x1b2340 });
const seats = [];
function stand(origin, along, back, len, rows) {
  const ry = Math.atan2(-along.z, along.x), face = Math.atan2(-back.x, -back.z);
  for (let r = 0; r < rows; r++) {
    const upper = r >= 12 ? 2.6 : 0;
    const c = origin.clone().addScaledVector(back, r * .9);
    const y = .9 + r * .74 + upper;
    const step = new THREE.Mesh(new THREE.BoxGeometry(len, .74, .9), concrete);
    step.position.copy(c).setY(y - .65); step.rotation.y = ry; scene.add(step);
    const n = Math.floor(len / .66);
    for (let i = 0; i < n; i++) seats.push({ p: c.clone().addScaledVector(along, (i / n - .5) * len + (rnd(r * 99 + i) - .5) * .25).setY(y + .25), face });
    if (r === 12) { const f = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.2), new THREE.MeshBasicMaterial({ color: 0xaaaaaa, side: THREE.DoubleSide, map: canvasTex(4096, 128, (g, w, h) => {
          g.fillStyle = '#0e2a6b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc400'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
          g.font = '82px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle';
          for (let i = 0; i < 5; i++) g.fillText(['LA 12', 'BOCA, MI BUEN AMIGO', 'DALE BOCA', 'LA BOMBONERA', 'AGUANTE XENEIZE'][i], (i + .5) * w / 5, h / 2 + 4); }) }));
      f.position.copy(c).addScaledVector(back, -.55).setY(y - 1.7); f.rotation.y = face; scene.add(f); }
  }
}
stand(V(0, 0, -8.5), V(1, 0, 0), V(0, 0, -1), 80, 24);
stand(V(-40, 0, 40), V(0, 0, 1), V(-1, 0, 0), 96, 20);
stand(V(40, 0, 40), V(0, 0, 1), V(1, 0, 0), 96, 20);
stand(V(-41, 0, -9), V(.7071, 0, -.7071), V(-.7071, 0, -.7071), 22, 24);
stand(V(41, 0, -9), V(.7071, 0, .7071), V(.7071, 0, -.7071), 22, 24);
const fanGeo = new THREE.PlaneGeometry(.74, 1.11);
const VARIANTS = 6, order = seats.map((_, i) => i).sort((a, b) => rnd(a) - rnd(b)).slice(0, 11000);
const fanMeshes = [];
for (let v = 0; v < VARIANTS; v++) {
  const n = Math.ceil(order.length / VARIANTS);
  fanMeshes.push([false, true].map(up => {
    const m = new THREE.InstancedMesh(fanGeo, new THREE.MeshBasicMaterial({ map: fanTex(SHIRTS[v], SKINS[v % 4], ['#160d08', '#3a2413', '#0d0a0a', '#5b3b1c'][(v + 1) % 4], up, v % 3 === 0), alphaTest: .5, side: THREE.DoubleSide, color: 0xb4b4c4 }), n);
    m.frustumCulled = false; scene.add(m); return m; }));
}
const dummy2 = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function crowd(t, excite) {
  for (let i = 0; i < order.length; i++) {
    const s = seats[order[i]], v = i % VARIANTS, k = Math.floor(i / VARIANTS);
    const speed = 7 + rnd(i) * 3, bounce = Math.abs(Math.sin(t * speed * .5 + (excite > .7 ? rnd(i) * 6 : s.p.x * .25)));
    const up = excite > .7 ? rnd(i + 4) < .85 : rnd(i + Math.floor(t * 2 + rnd(i) * 3)) < .15 + excite * .5;
    dummy2.position.set(s.p.x, s.p.y + bounce * (.08 + .34 * excite), s.p.z);
    dummy2.rotation.set(0, s.face, Math.sin(t * 5 + i) * .07 * excite);
    dummy2.scale.setScalar(.9 + rnd(i + 2) * .2); dummy2.updateMatrix();
    fanMeshes[v][0].setMatrixAt(k, up ? ZERO : dummy2.matrix); fanMeshes[v][1].setMatrixAt(k, up ? dummy2.matrix : ZERO);
  }
  for (const pair of fanMeshes) for (const m of pair) m.instanceMatrix.needsUpdate = true;
  waveFlags(t);
}
// banderas
const flags = [];
const flagTex = i => canvasTex(256, 160, g => { const st = [['#0e2a6b', '#ffc400', '#0e2a6b'], ['#ffc400', '#0e2a6b', '#ffc400'], ['#1747b5', '#ffc400', '#1747b5']][i % 3];
  st.forEach((c, j) => { g.fillStyle = c; g.fillRect(0, j * 54, 256, 54); });
  g.fillStyle = i % 3 === 1 ? '#ffc400' : '#fff'; g.font = '46px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['BOCA', 'LA 12', 'XENEIZE'][i % 3], 128, 82); });
const FTEX = [0, 1, 2].map(flagTex);
for (let i = 0; i < 30; i++) {
  const geo = new THREE.PlaneGeometry(3.4, 2.1, 16, 6); geo.translate(1.7, 0, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: FTEX[i % 3], side: THREE.DoubleSide, color: 0xc0c0c0 }));
  const row = 2 + Math.floor(rnd(i + 40) * 9);
  if (i < 16) { m.position.set((i - 7.5) * 4.4 + rnd(i) * 2, 2.6 + row * .74, -8.3 - row * .9); }
  else { const side = i % 2 ? 1 : -1; m.position.set(side * (39.8 + row * .9), 2.6 + row * .74, (i - 16) * 5.5 + 2); m.rotation.y = -side * Math.PI / 2; }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 3, 5), concrete); pole.position.y = -.5; m.add(pole);
  m.userData.base = geo.attributes.position.array.slice(); scene.add(m); flags.push(m);
}
function waveFlags(t) {
  flags.forEach((f, i) => { const p = f.geometry.attributes.position, b = f.userData.base;
    for (let j = 0; j < p.count; j++) { const x = b[j * 3]; p.setZ(j, Math.sin(x * 2.4 - t * 7 + i) * .14 * x); p.setY(j, b[j * 3 + 1] + Math.sin(x * 1.7 - t * 5 + i) * .05 * x); }
    p.needsUpdate = true; f.rotation.z = Math.sin(t * 2.2 + i * 1.7) * .28; });
}
// bengalas con humo
const smokeTex = canvasTex(128, 128, g => { for (let i = 0; i < 40; i++) { const x = 64 + (rnd(i) - .5) * 60, y = 64 + (rnd(i + 1) - .5) * 60, r = 14 + rnd(i + 2) * 22;
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
const flares = [[-27, 7, -15, 0xffb020], [-9, 9.5, -17, 0xff3c28], [11, 6, -14, 0xffc400], [29, 9, -16, 0x3a6bff], [-46, 8, 14, 0xff3c28], [46, 8, 24, 0xffb020], [-45, 9, 52, 0x3a6bff], [45, 7, 62, 0xffc400]].map(([x, y, z, c], i) => {
  const core = sprite(0xffffff, .9, 1), halo = sprite(c, 6.5, .75);
  core.position.set(x, y, z); halo.position.set(x, y, z);
  const puffs = Array.from({ length: 12 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: c, transparent: true, depthWrite: false })); scene.add(s); return s; });
  return { x, y, z, halo, core, puffs };
});
function flaresAt(t) {
  flares.forEach((f, i) => { const fl = .75 + .25 * rnd(Math.floor(t * 18) + i * 31); f.halo.scale.setScalar(6.5 * fl); f.core.scale.setScalar(1.1 * fl);
    f.puffs.forEach((s, j) => { const a = (t * .22 + j / 12 + i * .13) % 1; s.position.set(f.x + a * 3.5 + Math.sin(a * 7 + j) * .6, f.y + a * 7, f.z + .6); s.scale.setScalar(1.6 + a * 7); s.material.opacity = .55 * (1 - a) * Math.min(1, a * 6); s.material.rotation = j + t * .3; }); });
}
// torres de luz con haces
for (const [x, z] of [[-42, -26], [42, -26], [-52, 75], [52, 75]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 36, 8), concrete); pole.position.set(x, 18, z); scene.add(pole);
  for (let i = 0; i < 15; i++) sprite(0xe4eeff, 2.4, .95).position.set(x + (i % 5 - 2) * 1.2, 36 + Math.floor(i / 5) * 1.2, z);
  sprite(0x6f8cff, 26, .3).position.set(x, 37, z);
  const h = 46, cone = new THREE.Mesh(new THREE.ConeGeometry(11, h, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; void main(){ gl_FragColor=vec4(vec3(.45,.6,1.)*pow(v.y,2.)*.07,1.); }' }));
  cone.geometry.translate(0, -h / 2, 0); cone.position.set(x, 37, z); cone.quaternion.setFromUnitVectors(V(0, -1, 0), V(-x, -37, 30 - z).normalize()); scene.add(cone);
}
// arco y red
const white = toon(0xf5f7ff);
const rod = (a, b, r = .075) => { const d = b.clone().sub(a); const m = part(new THREE.CylinderGeometry(r, r, d.length(), 10), white, scene);
  m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
rod(V(-3.66, 0, 0), V(-3.66, 2.44, 0)); rod(V(3.66, 0, 0), V(3.66, 2.44, 0)); rod(V(-3.7, 2.44, 0), V(3.7, 2.44, 0));
for (const x of [-3.66, 3.66]) { rod(V(x, 2.44, 0), V(x, 1.9, -1.8), .035); rod(V(x, 1.9, -1.8), V(x, 0, -2), .035); }
const netGeo = new THREE.BufferGeometry(), netBase = [];
{ const seg = (a, b) => { for (let i = 0; i < 12; i++) { netBase.push(a.clone().lerp(b, i / 12), a.clone().lerp(b, (i + 1) / 12)); } };
  for (let x = -3.66; x <= 3.67; x += .305) { seg(V(x, 0, -2), V(x, 1.9, -1.8)); seg(V(x, 1.9, -1.8), V(x, 2.44, 0)); }
  for (let j = 0; j <= 7; j++) seg(V(-3.66, j * .271, -2 + j * .028), V(3.66, j * .271, -2 + j * .028));
  for (let j = 1; j <= 5; j++) seg(V(-3.66, mix(1.9, 2.44, j / 6), mix(-1.8, 0, j / 6)), V(3.66, mix(1.9, 2.44, j / 6), mix(-1.8, 0, j / 6)));
  for (const x of [-3.66, 3.66]) for (let j = 1; j < 8; j++) seg(V(x, j * .27, 0), V(x, j * .25, -2 + j * .025)); }
netGeo.setFromPoints(netBase);
scene.add(new THREE.LineSegments(netGeo, new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: .55 })));
function bulge(P) {
  const k = P < 6.8 ? 0 : Math.exp(-(P - 6.8) * 2.2) * Math.sin(Math.min(1.57, (P - 6.8) * 16)) * (1 + .25 * Math.sin((P - 6.8) * 22));
  const a = netGeo.attributes.position;
  netBase.forEach((v, i) => { const w = Math.exp(-((v.x + 3.05) ** 2 + (v.y - .5) ** 2) / 1.1) * (v.z < -.4 ? 1 : 0); a.setXYZ(i, v.x, v.y, v.z - w * k * 1.15); });
  a.needsUpdate = true;
}

/* ======================= LA JUGADA (tiempo de juego P, en segundos) ======================= */
// El arco esta en z=0; se ataca hacia -z. Derecha del atacante = +x.
await loadPlayers();
const mk = o => { const a = makeAthlete(scene, o); a.kind = o.kit; return a; };
const maradona = mk({ kit: 'boca', num: '10', style: 'curls', height: .875, bulk: 1.03, skin: 0xc4855c });
const cordoba = mk({ kit: 'boca', num: '4', style: 'long', height: .93, skin: 0xbd7f58 });
const fillol = mk({ kit: 'fillol', num: '1', style: 'long', height: .96, hair: 0x2a1a10 });
const taranta = mk({ kit: 'river', num: '3', style: 'long', height: .95, hair: 0x35200f });
const riverA = mk({ kit: 'river', num: '2', height: .94 });
const riverB = mk({ kit: 'river', num: '6', height: .93, hair: 0x46301c });
const riverC = mk({ kit: 'river', num: '5', style: 'long', height: .92, skin: 0xa86d48 });
const riverD = mk({ kit: 'river', num: '8', height: .93 });
const bocaB = mk({ kit: 'boca', num: '7', height: .92, hair: 0x2e1d12 });
const bocaC = mk({ kit: 'boca', num: '9', style: 'long', height: .94 });
const ref = mk({ kit: 'ref', height: .92, hair: 0x555055 });
const players = [maradona, cordoba, fillol, taranta, riverA, riverB, riverC, riverD, bocaB, bocaC, ref];
const PATHS = new Map([
  [cordoba, [[0, -17, 34], [1, -7, 26], [2, 4, 19], [2.7, 12.3, 14.6], [3.15, 14.2, 13], [3.7, 14.9, 11.9], [5, 14, 11], [7, 12, 10], [9, 6, 10]]],
  [maradona, [[0, -10, 22], [1.5, -8, 17], [3, -5.4, 11.8], [4, -4.3, 9.4], [4.45, -4.1, 8.8], [4.9, -4.6, 7.9], [5.35, -6.0, 7.1], [5.9, -6.3, 6.2], [6.35, -6.0, 5.6], [6.9, -6.3, 5.0], [7.5, -8.8, 6], [9, -15, 8.5], [11, -23, 9]]],
  [fillol, [[0, 1.2, .9], [2, 3.0, 1.3], [3.15, 3.4, 1.5], [4.45, -1.2, 4.4], [5.0, -3.4, 6.2], [5.5, -4.1, 6.6], [11, -4.1, 6.6]]],
  [taranta, [[0, 2, 17], [2, 2.5, 11], [3.5, 1, 6], [5, -1.0, 3.2], [5.8, -2.2, 2.3], [6.4, -2.8, 2.0], [7, -3.4, 1.6], [11, -3.4, 1.6]]],
  [riverA, [[0, -13, 31], [1, -5, 24.5], [2, 4.5, 18.5], [2.7, 10, 15.4], [3.15, 12.2, 14.2], [4, 12.8, 13], [7, 11, 12], [11, 8, 12]]],
  [riverB, [[0, -1, 24], [3, 0, 14], [4.45, -.6, 11], [6, -1.4, 9], [8, -1.6, 8.6], [11, -2, 9]]],
  [riverC, [[0, 7, 20], [3, 4.5, 11], [4.5, 1.4, 8.6], [7, -.4, 7], [11, -.6, 6.6]]],
  [riverD, [[0, -14, 20], [3, -11.5, 13], [5, -10, 10], [7, -9.4, 8.4], [11, -11, 9]]],
  [bocaB, [[0, 0, 26], [3, 2, 13], [4.5, 2.5, 8], [6.9, 1.5, 5], [11, -12, 9]]],
  [bocaC, [[0, -20, 24], [3, -13, 17], [6, -10.6, 12], [7, -10.4, 10], [11, -20, 10]]],
  [ref, [[0, -9, 37], [3, -10, 22], [6, -13, 16], [11, -15, 14]]],
]);
const posAt = (p, P) => { const [x, z] = track(PATHS.get(p), P); return V(x, 0, z); };
const velAt = (p, P) => posAt(p, P + .12).sub(posAt(p, P - .12)).divideScalar(.24);
const distCache = new Map();
function distAt(p, P) {
  if (!distCache.has(p)) { const a = [0]; let prev = posAt(p, 0); for (let i = 1; i <= 240; i++) { const c = posAt(p, i * .05); a.push(a[i - 1] + c.distanceTo(prev)); prev = c; } distCache.set(p, a); }
  const a = distCache.get(p), i = clamp(P / .05, 0, 239.999), j = Math.floor(i); return mix(a[j], a[j + 1], i - j);
}
const phaseAt = (p, P) => distAt(p, P) / (DATA.run.stride * p.height) + players.indexOf(p) * .37;
const RELEASE = new Map([[cordoba, 3.15], [maradona, 6.35]]);
const frac = x => x - Math.floor(x);
const lerpAng = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const bump = (t, a, b, c, d) => t <= a || t >= d ? 0 : t < b ? ease((t - a) / (b - a)) : t > c ? 1 - ease((t - c) / (d - c)) : 1;
let DIVE_LOW = 0; { let best = 9; DATA.dive.s.forEach((s, i) => { if (i > 20 && i < 120 && s.pl.y < best) { best = s.pl.y; DIVE_LOW = i / 60; } }); }

/** coloca y anima a un jugador en el instante P; clock = reloj real (para respirar y festejar) */
function act(p, P, clock, joy = 0, override = null) {
  const pos = override?.pos ?? posAt(p, P), v = override?.vel ?? velAt(p, P), speed = v.length(), idx = players.indexOf(p);
  const b = ballAt(P);
  let yaw = Math.atan2(b.x - pos.x, b.z - pos.z);
  if (speed > .25) yaw = lerpAng(yaw, Math.atan2(v.x, v.z), ease((speed - .25) / 1.4));
  const wRun = ease((speed - 1.5) / 1.6), wMove = ease((speed - .15) / .9);
  const ph = override ? clock * speed / (DATA.run.stride * p.height) + idx * .37 : phaseAt(p, P);
  const loopT = (k, ph) => DATA[k].loop[0] + frac(ph) * (DATA[k].loop[1] - DATA[k].loop[0]);
  const layers = [
    { clip: 'idle', time: (clock * .8 + idx * .41) % 1.6, w: 1 - wMove },
    { clip: 'walk', time: loopT('walk', ph * DATA.run.stride / DATA.walk.stride), w: wMove * (1 - wRun) },
    { clip: 'run', time: loopT('run', ph), w: wMove * wRun },
  ];
  // remate con captura real de una patada de futbol, sincronizado con la salida de la pelota
  const rel = RELEASE.get(p); let kw = 0;
  if (rel && !override) {
    kw = bump(P, rel - .5, rel - .28, rel + .22, rel + .55);
    if (kw > 0) {
      for (const l of layers) l.w *= 1 - kw;
      layers.push({ clip: 'kick', time: DATA.kick.hit + (P - rel) * 1.15, w: kw });
      const aim = p === cordoba ? Math.atan2(-4.1 - pos.x, 8.7 - pos.z) : Math.atan2(-2.9 - pos.x, -.9 - pos.z);
      yaw = lerpAng(yaw, aim - DATA.kick.heading, kw);
    }
  }
  let dive = 0;
  if (p === taranta && !override) {
    dive = prog(P, 6.2, 6.45);
    if (dive > 0) { for (const l of layers) l.w *= 1 - dive;
      layers.push({ clip: 'dive', time: clamp(DIVE_LOW + (P - 6.85) * .9, .2, DIVE_LOW), w: dive });
      yaw = lerpAng(yaw, Math.atan2(-6.2 - pos.x, 4.6 - pos.z) + Math.PI, dive); }
  }
  if (p === fillol && P > 4.2) { const m = posAt(maradona, Math.min(P, 6.4)); yaw = Math.atan2(m.x - pos.x, m.z - pos.z); }
  p.holder.position.set(pos.x, 0, pos.z); p.holder.rotation.set(0, yaw, 0);
  p.pose(layers);
  // inclinacion del cuerpo al correr
  p.holder.rotation.order = 'YXZ'; p.holder.rotation.x = .07 * wRun * (1 - kw);
  const arms = (f, w) => { for (const [s, x] of [['l', 1], ['r', -1]]) { const d = f(x); p.aim('upperarm_' + s, 'lowerarm_' + s, d[0], w); p.aim('lowerarm_' + s, 'hand_' + s, d[1], w); } };
  if (p === fillol && !override) {
    const ready = 1 - prog(P, 4.7, 5.1), kneel = prog(P, 4.9, 5.4);
    if (ready > 0) arms(x => [[x * .8, -.55, .3], [x * .35, -.2, 1]], ready * .85);
    if (kneel > 0) { for (const [s, x] of [['l', 1], ['r', -1]]) { p.aim('thigh_' + s, 'calf_' + s, [x * .28, -1, .3], kneel); p.aim('calf_' + s, 'foot_' + s, [x * .12, -.1, -1], kneel); }
      p.aim('spine_01', 'spine_02', [0, 1, .12], kneel); arms(x => [[x, -.25, .25], [x * .9, .1, .5]], kneel); p.drop(-.45 * p.height * kneel); }
  }
  if (p === maradona && !override) {
    const c = bump(P, 4.05, 4.4, 4.55, 4.95);      // la baja en el aire
    if (c > 0) { p.aim('thigh_l', 'calf_l', [.15, -.35, 1], c); p.aim('calf_l', 'foot_l', [0, -1, -.1], c); arms(x => [[x, -.1, -.15], [x, .15, .1]], c * .9); p.aim('spine_02', 'spine_03', [0, 1, -.25], c); }
  }
  if (joy > 0) { const sw = Math.sin(clock * 9 + idx);
    arms(x => [[x * (.6 + .1 * sw), .85, .1], [x * .25, 1, .15 + .2 * sw]], joy); p.aim('neck_01', 'Head', [0, 1, -.15], joy); }
}

/* ---------- la pelota ---------- */
function ballAt(P) {
  const dribble = (p, t, near = .5, amp = .6) => { const a = posAt(p, t), v = velAt(p, t); if (v.lengthSq() < .01) v.set(0, 0, -1); v.normalize();
    return a.addScaledVector(v, near + amp * Math.abs(Math.sin(phaseAt(p, t) * Math.PI))).setY(.13); };
  if (P < 2.9) return dribble(cordoba, P);
  const kickPoint = posAt(cordoba, 3.15).add(V(-4.1 - 14.2, 0, 8.7 - 13).normalize().multiplyScalar(.6)).setY(.13);
  if (P < 3.15) return dribble(cordoba, P).lerp(kickPoint, ease((P - 2.9) / .25));
  const chest = V(-4.15, 1.0, 8.55);
  if (P < 4.45) { const k = (P - 3.15) / 1.3; const v = kickPoint.clone().lerp(chest, k); v.y += Math.sin(Math.PI * k) * 4.4; return v; }
  if (P < 4.9) { const k = (P - 4.45) / .45; return chest.clone().lerp(dribble(maradona, 4.9, .45, .1), k).setY(mix(1.0, .13, k * k)); }
  const shoot = dribble(maradona, 6.0, .4, 0).lerp(posAt(maradona, 6.35).add(V(3.1, 0, -6.5).normalize().multiplyScalar(.55)).setY(.13), 1);
  if (P < 6.0) return dribble(maradona, P, .42, .28);
  if (P < 6.35) return dribble(maradona, P, .42, .28).lerp(shoot, ease((P - 6.0) / .35));
  const net = V(-3.0, .55, -1.05);
  if (P < 6.85) { const k = (P - 6.35) / .5; const v = shoot.clone().lerp(net, k); v.y += Math.sin(Math.PI * k) * .4; return v; }
  const k = clamp((P - 6.85) / .55); return net.clone().lerp(V(-2.85, .13, -.8), ease(k));
}
const ballTex = canvasTex(512, 256, g => { g.fillStyle = '#f7f7f2'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#15151b';
  for (let i = 0; i < 22; i++) { const x = (i % 6) * 86 + (Math.floor(i / 6) % 2) * 43 + 20, y = 28 + Math.floor(i / 6) * 66; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 24, y + Math.sin(a) * 24); } g.fill(); } });
const ball = new THREE.Mesh(new THREE.SphereGeometry(.125, 32, 22), new THREE.MeshStandardMaterial({ map: ballTex, roughness: .35, emissive: 0x222222 }));
ball.castShadow = true; scene.add(ball);
const halo = sprite(0xfff2b0, .5, .28);
const trail = Array.from({ length: 34 }, (_, i) => sprite(0xffd640, .34 - i * .008, .85 - i * .024));

/* ======================= postproceso ======================= */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 2 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .5, .5, .9);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uZoom: { value: 0 }, uFlash: { value: 0 }, uMystery: { value: 0 }, uDof: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT,uZoom,uFlash,uMystery,uDof; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec2 d = v-.5; vec3 c = vec3(0.); float n = uZoom>.002 ? 10. : 1.;
      for(float i=0.;i<n;i++){ vec2 p = .5 + d*(1.-uZoom*(i+h(v+i))/n);
        c += vec3(texture2D(tDiffuse,p+d*.0025).r, texture2D(tDiffuse,p).g, texture2D(tDiffuse,p-d*.0025).b); }
      c /= n;
      float tilt = smoothstep(.28,.5,abs(d.y))*uDof;
      if(tilt>0.){ vec3 b = vec3(0.); for(float i=0.;i<12.;i++){ float a=i*2.399, r=sqrt((i+.5)/12.)*tilt*.008;
          b += texture2D(tDiffuse, v+vec2(cos(a)*1.78, sin(a))*r).rgb; } c = mix(c,b/12.,tilt); }
      float l = dot(c, vec3(.3,.59,.11));
      c = mix(c, mix(vec3(l), c, 1.22), 1.-uMystery);
      c = mix(c, c*c*(3.-2.*c), .35);
      c = mix(c, vec3(l)*vec3(.5,.72,1.3)*.85, uMystery*.8);
      c *= 1. - .55*pow(length(d*vec2(1.15,.9)),2.2);
      c += (h(v*vec2(1080.,1920.)+fract(uT*7.))-.5)*.022;
      gl_FragColor = vec4(mix(c, vec3(1.), uFlash),1.); }` });
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(grade);

/* ======================= camara y direccion ======================= */
const look = V();
function shot(pos, target, fov, t, shake = 0) {
  camera.position.copy(pos); look.copy(target);
  camera.position.x += Math.sin(t * 57) * shake * .5 + (rnd(Math.floor(t * 30)) - .5) * shake; camera.position.y += (rnd(Math.floor(t * 30) + 7) - .5) * shake;
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
}
const smoothBall = P => { const v = V(); for (let i = -6; i <= 6; i++) v.add(ballAt(clamp(P + i * .07, 0, 6.7))); return v.multiplyScalar(1 / 13); };
const orbit = (c, a, d, h) => V(c.x + Math.sin(a) * d, h, c.z + Math.cos(a) * d);
const CUTS = [T.q1, T.rev1, T.replay, T.cross, T.control - .25, T.q2, T.rev2, T.goalseg, T.shot - .1, T.goal + .28, T.rep, T.celebrate, T.end];

function draw(t) {
  let P = linear(TL.play, t);
  grade.uniforms.uT.value = t; grade.uniforms.uZoom.value = 0; grade.uniforms.uFlash.value = 0; grade.uniforms.uDof.value = 1;
  for (const c of CUTS) { const d = Math.abs(t - c); if (d < .17) { grade.uniforms.uZoom.value = .16 * (1 - d / .17); grade.uniforms.uFlash.value = .3 * Math.max(0, 1 - d / .07); } }
  const myst = t >= T.q1 && t < T.rev1;
  MYST.value = myst ? 1 : 0; grade.uniforms.uMystery.value = myst ? 1 : 0;

  for (const p of players) {
    let joy = 0;
    if (p === maradona || p === bocaB || p === bocaC) joy = prog(P, p === maradona ? 7.0 : 7.2, p === maradona ? 7.35 : 7.7);
    act(p, P, t, joy);
  }
  let run = null;
  if (t >= T.celebrate && t < T.end) {            // festejo: Diego corre hacia la tribuna
    const k = t - T.celebrate, pos = V(-9 - k * 4.2, 0, 6 + k * .7), vel = V(-4.2, 0, .7);
    run = pos;
    act(maradona, 8, t, 1, { pos, vel });
    [cordoba, bocaB, bocaC].forEach((p, i) => act(p, 8, t + i * .3, i === 1 ? 1 : .7, { pos: pos.clone().add(V(2.3 + i * 1.5, 0, (i - 1) * 2.2)), vel }));
  }
  const endPos = V(-14, 0, 10);
  if (t >= T.end) {
    act(maradona, 8, t, 1, { pos: endPos, vel: V() }); maradona.holder.rotation.y = .4;
    act(cordoba, 8, t, .8, { pos: V(-17, 0, 7.6), vel: V() }); act(bocaB, 8, t, .8, { pos: V(-10.8, 0, 7), vel: V() }); act(bocaC, 8, t, .8, { pos: V(-18.6, 0, 11), vel: V() });
    for (const p of [cordoba, bocaB, bocaC]) p.holder.rotation.y = .4;
  }

  const b = ballAt(P); ball.position.copy(b); ball.rotation.set(P * 11, P * 3, 0); halo.position.copy(b);
  const flying = (P > 3.18 && P < 4.45) || (P > 6.36 && P < 6.9);
  trail.forEach((s, i) => { const q = P - (i + 1) * (flying ? .016 : .03); s.visible = (flying || myst) && q > (flying ? (P > 5 ? 6.35 : 3.15) : 0); if (s.visible) s.position.copy(ballAt(q)); });
  halo.visible = flying || myst; ball.visible = t < T.end;
  bulge(t >= T.end ? 0 : P);

  const m = posAt(maradona, P), f = posAt(fillol, P), sb = smoothBall(P);
  let excite = .12;
  if (t < T.q1) {                                 // gancho: la pelota entrando, en camara lenta
    const k = prog(t, 0, T.q1);
    shot(V(mix(2.2, -1.2, k), mix(.9, 1.5, k), mix(-5.6, -4.2, k)), V(mix(-4.2, -3.6, k), 1.0, mix(4, 2.4, k)), 56, t);
    excite = .9; grade.uniforms.uDof.value = .5;
  } else if (t < T.count1) {
    shot(V(sb.x * .7 - 1.2, mix(8, 6.2, prog(t, T.q1, T.count1)), sb.z + mix(13, 10, prog(t, T.q1, T.count1))), V(sb.x * .93 - .2, .75, sb.z - .8), 38, t);
  } else if (t < T.rev1) {                        // "tiempo bala" alrededor del remate
    const k = prog(t, T.count1, T.rev1);
    shot(orbit(m, mix(-.2, 1.5, k), mix(9.5, 7.4, k), mix(5, 3, k)), V(m.x + .2, .9, m.z - .5), 40, t);
  } else if (t < T.replay) {
    const k = prog(t, T.rev1, T.replay), a = maradona.holder.rotation.y + mix(.75, -.25, k);
    shot(orbit(m, a, mix(5.2, 4.3, k), mix(.8, 1.5, k)), V(m.x, 1.05, m.z), 40, t, .06 * (1 - prog(t, T.rev1, T.rev1 + .5)));
    excite = .9;
  } else if (t < T.cross) {
    const c = posAt(cordoba, P), k = prog(t, T.replay, T.cross);
    shot(V(c.x - mix(7.5, 4.2, k), mix(2.6, 1.5, k), c.z + mix(5.5, 3.6, k)), V(c.x + .8, .95, c.z - 1.3), 46, t, .02);
    excite = .25;
  } else if (t < T.control - .25) {
    const k = prog(t, T.cross, T.control - .25);
    shot(V(mix(6, -8, k), mix(4.6, 2.2, k), mix(23, 16, k)), b.clone().lerp(V(-4.1, 1.2, 8.7), prog(k, .75, 1) * .5), 44, t);
    ball.scale.setScalar(mix(1.9, 1.2, k)); excite = .4;
  } else if (t < T.q2) {
    const k = prog(t, T.control - .25, T.q2);
    shot(V(mix(-9.6, -10.4, k), mix(1.9, 2.3, k), mix(12.6, 11.2, k)), V(mix(-4.2, -4.8, k), .85, mix(7.9, 6.9, k)), 40, t);
    excite = .4;
  } else if (t < T.rev2) {                        // congelado: orbita mientras corre la cuenta
    const k = clamp((t - T.q2) / (T.rev2 - T.q2)), c = m.clone().lerp(f, .5);
    shot(orbit(c, mix(-1.35, .25, k), mix(8.2, 6.6, ease(k)), mix(3.0, 1.9, k)), V(c.x, .25, c.z), 42, t);
    excite = .15;
  } else if (t < T.goalseg) {
    const k = prog(t, T.rev2, T.goalseg);
    shot(V(f.x - mix(2.6, 2.1, k), mix(1.1, 1.3, k), f.z - mix(3.4, 2.8, k)), V(f.x, .9, f.z), 42, t, .03 * (1 - k));
    excite = .7;
  } else if (t < T.shot - .1) {
    const k = prog(t, T.goalseg, T.shot);
    shot(V(mix(-10.5, -9.2, k), mix(1.4, 1.2, k), mix(9.6, 8.2, k)), V(mix(-5.2, -4.8, k), .85, mix(5.4, 4.2, k)), 46, t, .02);
    excite = .6;
  } else if (t < T.goal + .28) {                  // el remate, desde atras del arco
    const k = prog(t, T.shot - .1, T.goal);
    shot(V(mix(.6, -.6, k), mix(3.0, 2.5, k), mix(-5.8, -4.8, k)), V(mix(-4.4, -3.5, k), .7, 3.2), 50, t, .16 * prog(t, T.goal - .1, T.goal));
    excite = .7;
  } else if (t < T.rep) {
    shot(V(-9.2, 1.3, 4.8), V(-3.3, .85, -.4), 46, t, .2 * (1 - prog(t, T.goal + .2, T.goal + 1.4)));
    excite = 1;
  } else if (t < T.celebrate) {                   // repeticion en camara lenta desde atras del que define
    const k = prog(t, T.rep, T.celebrate), c = posAt(maradona, Math.min(P, 6.35));
    shot(V(mix(c.x - 3.6, c.x - 2.2, k), mix(1.5, 2.1, k), c.z + mix(4.6, 3.6, k)), b.clone().lerp(V(-3.2, .8, 0), .45).setY(.8), 44, t);
    excite = 1; grade.uniforms.uDof.value = .7;
  } else if (t < T.end) {
    const k = prog(t, T.celebrate, T.end);
    shot(V(run.x - mix(5.5, 4.2, k), mix(.8, 1.9, k), run.z + mix(2.2, 4.8, k)), V(run.x + .4, 1.05, run.z), 46, t, .05 * (1 - k));
    excite = 1;
  } else {
    const k = prog(t, T.end, TL.total), a = mix(-.05, .85, k);
    shot(orbit(endPos, a, 5.6, mix(.7, 1.6, k)), V(-14, mix(1.6, 1.45, k), 10), 44, t);
    excite = 1;
  }
  camera.updateMatrixWorld();
  for (const p of players) p.holder.visible = Math.hypot(p.holder.position.x - camera.position.x, p.holder.position.z - camera.position.z) > 2.0;
  crowd(t, excite); flaresAt(t);
  const focus = t >= T.end ? endPos : run ?? m.clone().lerp(sb, .5).setY(0);
  key.target.position.copy(focus); key.position.copy(focus).add(V(-12, 22, 14)); key.target.updateMatrixWorld();
  const joy = t >= T.rev1 && t < T.replay ? 1 : clamp((t - T.goal) * 2);
  for (let i = 0; i < 1100; i++) {
    const y = (rnd(i + 1) * 16 - (t * (1.3 + rnd(i + 2) * 1.6)) % 16 + 32) % 16;
    dummy.position.set(focus.x + (rnd(i) - .5) * 30 + Math.sin(t * 2 + i) * .4, y, focus.z + (rnd(i + 3) - .5) * 30);
    dummy.rotation.set(t * 4 + i, t * 3 + i * 2, i); dummy.scale.setScalar(dummy.position.distanceTo(camera.position) > 2.5 && i < 110 + 990 * joy ? 1 : 0); dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix); }
  confetti.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < 1500; i++) {
    const y = 14 - ((t * (15 + rnd(i) * 5) + rnd(i + 1) * 14) % 14);
    dummy.position.set(camera.position.x + (rnd(i + 2) - .5) * 30, y, camera.position.z + (rnd(i + 3) - .5) * 30);
    dummy.rotation.set(0, Math.atan2(camera.position.x - dummy.position.x, camera.position.z - dummy.position.z), .09);
    dummy.scale.setScalar(dummy.position.distanceTo(camera.position) < 2.5 ? 0 : 1);
    dummy.updateMatrix(); rain.setMatrixAt(i, dummy.matrix); }
  rain.instanceMatrix.needsUpdate = true;
  composer.render();
  // marcadores: posicion en pantalla de cada cabeza
  TAGS.length = 0;
  const tag = (p, text, col, k = 1) => { if (!p.holder.visible || k <= 0) return; const v = p.holder.position.clone().setY(1.98 * p.height + .05).project(camera);
    if (v.z < 1) TAGS.push({ x: (v.x + 1) * W / 2, y: (1 - v.y) * H / 2, text, col, k }); };
  if (myst) tag(maradona, '?', YEL, prog(t, T.q1 + .2, T.q1 + .5));
  else if (t >= T.replay && t < T.q2) { if (P < 3.6) tag(cordoba, 'CÓRDOBA', BLUE, prog(t, T.replay + .3, T.replay + .6)); else tag(maradona, 'DIEGO', BLUE, prog(P, 3.7, 4.0)); }
  else if (t >= T.q2 && t < T.rev2) { tag(maradona, 'DIEGO', BLUE); tag(fillol, '?', YEL, prog(t, T.q2 + .2, T.q2 + .5)); }
  else if (t >= T.rev2 && t < T.goalseg) tag(fillol, 'FILLOL', GREEN);
}
const TAGS = [];
function drawTags(t) {
  for (const q of TAGS) { const k = pop(q.k), q_ = q.text === '?', size = q_ ? 78 : 42, y = q.y - (q_ ? 70 : 48) + Math.sin(t * 6) * 7;
    if (y < (t < T.rev1 ? 580 : 420) || y > 1500 || q.x < 40 || q.x > W - 40) continue;
    g.save(); g.font = `900 ${size}px Mont`; const w = q_ ? 116 : g.measureText(q.text).width + 46, h = q_ ? 116 : 66; g.translate(q.x, y); g.scale(k, k);
    box(-w / 2, -h / 2, w, h, q.col, { r: h / 2, stroke: WHT, lw: 5 });
    g.fillStyle = q.col; g.beginPath(); g.moveTo(-16, h / 2 - 2); g.lineTo(16, h / 2 - 2); g.lineTo(0, h / 2 + 24); g.fill(); g.restore();
    txt(q.text, q.x, y + 3, size, q_ ? BLUE : WHT, { font: 'Mont', scale: k }); }
}

/* ======================= interfaz del juego ======================= */
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const g = out.getContext('2d');
const YEL = '#ffc400', WHT = '#ffffff', CYAN = '#5fe8ff', BLUE = '#0e2a6b', GREEN = '#21d16a', RED = '#ff3b4e';
const pop = x => { x = clamp(x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
function txt(s, x, y, size, color, { font = 'Anton', scale = 1, alpha = 1, stroke = 0, rot = 0, max = 960, align = 'center' } = {}) {
  if (scale <= 0 || alpha <= 0) return;
  g.save(); g.globalAlpha = alpha; g.font = `${font === 'Anton' ? '' : '900 '}${size}px ${font}`;
  const fit = Math.min(1, max / g.measureText(s).width);
  g.translate(x, y); g.rotate(rot); g.scale(scale * fit, scale * fit); g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 22; g.shadowOffsetY = 9;
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = '#060a1c'; g.strokeText(s, 0, 0); g.shadowColor = 'transparent'; }
  g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}
function box(x, y, w, h, fill, { r = 30, stroke = null, lw = 6, skew = 0 } = {}) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.transform(1, 0, skew, 1, -skew * (y + h / 2), 0);
  g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.shadowColor = 'transparent';
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } g.restore();
}
function pill(s, y, t, t0, bg = 'rgba(8,12,32,.88)', fg = WHT, size = 46) {
  if (t < t0) return; const k = pop((t - t0) / .28);
  g.save(); g.font = `900 ${size}px Mont`; const w = g.measureText(s).width + 76; g.restore();
  g.save(); g.translate(540, y); g.scale(k, k); box(-w / 2, -size * .9, w, size * 1.8, bg, { r: size }); g.restore();
  txt(s, 540, y + 3, size, fg, { font: 'Mont', scale: k });
}
/** tres opciones; correct se revela en tReveal */
function options(list, correct, t, t0, tReveal, y0 = 1175) {
  list.forEach((name, i) => {
    const t1 = t0 + i * .22; if (t < t1) return;
    const k = pop((t - t1) / .32), done = t >= tReveal, ok = i === correct;
    const y = y0 + i * 138, slide = (1 - Math.min(1, (t - t1) / .25)) * -500;
    const zoom = done && ok ? 1 + .07 * pop((t - tReveal) / .35) + .012 * Math.sin(t * 14) : 1;
    g.save(); g.globalAlpha = done && !ok ? .38 : 1; g.translate(540 + slide, y); g.scale(zoom * (.9 + .1 * k), zoom * (.9 + .1 * k));
    box(-420, -60, 840, 120, done ? (ok ? GREEN : '#3a1020') : 'rgba(9,18,56,.93)', { r: 60, stroke: done ? (ok ? WHT : RED) : YEL, lw: 6 });
    box(-408, -48, 96, 96, done ? (ok ? WHT : RED) : YEL, { r: 48 });
    txt(done ? (ok ? '✓' : '✕') : 'ABC'[i], -360, 4, 66, done && ok ? GREEN : done ? WHT : BLUE, { font: done ? 'Mont' : 'Anton' });
    txt(name, 30, 6, 76, WHT, { max: 620 }); g.restore();
  });
}
function countdown(t, t0, y = 700, r = 100, x = 910) {
  if (t < t0 || t >= t0 + 3) return;
  const n = 3 - Math.floor(t - t0), f = (t - t0) % 1, left = 1 - (t - t0) / 3;
  g.save(); g.fillStyle = 'rgba(6,10,30,.72)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.lineCap = 'round'; g.strokeStyle = left > .34 ? CYAN : RED; g.lineWidth = 20; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); g.stroke(); g.restore();
  txt(String(n), x, y + 8, r * 1.45, left > .34 ? YEL : RED, { scale: 1.35 - .35 * pop(f / .3) });
}
function banner(top, bottom, t, t0) {
  if (t < t0) return; const k = pop((t - t0) / .3);
  txt(top, 540, 250, 118, WHT, { stroke: 18, scale: k, rot: -.02 });
  txt(bottom, 540, 390, 150, YEL, { stroke: 22, scale: pop((t - t0 - .12) / .3), rot: -.02 });
}
function score(t) {
  if (t < T.q1 || t >= T.end) return;
  const n = (t >= T.rev1 ? 1 : 0) + (t >= T.rev2 ? 1 : 0);
  box(54, 62, 420, 84, 'rgba(8,12,32,.85)', { r: 42 });
  txt(`PREGUNTA ${t < T.q2 ? 1 : 2} DE 2`, 264, 106, 40, WHT, { font: 'Mont' });
  for (let i = 0; i < 2; i++) { const on = i < n; g.save(); g.fillStyle = on ? GREEN : 'rgba(8,12,32,.85)'; g.strokeStyle = WHT; g.lineWidth = 5; g.beginPath(); g.arc(900 + i * 92, 104, 34, 0, 7); g.fill(); g.stroke(); g.restore();
    if (on) txt('✓', 900 + i * 92, 106, 44, WHT, { font: 'Mont' }); }
}
/** relato palabra por palabra con los tiempos reales de la voz */
function caption(key, t, y = 1470) {
  const t0 = VO[key], line = TL.lines[key]; if (t < t0 || t > t0 + line.dur + .2) return;
  const W_ = line.words; const groups = []; let cur = [];
  W_.forEach((w, i) => { cur.push(i); if (/[.!?…]$/.test(w[0]) || cur.length === 3 || i === W_.length - 1) { groups.push(cur); cur = []; } });
  const grp = groups.filter(gr => W_[gr[0]][1] <= t - t0 + .05).pop() || groups[0];
  const list = grp.map(i => W_[i][0].replace(/[¿¡,.:]/g, '').toUpperCase());
  g.save(); g.font = '900 76px Mont'; const ws = list.map(w => g.measureText(w).width); g.restore();
  const sp = 26, tw = ws.reduce((a, b) => a + b, 0) + sp * (list.length - 1), fit = Math.min(1, 960 / tw);
  let x = 540 - tw * fit / 2;
  list.forEach((w, j) => { const i = grp[j], on = t - t0 >= W_[i][1] && t - t0 < (W_[i + 1]?.[1] ?? 1e9);
    txt(w, x + ws[j] * fit / 2, y, 76 * fit, on ? YEL : WHT, { font: 'Mont', stroke: 20, scale: on ? 1.1 : 1 }); x += (ws[j] + sp) * fit; });
}
function overlay(t) {
  const sh = g.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, 'rgba(3,5,18,.66)'); sh.addColorStop(.24, 'rgba(3,5,18,0)'); sh.addColorStop(.66, 'rgba(3,5,18,0)'); sh.addColorStop(1, 'rgba(3,5,18,.72)');
  g.fillStyle = sh; g.fillRect(0, 0, W, H);
  drawTags(t);
  score(t);
  if (t < T.q1) {
    txt('¿SOS FUTBOLERO', 540, 560, 165, WHT, { stroke: 24, scale: .82 + .18 * pop((t + .15) / .35), rot: -.03 });
    txt('DE VERDAD?', 540, 760, 235, YEL, { stroke: 30, scale: .75 + .25 * pop(t / .4), rot: -.03 });
    pill('2 PREGUNTAS · 1 GOL HISTÓRICO', 960, t, .55, BLUE, WHT, 44);
    pill('¿LAS ACERTÁS LAS DOS?', 1085, t, 1.1, YEL, BLUE, 44);
  } else if (t < T.rev1) {
    banner('¿QUIÉN', 'LA MANDA A GUARDAR?', t, T.q1);
    pill('1981 · LA BOMBONERA · LLUVIA', 535, t, T.q1 + .5, BLUE, YEL, 38);
    countdown(t, T.count1, 670);
    options(['BRINDISI', 'PEROTTI', 'MARADONA'], 2, t, T.q1 + 1.0, T.rev1);
  } else if (t < T.replay) {
    const k = t - T.rev1;
    txt('¡EL DIEGO!', 540, 320, 250, YEL, { stroke: 30, scale: pop(k / .3), rot: -.04 });
    options(['BRINDISI', 'PEROTTI', 'MARADONA'], 2, t, T.q1 + 1.0, T.rev1);
  } else if (t < T.q2) {
    pill('MIRÁ LA JUGADA', 235, t, T.replay + .1, BLUE, YEL, 44);
    if (t >= T.cross && t < T.control - .25) txt('¡EL CENTRO!', 540, 400, 150, WHT, { stroke: 20, scale: pop((t - T.cross) / .25) });
    if (t >= T.control - .25) txt('¡LA BAJA!', 540, 400, 160, YEL, { stroke: 20, scale: pop((t - T.control + .25) / .25) });
    caption('run', t);
  } else if (t < T.goalseg) {
    if (t < T.rev2) { banner('¿QUÉ ARQUERO', 'QUEDA DE RODILLAS?', t, T.q2); countdown(t, T.count2, 650); }
    else txt('¡EL PATO FILLOL!', 540, 330, 170, YEL, { stroke: 26, scale: pop((t - T.rev2) / .3), rot: -.04 });
    options(['PUMPIDO', 'FILLOL', 'ISLAS'], 1, t, T.q2 + .55, T.rev2);
  } else if (t < T.rep) {
    if (t < T.goal) { txt('Y DEFINE...', 540, 330, 160, WHT, { stroke: 20, scale: pop((t - T.goalseg) / .25) }); caption('goal', t); }
    else { const k = t - T.goal, j = (rnd(Math.floor(t * 30)) - .5) * 30 * Math.max(0, 1 - k / 1.6);
      txt('¡GOOOL!', 540 + j, mix(760, 560, prog(t, T.goal + .2, T.goal + .9)) - j, 400, YEL, { stroke: 38, scale: (.3 + .7 * pop(k / .35)) * (1 + .035 * Math.sin(t * 22)), rot: -.06 });
      caption('goal', t); }
  } else if (t < T.celebrate) {
    pill('REPETICIÓN', 235, t, T.rep, RED, WHT, 46);
    txt('CÁMARA LENTA', 540, 335, 46, WHT, { font: 'Mont', stroke: 10 });
  } else if (t < T.end) {
    const s = pop((t - T.celebrate - .4) / .35);
    if (s > 0) { g.save(); g.translate(540, 310); g.scale(s, s); box(-470, -120, 940, 240, BLUE, { r: 34, stroke: YEL, lw: 8 }); g.restore();
      txt('BOCA 3 - 0 RIVER', 540, 286, 130, WHT, { scale: s });
      txt('10 DE ABRIL DE 1981', 540, 390, 40, YEL, { font: 'Mont', scale: s }); }
    caption('score', t);
  } else {
    const k = t - T.end;
    txt('¿CUÁNTAS', 540, 270, 200, WHT, { stroke: 24, scale: pop(k / .3) });
    txt('ACERTASTE?', 540, 480, 200, YEL, { stroke: 26, scale: pop((k - .12) / .3) });
    ['0', '1', '2'].forEach((n, i) => { const s = pop((k - .4 - i * .14) / .3); if (s <= 0) return;
      const beat = 1 + .07 * Math.max(0, Math.sin(t * 7 - i * 2.1));
      g.save(); g.translate(250 + i * 290, 1180); g.scale(s * beat, s * beat); box(-115, -115, 230, 230, i === 2 ? GREEN : i === 1 ? YEL : RED, { r: 115, stroke: WHT, lw: 9 }); g.restore();
      txt(n, 250 + i * 290, 1190, 170, i === 1 ? BLUE : WHT, { scale: s * beat }); });
    pill('COMENTÁ TU PUNTAJE  👇', 1385, t, T.end + 1.0, YEL, BLUE, 46);
    pill('SEGUIME PARA LA PARTE 2', 1500, t, T.end + 1.6);
  }
  g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, 0, W, 10); g.fillStyle = YEL; g.fillRect(0, 0, W * t / TL.total, 10);
}
window.renderFrame = (n, sub = 2) => {
  const t = n / 30;
  for (let i = 0; i < sub; i++) { draw(t + i * .55 / 30 / sub); g.globalAlpha = 1 / (i + 1); g.drawImage(renderer.domElement, 0, 0); g.globalAlpha = 1; }
  overlay(t);
  return out.toDataURL('image/jpeg', .95).slice(23);
};
window.TOTAL = TL.total; window.ready = true;
