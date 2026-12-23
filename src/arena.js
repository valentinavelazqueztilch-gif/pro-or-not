/* Live 3D esports arena that sits behind the UI.
   Everything here is built in code: stage, curved LED wall, moving-head beams,
   haze, crowd silhouettes with light sticks, reflective floor, bloom.
   API (window.Arena): init(canvas), mode(name), screen({...}), react(kind), celebrate(big) */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const C = { cyan: 0x19c3ff, magenta: 0xff2e88, violet: 0x7a3cff, gold: 0xffc94d, white: 0xeaf6ff };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
// deterministic random for layout so the arena looks the same every load
let seed = 7; const srnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

let renderer, scene, camera, composer, bloom, clock;
let ledCanvas, ledCtx, ledTex, sideTex, sideCtx, sideCanvas;
const beams = []; let haze, crowdSticks, stickBase = [], confetti = null;
let energy = 0, energyTarget = 0.35, tint = new THREE.Color(C.cyan);
let screenData = { kicker: '', title: 'PRO OR NOT?', big: '', sub: '', accent: '#19c3ff', bar: -1 };
let ledDirty = true, ledT = 0;
const cam = { pos: new THREE.Vector3(0, 4.4, 23), look: new THREE.Vector3(0, 5, -4), tPos: new THREE.Vector3(), tLook: new THREE.Vector3(), sway: 1 };
const SHOTS = {
  attract: { pos: [-3, 3.4, 27], look: [-6, 4.2, -4], sway: 1 },
  intro:   { pos: [-1, 3.2, 26], look: [-5, 4.4, -4], sway: 0.6 },
  play:    { pos: [0, 3.4, 27.5], look: [0, 6.0, -6], sway: 0.3 },
  results: { pos: [7, 3.6, 26], look: [2, 5.4, -4], sway: 0.7 },
  card:    { pos: [0, 4.6, 28], look: [0, 5.6, -4], sway: 0.5 },
};
let quality = 1, frames = 0, frameAcc = 0, checked = false;

function init(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const small = Math.min(innerWidth, innerHeight) < 700;
  quality = small ? 0.75 : 1;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1 : 1.5) * quality);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05061a);
  scene.fog = new THREE.FogExp2(0x0a0b2a, 0.022);
  camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 200);
  camera.position.copy(cam.pos);
  clock = new THREE.Clock();

  build();

  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.95, 0.55, 0.18);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  addEventListener('resize', resize); resize();
  mode('attract', true);
  renderer.setAnimationLoop(frame);
  document.fonts && document.fonts.ready.then(() => { ledDirty = true; });
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer && composer.setSize(w, h);
  camera.aspect = w / h;
  // keep the stage framed on tall phone screens
  camera.fov = w / h < 1 ? 62 : 46;
  camera.updateProjectionMatrix();
}

/* ---------------- scene ---------------- */
function build() {
  scene.add(new THREE.HemisphereLight(0x6a7dff, 0x0a0614, 0.55));
  const key = new THREE.SpotLight(0xbfe9ff, 220, 60, 0.55, 0.6, 1.6); key.position.set(0, 18, 12); key.target.position.set(0, 1, -3);
  scene.add(key, key.target);
  const rimL = new THREE.SpotLight(C.magenta, 160, 50, 0.6, 0.7, 1.6); rimL.position.set(-16, 12, -6); rimL.target.position.set(-3, 1, -2);
  const rimR = new THREE.SpotLight(C.cyan, 160, 50, 0.6, 0.7, 1.6); rimR.position.set(16, 12, -6); rimR.target.position.set(3, 1, -2);
  scene.add(rimL, rimL.target, rimR, rimR.target);

  floor(); stage(); ledWall(); sideScreens(); desks(); truss(); movingHeads(); hazeField(); crowd();
}

function floor() {
  const mirror = new Reflector(new THREE.PlaneGeometry(120, 120), {
    textureWidth: Math.round(innerWidth * 0.5 * quality), textureHeight: Math.round(innerHeight * 0.5 * quality), color: 0x2a2f45,
  });
  mirror.rotation.x = -Math.PI / 2; mirror.position.y = -0.01; scene.add(mirror);
  // dark satin layer over the mirror so reflections read as a glossy floor, not glass
  const tex = new THREE.CanvasTexture(radial(512, ['rgba(8,9,24,.55)', 'rgba(5,6,18,.86)', 'rgba(4,5,14,.97)']));
  const satin = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  satin.rotation.x = -Math.PI / 2; satin.position.set(0, 0.005, -4); scene.add(satin);
}

function stage() {
  const mat = new THREE.MeshStandardMaterial({ color: 0x10132a, roughness: 0.35, metalness: 0.6 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(30, 1.1, 10), mat); deck.position.set(0, 0.55, -5); scene.add(deck);
  const top = new THREE.Mesh(new THREE.BoxGeometry(30, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0x1a1f3d, roughness: 0.18, metalness: 0.75 }));
  top.position.set(0, 1.12, -5); scene.add(top);
  // LED strip on the stage lip + step glow
  const strip = new THREE.Mesh(new THREE.BoxGeometry(30, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.cyan).multiplyScalar(2.2) }));
  strip.position.set(0, 1.12, 0.02); scene.add(strip);
  const lip = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lipCanvas()), transparent: true }));
  lip.position.set(0, 0.55, 0.012); scene.add(lip);
  // hexagonal center emblem on the stage floor
  const hex = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.42, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.cyan).multiplyScalar(1.6), transparent: true, opacity: 0.8 }));
  hex.rotation.x = -Math.PI / 2; hex.rotation.z = Math.PI / 6; hex.position.set(0, 1.15, -4); scene.add(hex);
}

function lipCanvas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 32; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, 'rgba(255,46,136,.0)'); g.addColorStop(0.2, 'rgba(255,46,136,.55)'); g.addColorStop(0.5, 'rgba(25,195,255,.7)'); g.addColorStop(0.8, 'rgba(255,46,136,.55)'); g.addColorStop(1, 'rgba(255,46,136,0)');
  x.fillStyle = g; for (let i = 0; i < 1024; i += 16) x.fillRect(i, 10, 10, 12);
  return c;
}

function ledWall() {
  ledCanvas = document.createElement('canvas'); ledCanvas.width = 2048; ledCanvas.height = 760; ledCtx = ledCanvas.getContext('2d');
  ledTex = new THREE.CanvasTexture(ledCanvas); ledTex.colorSpace = THREE.SRGBColorSpace; ledTex.anisotropy = 4;
  ledTex.repeat.x = -1; ledTex.offset.x = 1;
  const R = 34, arcW = 25, h = 9.2, th = arcW / R;
  const geo = new THREE.CylinderGeometry(R, R, h, 64, 1, true, Math.PI - th / 2, th);
  const wall = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: ledTex, side: THREE.BackSide, toneMapped: false }));
  wall.position.set(0, 1.2 + h / 2 + 0.6, R - 11); scene.add(wall);
  // frame around the wall
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x090b18, roughness: 0.6, metalness: 0.4 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(arcW + 1.6, h + 1.4, 0.4), frameMat); back.position.set(0, 1.2 + h / 2 + 0.6, -11.6); scene.add(back);
}

function sideScreens() {
  sideCanvas = document.createElement('canvas'); sideCanvas.width = 256; sideCanvas.height = 768; sideCtx = sideCanvas.getContext('2d');
  sideTex = new THREE.CanvasTexture(sideCanvas); sideTex.colorSpace = THREE.SRGBColorSpace;
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 9.6), new THREE.MeshBasicMaterial({ map: sideTex, toneMapped: false }));
    m.position.set(s * 16.4, 1.2 + 4.8 + 0.4, -8.4); m.rotation.y = -s * 0.42; scene.add(m);
    const f = new THREE.Mesh(new THREE.BoxGeometry(3.6, 10, 0.3), new THREE.MeshStandardMaterial({ color: 0x090b18, roughness: 0.6 }));
    f.position.copy(m.position); f.rotation.copy(m.rotation); f.translateZ(-0.2); scene.add(f);
  }
}

function desks() {
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x151a34, roughness: 0.3, metalness: 0.7 });
  const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.magenta).multiplyScalar(1.8) });
  const edgeC = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.cyan).multiplyScalar(1.8) });
  const monFrame = new THREE.MeshStandardMaterial({ color: 0x07080f, roughness: 0.5 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x0c0e1c, roughness: 0.55, metalness: 0.2 });
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 7.2, 1.14, -4.6); g.rotation.y = s * -0.32;
    const desk = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.0, 1.3), deskMat); desk.position.y = 0.5; g.add(desk);
    const e = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.06, 0.06), s < 0 ? edge : edgeC); e.position.set(0, 0.25, 0.66); g.add(e);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(deskFront(s < 0 ? '#ff2e88' : '#19c3ff')), toneMapped: false }));
    front.position.set(0, 0.55, 0.66); g.add(front);
    for (let i = 0; i < 5; i++) {
      const x = -3.6 + i * 1.8;
      const mon = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.75, 0.06), monFrame); mon.position.set(x, 1.5, -0.2); mon.rotation.x = -0.05; g.add(mon);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.68), new THREE.MeshBasicMaterial({ color: new THREE.Color(s < 0 ? 0x6a3cff : 0x2aa8ff).multiplyScalar(0.9) }));
      glow.position.set(x, 1.5, -0.24); glow.rotation.y = Math.PI; g.add(glow);
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.3, 0.18), chairMat); chair.position.set(x, 1.05, -1.25); g.add(chair);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.7), chairMat); seat.position.set(x, 0.55, -0.95); g.add(seat);
    }
    scene.add(g);
  }
}

function deskFront(col) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 80; const x = c.getContext('2d');
  x.fillStyle = '#0b0e20'; x.fillRect(0, 0, 1024, 80);
  const g = x.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, col + '00'); g.addColorStop(0.5, col); g.addColorStop(1, col + '00');
  x.fillStyle = g; x.globalAlpha = 0.85;
  for (let i = 0; i < 1024; i += 40) { x.beginPath(); x.moveTo(i, 70); x.lineTo(i + 22, 10); x.lineTo(i + 34, 10); x.lineTo(i + 12, 70); x.fill(); }
  return c;
}

function truss() {
  const m = new THREE.MeshStandardMaterial({ color: 0x1b1f33, roughness: 0.4, metalness: 0.85 });
  const bar = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); scene.add(b); };
  for (const z of [-1.5, 3.5]) { bar(34, 0.12, 0.12, 0, 15.5, z); bar(34, 0.12, 0.12, 0, 16.3, z); bar(34, 0.12, 0.12, 0, 15.9, z + 0.5); }
  for (const x of [-17, 17]) bar(0.5, 16, 0.5, x, 8, 1);
}

/* moving-head fixtures with fake volumetric beams */
const beamMat = (color) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(color) }, uI: { value: 0.5 } },
  vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV;
    void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uI; varying float vY; varying vec3 vN; varying vec3 vV;
    void main(){ float edge = pow(abs(dot(vN, vV)), 2.2); float along = pow(vY, 1.6);
      gl_FragColor = vec4(uColor * uI * edge * along * 0.9, 1.); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
function movingHeads() {
  const cols = [C.cyan, C.magenta, C.violet, C.cyan, C.gold, C.cyan, C.magenta, C.violet, C.cyan, C.magenta];
  const n = 10; const len = 19;
  const geo = new THREE.CylinderGeometry(0.12, 2.6, len, 40, 1, true); geo.translate(0, -len / 2, 0);
  const headGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.5, 16);
  for (let i = 0; i < n; i++) {
    const pivot = new THREE.Group(); pivot.position.set(-15 + i * (30 / (n - 1)), 15.4, i % 2 ? -1.5 : 3.5);
    const mat = beamMat(cols[i]);
    const cone = new THREE.Mesh(geo, mat); pivot.add(cone);
    const lens = new THREE.Mesh(headGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i]).multiplyScalar(3) })); lens.position.y = -0.1; pivot.add(lens);
    scene.add(pivot);
    beams.push({ pivot, mat, base: new THREE.Color(cols[i]), ph: srnd(0, 6.28), sp: srnd(0.12, 0.22), side: i < n / 2 ? -1 : 1, i, flash: 0 });
  }
}

function hazeField() {
  const N = 900, pos = new Float32Array(N * 3), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = srnd(-18, 18); pos[i * 3 + 1] = srnd(1, 15); pos[i * 3 + 2] = srnd(-10, 10); sz[i] = srnd(0.5, 1.6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float size; uniform float uT; uniform float uPx; varying float vA;
      void main(){ vec3 p = position; p.y = mod(position.y - 1.0 + uT*0.15*size, 14.0) + 1.0; p.x += sin(uT*0.2+size*9.0)*0.6;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = size*uPx*34.0/(-mv.z); vA = smoothstep(40.,8.,-mv.z); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d)*.22*vA; gl_FragColor = vec4(vec3(.75,.85,1.)*a,1.); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  haze = new THREE.Points(g, m); scene.add(haze);
}

function crowd() {
  const rows = 9, perRow = 34, count = rows * perRow;
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.3, 0.75, 4, 10), new THREE.MeshStandardMaterial({ color: 0x07070f, roughness: 0.9 }), count);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0x08080f, roughness: 0.9 }), count);
  const sticks = [];
  const d = new THREE.Object3D();
  let k = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < perRow; c++) {
    const x = -17 + c * (34 / perRow) + srnd(-0.25, 0.25) + (r % 2) * 0.4;
    const z = 4.5 + r * 1.35 + srnd(-0.2, 0.2);
    const y = r * 0.28 + srnd(-0.08, 0.08);
    const s = srnd(0.9, 1.1);
    d.position.set(x, y + 0.75 * s, z); d.scale.setScalar(s); d.rotation.set(0, 0, srnd(-0.08, 0.08)); d.updateMatrix(); body.setMatrixAt(k, d.matrix);
    d.position.set(x + srnd(-0.04, 0.04), y + 1.55 * s, z); d.updateMatrix(); head.setMatrixAt(k, d.matrix);
    if (srnd() < 0.22) sticks.push([x + srnd(-0.2, 0.2), y + 1.9 * s, z, srnd(0, 6.28)]);
    k++;
  }
  scene.add(body, head);
  // light sticks held up in the crowd (gentle sway, no blinking)
  const geo = new THREE.CylinderGeometry(0.05, 0.05, 0.55, 6);
  crowdSticks = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false }), sticks.length);
  const palette = [C.cyan, C.magenta, C.cyan, C.gold, C.violet];
  sticks.forEach((s, i) => { crowdSticks.setColorAt(i, new THREE.Color(palette[i % palette.length]).multiplyScalar(2.4)); });
  stickBase = sticks; scene.add(crowdSticks);
}

/* ---------------- LED wall content ---------------- */
function drawLED(t) {
  const x = ledCtx, W = ledCanvas.width, H = ledCanvas.height, sd = screenData;
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0a0f3a'); g.addColorStop(0.55, '#140a3a'); g.addColorStop(1, '#2a0730');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // slow flowing ribbons (motion graphics)
  x.globalCompositeOperation = 'lighter';
  const ribbons = [['rgba(25,195,255,', 0], ['rgba(255,46,136,', 2.1], ['rgba(122,60,255,', 4.2]];
  for (const [col, ph] of ribbons) {
    for (let j = 0; j < 14; j++) {
      x.strokeStyle = col + (0.05 + j * 0.006) + ')'; x.lineWidth = 3;
      x.beginPath();
      for (let px = 0; px <= W; px += 32) {
        const y = H * 0.62 + Math.sin(px * 0.0026 + t * 0.35 + ph + j * 0.11) * (110 + j * 7) + Math.sin(px * 0.0061 - t * 0.22 + ph) * 40;
        px ? x.lineTo(px, y) : x.moveTo(px, y);
      }
      x.stroke();
    }
  }
  x.globalCompositeOperation = 'source-over';
  // text
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  if (sd.title) {
  if (sd.kicker) { x.font = '600 44px Chakra, sans-serif'; x.fillStyle = 'rgba(200,235,255,.85)'; x.fillText(spaced(sd.kicker), W / 2, 150); }
  if (sd.big) {
    x.font = '700 300px Chakra, sans-serif'; x.fillStyle = '#ffffff'; x.fillText(sd.big, W / 2, 470);
    if (sd.sub) { x.font = '700 64px Chakra, sans-serif'; x.fillStyle = sd.accent; x.fillText(sd.sub.toUpperCase(), W / 2, 580); }
  } else {
    x.font = '700 250px Chakra, sans-serif';
    const parts = (sd.title || '').split(' ');
    const a = parts.slice(0, 1).join(' '), b = parts.slice(1).join(' ');
    const wa = x.measureText(a + ' ').width, wb = x.measureText(b).width, sx = W / 2 - (wa + wb) / 2;
    x.textAlign = 'left'; x.fillStyle = '#ffffff'; x.fillText(a, sx, 440);
    const gg = x.createLinearGradient(sx + wa, 0, sx + wa + wb, 0); gg.addColorStop(0, '#19c3ff'); gg.addColorStop(1, '#ff2e88');
    x.fillStyle = gg; x.fillText(b, sx + wa, 440); x.textAlign = 'center';

  }
  if (sd.bar >= 0) {
    x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(W * 0.2, 640, W * 0.6, 14);
    x.fillStyle = sd.accent; x.fillRect(W * 0.2, 640, W * 0.6 * sd.bar, 14);
  }
  } else if (sd.accent !== '#19c3ff') { x.fillStyle = sd.accent; x.globalAlpha = 0.16; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
  // LED pixel grid
  x.fillStyle = 'rgba(0,0,0,.28)';
  for (let yy = 0; yy < H; yy += 6) x.fillRect(0, yy, W, 2);
  for (let xx = 0; xx < W; xx += 6) x.fillRect(xx, 0, 2, H);
  ledTex.needsUpdate = true;
}
const spaced = (s) => s.toUpperCase().split('').join(String.fromCharCode(8202));

function drawSide(t) {
  const x = sideCtx, W = 256, H = 768;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12093a'); g.addColorStop(1, '#04122e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 18; i++) {
    const y = ((i * 60 + t * 22) % (H + 120)) - 60;
    x.fillStyle = i % 3 ? 'rgba(25,195,255,.35)' : 'rgba(255,46,136,.45)';
    x.beginPath(); x.moveTo(30, y); x.lineTo(W - 30, y - 40); x.lineTo(W - 30, y - 16); x.lineTo(30, y + 24); x.fill();
  }
  x.fillStyle = 'rgba(0,0,0,.3)'; for (let yy = 0; yy < H; yy += 6) x.fillRect(0, yy, W, 2); for (let xx = 0; xx < W; xx += 6) x.fillRect(xx, 0, 2, H);
  sideTex.needsUpdate = true;
}

function radial(n, stops) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
  const g = x.createRadialGradient(n / 2, n * 0.35, 0, n / 2, n / 2, n / 2);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); x.fillStyle = g; x.fillRect(0, 0, n, n); return c;
}

/* ---------------- confetti (one-time burst) ---------------- */
function burst(big) {
  if (confetti) { scene.remove(confetti.mesh); confetti = null; }
  const N = big ? 520 : 220;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.28), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), N);
  const parts = [], pal = [C.gold, C.cyan, C.magenta, C.white];
  for (let i = 0; i < N; i++) {
    parts.push({ p: new THREE.Vector3(rnd(-13, 13), rnd(15, 21), rnd(-6, 8)), v: new THREE.Vector3(rnd(-0.6, 0.6), rnd(-2.6, -1.2), rnd(-0.4, 0.4)), r: new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)), w: rnd(1, 4), ph: rnd(0, 6) });
    mesh.setColorAt(i, new THREE.Color(pal[i % pal.length]).multiplyScalar(1.4));
  }
  scene.add(mesh); confetti = { mesh, parts, t: 0 };
}

/* ---------------- frame ---------------- */
const tmpO = new THREE.Object3D();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  const m = reduced ? 0 : 1;
  // camera: ease toward shot, gentle sway
  cam.pos.lerp(cam.tPos, 1 - Math.exp(-dt * 1.4)); cam.look.lerp(cam.tLook, 1 - Math.exp(-dt * 1.6));
  camera.position.set(cam.pos.x + Math.sin(t * 0.11) * 1.6 * cam.sway * m, cam.pos.y + Math.sin(t * 0.17) * 0.25 * cam.sway * m, cam.pos.z);
  camera.lookAt(cam.look);
  // energy envelope
  energy += (energyTarget - energy) * (1 - Math.exp(-dt * 2));
  for (const b of beams) {
    b.flash = Math.max(0, b.flash - dt * 1.6);
    const sw = m * (0.42 + energy * 0.25);
    b.pivot.rotation.z = b.side * 0.32 + Math.sin(t * b.sp + b.ph) * sw;
    b.pivot.rotation.x = 0.28 + Math.sin(t * b.sp * 0.8 + b.ph * 1.3) * 0.22 * m;
    const col = b.base.clone().lerp(tint, 0.35);
    b.mat.uniforms.uColor.value.copy(col);
    b.mat.uniforms.uI.value = 0.42 + energy * 0.55 + b.flash * 0.6;
  }
  haze.material.uniforms.uT.value = t * m;
  for (let i = 0; i < stickBase.length; i++) {
    const [x, y, z, ph] = stickBase[i];
    tmpO.position.set(x + Math.sin(t * 1.6 + ph) * 0.18 * m * (0.5 + energy), y + 0.25, z);
    tmpO.rotation.set(0, 0, Math.sin(t * 1.6 + ph) * 0.35 * m * (0.5 + energy)); tmpO.updateMatrix(); crowdSticks.setMatrixAt(i, tmpO.matrix);
  }
  crowdSticks.instanceMatrix.needsUpdate = true;
  if (confetti) {
    confetti.t += dt;
    confetti.parts.forEach((c, i) => {
      c.p.addScaledVector(c.v, dt); c.p.x += Math.sin(t * c.w + c.ph) * dt * 0.8;
      c.r.x += dt * c.w; c.r.y += dt * c.w * 0.7;
      tmpO.position.copy(c.p); tmpO.rotation.copy(c.r); tmpO.updateMatrix(); confetti.mesh.setMatrixAt(i, tmpO.matrix);
    });
    confetti.mesh.instanceMatrix.needsUpdate = true;
    if (confetti.t > 9) { scene.remove(confetti.mesh); confetti = null; }
  }
  // LED wall: redraw ~30 fps
  ledT += dt;
  if (ledDirty || ledT > 1 / 30) { drawLED(t * m + (m ? 0 : 1)); drawSide(t * m); ledT = 0; ledDirty = false; }
  composer.render();
  // one-time quality check after the first seconds
  if (!checked) {
    frames++; frameAcc += dt;
    if (frames === 90) {
      checked = true;
      if (frameAcc / frames > 1 / 40) { renderer.setPixelRatio(Math.max(0.6, renderer.getPixelRatio() * 0.7)); bloom.resolution.set(innerWidth / 3, innerHeight / 3); resize(); }
    }
  }
}

/* ---------------- API ---------------- */
function mode(name, instant) {
  const s = SHOTS[name] || SHOTS.attract;
  cam.tPos.set(...s.pos); cam.tLook.set(...s.look); cam.sway = s.sway;
  if (instant) { cam.pos.copy(cam.tPos); cam.look.copy(cam.tLook); }
  energyTarget = name === 'play' ? 0.55 : name === 'results' ? 0.7 : 0.35;
  tint.set(name === 'play' ? C.cyan : C.cyan);
}
// The wall only shows lettering on the title screen, where the camera frames it clear of the UI.
// Elsewhere it plays motion graphics tinted by the moment (gold when someone beats the pro).
function screen(d) {
  screenData = Object.assign({ kicker: '', title: 'PRO OR NOT?', big: '', sub: '', accent: '#19c3ff', bar: -1 }, d);
  if (d.big || d.kicker) screenData.title = '';
  ledDirty = true;
}
function bar(f) { screenData.bar = f; }
function react(kind) {
  if (kind === 'hit') { for (const b of beams) b.flash = Math.max(b.flash, 0.5); energy = Math.min(1, energy + 0.08); }
  else if (kind === 'miss') { energy = Math.max(0.2, energy - 0.06); }
  else if (kind === 'big') { for (const b of beams) b.flash = 1; energy = 1; }
}
function celebrate(big) { energyTarget = big ? 1 : 0.75; tint.set(big ? C.gold : C.cyan); burst(big); for (const b of beams) b.flash = 1; }

// If WebGL is unavailable init throws, the page falls back to a CSS backdrop and every call becomes a no-op.
let ready = false;
const guard = (f) => (...a) => { if (ready) return f(...a); };
window.Arena = { init: (c) => { init(c); ready = true; }, mode: guard(mode), screen: guard(screen), bar: guard(bar), react: guard(react), celebrate: guard(celebrate) };
