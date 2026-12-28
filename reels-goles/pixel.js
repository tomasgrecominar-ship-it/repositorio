import * as THREE from 'three';
import { loadPlayers, makeAthlete, DATA, RIM } from './players.js';

// Reel estilo videojuego pixelado: se dibuja en 270x480 y se agranda x4 sin suavizado
const LW = 270, LH = 480, W = 1080, H = 1920, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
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
renderer.setSize(LW, LH);
const camera = new THREE.PerspectiveCamera(26, LW / LH, .1, 600);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x14122a);
scene.add(new THREE.HemisphereLight(0xffffff, 0x6a7a5a, 1.9));
const sun = new THREE.DirectionalLight(0xfff0d0, 1.5); sun.position.set(-8, 14, 10); scene.add(sun);
RIM.value.set(0x000000);
function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; return t; }
const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o });
const solid = color => new THREE.MeshBasicMaterial({ color });
await (await new FontFace('Anton', 'url(/fonts/anton.woff2)').load()); document.fonts.add(await new FontFace('Anton', 'url(/fonts/anton.woff2)').load());

/* ---------- contorno negro de 1 pixel ---------- */
const RES = { value: new THREE.Vector2(LW, LH) };
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x120d16, side: THREE.BackSide });
OUTLINE.onBeforeCompile = s => { s.uniforms.res = RES; s.vertexShader = 'uniform vec2 res;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec3 nv = normalize(normalMatrix * objectNormal);
  vec2 nd = (projectionMatrix * vec4(nv, 0.)).xy; nd = length(nd) > 1e-5 ? normalize(nd * res) : vec2(0.);
  gl_Position.xy += nd * (2. / res) * 0.9 * gl_Position.w;`); };
// MeshBasic solo calcula la normal con huesos: en mallas comunes hay que declararla
OUTLINE.defines = { USE_ENVMAP_NORMAL: 1 };
const OUTLINE_STATIC = OUTLINE.clone(); OUTLINE_STATIC.onBeforeCompile = s => { s.uniforms.res = RES; s.vertexShader = 'uniform vec2 res;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec3 nv = normalize(normalMatrix * normal);
  vec2 nd = (projectionMatrix * vec4(nv, 0.)).xy; nd = length(nd) > 1e-5 ? normalize(nd * res) : vec2(0.);
  gl_Position.xy += nd * (2. / res) * 0.9 * gl_Position.w;`); };

/* ---------- cancha ---------- */
const PX = 12; // pixeles de textura por metro
const pitch = new THREE.Mesh(new THREE.PlaneGeometry(76, 116), flat(ctex(76 * PX, 116 * PX, (g, w, h) => {
  const X = x => Math.round((x + 38) * PX), Z = z => Math.round((z + 8) * PX);
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#2f8c3e' : '#3fa246'; g.fillRect(0, Z(-8 + i * 5), w, 5 * PX); }
  for (let i = 0; i < 9000; i++) { const x = Math.floor(rnd(i + 1) * w / 2) * 2, y = Math.floor(rnd(i + 2) * h / 2) * 2;
    g.fillStyle = rnd(i) > .5 ? '#27793a' : '#50b556'; g.fillRect(x, y, 2, 2); if (i % 5 === 0) { g.fillRect(x - 2, y - 2, 2, 2); g.fillRect(x + 2, y - 2, 2, 2); } }
  g.fillStyle = '#f2f6ea';
  const L = (x0, z0, x1, z1) => g.fillRect(X(Math.min(x0, x1)) - 1, Z(Math.min(z0, z1)) - 1, Math.abs(x1 - x0) * PX + 3, Math.abs(z1 - z0) * PX + 3);
  const rect = (x0, z0, x1, z1) => { L(x0, z0, x1, z0); L(x0, z1, x1, z1); L(x0, z0, x0, z1); L(x1, z0, x1, z1); };
  rect(-34, 0, 34, 105); rect(-20.16, 0, 20.16, 16.5); rect(-9.16, 0, 9.16, 5.5); L(-34, 52.5, 34, 52.5);
  const arc = (cx, cz, r, a0, a1) => { for (let a = a0; a <= a1; a += .006) g.fillRect(X(cx + Math.cos(a) * r) - 1, Z(cz + Math.sin(a) * r) - 1, 3, 3); };
  arc(0, 52.5, 9.15, 0, 6.29); arc(0, 11, 9.15, .65, Math.PI - .65); g.fillRect(X(0) - 3, Z(11) - 3, 7, 7);
}))); pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0, 50); scene.add(pitch);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), solid(0x1f6b38)); floor.rotation.x = -Math.PI / 2; floor.position.y = -.05; scene.add(floor);

/* ---------- carteles y tribunas de bloques ---------- */
const boardTex = (text, fg) => ctex(192, 20, (g, w, h) => { g.fillStyle = '#6d1220'; g.fillRect(0, 0, w, h); g.fillStyle = '#420a14'; g.fillRect(0, h - 3, w, 3); g.fillStyle = '#c8385a'; g.fillRect(0, 0, w, 2);
  g.font = '15px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#12061a'; g.fillText(text, w / 2 + 1, h / 2 + 2); g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 1); });
const BOARDS = [boardTex('PIXEL GOLES', '#ffc21c'), boardTex('TU MARCA ACÁ', '#eef0ff'), boardTex('LA BOMBONERA 1981', '#ffc21c')].map(t => flat(t, { side: THREE.DoubleSide }));
const board = (x, z, ry, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 1.3), BOARDS[i % 3]); m.position.set(x, .65, z); m.rotation.y = ry; scene.add(m); };
for (let i = -3; i <= 3; i++) board(i * 11.5, -5.5, 0, i + 6);
for (let i = 0; i < 10; i++) { board(-36, i * 11.5 - 1, Math.PI / 2, i); board(36, i * 11.5 - 1, -Math.PI / 2, i + 1); }
const seats = [];
function stand(origin, along, back, len, rows) {
  const ry = Math.atan2(-along.z, along.x);
  for (let r = 0; r < rows; r++) {
    const c = origin.clone().addScaledVector(back, r * .85), y = .7 + r * .7;
    const step = new THREE.Mesh(new THREE.BoxGeometry(len, .72, .85), solid(r % 2 ? 0x241f45 : 0x1b1736)); step.position.copy(c).setY(y - .5); step.rotation.y = ry; scene.add(step);
    const n = Math.floor(len / .6);
    for (let i = 0; i < n; i++) seats.push({ p: c.clone().addScaledVector(along, (i / n - .5) * len).setY(y), ry });
  }
}
stand(V(0, 0, -7), V(1, 0, 0), V(0, 0, -1), 86, 24);
stand(V(-38, 0, 46), V(0, 0, 1), V(-1, 0, 0), 112, 22);
stand(V(38, 0, 46), V(0, 0, 1), V(1, 0, 0), 112, 22);
const inst = (geo, n) => { const m = new THREE.InstancedMesh(geo, solid(0xffffff), n); m.frustumCulled = false; scene.add(m); return m; };
const torso = inst(new THREE.BoxGeometry(.46, .46, .3), seats.length), head = inst(new THREE.BoxGeometry(.3, .32, .28), seats.length), hair = inst(new THREE.BoxGeometry(.32, .12, .3), seats.length);
{ const c = new THREE.Color(); const shirts = [0x192874, 0x1f2f86, 0x192874, 0x1b1f2d, 0xc08f18, 0x2036a0, 0x1a1825], skins = [0x8f5939, 0x6e402a, 0xb0764f, 0x613425], hairs = [0x1c120e, 0x3a2416, 0x120d0c];
  seats.forEach((s, i) => { torso.setColorAt(i, c.set(shirts[Math.floor(rnd(i + 7) * shirts.length)])); head.setColorAt(i, c.set(skins[Math.floor(rnd(i + 3) * 4)])); hair.setColorAt(i, c.set(hairs[i % 3])); }); }
const d = new THREE.Object3D();
function crowd(t, excite) {
  const f = Math.floor(t * 10) / 10; // la hinchada se anima a 10 cuadros por segundo
  seats.forEach((s, i) => { const j = excite > .5 ? Math.max(0, Math.sin(f * 13 + rnd(i) * 7)) * .34 : (rnd(i + Math.floor(f * 3 + rnd(i) * 5)) < .08 ? .12 : 0);
    d.rotation.set(0, s.ry, 0); d.position.set(s.p.x, s.p.y + .2 + j, s.p.z); d.updateMatrix(); torso.setMatrixAt(i, d.matrix);
    d.position.y += .39; d.updateMatrix(); head.setMatrixAt(i, d.matrix); d.position.y += .2; d.updateMatrix(); hair.setMatrixAt(i, d.matrix); });
  torso.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = hair.instanceMatrix.needsUpdate = true;
}

/* ---------- arco y red ---------- */
const white = solid(0xf6f7ff);
const rod = (a, b, r = .08) => { const dv = b.clone().sub(a); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dv.length(), 8), white);
  m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), dv.normalize()); m.add(new THREE.Mesh(m.geometry, OUTLINE_STATIC)); scene.add(m); };
rod(V(-3.66, 0, 0), V(-3.66, 2.44, 0)); rod(V(3.66, 0, 0), V(3.66, 2.44, 0)); rod(V(-3.7, 2.44, 0), V(3.7, 2.44, 0));
for (const x of [-3.66, 3.66]) { rod(V(x, 2.44, 0), V(x, 1.9, -1.8), .03); rod(V(x, 1.9, -1.8), V(x, 0, -2), .03); }
const netBase = [];
{ const seg = (a, b) => { for (let i = 0; i < 12; i++) netBase.push(a.clone().lerp(b, i / 12), a.clone().lerp(b, (i + 1) / 12)); };
  for (let x = -3.66; x <= 3.67; x += .366) { seg(V(x, 0, -2), V(x, 1.9, -1.8)); seg(V(x, 1.9, -1.8), V(x, 2.44, 0)); }
  for (let j = 0; j <= 6; j++) seg(V(-3.66, j * .316, -2 + j * .033), V(3.66, j * .316, -2 + j * .033));
  for (let j = 1; j <= 4; j++) seg(V(-3.66, mix(1.9, 2.44, j / 5), mix(-1.8, 0, j / 5)), V(3.66, mix(1.9, 2.44, j / 5), mix(-1.8, 0, j / 5)));
  for (const x of [-3.66, 3.66]) for (let j = 1; j < 7; j++) seg(V(x, j * .32, 0), V(x, j * .3, -2 + j * .03)); }
const netGeo = new THREE.BufferGeometry().setFromPoints(netBase);
scene.add(new THREE.LineSegments(netGeo, new THREE.LineBasicMaterial({ color: 0xe6ecff })));
function bulge(k) { const a = netGeo.attributes.position;
  netBase.forEach((v, i) => { const w = Math.exp(-((v.x + 1.9) ** 2 + (v.y - .6) ** 2) / 1.7) * (v.z < -.4 ? 1 : 0); a.setXYZ(i, v.x, v.y, v.z - w * k * 1.9); }); a.needsUpdate = true; }
/* ---------- jugadores ---------- */
await loadPlayers();
const shadowTex = ctex(16, 16, g => { g.fillStyle = 'rgba(8,40,18,.55)'; for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) if ((x - 7.5) ** 2 + (y - 7.5) ** 2 < 56) g.fillRect(x, y, 1, 1); });
const mk = o => { const a = makeAthlete(scene, o);
  a.holder.traverse(x => { if (x.isSkinnedMesh && x.material.side === THREE.BackSide) x.material = OUTLINE; });
  a.bone('Head').scale.setScalar(1.16);
  a.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .8), flat(shadowTex, { transparent: true, depthWrite: false })); a.shadow.rotation.x = -Math.PI / 2; scene.add(a.shadow);
  return a; };
const maradona = mk({ kit: 'boca', num: '10', style: 'curls', height: .875, bulk: 1.05, skin: 0xc4855c });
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
    dive = 0;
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
  const net = V(-1.9, .6, -1.6);
  if (P < 6.85) { const k = (P - 6.35) / .5; const v = shoot.clone().lerp(net, k); v.y += Math.sin(Math.PI * k) * .4; return v; }
  const k = clamp((P - 6.85) / .55); return net.clone().lerp(V(-1.8, .15, -1.3), ease(k));
}
/* ---------- pelota, estela punteada, flechas ---------- */
const ball = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 12), new THREE.MeshToonMaterial({ map: ctex(32, 16, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 16); g.fillStyle = '#20243a';
  for (const [x, y] of [[2, 2], [12, 7], [22, 3], [28, 10], [6, 11], [18, 12]]) { g.fillRect(x, y, 3, 3); g.fillRect(x + 1, y - 1, 1, 5); g.fillRect(x - 1, y + 1, 5, 1); } }) }));
ball.add(new THREE.Mesh(ball.geometry, OUTLINE_STATIC)); scene.add(ball);
const ballShadow = new THREE.Mesh(new THREE.PlaneGeometry(.4, .3), flat(shadowTex, { transparent: true, depthWrite: false })); ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);
const dots = Array.from({ length: 22 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(.085, .085, .085), solid(0xffffff)); scene.add(m); return m; });
const padTex = (bg, fg) => ctex(24, 24, g => { g.fillStyle = bg; g.fillRect(0, 0, 24, 24); g.strokeStyle = fg; g.lineWidth = 3;
  for (const o of [3, 11]) { g.beginPath(); g.moveTo(o + 7, 4); g.lineTo(o, 12); g.lineTo(o + 7, 20); g.stroke(); } g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.strokeRect(.5, .5, 23, 23); });
const PADS = [padTex('#7bd86a', '#eafff0'), padTex('#ffd23a', '#2a1600'), padTex('#ff8a1f', '#2a0c00'), padTex('#ff4b30', '#fff2d0')];
const pads = PADS.map(map => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.85, .85), flat(map, { transparent: true })); m.rotation.order = 'YXZ'; scene.add(m); return m; });
// chispas al entrar la pelota
const sparks = Array.from({ length: 36 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.09, .09, .09), solid([0xffe14a, 0xff8a1f, 0xffffff][i % 3])); scene.add(m); return m; });

// ondas en el piso en cada toque de la gambeta
const RCOL = [0xffffff, 0xfcd142, 0xfc8c24, 0xdb433b];
const rings = RCOL.map(c => { const m = new THREE.Mesh(new THREE.RingGeometry(.955, 1, 64, 1), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });
/* ---------- guion ---------- */
// (segundo del video, segundo de la jugada)
const PLAY = [[0, 1.25], [2.6, 3.85], [3.2, 4.45], [4.5, 5.65], [4.75, 6.05], [5.05, 6.35], [5.55, 6.85], [5.95, 7.25],
  [5.951, 4.75], [6.6, 5.0], [7.3, 5.35], [8.0, 5.7], [8.7, 6.05], [9.2, 6.3], [9.45, 6.36], [10.15, 6.5], [10.55, 6.66], [11.0, 6.95], [11.2, 7.2], [12.6, 8.5]];
const TOTAL = 12.6, ANIM = 30;
const COMBO = [[6.57, 1], [6.95, 2], [7.65, 3], [8.05, 4]];
const GOAL = 5.55;
const smoothBall = P => { const v = V(); for (let i = -4; i <= 4; i++) v.add(ballAt(clamp(P + i * .05, 0, 6.6))); return v.multiplyScalar(1 / 9).setY(0); };
const view = (target, az, el, dist) => { camera.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, target.z + Math.cos(az) * Math.cos(el) * dist); camera.lookAt(target); };
const rad = d => d * Math.PI / 180;
function direct(t, P) {
  const m = posAt(maradona, P), c = posAt(cordoba, P), h = maradona.holder.rotation.y;
  const at = (p, y = .9) => V(p.x, y, p.z);
  if (t < 2.55) { // cerca del que lleva la pelota; en el centro, plano de dos: Cordoba y Diego
    const k = prog(t, 0, 1.9), w = prog(t, 1.45, 2.0), z = prog(t, 2.05, 2.55);
    const solo = V(c.x + .9, 1.9, c.z - 1.2), dos = V((c.x + m.x) / 2, 1.2, (c.z + m.z) / 2), fin = V(m.x + .5, 1.5, m.z - 1);
    const sep = Math.hypot(c.x - m.x, c.z - m.z);
    view(solo.lerp(dos, w).lerp(fin, z), rad(mix(mix(-48, -40, k), -30, z)), rad(mix(mix(24, 34, w), 30, z)), mix(mix(mix(12.5, 15, k), 14 + sep * 1.5, w), 19, z)); }
  else if (t < 4.55) { const k = prog(t, 2.55, 3.4); view(V(mix(m.x + .5, m.x + .8, k), mix(1.5, 1.3, k), mix(m.z - 1, m.z - .8, k)), rad(mix(-30, -24, k)), rad(30), mix(19, 15, k)); }
  else if (t < 5.95) { // remate: entran Diego, Fillol de rodillas, la barrida y el arco
    const k = prog(t, 4.55, 5.15);
    view(V(mix(m.x + .8, -3.6, k), mix(1.3, 1.1, k), mix(m.z - .8, 2.6, k)), rad(mix(-24, -36, k)), rad(mix(30, 31, k)), mix(15, 23, k)); }
  else if (t < 7.55) { const k = prog(t, 5.95, 7.55); view(at(m, .95), h + Math.PI + rad(mix(52, 34, k)), rad(mix(18, 14, k)), mix(5.6, 4.5, k)); }
  else if (t < 9.2) { const k = prog(t, 7.55, 9.2); view(at(m, .85), h + Math.PI - rad(mix(62, 44, k)), rad(mix(14, 20, k)), mix(5.2, 4.3, k)); }
  else if (t < 10.15) { view(V(m.x - 1.0, 1.3, m.z - 1.4), h + rad(58), rad(18), mix(8.5, 10.5, prog(t, 9.2, 10.15))); }
  else if (t < 11.2) { const k = prog(t, 10.15, 11.2); view(V(mix(-3.2, -2.6, k), 1.5, mix(1.6, .4, k)), rad(mix(-24, -14, k)), rad(19), mix(18, 14, k)); }
  else { const k = prog(t, 11.2, TOTAL); view(at(m, 1.25), h + rad(mix(28, -12, k)), rad(mix(12, 18, k)), mix(7.2, 9, k)); } // festejo de cerca
}
/** barrida: echado hacia atras, una pierna estirada adelante y el piso levantado */
function slide(p, k) {
  if (k <= 0) return;
  const P0 = posAt(maradona, 6.35), pos = p.holder.position; p.holder.rotation.set(0, Math.atan2(P0.x - 1.4 - pos.x, P0.z - 3.2 - pos.z), 0);
  p.aim('spine_01', 'spine_02', [0, .55, -.85], k); p.aim('spine_02', 'spine_03', [0, .6, -.8], k); p.aim('neck_01', 'Head', [0, 1, .15], k);
  p.aim('thigh_r', 'calf_r', [-.1, -.12, 1], k); p.aim('calf_r', 'foot_r', [0, -.08, 1], k);
  p.aim('thigh_l', 'calf_l', [.45, -.25, .75], k); p.aim('calf_l', 'foot_l', [.1, -.3, -1], k);
  p.aim('upperarm_l', 'lowerarm_l', [.8, -.2, -.5], k); p.aim('lowerarm_l', 'hand_l', [.5, -.7, -.3], k);
  p.aim('upperarm_r', 'lowerarm_r', [-.8, .4, -.2], k); p.aim('lowerarm_r', 'hand_r', [-.5, .8, 0], k);
  p.drop(-.62 * p.height * k);
}
const turf = Array.from({ length: 30 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.09, .09, .09), solid([0x2f8c3e, 0x6fd060, 0x8a6a3a][i % 3])); scene.add(m); return m; });
function spray(P) {
  const k = (P - 6.4) / .6; const at = taranta.holder.position;
  turf.forEach((s, i) => { s.visible = k > 0 && k < 1; if (!s.visible) return; const a = rnd(i) * 6.3, u = rnd(i + 4) * 1.3;
    s.position.set(at.x + Math.cos(a) * u * k, Math.max(.03, (.3 + rnd(i + 8)) * Math.sin(Math.PI * k)), at.z + Math.sin(a) * u * k); });
}
function world(t) {
  const q = Math.floor(t * ANIM + 1e-6) / ANIM, P = linear(PLAY, q);
  for (const p of players) {
    const joy = (p === maradona || p === bocaB || p === bocaC) ? prog(P, p === maradona ? 7.0 : 7.2, p === maradona ? 7.35 : 7.7) : 0;
    act(p, P, q, joy);
    if (p === taranta) slide(p, prog(P, 6.28, 6.55));
    p.shadow.position.set(p.holder.position.x, .02, p.holder.position.z);
  }
  spray(P);
  const b = ballAt(P); ball.position.copy(b); ball.position.y += .02; ball.rotation.set(P * 11, P * 3, 0); ballShadow.position.set(b.x, .025, b.z);
  const fly = (P > 3.2 && P < 4.5) || (P > 6.36 && P < 7.0);
  dots.forEach((s, i) => { const u = P - (i + 1) * (P > 5 ? .024 : .06); s.visible = fly && u > (P > 5 ? 6.35 : 3.15); if (s.visible) { s.position.copy(ballAt(u)); s.scale.setScalar(1 - i * .025); } });
  const v = velAt(maradona, Math.min(P, 6.3)), h = Math.atan2(v.x, v.z), m = posAt(maradona, P);
  pads.forEach((pad, i) => { const on = P > 4.85 && P < 6.4 && Math.min(3, Math.floor((P - 4.85) / .37)) >= i; pad.visible = on; if (!on) return;
    const at = posAt(maradona, 4.95 + i * .37).add(V(Math.sin(h) * .75, 0, Math.cos(h) * .75)); pad.position.set(at.x, .03 + i * .002, at.z); pad.rotation.set(-Math.PI / 2, h + Math.PI / 2, 0); pad.scale.setScalar(1 + .25 * Math.max(0, 1 - (P - 4.85 - i * .37) * 6)); });
  rings.forEach((r, i) => { const a = (P - 4.85 - i * .37) / .6; r.visible = a > 0 && a < 1 && (t < 5.95 || t > 9.2 && t < 9.5); if (!r.visible) return;
    const at = posAt(maradona, 4.95 + i * .37); r.position.set(at.x, .04 + i * .002, at.z); r.scale.setScalar(.5 + a * 3.2); });
  const dg = t - GOAL; bulge(dg < 0 || t > 5.951 && t < 10.6 ? 0 : t < 5.951 ? Math.exp(-dg * 2) * Math.min(1, dg * 14) : Math.exp(-(t - 10.6) * 1.6) * Math.min(1, (t - 10.6) * 12));
  const s0 = t < 5.951 ? dg : t - 10.6;
  sparks.forEach((s, i) => { s.visible = s0 > 0 && s0 < .7; if (!s.visible) return; const a = rnd(i) * 6.3, u = rnd(i + 5) * 3.5 + 1;
    s.position.set(-1.9 + Math.cos(a) * u * s0, .6 + Math.sin(a) * u * s0 - 2.5 * s0 * s0 + s0, -1.5 + (rnd(i + 9) - .5) * s0); });
  return { P, b };
}

/* ---------- interfaz pixelada ---------- */
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const still = document.createElement('canvas'); still.width = W; still.height = H; const stl = still.getContext('2d'); stl.imageSmoothingEnabled = false;
const low = document.createElement('canvas'); low.width = LW; low.height = LH;
const g = low.getContext('2d', { willReadFrequently: true }), o = out.getContext('2d'); o.imageSmoothingEnabled = false;
const cache = new Map();
/** letras de arcade: cursiva, degrade, borde negro y bordes duros (sin suavizado) */
function sprite(text, size, c0 = '#fff36a', c1 = '#ff5a14') {
  const key = [text, size, c0, c1].join('|'); if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); x.font = `${size}px Anton`;
  const w = Math.ceil(x.measureText(text).width + size * .5 + 10), h = Math.ceil(size * 1.5 + 8); c.width = w; c.height = h;
  x.font = `${size}px Anton`; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.transform(1, 0, -.2, 1, .2 * h / 2, 0);
  x.strokeStyle = '#170a12'; x.lineWidth = Math.max(3, size * .2); x.strokeText(text, 6, h / 2 + 2); x.strokeText(text, 6, h / 2);
  const gr = x.createLinearGradient(0, h / 2 - size * .45, 0, h / 2 + size * .45); gr.addColorStop(0, c0); gr.addColorStop(.55, c0); gr.addColorStop(.56, c1); gr.addColorStop(1, c1);
  x.fillStyle = gr; x.fillText(text, 6, h / 2);
  const im = x.getImageData(0, 0, w, h); for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 110 ? 255 : 0; x.putImageData(im, 0, 0);
  cache.set(key, c); return c;
}
function put(c, x, y, k = 1, align = 0) { if (k <= 0) return; const w = Math.round(c.width * k), h = Math.round(c.height * k); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - w * align), Math.round(y - h / 2), w, h); }
const pop = x => { x = clamp(x); return x <= 0 ? 0 : 1 + 2.6 * (x - 1) ** 3 + 1.6 * (x - 1) ** 2; };
const screen = v => { const p = v.clone().project(camera); return { x: Math.round((p.x + 1) * LW / 2), y: Math.round((1 - p.y) * LH / 2), ok: p.z < 1 }; };
/** destello en estrella y aro punteado en cada remate */
function impact(t, t0, P0) {
  const a = t - t0; if (a < 0 || a > .34) return; const p = screen(ballAt(P0)); if (!p.ok) return;
  if (a < .14) { g.fillStyle = '#fcf3b3'; for (let i = 0; i < 8; i++) { const an = i * .785 + .2, r = (i % 2 ? 16 : 30) * (.5 + a * 5); for (let k = 5; k < r; k++) { const w = Math.max(1, Math.round(4 * (1 - k / r))); g.fillRect(Math.round(p.x + Math.cos(an) * k), Math.round(p.y + Math.sin(an) * k), w, w); } } g.fillStyle = '#ffffff'; g.fillRect(p.x - 4, p.y - 4, 9, 9); }
  const R = 8 + a * 120; g.fillStyle = a > .2 ? '#fc8c24' : '#fcd142';
  for (let i = 0; i < 40; i++) if (a < .08 || i % 2) g.fillRect(Math.round(p.x + Math.cos(i * .157) * R), Math.round(p.y + Math.sin(i * .157) * R * .6), 2, 2);
}
/** rayas de velocidad */
function speedLines(t, t0, t1) {
  if (t < t0 || t > t1) return; const f = Math.floor(t * 30);
  g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 16; i++) { const y = Math.floor(rnd(f * 7 + i) * LH), w = 30 + Math.floor(rnd(f + i * 13) * 90), x = Math.floor(rnd(f * 3 + i * 5) * (LW + w)) - w; g.fillRect(x, y, w, 1); }
}
/** golpes de color y papelitos en cada combo */
function comboFx(t) {
  COMBO.forEach(([t0, n]) => { const a = t - t0; if (a < 0 || a > .6) return;
    const col = ['#ffffff', '#fcd142', '#fc8c24', '#db433b'][n - 1], p = screen(posAt(maradona, linear(PLAY, t0)).setY(.1));
    g.fillStyle = col;
    if (a < .25) for (let i = -5; i <= 5; i++) { const h = Math.round((8 + rnd(n * 20 + i) * 22) * (1 - a * 4)); g.fillRect(p.x + i * 7 + 24, p.y - 26 - h, 2, h); }
    for (let i = 0; i < 26; i++) { const an = -rnd(n * 50 + i) * Math.PI, v = 50 + rnd(i + n) * 110; g.fillRect(Math.round(p.x + Math.cos(an) * v * a), Math.round(p.y - 14 + Math.sin(an) * v * a + 150 * a * a), 3, 3); }
  });
}
/** cortina diagonal a rayas: tapa el corte a la repeticion */
function wipe(t) {
  const k = (t - 5.82) / .27; if (k <= 0 || k >= 1) return;
  const cols = ['#ffffff', '#fcd142', '#14101a', '#fcd142', '#ffffff'], wd = [16, 34, 330, 34, 16], total = 430, x0 = -total - 200 + k * (LW + total + 400);
  for (let y = 0; y < LH; y += 4) { let x = x0 + Math.floor((LH - y) * .38 / 4) * 4; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(Math.round(x), y, wd[i], 4); x += wd[i]; }); }
}
const COIN = (() => { const c = document.createElement('canvas'); c.width = c.height = 11; c.dataset.k = 1; const x = c.getContext('2d');
  const px = (cx, cy, col) => { x.fillStyle = col; x.fillRect(cx, cy, 1, 1); };
  for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) { const r = Math.hypot(i - 5, j - 5); if (r < 5.4) px(i, j, r > 4.2 ? '#2a1600' : '#ffd23a'); }
  for (let a = 0; a < 11; a += .25) px(Math.round(5 + Math.cos(a) * a * .28), Math.round(5 + Math.sin(a) * a * .28), '#8a4b00'); return c; })();
function dizzy(p, t) {
  const v = p.bone('Head').getWorldPosition(V()).add(V(0, .42, 0)).project(camera); if (v.z > 1) return;
  const x = (v.x + 1) * LW / 2, y = (1 - v.y) * LH / 2, f = Math.floor(t * 12) / 12;
  for (let i = 0; i < 3; i++) { const a = f * 7 + i * 2.09; g.drawImage(COIN, Math.round(x + Math.cos(a) * 17 - 8), Math.round(y + Math.sin(a) * 6 - 8), 16, 16); }
}
function hud(t, P) {
  impact(t, 2.55, 3.15); impact(t, 5.05, 6.35); impact(t, 9.45, 6.36);
  speedLines(t, 9.45, 9.95); comboFx(t);
  const logo1 = sprite('PIXEL', 15, '#ffffff', '#cfd6ff'), logo2 = sprite('GOLES', 17);
  put(logo1, LW - 4, 18, 1, 1); put(logo2, LW - 4, 33, 1, 1);
  if (t < 1.4) { const fade = 1; put(sprite('BOCA vs RIVER', 34), LW / 2, 72, (t < .1 ? 1.12 - 1.2 * t : 1) * fade, .5); put(sprite('LA BOMBONERA · 1981', 18, '#ffffff', '#dfe4ff'), LW / 2, 108, fade, .5); }
  if (P > 5.05 && (t < 5.951 || t > 10.15)) dizzy(fillol, t);
  if (t > GOAL + .15 && t < 5.9) dizzy(taranta, t);
  if (t >= 3.0 && t < 4.2 && !(t > 4.05 && Math.floor(t * 20) % 2)) {
    const line = (txt, size, t0, y) => { const a = t - t0; if (a < 0) return; const white = a < .1; put(white ? sprite(txt, size, '#ffffff', '#ffffff') : sprite(txt, size), 14, y, 1 + .6 * Math.max(0, 1 - a / .16)); };
    line('¡LA DEL', 32, 3.0, 66); line('DIEGO!', 38, 3.12, 100); }
  if (t >= 5.95 && t < 9.2) {
    if (Math.floor(t * 2.5) % 2 === 0 || t > 6.6) { g.fillStyle = '#170a12'; g.fillRect(LW - 86, 52, 13, 13); g.fillStyle = '#ff2b3a'; g.fillRect(LW - 84, 54, 9, 9); put(sprite('REPLAY', 20, '#ffffff', '#dfe4ff'), LW - 4, 59, 1, 1); }
    const c = [...COMBO].reverse().find(c => t >= c[0]);
    if (c) { const cols = [['#ffffff', '#d8dcf0'], ['#fff36a', '#ffb414'], ['#ffc21c', '#ff5a14'], ['#ff8a5c', '#e81e2a']][c[1] - 1];
      put(sprite('x' + c[1], 34, ...cols), 12, 270, 1 + .7 * Math.max(0, 1 - (t - c[0]) * 7)); }
  }
  if (t >= 9.2 && t < 10.3) put(sprite('¡PERFECTO!', 40), LW / 2, 82, pop((t - 9.2) / .2), .5);
  if (t >= 10.65 && t < 11.75) { put(sprite('¡GOLAZO!', 46), LW / 2, 82, pop((t - 10.65) / .22), .5); }
}
function compose(n) {
  const t = n / 30;
  const { P } = world(t);
  direct(t, P); camera.updateMatrixWorld();
  for (const p of players) p.holder.visible = p.shadow.visible = Math.hypot(p.holder.position.x - camera.position.x, p.holder.position.z - camera.position.z) > (t < 5.95 ? 2 : 3.2) || p === maradona;
  const dg = t > 10 ? t - 10.6 : t - GOAL; if (dg > 0 && dg < .35) { camera.position.x += (rnd(n) - .5) * .3 * (1 - dg / .35); camera.position.y += (rnd(n + 3) - .5) * .3 * (1 - dg / .35); camera.updateMatrixWorld(); }
  crowd(t, (t > GOAL && t < 5.95) || t > 10.6 ? 1 : 0);
  const near = t >= 5.95 && t < 9.2; // en el primer plano el pixel es mas grande (6 en lugar de 4)
  RES.value.set(near ? 180 : LW, near ? 320 : LH); renderer.setSize(near ? 180 : LW, near ? 320 : LH, false);
  renderer.render(scene, camera);
  g.clearRect(0, 0, LW, LH);
  hud(t, P); wipe(t);
  o.drawImage(renderer.domElement, 0, 0, W, H); o.drawImage(low, 0, 0, W, H);
}
compose(0); stl.drawImage(out, 0, 0);
/** circulo que se abre desde arriba a la derecha mostrando el primer cuadro: el video cierra en bucle */
function iris(t) {
  const k = (t - (TOTAL - .34)) / .34; if (k <= 0) return;
  const R = Math.ceil(ease(Math.min(1, k * 1.03)) * 2300), cx = 940, cy = 130;
  o.save(); o.beginPath(); o.arc(cx, cy, R, 0, 7); o.clip(); o.drawImage(still, 0, 0); o.restore();
  if (k < .93) { o.lineWidth = 28; o.strokeStyle = '#14101a'; o.beginPath(); o.arc(cx, cy, R + 26, 0, 7); o.stroke(); o.lineWidth = 22; o.strokeStyle = '#ffffff'; o.beginPath(); o.arc(cx, cy, R + 4, 0, 7); o.stroke(); }
}
window.renderFrame = n => { compose(n); iris(n / 30); return out.toDataURL('image/jpeg', .96).slice(23); };
window.TOTAL = TOTAL; window.ready = true;
