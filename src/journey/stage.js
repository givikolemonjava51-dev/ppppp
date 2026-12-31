// The 3D court. Everything is modelled in code (metres, origin under the net), so there are no model files to download.
import { lens, VIEW } from '../challenge/view.js';
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, CapsuleGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Fog, Group, HemisphereLight, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, Path, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, RepeatWrapping, RingGeometry, Scene, Shape, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer
} from 'three';

const NAVY = 0x172554, BLUE = 0x3455f5, LIME = 0xddfb42, PAPER = 0xf5f5ef, NIGHT = 0x0d1738;
const V = (x, y, z) => new Vector3(x, y, z), { lerp, clamp, smoothstep, damp } = MathUtils;
const css = c => '#' + new Color(c).getHexString();

const canvas2d = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const texture = (c, repeat) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat); } return t; };

/* ---------- light: a dark studio with one large softbox above and two narrow ones at the sides, so reflections stay calm ---------- */
function studio() {
  const s = new Scene(); s.background = new Color(0x060a1c);
  const box = (w, h, x, y, z, power, tint = 0xffffff) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(7, 4, 0, 7, 3, 7); box(1.2, 7, -7, 1, 3, 9); box(1, 6, 7, 1.5, 1, 6, 0xbfccff); box(9, 1.2, 0, -5, 5, 1.1, 0x5f78ff);
  return s;
}

/* ---------- pieces ---------- */
function courtTexture(lite) {
  const S = lite ? 72 : 144; // px per metre
  return texture(canvas2d(10 * S, 20 * S, (g, w, h) => {
    g.fillStyle = css(BLUE); g.fillRect(0, 0, w, h);
    // turf fibres and the sand that collects in it
    const n = lite ? 26000 : 120000;
    for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h, v = Math.random(); g.fillStyle = v < .5 ? 'rgba(18,30,110,.20)' : v < .88 ? 'rgba(120,150,255,.16)' : 'rgba(245,238,215,.24)'; g.fillRect(x, y, 1.2, 2 + Math.random() * 4); }
    for (let i = 0; i < 90; i++) { const x = Math.random() * w, y = Math.random() * h, r = S * (.4 + Math.random() * 1.3), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(240,232,205,.075)'); q.addColorStop(1, 'rgba(240,232,205,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.fillStyle = css(PAPER); const L = .05 * S;
    for (const z of [10 - 6.95, 10 + 6.95]) g.fillRect(0, z * S - L / 2, w, L);
    g.fillRect(w / 2 - L / 2, (10 - 6.95 - .2) * S, L, (13.9 + .4) * S);
  }));
}

function buildCourt(lite) {
  const g = new Group();
  const ground = new Mesh(new CircleGeometry(70, 48), new MeshStandardMaterial({ color: 0x0b1336, roughness: 1, envMapIntensity: .1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.03; g.add(ground);
  const turf = new Mesh(new PlaneGeometry(10, 20), new MeshStandardMaterial({ map: courtTexture(lite), roughness: .93, envMapIntensity: .3 })); turf.rotation.x = -Math.PI / 2; turf.receiveShadow = true; g.add(turf);

  // steel frame
  const steel = new MeshStandardMaterial({ color: 0x1d2b66, roughness: .5, metalness: .5 }), bars = [];
  const bar = (x, y, z, w, h, d) => bars.push([x, y, z, w, h, d]);
  for (const s of [-1, 1]) {
    for (let x = -5; x <= 5.01; x += 2) bar(x, 2, s * 10.03, .08, 4, .08);
    bar(0, 3, s * 10.03, 10, .06, .06); bar(0, 4, s * 10.03, 10.1, .07, .07); bar(0, .04, s * 10.03, 10.1, .08, .08);
    for (const e of [-1, 1]) {
      for (const z of [8, 6, 4, 2, .9]) bar(e * 5.03, z > 7 ? 2 : 1.5, s * z, .07, z > 7 ? 4 : 3, .07);
      bar(e * 5.03, 3, s * 5.45, .06, .06, 9.1); bar(e * 5.03, 4, s * 9, .06, .06, 2); bar(e * 5.03, .04, s * 5.45, .07, .07, 9.1);
    }
  }
  const frame = new InstancedMesh(new BoxGeometry(1, 1, 1), steel, bars.length), m = new Matrix4();
  bars.forEach(([x, y, z, w, h, d], i) => frame.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z))); g.add(frame);

  // glass walls and wire mesh
  const glass = new MeshStandardMaterial({ color: 0xaec4ff, transparent: true, opacity: .1, roughness: .04, metalness: .2, envMapIntensity: 1.5, side: DoubleSide, depthWrite: false });
  const wire = canvas2d(64, 64, (c) => { c.strokeStyle = '#8fa2ea'; c.lineWidth = 5; c.strokeRect(0, 0, 64, 64); });
  const mesh = (w, h) => new MeshBasicMaterial({ map: texture(wire, [w / .1, h / .1]), transparent: true, opacity: .42, side: DoubleSide, depthWrite: false });
  const pane = (w, h, x, y, z, turn, mat) => { const p = new Mesh(new PlaneGeometry(w, h), mat); p.position.set(x, y, z); if (turn) p.rotation.y = Math.PI / 2; g.add(p); };
  for (const s of [-1, 1]) {
    pane(10, 3, 0, 1.5, s * 10, 0, glass); pane(10, 1, 0, 3.5, s * 10, 0, mesh(10, 1));
    for (const e of [-1, 1]) { pane(2, 3, e * 5, 1.5, s * 9, 1, glass); pane(2, 1, e * 5, 3.5, s * 9, 1, mesh(2, 1)); pane(2, 2, e * 5, 1, s * 7, 1, glass); pane(2, 1, e * 5, 2.5, s * 7, 1, mesh(2, 1)); pane(5.1, 3, e * 5, 1.5, s * 3.45, 1, mesh(5.1, 3)); }
  }

  // net
  const net = new Mesh(new PlaneGeometry(10, .9), new MeshBasicMaterial({ map: texture(canvas2d(32, 32, c => { c.strokeStyle = '#0b1230'; c.lineWidth = 5; c.strokeRect(0, 0, 32, 32); }), [200, 18]), transparent: true, side: DoubleSide })); net.position.y = .45; g.add(net);
  const white = new MeshStandardMaterial({ color: PAPER, roughness: .7 }), dark = new MeshStandardMaterial({ color: 0x0b1230, roughness: .4, metalness: .5 });
  const tape = new Mesh(new BoxGeometry(10, .07, .02), white); tape.position.y = .9; const strap = new Mesh(new BoxGeometry(.05, .9, .022), white); strap.position.y = .45; g.add(tape, strap);
  for (const e of [-1, 1]) { const p = new Mesh(new CylinderGeometry(.045, .045, 1.05, 12), dark); p.position.set(e * 5, .52, 0); g.add(p); }

  // floodlights
  const lampMat = new MeshBasicMaterial({ color: 0xffffff, fog: false });
  const glow = texture(canvas2d(128, 128, c => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(214,224,255,.5)'); q.addColorStop(.5, 'rgba(120,150,255,.13)'); q.addColorStop(1, 'rgba(80,110,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }));
  for (const e of [-1, 1]) for (const z of [-6, 6]) {
    const front = e < 0 && z > 0, mat = front ? Object.assign(steel.clone(), { transparent: true }) : steel, lm = Object.assign(lampMat.clone(), { transparent: true }), g0 = g, one = new Group(); g0.add(one); if (front) g0.userData.front = one; else (g0.userData.lamps ??= []).push(one);
    const pole = new Mesh(new CylinderGeometry(.06, .08, 7, 10), mat); pole.position.set(e * 5.6, 3.5, z); one.add(pole);
    const lamp = new Mesh(new BoxGeometry(.7, .08, .42), lm); lamp.position.set(e * 5.3, 7, z); lamp.rotation.z = e * .42; one.add(lamp);
    const s = new Sprite(new SpriteMaterial({ map: glow, opacity: .55, blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.position.set(e * 5.2, 6.9, z); s.scale.setScalar(4.6); one.add(s);
  }
  return g;
}

function buildBall() {
  const g = new Group();
  const felt = texture(canvas2d(256, 128, (c, w, h) => { c.fillStyle = css(LIME); c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = Math.random() < .5 ? 'rgba(130,160,0,.22)' : 'rgba(255,255,220,.28)'; c.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4); } }));
  const mat = new MeshStandardMaterial({ map: felt, bumpMap: felt, bumpScale: 1.2, roughness: 1, emissive: LIME, emissiveIntensity: .16, envMapIntensity: .5 });
  const core = new Mesh(new SphereGeometry(1, 40, 28), mat); core.castShadow = true; g.add(core);
  const pts = [], a = .72, b = 1 - a, c = 2 * Math.sqrt(a * b);
  for (let i = 0; i < 90; i++) { const t = i / 90 * Math.PI * 2; pts.push(V(a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), c * Math.sin(2 * t)).normalize().multiplyScalar(1.004)); }
  g.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts, true), 180, .035, 6, true), new MeshStandardMaterial({ color: PAPER, roughness: 1 })));
  return g;
}

// Round-headed racket, 45.5 cm long, 38 mm thick: the legal maximum.
function buildRacket() {
  const g = new Group(), R = .128, cy = .12;
  const outline = new Shape(); outline.absellipse(0, cy, R, R * 1.04, 0, Math.PI * 2, false, 0);
  const holes = []; for (let r = -4; r <= 4; r++) for (let q = -5; q <= 4; q++) { const x = (q + (r & 1 ? .5 : 0)) * .0205, y = cy + r * .0185; if (Math.hypot(x, (y - cy) / 1.04) < R * .72) holes.push([x, y]); }
  holes.forEach(([x, y]) => { const h = new Path(); h.absarc(x, y, .0052, 0, Math.PI * 2, true); outline.holes.push(h); });
  const geo = new ExtrudeGeometry(outline, { depth: .03, bevelEnabled: true, bevelThickness: .004, bevelSize: .0035, bevelSegments: 3, curveSegments: 36 }); geo.translate(0, 0, -.015);
  const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2); for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / (R * 2.08) + .5; uv[i * 2 + 1] = (pos.getY(i) - cy) / (R * 2.16) + .5; } geo.setAttribute('uv', new BufferAttribute(uv, 2));
  const face = texture(canvas2d(1024, 1024, (c, w) => {
    c.fillStyle = '#10183a'; c.fillRect(0, 0, w, w);
    // carbon weave
    for (let y = 0; y < w; y += 12) for (let x = 0; x < w; x += 12) { c.fillStyle = ((x + y) / 12) & 1 ? 'rgba(130,155,255,.10)' : 'rgba(0,0,0,.18)'; c.fillRect(x, y, 12, 12); }
    c.fillStyle = css(BLUE); c.beginPath(); c.moveTo(0, 690); c.lineTo(w, 330); c.lineTo(w, w); c.lineTo(0, w); c.fill();
    c.fillStyle = css(LIME); c.beginPath(); c.moveTo(0, 660); c.lineTo(w, 300); c.lineTo(w, 330); c.lineTo(0, 690); c.fill();
    c.save(); c.translate(512, 470); c.scale(3.5, 3.5); c.translate(-50, -50); c.strokeStyle = css(PAPER); c.lineWidth = 10; c.stroke(new Path2D('M72 20H20V80H80V50H52')); c.fillStyle = css(LIME); c.beginPath(); c.arc(80, 31, 7, 0, 7); c.fill(); c.restore();
    c.fillStyle = css(PAPER); c.font = '900 92px "PWG Display", Arial Black, sans-serif'; c.textAlign = 'center'; c.fillText('GIVIKO', 512, 872);
  }));
  // the face is matt with a fine sand finish, the frame is lacquered
  const grit = texture(canvas2d(512, 512, (c, w) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, w); for (let i = 0; i < 42000; i++) { const v = Math.random() * 255 | 0; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.fillRect(Math.random() * w, Math.random() * w, 1.3, 1.3); } }), [2, 2]);
  const print = new MeshPhysicalMaterial({ map: face, bumpMap: grit, bumpScale: .5, roughness: .52, metalness: .05, clearcoat: .22, clearcoatRoughness: .5, envMapIntensity: .8 }), edge = new MeshPhysicalMaterial({ color: 0x0e163c, roughness: .34, metalness: .3, clearcoat: 1, clearcoatRoughness: .16 });
  const head = new Mesh(geo, [print, edge]); g.add(head);
  // the hollow core shows as a darker layer inside every hole
  const core = new InstancedMesh(new CylinderGeometry(.0053, .0053, .026, 12, 1, true), new MeshStandardMaterial({ color: 0xc9cfda, roughness: 1, side: DoubleSide, envMapIntensity: .25 }), holes.length), cm = new Matrix4().makeRotationX(Math.PI / 2); holes.forEach(([x, y], i) => core.setMatrixAt(i, cm.setPosition(x, y, 0))); g.add(core);
  const tubeRim = new Mesh(new TorusGeometry(R + .001, .0105, 16, 120), edge); tubeRim.scale.set(1, 1.04, 1.5); tubeRim.position.y = cy; g.add(tubeRim);
  // bumper guard over the top of the head, held by small rivets
  const guard = new Mesh(new TorusGeometry(R + .0085, .0052, 10, 80, Math.PI * .92), new MeshStandardMaterial({ color: LIME, roughness: .55 })); guard.scale.set(1, 1.04, 2.1); guard.rotation.z = Math.PI * .04; guard.position.y = cy; g.add(guard);
  // open throat and handle
  for (const e of [-1, 1]) { const c = new CatmullRomCurve3([V(e * .092, .03, 0), V(e * .066, -.012, 0), V(e * .034, -.058, 0), V(e * .009, -.1, 0)]); const t = new Mesh(new TubeGeometry(c, 32, .0135, 16), edge); t.scale.z = 1.25; g.add(t); }
  const bridge = new Mesh(new TubeGeometry(new CatmullRomCurve3([V(-.05, -.034, 0), V(0, -.022, 0), V(.05, -.034, 0)]), 20, .0085, 12), edge); bridge.scale.z = 1.5; g.add(bridge);
  // soft overgrip: overlapping turns with tiny holes
  const turns = h => canvas2d(256, 512, (c, w, H) => { c.fillStyle = h ? '#9a9a9a' : '#efeee8'; c.fillRect(0, 0, w, H); for (let y = -96; y < H + 96; y += 64) { const q = c.createLinearGradient(0, y, 14, y + 46); q.addColorStop(0, h ? '#1c1c1c' : 'rgba(40,48,84,.62)'); q.addColorStop(.16, h ? '#e6e6e6' : 'rgba(255,255,255,.5)'); q.addColorStop(1, h ? '#8a8a8a' : 'rgba(255,255,255,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(0, y + 40); c.lineTo(w, y); c.lineTo(w, y + 58); c.lineTo(0, y + 98); c.fill(); c.fillStyle = h ? '#3a3a3a' : 'rgba(60,66,96,.38)'; for (let i = 0; i < 16; i++) for (const o of [30, 44]) { c.beginPath(); c.arc(i * 16 + 8, y + 40 - i * 2.5 + o, 1.7, 0, 7); c.fill(); } } });
  const handle = new Mesh(new CylinderGeometry(.0172, .0182, .125, 32, 1), new MeshStandardMaterial({ map: texture(turns(0)), bumpMap: texture(turns(1)), bumpScale: 2.4, roughness: .9, envMapIntensity: .5 })); handle.position.y = -.146; handle.scale.z = 1.12; g.add(handle);
  const collar = new Mesh(new CylinderGeometry(.0285, .0188, .034, 32), edge); collar.position.y = -.083; collar.scale.z = .74; g.add(collar);
  const cap = new Mesh(new CylinderGeometry(.0205, .019, .013, 20), edge); cap.position.y = -.214; g.add(cap);
  const cord = new Mesh(new TubeGeometry(new CatmullRomCurve3([V(0, -.22, 0), V(.03, -.255, .012), V(.034, -.315, .02), V(0, -.35, .012), V(-.03, -.31, 0), V(-.022, -.255, -.004)], true), 60, .0026, 8, true), new MeshStandardMaterial({ color: LIME, roughness: .9 })); g.add(cord);
  g.traverse(o => { o.castShadow = o.isMesh; if (o.material) [].concat(o.material).forEach(m => { m.fog = false; }); });
  return g;
}

/* ---------- ball flights ---------- */
const flight = (stops) => { // stops: [x, y, z, peak above the higher end on the way to the next stop]
  const pts = [], cuts = [0];
  for (let i = 0; i < stops.length - 1; i++) {
    const [ax, ay, az, up = 0] = stops[i], [bx, by, bz] = stops[i + 1], n = 26, top = Math.max(ay, by) + up, seg = [];
    // parabola through both ends that peaks at `top`
    const A = Math.sqrt(Math.max(top - ay, 0)), B = Math.sqrt(Math.max(top - by, 0)), tp = A + B ? A / (A + B) : .5, k = up ? (tp > .02 ? (top - ay) / (tp * tp) : (top - by) / ((1 - tp) ** 2)) : 0;
    for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n; seg.push(V(lerp(ax, bx, t), up ? top - k * (t - tp) ** 2 : lerp(ay, by, t), lerp(az, bz, t))); }
    pts.push(...seg); cuts.push(pts.length - 1);
  }
  // real time: every leg lasts as long as gravity says, across the court the ball keeps its speed
  const secs = stops.slice(0, -1).map(([, ay, , up = 0], i) => { const by = stops[i + 1][1], top = Math.max(ay, by) + up, hop = Math.sqrt(2 * (top - ay) / 9.81) + Math.sqrt(2 * (top - by) / 9.81); return Math.max(hop, .12); }), time = secs.reduce((a, b) => a + b);
  const step = u => { let d = clamp(u, 0, 1) * time, i = 0; while (i < secs.length - 1 && d > secs[i]) d -= secs[i++]; return lerp(cuts[i], cuts[i + 1], clamp(d / secs[i], 0, 1)); };
  const at = u => { const f = step(u), a = Math.floor(f); return pts[a].clone().lerp(pts[Math.min(a + 1, pts.length - 1)], f - a); };
  return { pts, at, step, time, marks: stops.map((s, i) => [s, cuts[i]]).filter(([s], i) => i && (s[1] < .05 || Math.abs(s[2]) > 9.9)).map(([s, c]) => ({ p: s, c, floor: s[1] < .05 })) };
};
const SHOTS = {
  volley: flight([[-1.6, 1.35, 1.6, .12], [2.4, .035, -6.6, .55], [3.2, .55, -9.96, .02], [2.7, .035, -8.9]]),
  lob: flight([[-2.2, .8, 8.2, 4.6], [1.9, .035, -7.6, 1.5], [2.5, 1.1, -9.96, .05], [2.0, .035, -8.4]]),
  glass: flight([[-2.4, .9, -6.4, .9], [1.8, .035, 6.3, .95], [2.7, .85, 9.96, .1], [2.0, .62, 8.3, 2.2], [-2.6, .035, -7.2, .4], [-3.1, .3, -8.8]]),
  smash: flight([[.6, 2.75, 3.4, .02], [-1.2, .035, -5.2, 5.4], [-2.9, .035, -15.2]])
};
// where the free space is, and how our two players got to where they stand: [x, z, width, depth]
const OPEN = { net: [0, 7.7, 8.4, 3.4], back: [0, 2.6, 8.4, 3.6], split: [.4, 5, 2.6, 5] };
const PATHS = { net: [[-2.3, 7.4, -2.3, 3.3], [2.3, 7.4, 2.3, 3.3]], back: [[-2.3, 3.2, -2.3, 7.1], [2.3, 3.2, 2.3, 7.1]], split: [[-2.3, 7.4, -2.3, 3.3]] };
// how the camera leans in for each shot: added to its place and to what it looks at
const LEAN = { volley: [2.2, -2.2, -3.4, 1, .2, -2.6], lob: [0, .4, 1, 0, 1, .4], glass: [-.4, -.8, 2.2, .2, .2, 1], smash: [-.6, -1.4, -.6, 0, 1.2, -2.6] };
const FORMATION = { net: [[-2.3, 2.4], [2.3, 2.4]], back: [[-2.3, 8.1], [2.3, 8.1]], split: [[-2.3, 2.3], [2.3, 8.1]] };

/* ---------- camera: the approach, the racket, the shot lab, the view from above ---------- */
// p: position, t: target, f: fov, s: where the subject sits on wide screens (x, y as a share of the frame), n: same for narrow screens, d: slow drift while the chapter is held
const SHOT = [
  { p: [-7.5, 3.2, 21], t: [0, 1.2, 0], f: 40, s: [.1, 0], n: [0, .16], d: [0, 0, 0] },
  { p: [.1, 1.6, 9.05], t: [0, 1.48, 7.6], f: 30, s: [.2, 0], n: [0, .25], d: [0, 0, 0], w: .4 },
  { p: [-14.5, 8.6, 12.5], t: [.2, .7, .1], f: 44, s: [.17, .02], n: [0, .2], d: [0, 0, 0] },
  { p: [0, 24, 9], t: [0, 0, .4], f: 45, s: [.2, 0], n: [0, .25], d: [0, 0, 0] },
  VIEW
];

export function createStage(canvas, { lite = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = PCFShadowMap;
  let dpr = Math.min(devicePixelRatio || 1, lite ? 1.5 : 1.75); renderer.setPixelRatio(dpr);
  const scene = new Scene(); scene.background = new Color(NIGHT); scene.fog = new Fog(NIGHT, 18, 58);
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(studio(), .02).texture; scene.environmentIntensity = .55; pm.dispose();
  const cam = new PerspectiveCamera(40, 1, .1, 140);
  scene.add(new HemisphereLight(0xc9d6ff, 0x1a2a78, .95));
  const key = new DirectionalLight(0xffffff, 2.1); key.position.set(-7, 13, 7); key.castShadow = !lite; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 13, bottom: -13, far: 34 }); key.shadow.bias = -.0006; key.shadow.radius = 4; scene.add(key);

  const court = buildCourt(lite), ball = buildBall(); scene.add(court, ball);
  const blob = texture(canvas2d(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(5,10,40,.62)'); q.addColorStop(1, 'rgba(5,10,40,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }));
  const flat = (geo, mat, y = .012) => { const m = new Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
  const basic = (color, opacity = 1, o = {}) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide, ...o });
  const ballShadow = flat(new PlaneGeometry(1, 1), basic(0xffffff, 1, { map: blob })); scene.add(ballShadow);

  // the racket turns to the part being explained and follows a drag
  const racket = buildRacket(), pivot = new Group(); pivot.position.set(0, 1.52, 7.6); racket.position.y = -.03; racket.scale.setScalar(1.5); pivot.add(racket); scene.add(pivot);
  const rim = new PointLight(0x6f8bff, 9, 7); rim.position.set(1.5, 2.6, 6.2); scene.add(rim);
  // part: [turn, closer, up], the point its marker sits on
  const PART = { home: [[.05, -.42, .1], -.26, .03], shape: [[.04, -.28, 0], .1, -.09, [0, .15, .02]], holes: [[.1, -.72, .06], .46, -.17, [.062, .2, .02]], frame: [[.06, 1.18, .05], .3, -.12, [-.136, .13, 0]], grip: [[-.12, .4, .12], .36, .2, [0, -.15, .02]], strap: [[-.14, .5, .24], .16, .3, [.034, -.3, .02]] };

  const numeral = n => texture(canvas2d(96, 96, c => { c.fillStyle = css(PAPER); c.beginPath(); c.arc(48, 48, 44, 0, 7); c.fill(); c.fillStyle = css(NAVY); c.font = '800 56px "PWG Display", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 48, 51); }));
  // shot lab: flight lines
  const lines = {}; for (const [k, f] of Object.entries(SHOTS)) {
    const geo = new TubeGeometry(new CatmullRomCurve3(f.pts, false, 'centripetal'), 260, .035, 8), g = new Group(), tube = new Mesh(geo, new MeshBasicMaterial({ color: LIME, transparent: true })); tube.userData.n = geo.index.count; g.add(tube);
    // every touch gets a number: floor touches a ring on the court, glass touches a ring on the wall
    g.userData.rings = f.marks.map((b, i) => { const r = new Group(), ring = new Mesh(new RingGeometry(.2, .27, 40), basic(b.floor ? PAPER : LIME)), n = new Sprite(new SpriteMaterial({ map: numeral(i + 1), transparent: true, depthTest: false })); if (b.floor) ring.rotation.x = -Math.PI / 2; r.position.set(b.p[0], Math.max(b.p[1], .02), b.p[2]); n.position.y = .8; n.scale.setScalar(.95); r.add(ring, n); r.userData.at = b.c; g.add(r); return r; });
    scene.add(g); lines[k] = { g, tube, f };
  }

  // tactics: our pair and the space they cover
  const pair = new Group(); scene.add(pair);
  const men = [0, 1].map(() => { const g = new Group(); g.add(flat(new CircleGeometry(2.35, 56), basic(PAPER, .2), .016), flat(new RingGeometry(2.29, 2.35, 64), basic(PAPER, .75), .018), flat(new CircleGeometry(.42, 36), basic(LIME), .03)); pair.add(g); return g; });
  // free space: a hatched lime field. Movement: an arrow behind each player
  const hatch = texture(canvas2d(64, 64, c => { c.strokeStyle = css(LIME); c.lineWidth = 9; for (const o of [-64, 0, 64]) { c.beginPath(); c.moveTo(o, 64); c.lineTo(o + 64, 0); c.stroke(); } }), [1, 1]);
  const zone = new Group(), field = flat(new PlaneGeometry(1, 1), basic(0xffffff, .5, { map: hatch }), .022), tint = flat(new PlaneGeometry(1, 1), basic(LIME, .13), .02); zone.add(field, tint); scene.add(zone);
  const arrows = [0, 1].map(() => { const g = new Group(), mat = basic(PAPER, .95), body = flat(new PlaneGeometry(.13, 1), mat, .034), tip = flat(new CircleGeometry(.32, 3), mat, .034); tip.rotation.z = Math.PI / 2; g.add(body, tip); g.userData = { body, tip }; scene.add(g); return g; });
  for (const [x, z] of [[-2.2, -7.6], [2.2, -7.6]]) { const m = flat(new CircleGeometry(.4, 36), basic(NAVY), .03), r = flat(new RingGeometry(.4, .47, 40), basic(PAPER), .031); m.position.set(x, .03, z); r.position.set(x, .031, z); pair.add(m, r); }

  // the challenge: four players, targets and the flights of src/challenge. Its state is only read here
  const duel = new Group(); duel.visible = false; scene.add(duel);
  const skin = [LIME, LIME, PAPER, PAPER].map(c => new MeshStandardMaterial({ color: c, roughness: .7, envMapIntensity: .4, transparent: true })), torso = new CapsuleGeometry(.25, .62, 6, 18), skull = new SphereGeometry(.2, 22, 16);
  const four = skin.map((m, i) => { const g = new Group(), a = new Mesh(torso, m), b = new Mesh(skull, m); a.position.y = .62; b.position.y = 1.42; a.castShadow = b.castShadow = true; g.add(a, b, flat(new PlaneGeometry(1.5, 1.5), basic(0xffffff, .9, { map: blob }), .014)); if (!i) g.add(flat(new RingGeometry(.6, .72, 48), basic(LIME), .03)); duel.add(g); return g; });
  const aims = [0, 1, 2].map(() => { const g = new Group(); g.add(flat(new RingGeometry(.54, .64, 44), basic(LIME), .036), flat(new CircleGeometry(.54, 40), basic(LIME, .26), .035)); duel.add(g); return g; });
  const wires = new Map(), lay = l => { let m = wires.get(l); if (!m) { const geo = new TubeGeometry(new CatmullRomCurve3(l.f.pts.map(q => V(...q)), false, 'centripetal'), 160, .045, 8); m = new Mesh(geo, new MeshBasicMaterial({ color: l.ours ? LIME : PAPER, transparent: true })); m.userData.n = geo.index.count; duel.add(m); wires.set(l, m); } return m; };
  function drawDuel(a) {
    const d = S.play; duel.visible = !!d && a > .01; if (!duel.visible) return;
    four.forEach((g, i) => { g.position.set(d.men[i][0], 0, d.men[i][1]); }); skin.forEach(m => { m.opacity = a; });
    aims.forEach((g, i) => { const q = d.spots[i]; g.visible = !!q && q.a > .02; if (g.visible) { g.position.set(q.x, 0, q.z); g.children[0].material.opacity = q.a * a; g.children[1].material.opacity = (q.on ? .6 : .26) * q.a * a; } });
    for (const [l, m] of wires) if (!d.lines.includes(l)) { duel.remove(m); m.geometry.dispose(); m.material.dispose(); wires.delete(l); }
    d.lines.forEach(l => { const m = lay(l); m.geometry.setDrawRange(0, Math.floor(m.userData.n / 48 * l.k) * 48); m.material.opacity = a * (l.dim ? .35 : 1); });
  }

  const S = { play: null, p: 0, q: 0, shot: 'volley', form: 'net', part: 'home', spin: 0, spinV: 0, tilt: 0, tiltV: 0, zoneT: 0, wake: 0, rally: 0, lean: [0, 0, 0, 0, 0, 0], drag: false, shotT: 0, mx: 0, my: 0, cx: 0, cy: 0, time: 0, full: false };
  let W = 1, H = 1;
  const near = (i, w = .62) => 1 - smoothstep(Math.abs(S.p - i), w * .45, w); // how present chapter i is
  const show = (o, a) => { o.visible = a > .004; if (o.visible) o.traverse(m => { if (m.material && !Array.isArray(m.material)) { m.material.userData.o ??= m.material.opacity; m.material.opacity = m.material.userData.o * a; } }); };

  function camera(dt) {
    const i = Math.min(Math.floor(S.p), SHOT.length - 1), a = SHOT[i], b = SHOT[Math.min(i + 1, SHOT.length - 1)], u = S.p - i, e = u * u * u * (u * (u * 6 - 15) + 10);
    const slim = clamp((1.15 - W / H) / .45, 0, 1), duelK = clamp(S.p - 3, 0, 1), narrow = lerp(slim, W <= 860 ? 1 : 0, duelK), P = V(0, 0, 0), T = V(0, 0, 0);
    const pose = (s, local) => { const t = V(...s.t), p = V(...s.p).lerp(V(...(s.np || s.p)), narrow).add(V(...s.d).multiplyScalar(local)); p.sub(t).multiplyScalar(1 + narrow * (s.w ?? .18)).add(t); return [p, t]; };
    const [pa, ta] = pose(a, u > 0 ? 1 : S.q), [pb, tb] = pose(b, 0); P.lerpVectors(pa, pb, e); T.lerpVectors(ta, tb, e);
    const near2 = clamp(1 - Math.abs(S.p - 2), 0, 1) ** 2; S.lean = S.lean.map((v, n) => damp(v, LEAN[S.shot][n], 2.2, dt)); P.add(V(S.lean[0], S.lean[1], S.lean[2]).multiplyScalar(near2)); T.add(V(S.lean[3], S.lean[4], S.lean[5]).multiplyScalar(near2));
    P.y += Math.sin(e * Math.PI) * [.6, 1.4, 1.4, 1, 0][i]; // rise a little on the way, so the move reads as an arc
    S.cx = damp(S.cx, S.mx, 3, dt); S.cy = damp(S.cy, S.my, 3, dt); const reach = P.distanceTo(T) * .022; P.x += S.cx * reach; P.y -= S.cy * reach * .6;
    cam.position.copy(P); cam.lookAt(T);
    const angle = s => lerp(s.f, s.nf || s.f, narrow), base = lerp(angle(a), angle(b), e); cam.fov = Math.min(2 * Math.atan(Math.tan(base * Math.PI / 360) * lerp(Math.max(1, 1.02 / (W / H)), lens(W, H), duelK)) * 180 / Math.PI, 74); cam.aspect = W / H;
    const sx = lerp(lerp(a.s[0], b.s[0], e), lerp(a.n[0], b.n[0], e), narrow), sy = lerp(lerp(a.s[1], b.s[1], e), lerp(a.n[1], b.n[1], e), narrow);
    cam.setViewOffset(W, H, -sx * W, sy * H, W, H);
  }

  function frame(dt) {
    S.time += dt; const t = S.time, a0 = near(1, .5), a1 = near(2), a2 = near(3), a3 = near(4), pos = V(0, 0, 0); let r = .16;
    camera(dt); show(pair, a2); show(court.userData.front, 1 - smoothstep(S.p, .1, .5)); court.userData.lamps.forEach(l => show(l, 1 - Math.max(a0, a2, a3))); drawDuel(a3); const now = performance.now() / 1000; S.wake += Math.min(now - (S.now ?? now), 1); S.now = now;
    // around the racket the court sinks into the dark, so nothing competes with it
    pivot.visible = a0 > .004; rim.intensity = 5 * a0; scene.fog.near = lerp(18, 0, a0); scene.fog.far = lerp(58, .9, a0);
    if (pivot.visible) {
      const [g, z, y] = PART[S.part];
      if (!S.drag) { const f = Math.exp(-dt * 2.4); S.spinV *= f; S.tiltV *= f; S.spin += S.spinV * dt; S.tilt = clamp(S.tilt + S.tiltV * dt, -.9, .9); }
      const sway = Math.sin(t * .9) * .07 * Math.exp(-S.wake * .35), k = S.drag ? 22 : 4.5; // settles by itself, no endless motion
      pivot.rotation.set(damp(pivot.rotation.x, g[0] + S.tilt, k, dt), damp(pivot.rotation.y, g[1] + S.spin + sway, k, dt), damp(pivot.rotation.z, g[2], 4.5, dt)); pivot.position.z = damp(pivot.position.z, 7.6 + z, 3.6, dt); pivot.position.y = damp(pivot.position.y, 1.5 + y, 3.6, dt);
    }
    if (S.p < 1.5) { pos.set(.34, 1.3, 7.2); r = .0001; }
    else if (S.p < 2.5) {
      const L = lines[S.shot]; if (S.p > 1.8) S.shotT += dt / (L.f.time * 1.35); const k = S.full ? 1 : clamp(S.shotT, 0, 1), c = L.f.step(k); pos.copy(L.f.at(k)); r = .13;
      for (const [n, l] of Object.entries(lines)) l.g.visible = n === S.shot && a1 > .01;
      L.tube.geometry.setDrawRange(0, Math.floor(L.tube.userData.n / 48 * c / (L.f.pts.length - 1)) * 48); L.tube.material.opacity = a1;
      L.g.userData.rings.forEach(q => { const on = c >= q.userData.at - .5, e = damp(q.userData.e || 0, on ? 1 : 0, 9, dt); q.userData.e = S.full ? 1 : e; q.scale.setScalar(.6 + q.userData.e * .7); q.children.forEach(m => { m.material.opacity = q.userData.e * a1; }); });
    } else if (S.p > 3.5) { if (S.play) pos.set(...S.play.ball); r = .17; }
    else {
      // the ball crosses the net three times and rests: enough to see who it goes to
      if (S.rally < 3) S.rally = Math.min(3, S.rally + dt * .55); const u = Math.abs((S.rally + 1) % 2 - 1), f = FORMATION[S.form], to = S.form === 'split' ? V(.4, .2, 5) : V(men[1].position.x * .5, .9, f[0][1] - .4); pos.lerpVectors(V(2.2, .8, -7.2), to, u); pos.y += Math.sin(u * Math.PI) * 1.6; r = .2;
    }
    if (a1 < .01) for (const l of Object.values(lines)) l.g.visible = false;
    ball.visible = ballShadow.visible = S.p > 1.4; ball.position.lerp(pos, 1 - Math.exp(-dt * (S.p % 1 > .02 && S.p % 1 < .98 ? 9 : 40))); ball.scale.setScalar(damp(ball.scale.x, r, 7, dt)); if (S.shotT < 1 || S.rally < 3) { ball.rotation.x += dt * 2.2; ball.rotation.z += dt * 1.1; }
    ballShadow.position.set(ball.position.x, .013, ball.position.z); ballShadow.scale.setScalar(ball.scale.x * (2.6 + ball.position.y * .5)); ballShadow.material.opacity = clamp(1 - ball.position.y / 5, 0, .9);
    FORMATION[S.form].forEach(([x, z], i) => { men[i].position.x = damp(men[i].position.x, x, 3.2, dt); men[i].position.z = damp(men[i].position.z, z, 3.2, dt); });
    S.zoneT = damp(S.zoneT, 1, 3, dt); const [zx, zz, zw, zd] = OPEN[S.form], za = a2 * S.zoneT; zone.visible = za > .01; zone.position.set(zx, 0, zz); for (const m of [field, tint]) m.scale.set(zw, zd, 1); hatch.repeat.set(zw / .8, zd / .8); field.material.opacity = .5 * za; tint.material.opacity = .13 * za;
    arrows.forEach((g, i) => { const w = PATHS[S.form][i]; g.visible = !!w && za > .01; if (!w) return; const [x, z0, , z1] = w, grow = lerp(z0, z1, S.zoneT), { body, tip } = g.userData; body.scale.y = Math.max(Math.abs(grow - z0), .01); body.position.set(x, .034, (z0 + grow) / 2); tip.position.set(x, .034, grow); tip.rotation.z = z1 < z0 ? Math.PI / 2 : -Math.PI / 2; body.material.opacity = .95 * za; });
    renderer.render(scene, cam);
    if (S.play && S.p > 3.4) { cam.updateMatrixWorld(); S.play.place((x, y, z) => { const v = V(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }); }
  }

  return {
    resize(w, h) { W = w; H = h; if (lite) dpr = Math.min(dpr, Math.max(1, Math.sqrt(620000 / Math.max(1, w * h)))); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); },
    progress(p, q) { S.p = p; S.q = q; }, pointer(x, y) { S.mx = x; S.my = y; },
    play(s) { S.play = s; }, select(kind, v) { S.wake = 0; if (kind === 'shot') { S.shot = v; S.shotT = 0; for (const l of Object.values(lines)) l.g.userData.rings.forEach(q => { q.userData.e = 0; }); } if (kind === 'form') { S.form = v; S.zoneT = 0; S.rally = 0; } if (kind === 'part') { S.part = v; S.spin = S.spinV = S.tilt = S.tiltV = 0; pivot.rotation.y = MathUtils.euclideanModulo(pivot.rotation.y + Math.PI, Math.PI * 2) - Math.PI; } },
    drag(dx, dy, on) { S.drag = on; S.wake = 0; if (on) { S.spin += dx * .011; S.spinV = lerp(S.spinV, dx * .66, .5); S.tilt = clamp(S.tilt + dy * .006, -.9, .9); S.tiltV = dy * .2; } },
    turned: () => S.part !== 'home' || Math.abs(S.spin) > .08 || Math.abs(S.tilt) > .08,
    wake() { S.wake = Math.min(S.wake, 4); },
    // is anything still moving? If not, the page can stop drawing
    busy: () => S.wake < 7 || S.drag || S.p % 1 !== 0 || (S.p === 2 && S.shotT < 1.2) || (S.p === 3 && S.rally < 3) || (S.p === 4 && !!S.play?.busy),
    // where the markers go: share of the picture, and whether that side of the racket faces us
    spots() { const n = V(0, 0, 1).applyQuaternion(pivot.quaternion), back = n.z < 0; return Object.entries(PART).filter(([, d]) => d[3]).map(([id, d]) => { const [x, y, z] = d[3], v = racket.localToWorld(V(x, y, back ? -z : z)).project(cam); return [id, (v.x + 1) / 2 * W, (1 - v.y) / 2 * H, id === 'frame' || Math.abs(n.z) > .3]; }); },
    dpr(v) { if (v) { dpr = v; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); } return dpr; },
    frame, settle(sec = 4) { S.full = true; const r = renderer.render; for (let i = 0, n = sec * 30; i < n; i++) { renderer.render = i === n - 1 ? r : () => {}; frame(1 / 30); } renderer.render = r; S.full = false; },
    dispose() { renderer.dispose(); }
  };
}
