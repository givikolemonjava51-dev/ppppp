// The 3D court. Everything is modelled in code (metres, origin under the net), so there are no model files to download.
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  ExtrudeGeometry, Fog, Group, HemisphereLight, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, Path, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, PointLight, RepeatWrapping, RingGeometry, Scene, Shape, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const NAVY = 0x172554, BLUE = 0x3455f5, LIME = 0xddfb42, PAPER = 0xf5f5ef, NIGHT = 0x0d1738;
const V = (x, y, z) => new Vector3(x, y, z), { lerp, clamp, smoothstep, damp } = MathUtils;
const css = c => '#' + new Color(c).getHexString();

const canvas2d = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const texture = (c, repeat) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat); } return t; };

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
    const front = e < 0 && z > 0, mat = front ? Object.assign(steel.clone(), { transparent: true }) : steel, lm = front ? Object.assign(lampMat.clone(), { transparent: true }) : lampMat, g0 = g, one = new Group(); g0.add(one); if (front) g0.userData.front = one;
    const pole = new Mesh(new CylinderGeometry(.06, .08, 7, 10), mat); pole.position.set(e * 5.6, 3.5, z); one.add(pole);
    const lamp = new Mesh(new BoxGeometry(.7, .08, .42), lm); lamp.position.set(e * 5.3, 7, z); lamp.rotation.z = e * .42; one.add(lamp);
    const s = new Sprite(new SpriteMaterial({ map: glow, blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.position.set(e * 5.2, 6.9, z); s.scale.setScalar(4.6); one.add(s);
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
  const holes = []; for (let r = -4; r <= 4; r++) for (let q = -4; q <= 4; q++) { const x = (q + (r & 1 ? .5 : 0)) * .0205, y = cy + r * .0185; if (Math.hypot(x, (y - cy) / 1.04) < R * .72) holes.push([x, y]); }
  holes.forEach(([x, y]) => { const h = new Path(); h.absarc(x, y, .0052, 0, Math.PI * 2, true); outline.holes.push(h); });
  const geo = new ExtrudeGeometry(outline, { depth: .03, bevelEnabled: true, bevelThickness: .004, bevelSize: .0035, bevelSegments: 2, curveSegments: 20 }); geo.translate(0, 0, -.015);
  const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2); for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / (R * 2.08) + .5; uv[i * 2 + 1] = (pos.getY(i) - cy) / (R * 2.16) + .5; } geo.setAttribute('uv', new BufferAttribute(uv, 2));
  const face = texture(canvas2d(1024, 1024, (c, w) => {
    c.fillStyle = '#10183a'; c.fillRect(0, 0, w, w);
    // carbon weave
    for (let y = 0; y < w; y += 12) for (let x = 0; x < w; x += 12) { c.fillStyle = ((x + y) / 12) & 1 ? 'rgba(130,155,255,.10)' : 'rgba(0,0,0,.18)'; c.fillRect(x, y, 12, 12); }
    c.fillStyle = css(BLUE); c.beginPath(); c.moveTo(0, 690); c.lineTo(w, 330); c.lineTo(w, w); c.lineTo(0, w); c.fill();
    c.fillStyle = css(LIME); c.beginPath(); c.moveTo(0, 660); c.lineTo(w, 300); c.lineTo(w, 330); c.lineTo(0, 690); c.fill();
    c.save(); c.translate(512, 470); c.scale(3.5, 3.5); c.translate(-50, -50); c.strokeStyle = css(PAPER); c.lineWidth = 10; c.stroke(new Path2D('M72 20H20V80H80V50H52')); c.fillStyle = css(LIME); c.beginPath(); c.arc(80, 31, 7, 0, 7); c.fill(); c.restore();
    c.fillStyle = css(PAPER); c.font = '900 92px Archivo, Arial Black, sans-serif'; c.textAlign = 'center'; c.fillText('GIVIKO', 512, 872);
  }));
  const print = new MeshStandardMaterial({ map: face, roughness: .36, metalness: .15, envMapIntensity: .9 }), edge = new MeshStandardMaterial({ color: 0x0c1230, roughness: .3, metalness: .45 });
  const head = new Mesh(geo, [print, edge]); g.add(head);
  const rim = new Mesh(new TorusGeometry(R + .002, .0055, 10, 90), new MeshStandardMaterial({ color: LIME, roughness: .45 })); rim.scale.y = 1.04; rim.position.y = cy; g.add(rim);
  // open throat and handle
  for (const e of [-1, 1]) { const c = new CatmullRomCurve3([V(e * .088, .032, 0), V(e * .062, -.012, 0), V(e * .034, -.058, 0), V(e * .013, -.094, 0)]); const t = new Mesh(new TubeGeometry(c, 24, .0135, 12), edge); g.add(t); }
  const wrap = texture(canvas2d(64, 256, c => { c.fillStyle = '#f0f0ea'; c.fillRect(0, 0, 64, 256); c.strokeStyle = 'rgba(23,37,84,.42)'; c.lineWidth = 5; for (let y = -64; y < 300; y += 32) { c.beginPath(); c.moveTo(0, y + 34); c.lineTo(64, y); c.stroke(); } }));
  const handle = new Mesh(new CylinderGeometry(.0165, .0175, .125, 20), new MeshStandardMaterial({ map: wrap, bumpMap: wrap, roughness: .95 })); handle.position.y = -.146; handle.scale.z = 1.12; g.add(handle);
  const cap = new Mesh(new CylinderGeometry(.0205, .019, .013, 20), edge); cap.position.y = -.214; g.add(cap);
  const cord = new Mesh(new TubeGeometry(new CatmullRomCurve3([V(0, -.22, 0), V(.03, -.255, .012), V(.034, -.315, .02), V(0, -.35, .012), V(-.03, -.31, 0), V(-.022, -.255, -.004)], true), 60, .0026, 8, true), new MeshStandardMaterial({ color: LIME, roughness: .9 })); g.add(cord);
  g.traverse(o => { o.castShadow = o.isMesh; }); g.userData.cord = cord;
  return g;
}

const wordMesh = (text, h, color, opacity = 1) => {
  const font = `900 220px Archivo, "Noto Sans Georgian", sans-serif`, m = document.createElement('canvas').getContext('2d'); m.font = font; const w = Math.ceil(m.measureText(text).width) + 40;
  const t = texture(canvas2d(Math.min(w, 2048), 300, (c, W) => { c.font = font; c.fillStyle = css(color); c.textBaseline = 'middle'; c.scale(W / w, 1); c.fillText(text, 20, 150); }));
  return new Mesh(new PlaneGeometry(h * w / 300, h), new MeshBasicMaterial({ map: t, transparent: true, opacity, depthWrite: false, side: DoubleSide }));
};

/* ---------- ball flights ---------- */
const flight = (stops) => { // stops: [x, y, z, peak above the higher end on the way to the next stop]
  const pts = [], cuts = [0]; let len = 0; const lens = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const [ax, ay, az, up = 0] = stops[i], [bx, by, bz] = stops[i + 1], n = 26, top = Math.max(ay, by) + up, seg = [];
    // parabola through both ends that peaks at `top`
    const A = Math.sqrt(Math.max(top - ay, 0)), B = Math.sqrt(Math.max(top - by, 0)), tp = A + B ? A / (A + B) : .5, k = up ? (tp > .02 ? (top - ay) / (tp * tp) : (top - by) / ((1 - tp) ** 2)) : 0;
    for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n; seg.push(V(lerp(ax, bx, t), up ? top - k * (t - tp) ** 2 : lerp(ay, by, t), lerp(az, bz, t))); }
    pts.push(...seg); const d = Math.hypot(ax - bx, az - bz) + (up > 2 ? up : 0); len += d; lens.push(d); cuts.push(pts.length - 1);
  }
  const at = u => { let d = clamp(u, 0, 1) * len, i = 0; while (i < lens.length - 1 && d > lens[i]) d -= lens[i++]; const f = lerp(cuts[i], cuts[i + 1], clamp(d / lens[i], 0, 1)), a = Math.floor(f); return pts[a].clone().lerp(pts[Math.min(a + 1, pts.length - 1)], f - a); };
  return { pts, at, len, bounces: stops.filter(s => s[1] < .05).map(s => V(s[0], .02, s[2])) };
};
const SHOTS = {
  volley: flight([[-1.6, 1.35, 1.6, .12], [2.4, .035, -6.6, .55], [3.2, .55, -9.96, .02], [2.7, .035, -8.9]]),
  lob: flight([[-2.2, .8, 8.2, 4.6], [1.9, .035, -7.6, 1.5], [2.5, 1.1, -9.96, .05], [2.0, .035, -8.4]]),
  glass: flight([[-2.4, .9, -6.4, .9], [1.8, .035, 6.3, .95], [2.7, .85, 9.96, .1], [2.0, .62, 8.3, 2.2], [-2.6, .035, -7.2, .4], [-3.1, .3, -8.8]]),
  smash: flight([[.6, 2.75, 3.4, .02], [-1.2, .035, -5.2, 5.4], [-2.9, .035, -15.2]])
};
const PATH = [[-3.1, 8.1], [2.7, 5.6], [-2.6, 2.5], [2.8, -2.6], [-.9, -7.2]].map(([x, z]) => V(x, .02, z));
const FORMATION = { net: [[-2.3, 2.4], [2.3, 2.4]], back: [[-2.3, 8.1], [2.3, 8.1]], split: [[-2.3, 2.3], [2.3, 8.1]] };

/* ---------- camera: one shot per chapter, joined into one move ---------- */
// p: position, t: target, f: fov, s: where the subject sits on wide screens (x, y as a share of the frame), n: same for narrow screens, w: extra distance on narrow screens
const SHOT = [
  { p: [-6.6, 5.4, 16.2], t: [1.2, .2, -1], f: 42, s: [0, 0], n: [0, .12], d: [1.6, -.7, -1.8] },
  { p: [.4, 15.6, 14.8], t: [0, 0, 1.7], f: 42, s: [.2, -.02], n: [0, .3], w: .7, d: [-1, .5, -.8] },
  { p: [.1, 1.62, 9.05], t: [0, 1.52, 7.6], f: 30, s: [.2, 0], n: [0, .27], w: .4, d: [0, 0, -.12] },
  { p: [-11.2, 7, 10], t: [.6, 1.3, -.9], f: 46, s: [.13, .02], n: [0, .2], d: [2.4, -.4, -1] },
  { p: [0, 15.8, 8.6], t: [0, 0, 3.0], f: 40, s: [.2, 0], n: [0, .27], d: [0, 1.2, -2.2] },
  { p: [4.3, 1.75, 8.9], t: [-.6, 1.0, -1], f: 46, s: [.15, .02], n: [.12, .16], w: -.04, d: [-1.6, 0, 0] },
  { p: [0, 8.4, 23], t: [0, 1.6, 0], f: 40, s: [.17, .06], n: [0, .24], d: [0, 1.8, 3] }
];

export function createStage(canvas, { words = {}, lite = false, onLoad } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = PCFShadowMap;
  let dpr = Math.min(devicePixelRatio || 1, lite ? 1.5 : 1.75); renderer.setPixelRatio(dpr);
  const scene = new Scene(); scene.background = new Color(NIGHT); scene.fog = new Fog(NIGHT, 18, 58);
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .4; pm.dispose();
  const cam = new PerspectiveCamera(40, 1, .1, 140);

  scene.add(new HemisphereLight(0xc9d6ff, 0x1a2a78, .95));
  const key = new DirectionalLight(0xffffff, 2.1); key.position.set(-7, 13, 7); key.castShadow = !lite; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 13, bottom: -13, far: 34 }); key.shadow.bias = -.0006; key.shadow.radius = 4; scene.add(key);
  const rimLight = new PointLight(0x6f8bff, 9, 7); rimLight.position.set(1.5, 2.6, 6.2); scene.add(rimLight);

  const court = buildCourt(lite); scene.add(court);
  const ball = buildBall(), racket = buildRacket(); scene.add(ball, racket);
  const pivot = new Group(); pivot.position.set(0, 1.52, 7.6); scene.add(pivot); pivot.add(racket); racket.position.y = -.03; racket.scale.setScalar(1.5);
  const blob = texture(canvas2d(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(5,10,40,.62)'); q.addColorStop(1, 'rgba(5,10,40,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }));
  const flat = (geo, mat, y = .012) => { const m = new Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
  const basic = (color, opacity = 1, o = {}) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide, ...o });
  const ballShadow = flat(new PlaneGeometry(1, 1), basic(0xffffff, 1, { map: blob })); scene.add(ballShadow);

  // chapter words standing in the scene
  const word = (k, h, c, o) => { const m = wordMesh(words[k] || '', h, c, o); scene.add(m); return m; };
  const wImprove = word('improve', 1.9, PAPER, .95); wImprove.rotation.x = -Math.PI / 2; wImprove.position.set(0, .015, 4.6);
  const wCompete = word('compete', 1.5, PAPER, .9); wCompete.rotation.x = -Math.PI / 2; wCompete.position.set(0, .015, -1.35);
  const wConnect = word('connect', 2.1, LIME, 1); wConnect.position.set(-1.3, 3.0, -9.9);

  // chapter 1: the path across the court
  const path = new Group(); scene.add(path);
  { const c = new CatmullRomCurve3(PATH), n = 46; const dots = new InstancedMesh(new CircleGeometry(.07, 14), basic(LIME), n), m = new Matrix4(), r = new Matrix4().makeRotationX(-Math.PI / 2); for (let i = 0; i < n; i++) { const p = c.getPoint(i / (n - 1)); dots.setMatrixAt(i, m.makeTranslation(p.x, .02, p.z).multiply(r)); } path.add(dots); }
  const marks = PATH.map((p, i) => { const g = new Group(), disc = flat(new CircleGeometry(.62, 40), basic(NAVY), 0), ring = flat(new RingGeometry(.6, .7, 48), basic(PAPER), .004), num = wordMesh(String(i + 1), .95, PAPER); num.rotation.x = -Math.PI / 2; num.position.y = .008; g.add(disc, ring, num); g.position.set(p.x, .024, p.z); path.add(g); return { g, disc, ring }; });

  // chapter 3: flight lines
  const lines = {}; for (const [k, f] of Object.entries(SHOTS)) {
    const geo = new TubeGeometry(new CatmullRomCurve3(f.pts, false, 'centripetal'), 260, .035, 8), g = new Group(), tube = new Mesh(geo, new MeshBasicMaterial({ color: LIME, transparent: true })); tube.userData.n = geo.index.count; g.add(tube);
    g.userData.rings = f.bounces.map(b => { const r = flat(new RingGeometry(.2, .27, 40), basic(PAPER), .02); r.position.x = b.x; r.position.z = b.z; g.add(r); return r; });
    scene.add(g); lines[k] = { g, tube, f };
  }

  // chapter 4: our pair and the space they cover
  const pair = new Group(); scene.add(pair);
  const men = [0, 1].map(() => { const g = new Group(); g.add(flat(new CircleGeometry(2.35, 56), basic(PAPER, .2), .016), flat(new RingGeometry(2.29, 2.35, 64), basic(PAPER, .75), .018), flat(new CircleGeometry(.42, 36), basic(LIME), .03)); pair.add(g); return g; });
  const gap = flat(new RingGeometry(1.05, 1.18, 56), basic(LIME, 0), .03); gap.position.set(.4, .03, 5.1); const gapFill = flat(new CircleGeometry(1.05, 48), basic(LIME, 0), .028); gapFill.position.set(.4, .028, 5.1); pair.add(gap, gapFill);
  const foes = [[-2.2, -7.6], [2.2, -7.6]].map(([x, z]) => { const m = flat(new CircleGeometry(.4, 36), basic(NAVY), .03), r = flat(new RingGeometry(.4, .47, 40), basic(PAPER), .031); m.position.set(x, .03, z); r.position.set(x, .031, z); pair.add(m, r); return m; });

  // chapter 5: real players, cut out of training photos
  const crew = new Group(); scene.add(crew); const loader = new TextureLoader(); let wait = 4;
  const CREW = [['ready', 1.82, -1.1, 3.2, 1], ['backhand', 1.7, 1.7, 2.6, 1], ['reach', 1.86, 2.5, -4.6, -1], ['forehand', 1.72, -2.4, -4.4, -1]];
  const tex = {}; for (const n of ['ready', 'backhand', 'reach', 'forehand']) tex[n] = loader.load(`/img/3d/${n}.webp`, t => { t.colorSpace = SRGBColorSpace; for (const c of crew.children) if (c.userData.n === n) c.children[0].scale.x = t.image.width / t.image.height * c.userData.h; kick(); if (!--wait) onLoad?.(); }, undefined, () => { if (!--wait) onLoad?.(); });
  for (const [n, h, x, z, flip] of CREW) { const g = new Group(), p = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ map: tex[n], transparent: true, alphaTest: .35, roughness: 1, envMapIntensity: .8, side: DoubleSide })); p.scale.set(h * .5, h, 1); p.position.y = h / 2 - .01; if (flip < 0) p.material.side = DoubleSide; const s = flat(new PlaneGeometry(1.5, .8), basic(0xffffff, 1, { map: blob }), .014); g.add(p, s); g.position.set(x, 0, z); g.userData = { n, h, flip }; crew.add(g); }
  const RALLY = flight([[-.55, 1.35, 3.1, 1.3], [2.1, 1.7, -4.6, 1.5], [1.15, .95, 2.7, 1.6], [-2.6, 1.5, -5.2, 1.4], [-.55, 1.35, 3.1]]);

  /* state */
  const S = { p: 0, q: 0, start: 0, shot: 'volley', part: 'shape', form: 'net', shotT: 0, spin: 0, spinV: 0, drag: false, mx: 0, my: 0, cx: 0, cy: 0, sel: PATH[0].clone(), hop: 1, from: PATH[0].clone(), time: 0 };
  let W = 1, H = 1, need = true; const kick = () => { need = true; };
  const near = (i, w = .62) => 1 - smoothstep(Math.abs(S.p - i), w * .45, w); // how present chapter i is
  const show = (o, a) => { o.visible = a > .004; if (o.visible) o.traverse(m => { if (m.material && !Array.isArray(m.material)) { m.material.userData.o ??= m.material.opacity; m.material.opacity = m.material.userData.o * a; } }); };

  function camera(dt) {
    const i = Math.min(Math.floor(S.p), SHOT.length - 1), a = SHOT[i], b = SHOT[Math.min(i + 1, SHOT.length - 1)], u = S.p - i, e = u * u * u * (u * (u * 6 - 15) + 10);
    const narrow = clamp((1.15 - W / H) / .45, 0, 1), P = V(0, 0, 0), T = V(0, 0, 0);
    const pose = (s, local) => { const t = V(...s.t), p = V(...s.p).add(V(...s.d).multiplyScalar(local)); p.sub(t).multiplyScalar(1 + narrow * (s.w ?? .18)).add(t); return [p, t]; };
    const [pa, ta] = pose(a, u > 0 ? 1 : S.q), [pb, tb] = pose(b, 0); P.lerpVectors(pa, pb, e); T.lerpVectors(ta, tb, e);
    // swing out a little on the way so the move reads as an arc, not a cut
    P.y += Math.sin(e * Math.PI) * [1.5, .4, 1.1, 1.4, .3, 2][Math.min(i, 5)];
    S.cx = damp(S.cx, S.mx, 3, dt); S.cy = damp(S.cy, S.my, 3, dt); const reach = P.distanceTo(T) * .022; P.x += S.cx * reach; P.y += -S.cy * reach * .6;
    cam.position.copy(P); cam.lookAt(T);
    const base = lerp(a.f, b.f, e), h = 2 * Math.atan(Math.tan(base * Math.PI / 360) * Math.max(1, 1.02 / (W / H))) * 180 / Math.PI; cam.fov = Math.min(h, 74); cam.aspect = W / H;
    const sx = lerp(lerp(a.s[0], b.s[0], e), lerp(a.n[0], b.n[0], e), narrow), sy = lerp(lerp(a.s[1], b.s[1], e), lerp(a.n[1], b.n[1], e), narrow);
    cam.setViewOffset(W, H, -sx * W, sy * H, W, H);
  }

  function frame(dt) {
    S.time += dt; const t = S.time, a0 = near(0), a1 = near(1), a2 = near(2, .5), a3 = near(3), a4 = near(4), a5 = near(5), a6 = near(6);
    camera(dt);
    show(path, a1); show(pair, a4); show(crew, a5); show(wImprove, W / H < 1 ? 0 : a3); show(wCompete, a4); show(wConnect, a5); show(court.userData.front, a6); pivot.visible = a2 > .004;
    scene.fog.near = lerp(18, 3.5, a2); scene.fog.far = lerp(58, 21, a2);

    // ball
    const pos = V(0, 0, 0); let r = .16;
    if (S.p < .5) { const b = Math.abs(Math.sin(t * 1.9)); pos.set(1.5, .22 + b * 1.7, 1.6); r = .22; }
    else if (S.p < 1.5) { S.hop = Math.min(1, S.hop + dt * 1.5); const k = S.hop; pos.lerpVectors(S.from, S.sel, k); pos.y = .24 + Math.sin(k * Math.PI) * 2.4 + (k >= 1 ? Math.abs(Math.sin(t * 2.6)) * .5 : 0); r = .24; marks.forEach((m, i) => { const on = i === S.start; m.disc.material.color.setHex(on ? BLUE : NAVY); m.ring.material.color.setHex(on ? LIME : PAPER); m.g.scale.setScalar(damp(m.g.scale.x, on ? 1.35 : 1, 8, dt)); }); }
    else if (S.p < 2.5) { pos.set(.34, 1.3 + Math.sin(t * 1.4) * .012, 7.62); r = .05; }
    else if (S.p < 3.5) {
      const L = lines[S.shot], dur = 1.5 + L.f.len * .055; S.shotT += dt / dur; if (S.shotT > 1.32) S.shotT = 0; const k = clamp(S.shotT, 0, 1); pos.copy(L.f.at(k)); r = .13;
      for (const [key2, l] of Object.entries(lines)) { l.g.visible = key2 === S.shot && a3 > .01; }
      L.tube.geometry.setDrawRange(0, Math.floor(L.tube.userData.n / 48) * 48 * Math.min(1, Math.max(k, S.full ? 1 : 0)) | 0); L.tube.material.opacity = a3; const near2 = L.f.pts; L.g.userData.rings.forEach(q => { const hit = near2.findIndex(p => Math.hypot(p.x - q.position.x, p.z - q.position.z) < .01) / near2.length; const live = clamp((k - hit) * 7, 0, 1); q.scale.setScalar(.5 + live * 1.1); q.material.opacity = (k > hit ? 1 : 0) * a3; });
    }
    else if (S.p < 4.5) { const u = (Math.sin(t * 1.1) + 1) / 2, f = FORMATION[S.form]; const tgt = S.form === 'split' ? V(.4, .2, 5.1) : V(men[0].position.x * .4, .9, f[0][1]); pos.lerpVectors(V(2.2, .8, -7.4), tgt, u); pos.y += Math.sin(u * Math.PI) * 1.6; r = .2; }
    else if (S.p < 5.5) { pos.copy(RALLY.at((t * .16) % 1)); r = .085; }
    else { pos.set(0, .5 + Math.abs(Math.sin(t * 1.7)) * 1.6, 5); r = .5; }
    if (a3 < .01) for (const l of Object.values(lines)) l.g.visible = false;
    ball.position.lerp(pos, S.p % 1 > .02 && S.p % 1 < .98 ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 26)); ball.scale.setScalar(damp(ball.scale.x, r, 7, dt)); ball.rotation.x += dt * 2.2; ball.rotation.z += dt * 1.1;
    const bs = ball.scale.x; ballShadow.position.set(ball.position.x, .013, ball.position.z); ballShadow.scale.setScalar(bs * (2.6 + ball.position.y * .5)); ballShadow.material.opacity = clamp(1 - ball.position.y / 5, 0, .9); ballShadow.visible = a2 < .5;

    // racket: turns to the part being explained, follows a drag
    if (pivot.visible) { const goal = { shape: [.08, -.42, 0], holes: [.06, -1.02, .1], strap: [-.18, .55, .32] }[S.part], z = { shape: 0, holes: .32, strap: .16 }[S.part], y = { shape: 0, holes: -.16, strap: .4 }[S.part]; if (!S.drag) { S.spinV *= Math.exp(-dt * 2.2); S.spin += S.spinV * dt; S.spin = damp(S.spin, 0, .7, dt); } pivot.rotation.set(damp(pivot.rotation.x, goal[0], 4, dt), damp(pivot.rotation.y, goal[1] + S.spin + Math.sin(t * .7) * .1, S.drag ? 20 : 4, dt), damp(pivot.rotation.z, goal[2], 4, dt)); pivot.position.z = damp(pivot.position.z, 7.6 + z, 4, dt); pivot.position.y = damp(pivot.position.y, 1.52 + y * .55, 4, dt); }

    // pair
    if (pair.visible) { FORMATION[S.form].forEach(([x, z], i) => { men[i].position.x = damp(men[i].position.x, x + Math.sin(t * .9) * .5, 4, dt); men[i].position.z = damp(men[i].position.z, z, 4, dt); }); const g = S.form === 'split' ? a4 : 0; gap.material.opacity = damp(gap.material.opacity, g, 5, dt); gapFill.material.opacity = gap.material.opacity * .45; gap.scale.setScalar(1 + Math.sin(t * 4) * .05); foes.forEach((f, i) => { f.position.x = (i ? 2.2 : -2.2); }); }
    if (crew.visible) for (const c of crew.children) { c.rotation.y = Math.atan2(cam.position.x - c.position.x, cam.position.z - c.position.z) * .85; c.children[0].scale.x = Math.abs(c.children[0].scale.x) * c.userData.flip; }
    key.intensity = lerp(2.1, 1.7, a6); void a0; void a1;
    renderer.render(scene, cam);
  }

  return {
    resize(w, h) { W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); kick(); },
    progress(p, q) { S.p = p; S.q = q; kick(); },
    pointer(x, y) { S.mx = x; S.my = y; },
    select(kind, v) {
      if (kind === 'start') { S.from.copy(ball.position).setY(0); S.start = +v; S.sel.copy(PATH[+v]); S.hop = 0; }
      if (kind === 'shot') { S.shot = v; S.shotT = 0; } if (kind === 'part') { S.part = v; S.spin = S.spinV = 0; } if (kind === 'form') S.form = v; kick();
    },
    drag(dx, on) { S.drag = on; if (on) { S.spin += dx * .011; S.spinV = dx * .5; } },
    dpr(v) { if (v) { dpr = v; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); } return dpr; },
    frame, settle(sec = 4) { S.full = true; for (let i = 0; i < sec * 30; i++) { const r = renderer.render; renderer.render = i === sec * 30 - 1 ? r : () => {}; frame(1 / 30); renderer.render = r; } S.full = false; },
    shotAt(v) { S.shotT = v; }, dispose() { renderer.dispose(); }, info: renderer.info
  };
}
