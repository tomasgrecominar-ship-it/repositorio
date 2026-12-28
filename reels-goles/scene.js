import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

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
const hemi = new THREE.HemisphereLight(0xaac8ff, 0x1d3a22, 1.25); scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff2dc, 2.3); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.radius = 4;
Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 90 });
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x6aa8ff, 1.5); rim.position.set(30, 14, -30); scene.add(rim);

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

/* ---------- camisetas ---------- */
function shirt(kind, num) {
  return canvasTex(512, 256, (g, w, h) => {
    const base = { boca: '#0d2a72', river: '#f4f2ee', fillol: '#7c1f30', ref: '#15151a' }[kind];
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (kind === 'boca') { g.fillStyle = '#ffcb05'; g.fillRect(0, 84, w, 56); }
    if (kind === 'river') { g.fillStyle = '#d4101f';          // banda roja cruzada en el pecho
      for (const cx of [0, w]) { g.beginPath(); g.moveTo(cx - 100, 0); g.lineTo(cx - 40, 0); g.lineTo(cx + 100, h); g.lineTo(cx + 40, h); g.fill(); } }
    if (num) { g.font = '150px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12;
      g.strokeStyle = kind === 'river' ? '#fff' : '#0a0814'; g.fillStyle = kind === 'river' ? '#111' : '#fff';
      g.strokeText(num, w / 2, 128); g.fillText(num, w / 2, 128); }
  });
}

/* ---------- jugadores ---------- */
const sphere = (r, a = 24, b = 18) => new THREE.SphereGeometry(r, a, b);
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
const players = [];
function makePlayer({ kind, num = '', skin = 0xd69a72, hair = 0x24150d, curls = false, long = false, height = 1 }) {
  const root = new THREE.Group(); scene.add(root);
  const body = new THREE.Group(); body.scale.setScalar(1.12 * height); root.add(body);
  const shorts = toon({ boca: 0x0d2a72, river: 0x14141c, fillol: 0x1b1b24, ref: 0x101014 }[kind]);
  const sock = toon({ boca: 0x0d2a72, river: 0xf4f2ee, fillol: 0x7c1f30, ref: 0x101014 }[kind]);
  const jersey = toon(0xffffff, { map: shirt(kind, num) });
  const sleeve = toon({ boca: 0x0d2a72, river: 0xf4f2ee, fillol: 0x7c1f30, ref: 0x15151a }[kind]);
  const sk = toon(skin), boot = toon(0x111116), hairM = toon(hair);
  const hips = new THREE.Group(); hips.position.y = .86; body.add(hips);
  part(new THREE.CylinderGeometry(.21, .19, .2, 20), shorts, hips, 0, .02, 0).scale.z = .74;
  const chest = new THREE.Group(); hips.add(chest);
  const prof = [[.19, 0], [.2, .12], [.245, .3], [.27, .44], [.24, .52], [.1, .58]].map(p => new THREE.Vector2(...p));
  part(new THREE.LatheGeometry(prof, 36), jersey, chest, 0, .08, 0).scale.z = .7;
  const head = new THREE.Group(); head.position.y = .84; chest.add(head);
  part(new THREE.CylinderGeometry(.065, .07, .12, 12), sk, chest, 0, .68, 0, false);
  part(sphere(.215), sk, head);
  for (const x of [-.078, .078]) { part(sphere(.043, 14, 10), toon(0xffffff), head, x, .02, .188, false);
    part(sphere(.022, 10, 8), toon(0x140c08), head, x, .016, .226, false);
    const brow = part(capsule(.012, .06), hairM, head, x, .085, .196, false); brow.rotation.z = Math.PI / 2 + x * 2; }
  part(sphere(.032, 10, 8), sk, head, 0, -.035, .212, false);
  const mouth = part(sphere(.04, 12, 8), toon(0x3a0d12), head, 0, -.095, .185, false); mouth.scale.set(1.3, .35, .5);
  for (const x of [-.215, .215]) part(sphere(.045, 10, 8), sk, head, x, 0, 0, false);
  if (curls) { for (let i = 0; i < 90; i++) { const a = rnd(i) * Math.PI * 2, e = rnd(i + 99) * 1.5 - .35;
      const d = V(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
      if (d.z > .45 && d.y < .66) continue;
      part(sphere(.066 + rnd(i + 5) * .025, 10, 8), hairM, head, d.x * .215, d.y * .215 + .025, d.z * .215, i % 2 === 0); } }
  else { const h = part(new THREE.SphereGeometry(.232, 28, 16, 0, Math.PI * 2, 0, Math.PI * .46), hairM, head, 0, .012, -.012); h.rotation.x = -.35;
    if (long) part(sphere(.17, 18, 12), hairM, head, 0, -.04, -.11).scale.set(1.18, 1.1, .85); }
  const limbs = {};
  for (const s of [-1, 1]) {
    const thigh = new THREE.Group(); thigh.position.set(s * .11, 0, 0); hips.add(thigh);
    part(capsule(.098, .22), shorts, thigh, 0, -.13, 0); part(capsule(.072, .12), sk, thigh, 0, -.32, 0);
    const knee = new THREE.Group(); knee.position.y = -.42; thigh.add(knee);
    part(capsule(.07, .26), sock, knee, 0, -.18, 0);
    const foot = part(capsule(.07, .13), boot, knee, 0, -.39, .06); foot.rotation.x = Math.PI / 2;
    const arm = new THREE.Group(); arm.position.set(s * .3, .5, 0); chest.add(arm);
    part(capsule(.07, .14), sleeve, arm, 0, -.1, 0);
    const elbow = new THREE.Group(); elbow.position.y = -.25; arm.add(elbow);
    part(capsule(.052, .18), kind === 'fillol' ? sleeve : sk, elbow, 0, -.1, 0);
    part(sphere(kind === 'fillol' ? .09 : .062, 12, 10), kind === 'fillol' ? toon(0xe8e8ee) : sk, elbow, 0, -.25, 0);
    limbs[s < 0 ? 'R' : 'L'] = { thigh, knee, arm, elbow, s };
  }
  const p = { root, body, hips, chest, head, mouth, limbs, dist: 0 }; players.push(p); return p;
}

/** postura: run 0..1, kick 0..1, kneel, dive, joy, ctrl */
function animate(p, phase, st) {
  const run = st.run ?? 0, { L, R } = p.limbs;
  p.hips.position.y = .86 + Math.abs(Math.sin(phase)) * .07 * run + Math.sin(phase * .3) * .006;
  p.chest.rotation.set(.22 * run, Math.sin(phase) * .16 * run, 0);
  p.head.rotation.set(-.12 * run, 0, 0); p.body.rotation.set(0, 0, 0); p.body.position.set(0, 0, 0);
  for (const l of [L, R]) {
    const sw = Math.sin(phase + (l.s > 0 ? 0 : Math.PI));
    l.thigh.rotation.set(-sw * .95 * run, 0, l.s * .02);
    l.knee.rotation.set((.25 + Math.max(0, Math.cos(phase + (l.s > 0 ? 0 : Math.PI))) * 1.35) * run + .06, 0, 0);
    l.arm.rotation.set(sw * .9 * run, 0, l.s * (.16 + .2 * run));
    l.elbow.rotation.set(-1.25 * run - .12, 0, 0);
  }
  p.mouth.scale.set(1.3, .35, .5);
  if (st.kick) { const k = st.kick;  // k: -1 carga, 1 impacto
    R.thigh.rotation.x = k < 0 ? -k * .9 : -k * 1.25; R.knee.rotation.x = k < 0 ? -k * 1.5 : .15;
    L.arm.rotation.z = 1.1 * Math.abs(k); p.chest.rotation.x = .25; }
  if (st.ctrl) { const k = st.ctrl;
    L.thigh.rotation.x = -.9 * k; L.knee.rotation.x = .9 * k; L.arm.rotation.z = .16 + k; R.arm.rotation.z = -.16 - k; p.chest.rotation.x = .2 * k; }
  if (st.kneel) { const k = st.kneel;
    p.hips.position.y = mix(p.hips.position.y, .46, k);
    for (const l of [L, R]) { l.thigh.rotation.x = mix(l.thigh.rotation.x, -.25, k); l.knee.rotation.x = mix(l.knee.rotation.x, 2.1, k);
      l.arm.rotation.z = mix(l.arm.rotation.z, l.s * 1.15, k); l.arm.rotation.x = mix(l.arm.rotation.x, -.5, k); }
    p.chest.rotation.x = .45 * k; p.head.rotation.x = -.3 * k; }
  if (st.dive) { const k = st.dive;
    p.body.rotation.z = -1.42 * k; p.body.position.set(.2 * k, .34 * Math.sin(Math.PI * Math.min(1, k * .8)) + .14 * k, 0);
    for (const l of [L, R]) { l.arm.rotation.set(0, 0, l.s * mix(.16, 2.75, k)); l.elbow.rotation.x = 0; l.thigh.rotation.x = .2 * k * l.s; } }
  if (st.joy) { const k = st.joy;
    for (const l of [L, R]) { l.arm.rotation.set(-.15, 0, l.s * mix(.16, 2.55 + Math.sin(phase * .9 + l.s) * .18, k)); l.elbow.rotation.x = -.25; }
    p.head.rotation.x = -.22 * k; p.mouth.scale.set(1.2, 1.1 * k + .35, .5); p.chest.rotation.x = -.05; }
}

/* ======================= LA JUGADA (tiempo de juego P, en segundos) ======================= */
// El arco esta en z=0; se ataca hacia -z. Derecha del atacante = +x.
const maradona = makePlayer({ kind: 'boca', num: '10', curls: true, height: .95 });
const cordoba = makePlayer({ kind: 'boca', hair: 0x1a100a, long: true });
const fillol = makePlayer({ kind: 'fillol', num: '1', height: 1.04 });
const taranta = makePlayer({ kind: 'river', hair: 0x2a1a10, long: true, height: 1.04 });
const riverA = makePlayer({ kind: 'river', num: '2' });
const riverB = makePlayer({ kind: 'river', hair: 0x46301c });
const riverC = makePlayer({ kind: 'river', long: true });
const riverD = makePlayer({ kind: 'river' });
const bocaB = makePlayer({ kind: 'boca', hair: 0x2e1d12 });
const bocaC = makePlayer({ kind: 'boca', long: true });
const ref = makePlayer({ kind: 'ref', hair: 0x555055 });
const PATHS = new Map([
  [cordoba, [[0, -17, 34], [1, -7, 26], [2, 4, 19], [2.7, 12.5, 14.5], [3.15, 14.2, 13], [3.7, 14.8, 12.4], [7, 14.6, 12]]],
  [maradona, [[0, -10, 22], [1.5, -8, 17], [3, -5.6, 12], [4, -4.3, 9.4], [4.45, -4.1, 8.8], [4.9, -4.6, 7.9], [5.35, -6.1, 7.1], [5.9, -6.3, 6.2], [6.35, -6.0, 5.6], [6.9, -6.1, 5.3], [7.5, -8.5, 6], [9, -15, 8.5], [11, -23, 9]]],
  [fillol, [[0, 1.2, .9], [2, 3.2, 1.3], [3.15, 3.6, 1.5], [4.45, -1.2, 4.6], [5.0, -3.3, 6.5], [5.5, -3.9, 6.9], [11, -3.9, 6.9]]],
  [taranta, [[0, 2, 17], [2, 2.5, 11], [3.5, 1, 6], [5, -1.4, 3], [5.8, -2.6, 1.9], [6.4, -2.9, 1.5], [11, -3.1, 1.4]]],
  [riverA, [[0, -13, 31], [1, -5, 24.5], [2, 4.5, 18.5], [2.7, 10, 15], [3.15, 12, 13.7], [4, 12.6, 12.6], [11, 12, 12]]],
  [riverB, [[0, -1, 24], [3, 0, 14], [4.45, -.6, 11], [6, -1.4, 9], [11, -1.4, 8.5]]],
  [riverC, [[0, 7, 20], [3, 4.5, 11], [4.5, 1, 9], [7, -1, 7], [11, -1, 6]]],
  [riverD, [[0, -14, 20], [3, -11, 13], [5, -9, 10], [7, -8, 8], [11, -10, 8]]],
  [bocaB, [[0, 0, 26], [3, 2, 13], [4.5, 2.5, 8], [6.9, 1.5, 5], [11, -8, 8]]],
  [bocaC, [[0, -20, 24], [3, -13, 17], [6, -10, 12], [7, -10, 10], [11, -18, 9]]],
  [ref, [[0, -9, 37], [3, -10, 22], [6, -13, 16], [11, -15, 14]]],
]);
// la pelota: conducida, centro aereo, control, gambeta, remate, red
function ballAt(P) {
  const at = (p, t) => { const [x, z] = track(PATHS.get(p), t), [x2, z2] = track(PATHS.get(p), t + .05);
    const d = V(x2 - x, 0, z2 - z); if (d.lengthSq() < 1e-5) d.set(0, 0, -1); return { pos: V(x, 0, z), dir: d.normalize() }; };
  const dribble = (p, t, amp = .55) => { const a = at(p, t); return a.pos.addScaledVector(a.dir, .55 + amp * Math.abs(Math.sin(t * 7))).setY(.14); };
  if (P < 3.15) return dribble(cordoba, P);
  const from = dribble(cordoba, 3.15), chest = V(-4.05, 1.05, 8.45);
  if (P < 4.45) { const k = (P - 3.15) / 1.3; const v = from.clone().lerp(chest, k); v.y += Math.sin(Math.PI * k) * 4.6; return v; }
  if (P < 4.9) { const k = (P - 4.45) / .45; return chest.clone().lerp(dribble(maradona, 4.9, .1), k).setY(mix(1.05, .14, k * k)); }
  if (P < 6.35) return dribble(maradona, P, .12);
  const s = dribble(maradona, 6.35, .12), net = V(-3.05, .45, -.95);
  if (P < 6.85) { const k = (P - 6.35) / .5; const v = s.clone().lerp(net, k); v.y += Math.sin(Math.PI * k) * .35; return v; }
  const k = clamp((P - 6.85) / .6); return net.clone().lerp(V(-2.9, .14, -.8), ease(k));
}
function stateAt(p, P) {
  const [x, z] = track(PATHS.get(p), P), [x2, z2] = track(PATHS.get(p), P + .06), [x0, z0] = track(PATHS.get(p), P - .06);
  const speed = Math.hypot(x2 - x0, z2 - z0) / .12;
  const st = { run: clamp(speed / 5.5) };
  let yaw = speed > .6 ? Math.atan2(x2 - x0, z2 - z0) : null;
  const bump = (t, a, b, c) => t < a || t > c ? 0 : t < b ? ease((t - a) / (b - a)) : 1 - ease((t - b) / (c - b));
  if (p === cordoba) { if (P > 2.85 && P < 3.6) { st.kick = P < 3.1 ? -ease((P - 2.85) / .25) : 1 - ease((P - 3.3) / .3); st.run *= .25; yaw = Math.atan2(-4.1 - x, 8.6 - z); } }
  if (p === maradona) {
    st.ctrl = bump(P, 4.1, 4.45, 4.85);
    if (P > 6.1 && P < 6.75) { st.kick = P < 6.33 ? -ease((P - 6.1) / .23) : 1 - ease((P - 6.5) / .25); yaw = Math.atan2(-3 - x, -1 - z); st.run *= .2; }
    st.joy = prog(P, 6.95, 7.3);
    if (P < 4.5 && P > 3.6) yaw = Math.atan2(14 - x, 13 - z) * .5 + Math.PI * .5;
  }
  if (p === fillol) { st.kneel = prog(P, 4.95, 5.45); if (P > 4.9) yaw = Math.atan2(track(PATHS.get(maradona), Math.min(P, 6.3))[0] - x, track(PATHS.get(maradona), Math.min(P, 6.3))[1] - z); }
  if (p === taranta) { st.dive = prog(P, 6.38, 6.85); if (P > 5.9) { yaw = 0; st.run *= 1 - st.dive; } }
  if (p === bocaB || p === bocaC) st.joy = prog(P, 7.1, 7.6);
  if (yaw === null) { const b = ballAt(P); yaw = Math.atan2(b.x - x, b.z - z); }
  return { x, z, yaw, st };
}
const distCache = new Map();
function phaseAt(p, P) {  // los pasos avanzan segun la distancia recorrida
  if (!distCache.has(p)) { const a = [0]; let prev = track(PATHS.get(p), 0);
    for (let i = 1; i <= 260; i++) { const c = track(PATHS.get(p), i * .05); a.push(a[i - 1] + Math.hypot(c[0] - prev[0], c[1] - prev[1])); prev = c; }
    distCache.set(p, a); }
  const a = distCache.get(p), i = clamp(P / .05, 0, 259.999), j = Math.floor(i);
  return mix(a[j], a[j + 1], i - j) * 2.15 + p.root.id;
}
const ball = part(sphere(.17, 28, 20), toon(0xd4d4dc, { map: canvasTex(256, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#16161c'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(rnd(i) * 256, 14 + rnd(i + 3) * 100, 11, 0, 7); g.fill(); } }) }), scene);
const dotTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const sprite = (color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color(color), transparent: true,
  opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); scene.add(s); return s; };
const trail = Array.from({ length: 16 }, (_, i) => sprite(0xffe680, .5 - i * .026, .8 - i * .048));

/* ======================= ESTADIO ======================= */
const pitch = new THREE.Mesh(new THREE.PlaneGeometry(76, 116), new THREE.MeshStandardMaterial({ roughness: .9, map: canvasTex(1520, 2320, (g, w, h) => {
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
const paperGeo = new THREE.PlaneGeometry(.09, .34), paperM = new THREE.MeshBasicMaterial({ color: 0xdfe4f2, side: THREE.DoubleSide });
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
const rain = new THREE.InstancedMesh(new THREE.PlaneGeometry(.012, .55), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false }), 2200);
rain.frustumCulled = false; scene.add(rain);
// carteles
const ad = (text, bg, fg) => canvasTex(1024, 96, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = '64px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3); });
const ADS = [ad('LA BOMBONERA · 1981', '#ffcb05', '#0d2a72'), ad('METROPOLITANO', '#0d2a72', '#fff'), ad('SUPERCLÁSICO', '#c8102e', '#fff')];
function board(x, z, ry, i) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.15), new THREE.MeshBasicMaterial({ map: ADS[i % 3], color: 0xbbbbbb, side: THREE.DoubleSide }));
  m.position.set(x, .6, z); m.rotation.y = ry; scene.add(m); }
for (let i = -3; i <= 3; i++) board(i * 12.1, -6.2, 0, i + 3);
for (let i = 0; i < 9; i++) { board(-37, i * 12.1 - 1, Math.PI / 2, i); board(37, i * 12.1 - 1, -Math.PI / 2, i + 1); }
// tribunas empinadas llenas de gente
const FAN = 9000, fans = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.26, .42, 2, 6), new THREE.MeshLambertMaterial({ emissive: 0x141422 }), FAN);
const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(.2, 7, 5), new THREE.MeshLambertMaterial({ emissive: 0x1a100c }), FAN);
fans.frustumCulled = heads.frustumCulled = false; scene.add(fans, heads);
const seats = [];
const concrete = new THREE.MeshLambertMaterial({ color: 0x222a44 });
function stand(origin, along, back, len, rows) {
  for (let r = 0; r < rows; r++) {
    const upper = r >= rows * .55 ? 2.4 : 0;           // bandeja superior
    const c = origin.clone().addScaledVector(back, r * .95);
    const y = 1.1 + r * .82 + upper;
    const step = new THREE.Mesh(new THREE.BoxGeometry(len, .8, .95), concrete);
    step.position.copy(c).setY(y - .8); step.rotation.y = Math.atan2(-along.z, along.x); scene.add(step);
    const n = Math.floor(len / .72);
    for (let i = 0; i < n; i++) seats.push(c.clone().addScaledVector(along, (i / n - .5) * len + rnd(r * 99 + i) * .2).setY(y));
    if (upper && r === Math.ceil(rows * .55)) { const f = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(2048, 64, (g, w, h) => {
          g.fillStyle = '#0d2a72'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffcb05'; g.fillRect(0, 22, w, 20); }) }));
      f.position.copy(c).addScaledVector(back, -.6).setY(y - 1.9); f.rotation.y = Math.atan2(-along.z, along.x); scene.add(f); }
  }
}
stand(V(0, 0, -8.5), V(1, 0, 0), V(0, 0, -1), 80, 22);
stand(V(-40, 0, 40), V(0, 0, 1), V(-1, 0, 0), 96, 18);
stand(V(40, 0, 40), V(0, 0, 1), V(1, 0, 0), 96, 18);
const order = seats.map((_, i) => i).sort((a, b) => rnd(a) - rnd(b)).slice(0, FAN);
{ const c = new THREE.Color(), skins = [0xc98d63, 0xe0ac82, 0x9c6a48];
  order.forEach((s, i) => { fans.setColorAt(i, c.set([0xffcb05, 0x1b47b8, 0x0d2a72, 0xffcb05, 0xdddde8, 0x6a2030, 0x30303c][Math.floor(rnd(i + 7) * 7)])); heads.setColorAt(i, c.set(skins[i % 3])); }); }
function crowd(t, excite) {
  for (let i = 0; i < order.length; i++) { const p = seats[order[i]];
    const jump = Math.max(0, Math.sin(t * (5 + rnd(i) * 4) + i)) * (.05 + .5 * excite * rnd(i + 2));
    dummy.position.set(p.x, p.y + jump, p.z); dummy.rotation.set(0, 0, excite * Math.sin(t * 7 + i) * .25); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); fans.setMatrixAt(i, dummy.matrix);
    dummy.position.y += .68; dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix); }
  fans.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
}
// torres de luz
for (const [x, z] of [[-42, -20], [42, -20], [-48, 75], [48, 75]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 34, 8), concrete); pole.position.set(x, 17, z); scene.add(pole);
  for (let i = 0; i < 12; i++) sprite(0xcfe0ff, 2.6, .85).position.set(x + (i % 4 - 1.5) * 1.3, 34 + Math.floor(i / 4) * 1.2, z);
  sprite(0x6f8cff, 18, .22).position.set(x, 35, z);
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

/* ======================= postproceso ======================= */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 2 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .4, .5, .85);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uZoom: { value: 0 }, uFlash: { value: 0 }, uMystery: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT,uZoom,uFlash,uMystery; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec2 d = v-.5; vec3 c = vec3(0.); float n = uZoom>.002 ? 10. : 1.;
      for(float i=0.;i<n;i++){ vec2 p = .5 + d*(1.-uZoom*(i+h(v+i))/n);
        c += vec3(texture2D(tDiffuse,p+d*.004).r, texture2D(tDiffuse,p).g, texture2D(tDiffuse,p-d*.004).b); }
      c /= n;
      float tilt = smoothstep(.30,.52,abs(d.y));
      if(tilt>0.){ vec3 b = vec3(0.); for(float i=0.;i<10.;i++){ float a=i*2.399, r=sqrt((i+.5)/10.)*tilt*.007;
          b += texture2D(tDiffuse, v+vec2(cos(a)*1.78, sin(a))*r).rgb; } c = mix(c,b/10.,tilt); }
      float l = dot(c, vec3(.3,.59,.11));
      c = mix(c, mix(vec3(l), c, 1.18), 1.-uMystery);                       // color vivo
      c = mix(c, vec3(l)*vec3(.55,.75,1.25)*.9, uMystery*.75);              // modo misterio
      c *= 1. - .6*pow(length(d*vec2(1.15,.9)),2.2);
      c += (h(v*vec2(1080.,1920.)+fract(uT*7.))-.5)*.03;
      gl_FragColor = vec4(mix(c, vec3(1.), uFlash),1.); }` });
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(grade);

/* ======================= misterio: jugadores en sombra ======================= */
const shadowMan = new THREE.MeshBasicMaterial({ color: 0x05060f });
const meshes = []; for (const p of players) p.root.traverse(o => { if (o.isMesh) meshes.push(o); });
for (const m of meshes) m.userData.mat = m.material;
let hidden = null;
function mystery(on) {
  if (hidden === on) return; hidden = on;
  for (const m of meshes) if (m.userData.mat !== ink) m.material = on ? shadowMan : m.userData.mat;
  inkColor.value.set(on ? 0x46e6ff : 0x0a0814); ink.uniforms.w.value = on ? .034 : .02;
}

/* ======================= camara y direccion ======================= */
const playClock = t => linear(TL.play, t);
const look = V();
function shot(pos, target, fov, t, shake = 0) {
  camera.position.copy(pos); look.copy(target);
  camera.position.x += (rnd(Math.floor(t * 30)) - .5) * shake; camera.position.y += (rnd(Math.floor(t * 30) + 7) - .5) * shake;
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
}
const smoothBall = P => { const v = V(); for (let i = -5; i <= 5; i++) v.add(ballAt(clamp(P + i * .07, 0, 6.7))); return v.multiplyScalar(1 / 11); };
const who = (p, P) => { const [x, z] = track(PATHS.get(p), P); return V(x, 0, z); };
const CUTS = [T.mystery, T.reveal, T.replay, T.cross, T.control - .15, T.shot - .55, T.goal + .1, T.celebrate, T.end];

function draw(t) {
  const P = playClock(t);
  grade.uniforms.uT.value = t; grade.uniforms.uZoom.value = 0; grade.uniforms.uFlash.value = 0;
  for (const c of CUTS) { const d = Math.abs(t - c); if (d < .2) { grade.uniforms.uZoom.value = .2 * (1 - d / .2); grade.uniforms.uFlash.value = .35 * Math.max(0, 1 - d / .08); } }
  const myst = t < T.reveal;
  mystery(myst && t >= T.mystery - .001); grade.uniforms.uMystery.value = myst && t >= T.mystery ? 1 : 0;

  for (const p of players) {
    const s = stateAt(p, P);
    p.root.position.set(s.x, 0, s.z); p.root.rotation.y = s.yaw;
    animate(p, phaseAt(p, P) + (s.st.joy ? t * 9 * s.st.joy : 0), s.st);
  }
  if (t >= T.end) {  // pose final
    maradona.root.position.set(-14, 0, 10); maradona.root.rotation.y = .45; animate(maradona, t * 3, { joy: 1, run: 0 });
    cordoba.root.position.set(-18, 0, 7); bocaB.root.position.set(-9.5, 0, 6);
  }
  const b = ballAt(P); ball.scale.setScalar(1); ball.position.copy(b); ball.rotation.set(P * 9, P * 2, 0);
  const flying = (P > 3.2 && P < 4.4) || (P > 6.36 && P < 6.85);
  trail.forEach((s, i) => { s.visible = (flying || myst) && P > .05 && t >= T.mystery; s.position.copy(ballAt(Math.max(0, P - i * (flying ? .022 : .012)))); });
  bulge(t >= T.end ? 0 : P);

  const m = who(maradona, P), sb = smoothBall(P);
  let excite = .08;
  if (t < T.mystery) {
    const k = prog(t, 0, T.mystery);
    shot(V(mix(24, -4, k), mix(30, 17, k), mix(70, 52, k)), V(-2, mix(6, 0, k), mix(5, 22, k)), 46, t);
    excite = .25;
  } else if (t < T.count) {
    shot(V(sb.x * .55 - 1, 12.5, sb.z + 19), V(sb.x * .85, .4, sb.z - 2.5), 40, t);
  } else if (t < T.reveal) {
    const a = mix(.5, -.35, prog(t, T.count, T.reveal)), d = mix(17, 9, prog(t, T.count, T.reveal));
    shot(V(m.x + Math.sin(a) * d, mix(8, 3.4, prog(t, T.count, T.reveal)), m.z + Math.cos(a) * d), V(m.x + .4, 1, m.z - .6), 40, t);
  } else if (t < T.replay) {
    const k = prog(t, T.reveal, T.replay), a = maradona.root.rotation.y + mix(.85, -.35, k);
    shot(V(m.x + Math.sin(a) * 4.6, mix(.9, 1.9, k), m.z + Math.cos(a) * 4.6), V(m.x, 1.22, m.z), 40, t, .05 * (1 - prog(t, T.reveal, T.reveal + .5)));
    excite = .4;
  } else if (t < T.cross) {
    const c = who(cordoba, P), k = prog(t, T.replay, T.cross);
    shot(V(c.x - mix(7, 4.5, k), mix(3.2, 2.0, k), c.z + mix(6, 4.5, k)), V(c.x + .8, 1.0, c.z - 1.6), 46, t, .03);
    excite = .2;
  } else if (t < T.control - .15) {
    const k = prog(t, T.cross, T.control - .15);
    shot(V(mix(9, -6.5, k), mix(5, 2.6, k), mix(24, 14.5, k)), b.clone().lerp(V(-4.1, 1, 8.7), prog(k, .8, 1) * .5), 44, t);
    ball.scale.setScalar(1.7);
    excite = .3;
  } else if (t < T.shot - .55) {
    const k = prog(t, T.control - .15, T.shot - .55);
    shot(V(mix(-6.6, -4.2, k), mix(2.3, 3.5, k), mix(16.2, 14.4, k)), V(mix(-4.0, -5.0, k), .95, mix(8.0, 6.6, k)), 38, t);
    excite = .35;
  } else if (t < T.goal + .1) {
    const k = prog(t, T.shot - .55, T.goal);
    shot(V(mix(1.4, -.2, k), mix(3.6, 2.6, k), mix(-5.4, -4.4, k)), V(mix(-4.6, -3.6, k), .7, 3.6), 52, t, .12 * prog(t, T.goal - .1, T.goal));
    excite = .5;
  } else if (t < T.celebrate) {
    shot(V(-9.5, 1.5, 5.5), V(-3.4, .9, -.6), 46, t, .16 * (1 - prog(t, T.goal + .1, T.celebrate)));
    excite = 1;
  } else if (t < T.end) {
    const k = prog(t, T.celebrate, T.end);
    const cP = mix(7.3, 9.6, (t - T.celebrate) / (T.end - T.celebrate));
    const s = stateAt(maradona, cP); s.st.joy = 1;
    maradona.root.position.set(s.x, 0, s.z); maradona.root.rotation.y = s.yaw; animate(maradona, phaseAt(maradona, cP), s.st);
    [bocaB, bocaC, cordoba].forEach((p, i) => { p.root.position.set(s.x + 2.4 + i * 1.3, 0, s.z + (i - 1) * 2.1); p.root.rotation.y = s.yaw; animate(p, t * 11 + i * 2, { run: .9, joy: 1 }); });
    const ahead = V(Math.sin(s.yaw), 0, Math.cos(s.yaw)), side = V(ahead.z, 0, -ahead.x);
    shot(V(s.x, mix(1.1, 2.6, k), s.z).addScaledVector(ahead, mix(3.6, 6.4, k)).addScaledVector(side, mix(1.8, -2.2, k)), V(s.x, 1.25, s.z), 44, t, .06 * (1 - k));
    excite = 1;
  } else {
    const k = prog(t, T.end, TL.total), a = mix(-.1, .9, k);
    shot(V(-14 + Math.sin(a) * 5.4, mix(.8, 1.7, k), 10 + Math.cos(a) * 5.4), V(-14, mix(1.75, 1.55, k), 10), 42, t);
    excite = .8;
  }
  camera.updateMatrixWorld();
  // que ningun jugador quede pegado a la camara
  for (const p of players) p.root.visible = Math.hypot(p.root.position.x - camera.position.x, p.root.position.z - camera.position.z) > 2.1;
  crowd(t, excite);
  const focus = t >= T.end ? V(-14, 0, 10) : t < T.mystery ? V(0, 0, 14) : m.clone().lerp(sb, .5).setY(0);
  key.target.position.copy(focus); key.position.copy(focus).add(V(-12, 22, 14)); key.target.updateMatrixWorld();
  const joy = clamp((t - T.goal) * 2);
  for (let i = 0; i < 900; i++) {
    const y = (rnd(i + 1) * 16 - t * (1.2 + rnd(i + 2) * 1.5) % 16 + 32) % 16;
    dummy.position.set(focus.x + (rnd(i) - .5) * 30 + Math.sin(t * 2 + i) * .4, y, focus.z + (rnd(i + 3) - .5) * 30);
    dummy.rotation.set(t * 4 + i, t * 3 + i * 2, i); dummy.scale.setScalar(i < 160 + 740 * joy ? 1 : 0); dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix); }
  confetti.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < 2200; i++) {
    const y = 14 - ((t * (15 + rnd(i) * 5) + rnd(i + 1) * 14) % 14);
    dummy.position.set(camera.position.x + (rnd(i + 2) - .5) * 30, y, camera.position.z + (rnd(i + 3) - .5) * 30);
    dummy.rotation.set(0, Math.atan2(camera.position.x - dummy.position.x, camera.position.z - dummy.position.z), .09);
    dummy.scale.set(1, 1, 1);
    if (dummy.position.distanceTo(camera.position) < 2) dummy.scale.setScalar(0);
    dummy.updateMatrix(); rain.setMatrixAt(i, dummy.matrix); }
  rain.instanceMatrix.needsUpdate = true;
  composer.render();
}

/* ======================= textos ======================= */
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const g = out.getContext('2d');
const YEL = '#ffcb05', WHT = '#ffffff', CYAN = '#5fe8ff', BLUE = '#0d2a72';
const pop = x => { x = clamp(x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
function txt(s, x, y, size, color, { font = 'Anton', scale = 1, alpha = 1, stroke = 0, rot = 0, spacing = 0, max = 980 } = {}) {
  g.save(); g.globalAlpha = alpha; g.font = `${font === 'Anton' ? '' : '900 '}${size}px ${font}`; g.letterSpacing = spacing + 'px';
  const fit = Math.min(1, max / g.measureText(s).width);
  g.translate(x, y); g.rotate(rot); g.scale(scale * fit, scale * fit); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = '#070a18'; g.strokeText(s, 0, 0); g.shadowColor = 'transparent'; }
  g.fillStyle = color; g.fillText(s, 0, 0); g.restore();
}
function chip(s, y, t, t0, bg = 'rgba(8,12,32,.88)', fg = WHT, size = 46) {
  if (t < t0) return; const k = pop((t - t0) / .28);
  g.save(); g.font = `900 ${size}px Mont`; const w = g.measureText(s).width + 70; g.translate(540, y); g.scale(k, k);
  g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2, -size * .9, w, size * 1.8, 18); g.fill(); g.restore();
  txt(s, 540, y + 3, size, fg, { font: 'Mont', scale: k });
}
/** subtitulos palabra por palabra; el tiempo de cada palabra se estima por su largo */
function caption(key, t) {
  const t0 = VO[key], dur = TL.lines[key].dur; if (t < t0 || t > t0 + dur + .25) return;
  const words = TL.lines[key].text.replace(/[¿¡]/g, '').split(' ');
  const total = words.reduce((a, w) => a + w.length + 2, 0);
  let acc = 0; const times = words.map(w => { const s = t0 + acc / total * dur; acc += w.length + 2; return s; });
  const groups = []; let cur = [];
  words.forEach((w, i) => { cur.push(i); if (/[,.!?:]$/.test(w) || cur.length === 3 || i === words.length - 1) { groups.push(cur); cur = []; } });
  const grp = groups.filter(gr => times[gr[0]] <= t).pop() || groups[0];
  g.font = '900 72px Mont';
  const list = grp.map(i => words[i].replace(/[,.!?:]+$/, '').toUpperCase()), ws = list.map(w => g.measureText(w).width);
  const sp = 24, tw = ws.reduce((a, b) => a + b, 0) + sp * (list.length - 1), fit = Math.min(1, 980 / tw);
  let x = 540 - tw * fit / 2;
  list.forEach((w, j) => { const i = grp[j], on = t >= times[i] && t < (times[i + 1] ?? 1e9);
    txt(w, x + ws[j] * fit / 2, 1500, 72 * fit, on ? YEL : WHT, { font: 'Mont', stroke: 18, scale: on ? 1.08 : 1 });
    x += (ws[j] + sp) * fit; });
}
function overlay(t) {
  const sh = g.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, 'rgba(3,5,18,.7)'); sh.addColorStop(.28, 'rgba(3,5,18,0)'); sh.addColorStop(.7, 'rgba(3,5,18,0)'); sh.addColorStop(1, 'rgba(3,5,18,.8)');
  g.fillStyle = sh; g.fillRect(0, 0, W, H);
  if (t < T.mystery) {
    txt('¿ADIVINÁS', 540, 620, 220, WHT, { stroke: 20, scale: .8 + .2 * pop((t + .2) / .35) });
    txt('EL GOL?', 540, 870, 270, YEL, { stroke: 24, scale: .7 + .3 * pop(t / .4), rot: -.03 });
    chip('PARTE 1 DE 5', 1100, t, .5);
  } else if (t < T.reveal) {
    txt('¿QUIÉN LO HIZO?', 540, 250, 130, WHT, { stroke: 14 });
    chip('AÑO 1981', 390, t, VO.clue, BLUE, YEL);
    chip('LA BOMBONERA', 490, t, VO.clue + .85, BLUE, YEL);
    chip('NOCHE DE LLUVIA', 590, t, VO.clue + 1.75, BLUE, YEL);
    if (t >= T.count) { const n = 3 - Math.floor(t - T.count), f = (t - T.count) % 1;
      g.save(); g.strokeStyle = CYAN; g.lineWidth = 16; g.beginPath(); g.arc(540, 1150, 190, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - f)); g.stroke(); g.restore();
      txt(String(n), 540, 1160, 300, YEL, { stroke: 22, scale: 1.45 - .45 * pop(f / .3) }); }
  } else if (t < T.replay) {
    const k = t - T.reveal;
    txt('DIEGO', 540, 270, 190, WHT, { stroke: 18, scale: pop(k / .3) });
    if (k > .12) txt('MARADONA', 540, 460, 240, YEL, { stroke: 24, scale: pop((k - .12) / .3) });
    chip('BOCA 1981  ·  CAMISETA 10', 1330, t, T.reveal + .5, BLUE, YEL);
  } else if (t < T.goal) {
    chip('BOCA  2 - 0  RIVER', 170, t, T.replay, 'rgba(8,12,32,.82)', WHT, 40);
    if (t < T.cross) chip('CÓRDOBA CRUZA LA CANCHA', 290, t, T.replay + .3, BLUE, YEL);
    else if (t < T.control - .15) txt('EL CENTRO', 540, 310, 140, WHT, { stroke: 16, scale: pop((t - T.cross) / .25) });
    else if (t < T.shot - .55) txt(t < VO.control + 1 ? 'LA BAJA' : '¡FILLOL AL PISO!', 540, 310, 140, YEL, { stroke: 16, scale: pop((t - (t < VO.control + 1 ? T.control - .15 : VO.control + 1)) / .25) });
    else txt('Y DEFINE...', 540, 310, 150, WHT, { stroke: 16, scale: pop((t - T.shot + .55) / .25) });
  } else if (t < T.end) {
    const k = t - T.goal, big = 1 - prog(t, T.celebrate + .9, T.celebrate + 1.4);
    const j = (rnd(Math.floor(t * 30)) - .5) * 26 * Math.max(0, 1 - k / 1.8);
    if (big > 0) { txt('¡GOOOL!', 540 + j, mix(700, 620, prog(t, T.goal, T.celebrate)) - j, 380, YEL, { stroke: 34, scale: (.3 + .7 * pop(k / .35)) * (1 + .03 * Math.sin(t * 20)), alpha: big, rot: -.05 }); }
    if (t > T.celebrate + 1.2) { const s = pop((t - T.celebrate - 1.2) / .35);
      g.save(); g.translate(540, 300); g.scale(s, s);
      g.fillStyle = BLUE; g.beginPath(); g.roundRect(-450, -100, 900, 200, 30); g.fill(); g.fillStyle = YEL; g.fillRect(-450, 86, 900, 14); g.restore();
      txt('BOCA 3 - 0 RIVER', 540, 278, 118, WHT, { scale: s });
      txt('10 DE ABRIL DE 1981', 540, 362, 36, YEL, { font: 'Mont', scale: s }); }
  } else {
    txt('¿LO SACASTE', 540, 270, 170, WHT, { stroke: 18, scale: pop((t - T.end) / .3) });
    txt('ANTES?', 540, 450, 210, YEL, { stroke: 22, scale: pop((t - T.end - .12) / .3) });
    chip('COMENTÁ CUÁNDO TE DISTE CUENTA', 1290, t, T.end + .7, YEL, BLUE, 40);
    chip('SEGUIME PARA LA PARTE 2', 1400, t, T.end + 1.3);
  }
  for (const k of ['clue', 'run', 'control', 'shot', 'score']) caption(k, t);
  g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, 0, W, 10); g.fillStyle = YEL; g.fillRect(0, 0, W * t / TL.total, 10);
}
window.renderFrame = (n, sub = 3) => {
  const t = n / 30;
  for (let i = 0; i < sub; i++) { draw(t + i * .5 / 30 / sub); g.globalAlpha = 1 / (i + 1); g.drawImage(renderer.domElement, 0, 0); g.globalAlpha = 1; }
  overlay(t);
  return out.toDataURL('image/jpeg', .95).slice(23);
};
window.TOTAL = TL.total; window.ready = true;
