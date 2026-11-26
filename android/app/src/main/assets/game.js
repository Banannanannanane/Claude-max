import * as THREE from './three.module.min.js';

// ---------------------------------------------------------------------------
// Constants & data
// ---------------------------------------------------------------------------
const WORLD = 420;          // terrain size (m)
const SEG = 150;            // terrain segments
const HALF = WORLD / 2;
const SAVE_KEY = 'novaterra_save_v1';
const REACH = 7;

const RES = {
  fer:      { name: 'Fer',      color: 0x9a6a55, count: 140 },
  glace:    { name: 'Glace',    color: 0xcfefff, count: 110 },
  silicium: { name: 'Silicium', color: 0x8d7bc4, count: 100 },
  titane:   { name: 'Titane',   color: 0xd8dde2, count: 60 },
  cobalt:   { name: 'Cobalt',   color: 0x2f62d8, count: 55 },
  uranium:  { name: 'Uranium',  color: 0x7cff4a, count: 25 },
};
const RES_KEYS = Object.keys(RES);

// Consumables / items that live in the inventory as well
const ITEMS = {
  eau:    { name: 'Eau',    color: 0x4f8cff },
  ration: { name: 'Ration', color: 0xf2b84b },
};

// Buildings. o2/heat/pressure are per second. energy: + produced / - consumed
const BUILD = {
  solaire:  { name: 'Panneau solaire',  cost: { fer: 1, silicium: 1 }, energy: 4, unlock: 0, desc: '+4 énergie' },
  eolienne: { name: 'Éolienne',         cost: { fer: 2, titane: 1 }, energy: 7, unlock: 150, desc: '+7 énergie (vent)' },
  reacteur: { name: 'Réacteur nucléaire', cost: { titane: 3, uranium: 2, fer: 2 }, energy: 40, unlock: 1500, desc: '+40 énergie' },
  foreuse:  { name: 'Foreuse',          cost: { fer: 2, titane: 1 }, energy: -3, pressure: 0.25, unlock: 0, desc: 'Libère des gaz : +0.25 Pa/s' },
  foreuse2: { name: 'Foreuse T2',       cost: { fer: 3, titane: 2, cobalt: 1 }, energy: -9, pressure: 1.2, unlock: 400, desc: '+1.2 Pa/s' },
  chauffage:{ name: 'Chauffage',        cost: { fer: 1, cobalt: 1, silicium: 1 }, energy: -2, heat: 0.25, unlock: 0, desc: 'Réchauffe : +0.25 K/s' },
  chauffage2:{ name: 'Chauffage T2',    cost: { fer: 2, cobalt: 2, titane: 1 }, energy: -8, heat: 1.2, unlock: 400, desc: '+1.2 K/s' },
  vegetube: { name: 'Végétube',         cost: { glace: 2, silicium: 1 }, energy: -2, o2: 0.25, unlock: 0, desc: 'Plantes : +0.25 ppm O₂/s' },
  vegetube2:{ name: 'Végétube T2',      cost: { glace: 3, silicium: 2, cobalt: 1 }, energy: -7, o2: 1.2, unlock: 400, desc: '+1.2 ppm/s' },
  serre:    { name: 'Serre',            cost: { glace: 2, fer: 1, silicium: 1 }, energy: -2, food: true, unlock: 0, desc: 'Produit une ration / 40 s' },
  condens:  { name: 'Condenseur',       cost: { fer: 2, silicium: 1, cobalt: 1 }, energy: -2, water: true, unlock: 60, desc: 'Produit de l\'eau / 35 s' },
  abri:     { name: 'Abri pressurisé',  cost: { fer: 3, silicium: 2, glace: 1 }, energy: 0, shelter: true, unlock: 0, desc: 'Recharge l\'oxygène à proximité' },
  balise:   { name: 'Balise',           cost: { fer: 1 }, energy: 0, unlock: 0, desc: 'Repère lumineux' },
  fusee:    { name: 'Fusée à spores',   cost: { titane: 4, uranium: 2, cobalt: 2, silicium: 2 }, energy: 0, unlock: 3000, rocket: true, desc: 'Lancement : +600 O₂ instantané' },
};

const CRAFT = {
  eau:     { name: 'Eau purifiée',     cost: { glace: 1 }, give: 'eau', desc: 'Boisson' },
  ration:  { name: 'Ration de survie', cost: { glace: 1, cobalt: 1 }, give: 'ration', desc: 'Nourriture d\'urgence' },
  o2tank:  { name: 'Réservoir O₂ +',   cost: { fer: 3, silicium: 2 }, upgrade: 'o2max', desc: 'Oxygène max ×1.6', once: true },
  o2tank2: { name: 'Réservoir O₂ ++',  cost: { titane: 3, cobalt: 2 }, upgrade: 'o2max2', desc: 'Oxygène max ×2.4', once: true, need: 'o2max', unlock: 300 },
  sac:     { name: 'Sac à dos',        cost: { fer: 3, titane: 1 }, upgrade: 'bag', desc: 'Capacité 40 → 70', once: true },
  sac2:    { name: 'Sac à dos II',     cost: { titane: 3, cobalt: 2 }, upgrade: 'bag2', desc: 'Capacité → 110', once: true, need: 'bag', unlock: 400 },
  laser:   { name: 'Foreuse laser',    cost: { titane: 2, cobalt: 2, silicium: 1 }, upgrade: 'drill', desc: 'Minage 2× plus rapide', once: true },
  bottes:  { name: 'Bottes à ressorts', cost: { titane: 2, silicium: 1 }, upgrade: 'boots', desc: 'Saut et vitesse +35 %', once: true },
};

// Terraformation stages (based on total Ti)
const STAGES = [
  { ti: 0,     name: 'Désert stérile' },
  { ti: 150,   name: 'Nuages de vapeur' },
  { ti: 500,   name: 'Fonte des glaces' },
  { ti: 1200,  name: 'Premières pluies' },
  { ti: 2500,  name: 'Ciel bleu' },
  { ti: 4000,  name: 'Lichens et mousses' },
  { ti: 6500,  name: 'Forêts naissantes' },
  { ti: 10000, name: 'Monde habitable' },
];

// ---------------------------------------------------------------------------
// Noise
// ---------------------------------------------------------------------------
let SEED = 1337;
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263 + SEED * 144665) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct = 5) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); a *= 0.5; f *= 2.03; }
  return s;
}
function heightAt(x, z) {
  const n = fbm(x * 0.008 + 10, z * 0.008 - 4);
  const ridge = 1 - Math.abs(fbm(x * 0.017 - 7, z * 0.017 + 3, 4) * 2 - 1);
  const crater = Math.max(0, 1 - Math.hypot(x + 60, z - 40) / 55);
  let h = (n - 0.5) * 34 + ridge * ridge * 14 - crater * crater * 14;
  const edge = Math.max(Math.abs(x), Math.abs(z)) / HALF;  // mountains at the border
  if (edge > 0.82) h += Math.pow((edge - 0.82) / 0.18, 2) * 45;
  return h;
}
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
const state = {
  pos: new THREE.Vector3(0, 0, 0), yaw: 0, pitch: 0, vy: 0, grounded: false,
  o2: 100, water: 100, food: 100,
  inv: {}, upgrades: {},
  tiO2: 0, tiHeat: 0, tiPres: 0,
  buildings: [],   // {type, x, z, r, t}
  nodes: [],       // {type, x, y, z, s, alive, respawn}
  time: 0.25,      // day cycle 0..1
  seed: 1337,
};
let sensitivity = 1;
let quality = 1;
let running = false;

const totalTi = () => state.tiO2 + state.tiHeat + state.tiPres;
const invCount = () => Object.values(state.inv).reduce((a, b) => a + b, 0);
const invMax = () => state.upgrades.bag2 ? 110 : state.upgrades.bag ? 70 : 40;
const o2Max = () => state.upgrades.o2max2 ? 240 : state.upgrades.o2max ? 160 : 100;

// ---------------------------------------------------------------------------
// Renderer / scene
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 900);
scene.fog = new THREE.Fog(0xc07a52, 40, 260);

const hemi = new THREE.HemisphereLight(0xffd6b0, 0x50302a, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffeedd, 1.6);
scene.add(sun);
const ambient = new THREE.AmbientLight(0xffffff, 0.15);
scene.add(ambient);

// Sky dome with gradient shader
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x6b3a2a) }, bottom: { value: new THREE.Color(0xd99566) }, sunDir: { value: new THREE.Vector3(0, 1, 0) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; varying vec3 vP;
    void main(){ float h = clamp(vP.y*1.4+0.15,0.0,1.0); vec3 c = mix(bottom, top, h);
      float s = max(dot(normalize(vP), normalize(sunDir)), 0.0); c += vec3(1.0,0.85,0.6)*pow(s,350.0)*2.0 + vec3(1.0,0.6,0.3)*pow(s,8.0)*0.25;
      gl_FragColor = vec4(c,1.0); }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 24, 12), skyMat);
scene.add(sky);

// Stars
const starGeo = new THREE.BufferGeometry();
{
  const r = rng(99), p = [];
  for (let i = 0; i < 900; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(r() * 0.95);
    p.push(Math.sin(ph) * Math.cos(th) * 700, Math.cos(ph) * 700, Math.sin(ph) * Math.sin(th) * 700);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
}
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// Terrain
let terrain, terrainGeo, baseColors;
function buildTerrain() {
  if (terrain) { scene.remove(terrain); terrainGeo.dispose(); }
  terrainGeo = new THREE.PlaneGeometry(WORLD, WORLD, SEG, SEG);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  baseColors = new Float32Array(pos.count * 4); // r,g,b,slope-ish helper
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
  }
  terrainGeo.computeVertexNormals();
  const nrm = terrainGeo.attributes.normal;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = pos.getY(i);
    const flat = nrm.getY(i);
    const v = fbm(x * 0.05, z * 0.05, 3);
    c.setHSL(0.03 + v * 0.03, 0.45 + v * 0.2, 0.28 + v * 0.12 + h * 0.004);
    if (flat < 0.8) c.multiplyScalar(0.78);
    baseColors[i * 4] = c.r; baseColors[i * 4 + 1] = c.g; baseColors[i * 4 + 2] = c.b; baseColors[i * 4 + 3] = flat;
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  terrain = new THREE.Mesh(terrainGeo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(terrain);
}

let lastVeg = -1, lastWaterLvl = -999;
function recolorTerrain(veg, wl) {
  if (Math.abs(veg - lastVeg) < 0.01 && Math.abs(wl - lastWaterLvl) < 0.05) return;
  lastVeg = veg; lastWaterLvl = wl;
  const pos = terrainGeo.attributes.position, col = terrainGeo.attributes.color;
  const g = new THREE.Color(), b = new THREE.Color(), sand = new THREE.Color(0x8a7a5a);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = pos.getY(i);
    b.setRGB(baseColors[i * 4], baseColors[i * 4 + 1], baseColors[i * 4 + 2]);
    const flat = baseColors[i * 4 + 3];
    const n = fbm(x * 0.03 + 50, z * 0.03, 3);
    // vegetation grows on flat ground, near water first, not too high
    const nearWater = THREE.MathUtils.clamp(1 - (h - wl) / 25, 0, 1);
    let amt = veg * 1.6 * flat * flat * (0.5 + nearWater) * (0.6 + n * 0.8) - (h > 18 ? (h - 18) * 0.06 : 0);
    amt = THREE.MathUtils.clamp(amt, 0, 1);
    g.setHSL(0.27 + n * 0.08, 0.5, 0.22 + n * 0.1);
    b.lerp(g, amt);
    if (h < wl + 0.8 && h > wl - 3) b.lerp(sand, 0.5 * Math.min(1, veg * 3 + 0.3));
    col.setXYZ(i, b.r, b.g, b.b);
  }
  col.needsUpdate = true;
}

// Water
const waterMat = new THREE.MeshLambertMaterial({ color: 0x2a6f9a, transparent: true, opacity: 0.78 });
const water = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 1.2, WORLD * 1.2), waterMat);
water.rotation.x = -Math.PI / 2;
water.position.y = -40;
scene.add(water);

// Clouds
const cloudGroup = new THREE.Group();
scene.add(cloudGroup);
{
  const r = rng(7);
  const cg = new THREE.SphereGeometry(1, 8, 6);
  const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, fog: false });
  for (let i = 0; i < 26; i++) {
    const cl = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(cg, cm);
      m.scale.set(14 + r() * 14, 4 + r() * 3, 10 + r() * 8);
      m.position.set((r() - 0.5) * 30, r() * 3, (r() - 0.5) * 16);
      cl.add(m);
    }
    cl.position.set((r() - 0.5) * WORLD * 1.4, 70 + r() * 30, (r() - 0.5) * WORLD * 1.4);
    cloudGroup.add(cl);
  }
  cloudGroup.userData.mat = cm;
}

// Rain particles
const rainGeo = new THREE.BufferGeometry();
const RAIN_N = 1500;
rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(RAIN_N * 3), 3));
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xaaccff, size: 0.12, transparent: true, opacity: 0.6 }));
rain.visible = false;
scene.add(rain);
{
  const p = rainGeo.attributes.position.array;
  for (let i = 0; i < RAIN_N; i++) { p[i * 3] = (Math.random() - 0.5) * 60; p[i * 3 + 1] = Math.random() * 30; p[i * 3 + 2] = (Math.random() - 0.5) * 60; }
}

// Trees (instanced)
const MAX_TREES = 450;
const trunkGeo = new THREE.CylinderGeometry(0.15, 0.25, 2.2, 6); trunkGeo.translate(0, 1.1, 0);
const crownGeo = new THREE.ConeGeometry(1.3, 3.4, 7); crownGeo.translate(0, 3.6, 0);
const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x5a3d2a }), MAX_TREES);
const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial({ color: 0x2f7a3a }), MAX_TREES);
trunks.count = 0; crowns.count = 0;
scene.add(trunks, crowns);
const treeSpots = [];
{
  const r = rng(4242);
  let tries = 0;
  while (treeSpots.length < MAX_TREES && tries++ < 20000) {
    const x = (r() - 0.5) * WORLD * 0.85, z = (r() - 0.5) * WORLD * 0.85;
    const h = heightAt(x, z);
    const dx = heightAt(x + 1, z) - h, dz = heightAt(x, z + 1) - h;
    if (Math.hypot(dx, dz) > 0.6 || h > 16) continue;
    treeSpots.push({ x, z, h, s: 0.7 + r() * 0.8, rot: r() * 6.28 });
  }
  treeSpots.sort((a, b) => a.h - b.h); // lower first (near water)
}
function updateTrees(n, wl) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let c = 0;
  for (let i = 0; i < treeSpots.length && c < n; i++) {
    const t = treeSpots[i];
    if (t.h < wl + 0.5) continue;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot);
    s.setScalar(t.s); p.set(t.x, t.h - 0.1, t.z);
    m.compose(p, q, s);
    trunks.setMatrixAt(c, m); crowns.setMatrixAt(c, m); c++;
  }
  trunks.count = crowns.count = c;
  trunks.instanceMatrix.needsUpdate = crowns.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Resource nodes (instanced per type)
// ---------------------------------------------------------------------------
const nodeMeshes = {};
const nodeGeo = new THREE.IcosahedronGeometry(0.7, 0);
for (const k of RES_KEYS) {
  const mat = new THREE.MeshLambertMaterial({ color: RES[k].color, flatShading: true, emissive: k === 'uranium' ? 0x2a6a10 : k === 'glace' ? 0x223340 : 0x000000 });
  const im = new THREE.InstancedMesh(nodeGeo, mat, RES[k].count);
  im.userData.type = k;
  im.frustumCulled = false;
  nodeMeshes[k] = im;
  scene.add(im);
}
function randomNodePos(r, type) {
  for (let t = 0; t < 50; t++) {
    const x = (r() - 0.5) * WORLD * 0.86, z = (r() - 0.5) * WORLD * 0.86;
    const h = heightAt(x, z);
    // rarer resources further from spawn
    const d = Math.hypot(x, z);
    if ((type === 'uranium' || type === 'cobalt') && d < 60) continue;
    if (type === 'titane' && d < 25) continue;
    if (type === 'glace' && h > 10 && r() < 0.5) return { x, y: h, z };
    return { x, y: h, z };
  }
  return { x: 0, y: heightAt(0, 0), z: 0 };
}
function generateNodes() {
  const r = rng(state.seed * 31 + 5);
  state.nodes = [];
  for (const k of RES_KEYS) {
    for (let i = 0; i < RES[k].count; i++) {
      const p = randomNodePos(r, k);
      state.nodes.push({ type: k, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), s: +(0.7 + r() * 0.7).toFixed(2), rot: +(r() * 6.28).toFixed(2), alive: 1, respawn: 0 });
    }
  }
  // guarantee some starter resources near spawn
  const starters = ['fer', 'fer', 'fer', 'silicium', 'silicium', 'glace', 'glace', 'fer', 'silicium', 'glace', 'titane', 'titane'];
  starters.forEach((k, i) => {
    const n = state.nodes.find(n => n.type === k && !n._starter && Math.hypot(n.x, n.z) > 20);
    if (!n) return;
    const a = i / starters.length * Math.PI * 2, d = 7 + (i % 3) * 3;
    n.x = Math.cos(a) * d + 4; n.z = Math.sin(a) * d - 6; n.y = heightAt(n.x, n.z); n._starter = true;
  });
}
function refreshNodeMeshes() {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0.3, 1, 0.2).normalize();
  const idx = {};
  for (const k of RES_KEYS) idx[k] = 0;
  for (const n of state.nodes) {
    const im = nodeMeshes[n.type];
    const i = idx[n.type]++;
    n.i = i;
    q.setFromAxisAngle(up, n.rot);
    s.set(n.s, n.s * (n.type === 'glace' ? 1.3 : 0.8), n.s);
    if (!n.alive) s.setScalar(0);
    p.set(n.x, n.y + 0.15, n.z);
    m.compose(p, q, s);
    im.setMatrixAt(i, m);
  }
  for (const k of RES_KEYS) { nodeMeshes[k].instanceMatrix.needsUpdate = true; nodeMeshes[k].computeBoundingSphere(); }
}
function nodeByInstance(type, i) {
  return state.nodes.find(n => n.type === type && n.i === i);
}

// ---------------------------------------------------------------------------
// Building meshes
// ---------------------------------------------------------------------------
const M = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const mats = {
  metal: M(0xb8bfc6), dark: M(0x3b4148), panel: M(0x1d3a6e, 0x0a1430), glass: new THREE.MeshLambertMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.45 }),
  green: M(0x3fae4a, 0x0c2a0e), orange: M(0xe0702a, 0x401500), glow: M(0x7fffd4, 0x3fbfa0), red: M(0xd04040, 0x501010), white: M(0xeeeeee),
};
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 10) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return m; }

function makeBuildingMesh(type) {
  const g = new THREE.Group();
  switch (type) {
    case 'solaire': {
      g.add(cyl(0.08, 0.08, 1.2, mats.metal, 0, 0.6, 0));
      const p = box(2.2, 0.08, 1.4, mats.panel, 0, 1.25, 0); p.rotation.x = -0.4; g.add(p); break;
    }
    case 'eolienne': {
      g.add(cyl(0.12, 0.22, 7, mats.white, 0, 3.5, 0));
      const hub = new THREE.Group(); hub.position.set(0, 7, 0.3);
      for (let i = 0; i < 3; i++) { const b = box(0.25, 3, 0.06, mats.white, 0, 1.5, 0); const pv = new THREE.Group(); pv.add(b); pv.rotation.z = i * 2.094; hub.add(pv); }
      g.add(hub); g.userData.spin = hub; break;
    }
    case 'reacteur': {
      g.add(cyl(1.8, 2.2, 3, mats.metal, 0, 1.5, 0, 16));
      g.add(cyl(1.0, 1.0, 0.4, mats.glow, 0, 3.2, 0, 16));
      g.add(box(0.6, 1.6, 0.6, mats.dark, 2.2, 0.8, 0)); break;
    }
    case 'foreuse': case 'foreuse2': {
      const big = type === 'foreuse2' ? 1.4 : 1;
      g.add(box(1.6 * big, 0.6, 1.6 * big, mats.dark, 0, 0.3, 0));
      const t = new THREE.Group(); t.position.y = 0.6;
      [[-0.6, -0.6], [0.6, -0.6], [0, 0.6]].forEach(([x, z]) => { const l = cyl(0.07, 0.07, 3.2 * big, mats.metal, x * big * 0.5, 1.5 * big, z * big * 0.5); l.rotation.z = -x * 0.25; l.rotation.x = z * 0.2; t.add(l); });
      t.add(cyl(0.25, 0.05, 1.2, mats.orange, 0, 0.2, 0)); g.add(t);
      g.add(cyl(0.18, 0.18, 0.3, mats.glow, 0, 3.4 * big, 0)); g.userData.spin = t; break;
    }
    case 'chauffage': case 'chauffage2': {
      const big = type === 'chauffage2' ? 1.35 : 1;
      g.add(box(1.4 * big, 1.6 * big, 1.4 * big, mats.metal, 0, 0.8 * big, 0));
      for (let i = 0; i < 4; i++) g.add(box(1.45 * big, 0.08, 0.08, mats.orange, 0, 0.4 + i * 0.35 * big, 0.71 * big));
      g.add(cyl(0.2, 0.2, 1, mats.dark, 0.3, 2 * big, 0.3)); break;
    }
    case 'vegetube': case 'vegetube2': {
      const big = type === 'vegetube2' ? 1.4 : 1;
      g.add(cyl(0.6 * big, 0.7 * big, 0.3, mats.dark, 0, 0.15, 0));
      g.add(cyl(0.55 * big, 0.55 * big, 2 * big, mats.glass, 0, 1.3 * big, 0));
      for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22 * big, 6, 5), mats.green); s.position.set(Math.cos(i * 1.3) * 0.25 * big, 0.6 + i * 0.32 * big, Math.sin(i * 1.3) * 0.25 * big); g.add(s); }
      g.add(cyl(0.6 * big, 0.6 * big, 0.12, mats.metal, 0, 2.35 * big, 0)); break;
    }
    case 'serre': {
      g.add(box(3, 0.2, 2, mats.dark, 0, 0.1, 0));
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3, 10, 1, false, 0, Math.PI), mats.glass); roof.rotation.z = Math.PI / 2; roof.position.y = 0.2; g.add(roof);
      for (let i = 0; i < 6; i++) g.add(box(0.3, 0.4, 0.3, mats.green, -1.1 + i * 0.44, 0.4, 0)); break;
    }
    case 'condens': {
      g.add(cyl(0.7, 0.9, 1.8, mats.metal, 0, 0.9, 0));
      g.add(cyl(0.3, 0.3, 0.8, new THREE.MeshLambertMaterial({ color: 0x4f8cff, emissive: 0x102040 }), 0, 2.2, 0)); break;
    }
    case 'abri': {
      const d = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mats.metal); g.add(d);
      g.add(box(1.4, 2, 0.6, mats.dark, 0, 1, 2.8));
      g.add(box(0.9, 0.12, 0.62, mats.glow, 0, 2.05, 2.8));
      g.add(cyl(0.05, 0.05, 2, mats.metal, 1.5, 3.5, 0)); g.add(cyl(0.15, 0.15, 0.15, mats.red, 1.5, 4.5, 0)); break;
    }
    case 'balise': {
      g.add(cyl(0.05, 0.1, 3, mats.metal, 0, 1.5, 0));
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), mats.glow); l.position.y = 3.1; g.add(l);
      const beam = cyl(0.12, 0.12, 60, new THREE.MeshBasicMaterial({ color: 0x7fffd4, transparent: true, opacity: 0.25, depthWrite: false }), 0, 33, 0, 6); beam.raycast = () => {}; g.add(beam); break;
    }
    case 'fusee': {
      g.add(box(4, 0.4, 4, mats.dark, 0, 0.2, 0));
      const body = cyl(0.8, 0.8, 7, mats.white, 0, 4.4, 0, 14); g.add(body);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2, 14), mats.red); nose.position.y = 8.9; g.add(nose);
      for (let i = 0; i < 4; i++) { const f = box(0.1, 1.6, 1, mats.red, Math.cos(i * 1.57) * 0.85, 1.6, Math.sin(i * 1.57) * 0.85); f.rotation.y = -i * 1.57; g.add(f); }
      g.userData.rocket = true; break;
    }
  }
  return g;
}

const buildGroup = new THREE.Group();
scene.add(buildGroup);
const buildMeshes = [];  // parallel to state.buildings
function addBuildingMesh(b) {
  const g = makeBuildingMesh(b.type);
  g.position.set(b.x, heightAt(b.x, b.z), b.z);
  g.rotation.y = b.r;
  g.userData.b = b;
  g.traverse(o => { o.userData.root = g; });
  buildGroup.add(g);
  buildMeshes.push(g);
  return g;
}
function rebuildAllBuildings() {
  while (buildMeshes.length) buildGroup.remove(buildMeshes.pop());
  state.buildings.forEach(addBuildingMesh);
}

// ---------------------------------------------------------------------------
// UI helpers
// ---------------------------------------------------------------------------
const $ = id => document.getElementById(id);
let toastTimer = 0;
function toast(msg, t = 2.6) { const e = $('toast'); e.innerHTML = msg; e.style.opacity = 1; toastTimer = t; }
const costStr = cost => Object.entries(cost).map(([k, v]) => `${v} ${(RES[k] || ITEMS[k]).name}`).join(', ');
const canAfford = cost => Object.entries(cost).every(([k, v]) => (state.inv[k] || 0) >= v);
function pay(cost) { for (const [k, v] of Object.entries(cost)) { state.inv[k] -= v; if (!state.inv[k]) delete state.inv[k]; } }
function give(k, n = 1) {
  if (invCount() + n > invMax()) { toast('Inventaire plein !'); return false; }
  state.inv[k] = (state.inv[k] || 0) + n; return true;
}
const hex = c => '#' + c.toString(16).padStart(6, '0');
function renderInv() {
  const parts = [];
  for (const k of [...RES_KEYS, ...Object.keys(ITEMS)]) {
    const n = state.inv[k]; if (!n) continue;
    const d = RES[k] || ITEMS[k];
    parts.push(`<div class="it"><i style="background:${hex(d.color)}"></i>${d.name} ${n}</div>`);
  }
  parts.push(`<div class="it" style="opacity:.7">${invCount()}/${invMax()}</div>`);
  $('inv').innerHTML = parts.join('');
}

function energyBalance() {
  let prod = 0, cons = 0;
  for (const b of state.buildings) { const e = BUILD[b.type].energy || 0; if (e > 0) prod += e * (b.type === 'solaire' ? solarFactor() : 1); else cons -= e; }
  return { prod, cons };
}
function solarFactor() { const s = Math.sin(state.time * Math.PI * 2); return s > 0 ? 0.5 + s * 0.5 : 0.25; }

function openModal(id) { $(id).style.display = 'flex'; paused = true; if (document.pointerLockElement) document.exitPointerLock(); }
function closeModals() { document.querySelectorAll('.modal').forEach(m => m.style.display = 'none'); paused = false; }
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeModals));

function renderBuildMenu() {
  const ti = totalTi();
  const groups = { 'Énergie': ['solaire', 'eolienne', 'reacteur'], 'Terraformation': ['foreuse', 'foreuse2', 'chauffage', 'chauffage2', 'vegetube', 'vegetube2', 'fusee'], 'Survie': ['abri', 'serre', 'condens', 'balise'] };
  let html = '';
  for (const [g, list] of Object.entries(groups)) {
    html += `<h3>${g}</h3><div class="grid">`;
    for (const k of list) {
      const b = BUILD[k], locked = ti < b.unlock, ok = !locked && canAfford(b.cost);
      const en = b.energy ? (b.energy > 0 ? `⚡ +${b.energy}` : `⚡ ${b.energy}`) : '';
      html += `<div class="card ${locked ? 'locked' : ok ? 'ok' : ''}"><b>${b.name}</b>${b.desc} ${en}<div class="cost">${locked ? `🔒 Débloqué à ${b.unlock} Ti` : costStr(b.cost)}</div>
        <button class="act" data-build="${k}" ${ok ? '' : 'disabled'}>Construire</button></div>`;
    }
    html += '</div>';
  }
  $('buildList').innerHTML = html;
  $('buildList').querySelectorAll('[data-build]').forEach(e => e.addEventListener('click', () => { closeModals(); startPlacing(e.dataset.build); }));
}
function renderCraftMenu() {
  const ti = totalTi();
  let html = '<div class="grid">';
  for (const [k, c] of Object.entries(CRAFT)) {
    const done = c.once && state.upgrades[c.upgrade];
    const locked = (c.unlock && ti < c.unlock) || (c.need && !state.upgrades[c.need]);
    const ok = !done && !locked && canAfford(c.cost);
    html += `<div class="card ${locked ? 'locked' : ok ? 'ok' : ''}"><b>${c.name}</b>${c.desc}<div class="cost">${done ? '✔ Équipé' : locked ? `🔒 ${c.unlock ? c.unlock + ' Ti' : ''}${c.need ? ' (prérequis)' : ''}` : costStr(c.cost)}</div>
      <button class="act" data-craft="${k}" ${ok ? '' : 'disabled'}>Fabriquer</button></div>`;
  }
  html += '</div>';
  $('craftList').innerHTML = html;
  $('craftList').querySelectorAll('[data-craft]').forEach(e => e.addEventListener('click', () => craft(e.dataset.craft)));
}
function craft(k) {
  const c = CRAFT[k];
  if (!canAfford(c.cost)) return;
  if (c.give) {
    pay(c.cost);
    if (!give(c.give)) { for (const [r, v] of Object.entries(c.cost)) state.inv[r] = (state.inv[r] || 0) + v; return; }
    toast(`${c.name} fabriqué`);
  } else if (c.upgrade) {
    pay(c.cost); state.upgrades[c.upgrade] = true; toast(`${c.name} équipé !`);
  }
  renderCraftMenu(); renderInv();
}

// ---------------------------------------------------------------------------
// Placement
// ---------------------------------------------------------------------------
let placing = null; // {type, ghost, r}
const ghostMat = new THREE.MeshBasicMaterial({ color: 0x7fffd4, transparent: true, opacity: 0.45, depthWrite: false });
const ghostBad = new THREE.MeshBasicMaterial({ color: 0xff5050, transparent: true, opacity: 0.45, depthWrite: false });
function startPlacing(type) {
  cancelPlacing();
  const g = makeBuildingMesh(type);
  g.traverse(o => { if (o.isMesh) o.material = ghostMat; });
  scene.add(g);
  placing = { type, ghost: g, r: state.yaw + Math.PI, ok: true };
  $('buildBar').style.display = 'flex';
  $('actBtns').style.display = 'none';
  toast(`Placez : ${BUILD[type].name}`);
}
function cancelPlacing() {
  if (placing) scene.remove(placing.ghost);
  placing = null;
  $('buildBar').style.display = 'none';
  $('actBtns').style.display = 'grid';
}
function placementPos() {
  const d = placing && (placing.type === 'abri' || placing.type === 'fusee' || placing.type === 'reacteur') ? 8 : 5;
  const x = state.pos.x - Math.sin(state.yaw) * d, z = state.pos.z - Math.cos(state.yaw) * d;
  return { x, z, y: heightAt(x, z) };
}
function updatePlacing() {
  if (!placing) return;
  const p = placementPos();
  placing.ghost.position.set(p.x, p.y, p.z);
  placing.ghost.rotation.y = placing.r;
  const tooClose = state.buildings.some(b => Math.hypot(b.x - p.x, b.z - p.z) < 1.8);
  const ok = !tooClose && p.y > water.position.y - 0.5 && Math.max(Math.abs(p.x), Math.abs(p.z)) < HALF * 0.9;
  if (ok !== placing.ok) { placing.ok = ok; placing.ghost.traverse(o => { if (o.isMesh) o.material = ok ? ghostMat : ghostBad; }); }
}
function confirmPlacing() {
  if (!placing) return;
  const b = BUILD[placing.type];
  if (!placing.ok) { toast('Emplacement invalide'); return; }
  if (!canAfford(b.cost)) { toast('Ressources insuffisantes'); cancelPlacing(); return; }
  pay(b.cost);
  const p = placementPos();
  const nb = { type: placing.type, x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: +placing.r.toFixed(2), t: 0 };
  if (b.rocket) {
    nb.launch = 6;
  }
  state.buildings.push(nb);
  addBuildingMesh(nb);
  toast(`${b.name} construit`);
  renderInv();
  if (!canAfford(b.cost)) cancelPlacing();
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------
const input = { mx: 0, my: 0, mine: false, jump: false, keys: {} };
let paused = true;

// joystick
const joy = $('joy'), knob = $('knob');
let joyId = null, joyC = { x: 0, y: 0 };
joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); const r = joy.getBoundingClientRect(); joyC = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; moveJoy(e); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
const endJoy = e => { if (e.pointerId !== joyId) return; joyId = null; input.mx = input.my = 0; knob.style.transform = ''; };
joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);
function moveJoy(e) {
  let dx = e.clientX - joyC.x, dy = e.clientY - joyC.y;
  const max = 52, l = Math.hypot(dx, dy);
  if (l > max) { dx *= max / l; dy *= max / l; }
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  input.mx = dx / max; input.my = dy / max;
}
// look area
const look = $('look');
let lookId = null, lastLook = null;
look.addEventListener('pointerdown', e => { if (lookId !== null) return; lookId = e.pointerId; look.setPointerCapture(e.pointerId); lastLook = { x: e.clientX, y: e.clientY }; });
look.addEventListener('pointermove', e => {
  if (e.pointerId !== lookId) return;
  const dx = e.clientX - lastLook.x, dy = e.clientY - lastLook.y; lastLook = { x: e.clientX, y: e.clientY };
  rotateView(dx * 0.0055, dy * 0.0055);
});
const endLook = e => { if (e.pointerId === lookId) lookId = null; };
look.addEventListener('pointerup', endLook); look.addEventListener('pointercancel', endLook);
function rotateView(dx, dy) {
  state.yaw -= dx * sensitivity; state.pitch -= dy * sensitivity;
  state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch));
}
// buttons
function hold(id, on, off) {
  const e = $(id);
  e.addEventListener('pointerdown', ev => { ev.preventDefault(); e.classList.add('on'); on(); });
  const up = () => { e.classList.remove('on'); off && off(); };
  e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('pointerleave', up);
}
hold('bMine', () => input.mine = true, () => input.mine = false);
hold('bJump', () => input.jump = true, () => input.jump = false);
hold('bEat', eat); hold('bDrink', drink);
hold('bBuild', () => { renderBuildMenu(); openModal('buildMenu'); });
hold('bCraft', () => { renderCraftMenu(); openModal('craftMenu'); });
hold('bMenu', () => openModal('pauseMenu'));
hold('bRotate', () => { if (placing) placing.r += Math.PI / 4; });
hold('bPlace', confirmPlacing);
hold('bCancel', cancelPlacing);

// keyboard + mouse (desktop)
const isTouch = matchMedia('(pointer: coarse)').matches;
window.addEventListener('keydown', e => {
  input.keys[e.code] = true;
  if (paused) { if (e.code === 'Escape') closeModals(); return; }
  if (e.code === 'KeyE') input.mine = true;
  if (e.code === 'Space') input.jump = true;
  if (e.code === 'KeyB') { renderBuildMenu(); openModal('buildMenu'); }
  if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); renderCraftMenu(); openModal('craftMenu'); }
  if (e.code === 'KeyF') eat();
  if (e.code === 'KeyG') drink();
  if (e.code === 'KeyR' && placing) placing.r += Math.PI / 4;
  if (e.code === 'Escape') { if (placing) cancelPlacing(); else openModal('pauseMenu'); }
});
window.addEventListener('keyup', e => { input.keys[e.code] = false; if (e.code === 'KeyE') input.mine = false; if (e.code === 'Space') input.jump = false; });
renderer.domElement.addEventListener('click', () => { if (!isTouch && !paused) renderer.domElement.requestPointerLock?.(); });
look.addEventListener('mousedown', e => {
  if (isTouch || paused) return;
  if (!document.pointerLockElement) { renderer.domElement.requestPointerLock?.(); return; }
});
window.addEventListener('mousedown', e => { if (document.pointerLockElement && e.button === 0) { if (placing) confirmPlacing(); else input.mine = true; } if (document.pointerLockElement && e.button === 2 && placing) cancelPlacing(); });
window.addEventListener('mouseup', e => { if (e.button === 0 && !input.keys.KeyE) input.mine = false; });
window.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('mousemove', e => { if (document.pointerLockElement) rotateView(e.movementX * 0.0025, e.movementY * 0.0025); });
if (!isTouch) { $('joy').style.display = 'none'; }

function eat() {
  if (!state.inv.ration) { toast('Aucune ration. Fabriquez-en ou construisez une serre.'); return; }
  if (state.food > 95) { toast('Vous n\'avez pas faim'); return; }
  state.inv.ration--; if (!state.inv.ration) delete state.inv.ration;
  state.food = Math.min(100, state.food + 45); toast('Miam !'); renderInv();
}
function drink() {
  if (!state.inv.eau) { toast('Pas d\'eau. Fabriquez-en avec de la glace.'); return; }
  if (state.water > 95) { toast('Vous n\'avez pas soif'); return; }
  state.inv.eau--; if (!state.inv.eau) delete state.inv.eau;
  state.water = Math.min(100, state.water + 50); toast('Glou glou'); renderInv();
}

// Pause menu settings
$('btnSens').addEventListener('click', () => {
  sensitivity = sensitivity === 1 ? 1.6 : sensitivity === 1.6 ? 0.6 : 1;
  $('btnSens').textContent = 'Sensibilité : ' + (sensitivity === 1 ? 'normale' : sensitivity > 1 ? 'haute' : 'basse');
  localStorage.setItem('nt_sens', sensitivity);
});
$('btnQuality').addEventListener('click', () => {
  quality = quality === 1 ? 0.6 : quality === 0.6 ? 1.4 : 1;
  applyQuality();
  localStorage.setItem('nt_q', quality);
});
function applyQuality() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5) * (quality === 0.6 ? 0.6 : quality > 1 ? 1.33 : 1));
  camera.far = quality === 0.6 ? 300 : 900; camera.updateProjectionMatrix();
  $('btnQuality').textContent = 'Qualité : ' + (quality === 1 ? 'normale' : quality > 1 ? 'haute' : 'basse (rapide)');
}
$('btnReset').addEventListener('click', () => {
  if (!confirm('Effacer définitivement la sauvegarde ?')) return;
  localStorage.removeItem(SAVE_KEY); location.reload();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------------
// Save / load
// ---------------------------------------------------------------------------
function save() {
  const s = {
    v: 1, pos: [state.pos.x, state.pos.y, state.pos.z], yaw: state.yaw, pitch: state.pitch,
    o2: state.o2, water: state.water, food: state.food, inv: state.inv, upgrades: state.upgrades,
    tiO2: state.tiO2, tiHeat: state.tiHeat, tiPres: state.tiPres, time: state.time, seed: state.seed,
    buildings: state.buildings,
    nodes: state.nodes.map(n => [RES_KEYS.indexOf(n.type), n.x, n.y, n.z, n.s, n.rot, n.alive, Math.round(n.respawn)]),
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* storage full */ }
}
function load() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return false;
  try {
    const s = JSON.parse(raw);
    state.pos.set(...s.pos); state.yaw = s.yaw; state.pitch = s.pitch;
    state.o2 = s.o2; state.water = s.water; state.food = s.food; state.inv = s.inv; state.upgrades = s.upgrades || {};
    state.tiO2 = s.tiO2; state.tiHeat = s.tiHeat; state.tiPres = s.tiPres; state.time = s.time; state.seed = s.seed;
    state.buildings = s.buildings;
    state.nodes = s.nodes.map(a => ({ type: RES_KEYS[a[0]], x: a[1], y: a[2], z: a[3], s: a[4], rot: a[5], alive: a[6], respawn: a[7] }));
    return true;
  } catch (e) { return false; }
}
function newGame() {
  state.seed = 1337;
  state.pos.set(0, heightAt(0, 0) + 2, 0); state.yaw = 0; state.pitch = 0;
  state.o2 = 100; state.water = 100; state.food = 100;
  state.inv = { eau: 2, ration: 2, fer: 2, silicium: 1 }; state.upgrades = {};
  state.tiO2 = state.tiHeat = state.tiPres = 0; state.time = 0.3;
  state.buildings = [{ type: 'abri', x: 0, z: 9, r: Math.PI, t: 0 }];
  generateNodes();
}

// ---------------------------------------------------------------------------
// Game loop
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
raycaster.far = REACH;
const center = new THREE.Vector2(0, 0);
let mineProgress = 0, mineTarget = null;
let saveTimer = 0, uiTimer = 0, envTimer = 0, respawnTimer = 0;
let hurtTimer = 0;

function getTarget() {
  raycaster.setFromCamera(center, camera);
  const hits = raycaster.intersectObjects([...Object.values(nodeMeshes), buildGroup], true);
  for (const h of hits) {
    if (h.object.isInstancedMesh) {
      const n = nodeByInstance(h.object.userData.type, h.instanceId);
      if (n && n.alive) return { kind: 'node', n, d: h.distance };
    } else if (h.object.userData.root) {
      return { kind: 'building', g: h.object.userData.root, d: h.distance };
    }
  }
  return null;
}

function stageIndex(ti) { let i = 0; while (i + 1 < STAGES.length && ti >= STAGES[i + 1].ti) i++; return i; }
let lastStage = -1;

function update(dt) {
  // --- movement
  let mx = input.mx, my = input.my;
  const k = input.keys;
  if (k.KeyW || k.KeyZ || k.ArrowUp) my = -1;
  if (k.KeyS || k.ArrowDown) my = 1;
  if (k.KeyA || k.KeyQ || k.ArrowLeft) mx = -1;
  if (k.KeyD || k.ArrowRight) mx = 1;
  const boots = state.upgrades.boots ? 1.35 : 1;
  const sprint = (k.ShiftLeft || Math.hypot(input.mx, input.my) > 0.95) ? 1.45 : 1;
  const speed = 5.2 * boots * sprint;
  const sy = Math.sin(state.yaw), cy = Math.cos(state.yaw);
  let vx = (mx * cy + my * sy) * speed, vz = (-mx * sy + my * cy) * speed;
  const inWater = state.pos.y - 1.7 < water.position.y;
  if (inWater) { vx *= 0.55; vz *= 0.55; }
  let nx = state.pos.x + vx * dt, nz = state.pos.z + vz * dt;
  // slope limit: don't climb very steep
  const gh = heightAt(nx, nz);
  if (gh - (state.pos.y - 1.7) > 1.2 && state.grounded) { nx = state.pos.x; nz = state.pos.z; }
  // building collision (simple circles)
  for (const b of state.buildings) {
    const rad = b.type === 'abri' ? 3.2 : b.type === 'fusee' || b.type === 'reacteur' ? 2.4 : 1.0;
    const dx = nx - b.x, dz = nz - b.z, d = Math.hypot(dx, dz);
    if (d < rad && d > 0.001) { nx = b.x + dx / d * rad; nz = b.z + dz / d * rad; }
  }
  const lim = HALF * 0.96;
  state.pos.x = Math.max(-lim, Math.min(lim, nx));
  state.pos.z = Math.max(-lim, Math.min(lim, nz));
  // gravity & jump
  const ground = heightAt(state.pos.x, state.pos.z) + 1.7;
  if (input.jump && state.grounded) { state.vy = 6.2 * Math.sqrt(boots); state.grounded = false; }
  if (inWater && input.jump) state.vy = Math.max(state.vy, 2.5);
  state.vy -= (inWater ? 6 : 15) * dt;
  state.pos.y += state.vy * dt;
  if (state.pos.y <= ground) { state.pos.y = ground; state.vy = 0; state.grounded = true; } else if (state.pos.y > ground + 0.2) state.grounded = false;

  // head bob
  const moving = Math.hypot(vx, vz) > 0.5 && state.grounded;
  bob += moving ? dt * speed * 1.7 : 0;
  camera.position.set(state.pos.x, state.pos.y + (moving ? Math.sin(bob) * 0.06 : 0), state.pos.z);
  camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ');

  // --- survival
  const shelter = state.buildings.some(b => BUILD[b.type].shelter && Math.hypot(b.x - state.pos.x, b.z - state.pos.z) < 7);
  const ti = totalTi();
  const breathable = state.tiO2 > 3500 && state.tiPres > 2000;
  if (shelter || breathable) state.o2 = Math.min(o2Max(), state.o2 + dt * 25);
  else state.o2 -= dt * (100 / 150); // ~2.5 min on base tank
  state.water -= dt * (100 / 420);
  state.food -= dt * (100 / 600);
  state.water = Math.max(0, state.water); state.food = Math.max(0, state.food);
  if (state.o2 <= 0 || state.water <= 0 || state.food <= 0) {
    state.o2 = Math.max(state.o2, 0);
    hurtTimer += dt;
    if (hurtTimer > (state.o2 <= 0 ? 4 : 15)) faint();
  } else hurtTimer = 0;

  // --- mining / dismantling
  const tgt = paused || placing ? null : getTarget();
  let label = '';
  if (tgt && tgt.kind === 'node') label = `${RES[tgt.n.type].name} — maintenir Miner`;
  else if (tgt && tgt.kind === 'building') label = `${BUILD[tgt.g.userData.b.type].name} — maintenir Miner pour démonter`;
  $('target').textContent = label;
  if (input.mine && tgt) {
    const key = tgt.kind === 'node' ? tgt.n : tgt.g;
    if (mineTarget !== key) { mineTarget = key; mineProgress = 0; }
    const t = tgt.kind === 'node' ? (state.upgrades.drill ? 0.45 : 0.95) * (tgt.n.type === 'uranium' ? 1.6 : 1) : 1.4;
    mineProgress += dt / t;
    $('progress').style.display = 'block';
    $('progress').firstChild.style.width = Math.min(100, mineProgress * 100) + '%';
    if (mineProgress >= 1) {
      mineProgress = 0; mineTarget = null;
      if (tgt.kind === 'node') {
        if (give(tgt.n.type)) {
          tgt.n.alive = 0; tgt.n.respawn = 240 + Math.random() * 240;
          refreshNodeMeshes(); renderInv(); toast(`+1 ${RES[tgt.n.type].name}`, 1.2);
        }
      } else {
        dismantle(tgt.g);
      }
    }
  } else { mineProgress = 0; mineTarget = null; $('progress').style.display = 'none'; }

  // --- buildings simulation
  const { prod, cons } = energyBalance();
  const powered = cons <= prod + 0.001;
  const eff = cons > 0 ? Math.min(1, prod / cons) : 1;
  for (let i = 0; i < state.buildings.length; i++) {
    const b = state.buildings[i], def = BUILD[b.type], g = buildMeshes[i];
    if (def.o2) state.tiO2 += def.o2 * eff * dt;
    if (def.heat) state.tiHeat += def.heat * eff * dt;
    if (def.pressure) state.tiPres += def.pressure * eff * dt;
    if (def.food || def.water) {
      b.t += dt * eff;
      const period = def.food ? 40 : 35;
      if (b.t >= period) {
        const item = def.food ? 'ration' : 'eau';
        const near = Math.hypot(b.x - state.pos.x, b.z - state.pos.z) < 12;
        b.stock = Math.min(5, (b.stock || 0) + 1); b.t = 0;
        if (near) { /* collected below */ }
      }
      if (b.stock && Math.hypot(b.x - state.pos.x, b.z - state.pos.z) < 6) {
        const item = def.food ? 'ration' : 'eau';
        if (give(item, 1)) { b.stock--; toast(`+1 ${ITEMS[item].name} (${def.name})`, 1.2); renderInv(); }
      }
    }
    if (def.rocket && b.launch !== undefined) {
      b.launch -= dt;
      if (g) {
        if (b.launch < 0) {
          g.position.y += (-b.launch) * (-b.launch) * dt * 6;
          if (b.launch < -9) {
            state.tiO2 += 600; toast('🚀 Spores libérées en orbite : +600 O₂');
            const idx = state.buildings.indexOf(b); state.buildings.splice(idx, 1);
            buildGroup.remove(g); buildMeshes.splice(idx, 1); i--; continue;
          }
        } else if (b.launch < 0.1 && !b.toasted) { b.toasted = true; }
      }
    }
    if (g && g.userData.spin) g.userData.spin.rotation[b.type === 'eolienne' ? 'z' : 'y'] += dt * (powered || b.type === 'eolienne' ? 2.5 : 0.2);
  }

  // node respawn
  respawnTimer += dt;
  if (respawnTimer > 5) {
    let changed = false;
    for (const n of state.nodes) if (!n.alive) { n.respawn -= respawnTimer; if (n.respawn <= 0) { const r = rng(Math.random() * 1e9); const p = randomNodePos(r, n.type); n.x = p.x; n.y = p.y; n.z = p.z; n.alive = 1; changed = true; } }
    respawnTimer = 0;
    if (changed) refreshNodeMeshes();
  }

  // --- day cycle
  state.time = (state.time + dt / 480) % 1;

  // --- environment visuals
  envTimer += dt;
  if (envTimer > 0.25) { envTimer = 0; updateEnvironment(); }

  // rain
  if (rain.visible) {
    const p = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_N; i++) {
      p[i * 3 + 1] -= dt * 22;
      if (p[i * 3 + 1] < -2) { p[i * 3] = (Math.random() - 0.5) * 60; p[i * 3 + 1] = 28; p[i * 3 + 2] = (Math.random() - 0.5) * 60; }
    }
    rainGeo.attributes.position.needsUpdate = true;
    rain.position.set(state.pos.x, state.pos.y - 8, state.pos.z);
  }
  cloudGroup.children.forEach(c => { c.position.x += dt * 1.5; if (c.position.x > WORLD * 0.8) c.position.x = -WORLD * 0.8; });

  updatePlacing();

  // UI
  uiTimer += dt;
  if (uiTimer > 0.2) { uiTimer = 0; updateHUD(ti); }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').style.opacity = 0; }
  saveTimer += dt;
  if (saveTimer > 10) { saveTimer = 0; save(); }
}
let bob = 0;

function dismantle(g) {
  const b = g.userData.b;
  if (b.type === 'abri' && state.buildings.filter(x => x.type === 'abri').length <= 1) { toast('Impossible : c\'est votre dernier abri'); return; }
  const cost = BUILD[b.type].cost;
  const n = Object.values(cost).reduce((a, c) => a + c, 0);
  if (invCount() + n > invMax()) { toast('Inventaire plein'); return; }
  for (const [k, v] of Object.entries(cost)) state.inv[k] = (state.inv[k] || 0) + v;
  const idx = state.buildings.indexOf(b);
  state.buildings.splice(idx, 1); buildMeshes.splice(idx, 1); buildGroup.remove(g);
  toast(`${BUILD[b.type].name} démonté`); renderInv();
}

function faint() {
  hurtTimer = 0;
  const abri = state.buildings.find(b => b.type === 'abri') || { x: 0, z: 0 };
  state.pos.set(abri.x, heightAt(abri.x, abri.z + 5) + 2, abri.z + 5);
  state.o2 = o2Max() * 0.6; state.water = Math.max(state.water, 40); state.food = Math.max(state.food, 40);
  // lose a third of resources
  for (const k of RES_KEYS) if (state.inv[k]) { state.inv[k] = Math.floor(state.inv[k] * 0.66); if (!state.inv[k]) delete state.inv[k]; }
  toast('Vous vous êtes évanoui… Vous vous réveillez près de l\'abri (ressources perdues).', 4);
  renderInv();
}

const cA = new THREE.Color(), cB = new THREE.Color();
function lerpHex(a, b, t) { return cA.setHex(a).lerp(cB.setHex(b), THREE.MathUtils.clamp(t, 0, 1)); }
function updateEnvironment() {
  const ti = totalTi();
  const blue = THREE.MathUtils.smoothstep(ti, 900, 3500);           // sky turns blue
  const veg = THREE.MathUtils.smoothstep(ti, 3500, 11000);         // vegetation
  const wetness = THREE.MathUtils.smoothstep(state.tiHeat + state.tiPres * 0.5, 250, 5000);
  const wl = -26 + wetness * 22;                                    // water level rises
  water.position.y = wl;
  waterMat.color.copy(lerpHex(0x7a5a40, 0x1f6f9a, THREE.MathUtils.smoothstep(ti, 500, 3000)));

  const day = Math.sin(state.time * Math.PI * 2);          // -1..1
  const dayF = THREE.MathUtils.smoothstep(day, -0.25, 0.25);
  const sunA = state.time * Math.PI * 2;
  sun.position.set(Math.cos(sunA) * 100, Math.sin(sunA) * 100, 40).add(state.pos);
  sun.target.position.copy(state.pos); sun.target.updateMatrixWorld();
  skyMat.uniforms.sunDir.value.set(Math.cos(sunA), Math.sin(sunA), 0.4);

  const topDay = lerpHex(0x8a4a30, 0x2e6fd0, blue).clone();
  const botDay = lerpHex(0xd99566, 0xbfe0ff, blue).clone();
  const topNight = new THREE.Color(0x05060c), botNight = lerpHex(0x1a0d0a, 0x0b1426, blue).clone();
  skyMat.uniforms.top.value.copy(topNight).lerp(topDay, dayF);
  skyMat.uniforms.bottom.value.copy(botNight).lerp(botDay, dayF);
  scene.fog.color.copy(skyMat.uniforms.bottom.value);
  const fogFar = 140 + blue * 180;
  scene.fog.near = 20; scene.fog.far = (quality === 0.6 ? Math.min(fogFar, 220) : fogFar);
  sun.intensity = 0.15 + dayF * 1.5;
  hemi.intensity = 0.25 + dayF * 0.75;
  hemi.color.copy(lerpHex(0xffd6b0, 0xdfefff, blue));
  hemi.groundColor.copy(lerpHex(0x50302a, 0x304a30, veg));
  starMat.opacity = 1 - dayF;

  // clouds
  const cloudA = THREE.MathUtils.smoothstep(ti, 150, 1500) * 0.85;
  cloudGroup.userData.mat.opacity = cloudA;
  cloudGroup.visible = cloudA > 0.01;
  // rain period
  rain.visible = ti > 1200 && Math.sin(state.time * 50 + 1.3) > 0.55;

  recolorTerrain(veg, wl);
  const nTrees = Math.floor(THREE.MathUtils.smoothstep(ti, 6500, 14000) * MAX_TREES);
  if (nTrees !== trunks.count) updateTrees(nTrees, wl);

  const si = stageIndex(ti);
  if (lastStage >= 0 && si > lastStage) toast(`🌍 Nouvelle étape : <b>${STAGES[si].name}</b>`, 4);
  if (si !== lastStage) {
    // announce unlocks
    if (lastStage >= 0) {
      const unl = Object.values(BUILD).filter(b => b.unlock > STAGES[lastStage].ti && b.unlock <= ti).map(b => b.name);
      if (unl.length) setTimeout(() => toast('Débloqué : ' + unl.join(', '), 4), 4200);
    }
    lastStage = si;
  }
}

function fmt(n) { return n >= 10000 ? (n / 1000).toFixed(1) + 'k' : Math.floor(n).toString(); }
function updateHUD(ti) {
  $('bO2').style.width = (state.o2 / o2Max() * 100) + '%';
  $('bWater').style.width = state.water + '%';
  $('bFood').style.width = state.food + '%';
  $('bO2').style.background = state.o2 < o2Max() * 0.2 ? '#ff5f5f' : '#5fd0ff';
  $('tiVal').textContent = fmt(ti) + ' Ti';
  const si = stageIndex(ti), next = STAGES[si + 1];
  $('stage').textContent = STAGES[si].name + (next ? ` → ${fmt(next.ti)}` : '');
  $('tiSub').textContent = `O₂ ${fmt(state.tiO2)} ppm · Chaleur ${fmt(state.tiHeat)} K · Pression ${fmt(state.tiPres)} Pa`;
  const { prod, cons } = energyBalance();
  $('enVal').innerHTML = `${prod.toFixed(1)} / ${cons.toFixed(1)}` + (cons > prod ? ' <span style="color:#ff7070">⚠ manque</span>' : '');
  if (state.o2 < o2Max() * 0.2 && state.o2 > 0 && Math.random() < 0.05) toast('⚠ Oxygène bas ! Retournez à un abri.', 1.5);
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (running && !paused) update(dt);
  else if (running) { camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ'); }
  renderer.render(scene, camera);
}

function begin(fresh) {
  if (fresh || !load()) newGame();
  SEED = 1337;
  rebuildAllBuildings();
  refreshNodeMeshes();
  lastVeg = -1; lastStage = -1;
  updateEnvironment();
  renderInv();
  $('title').style.display = 'none';
  running = true; paused = false;
  camera.position.copy(state.pos);
  if (fresh) setTimeout(() => toast('Minez le <b>Fer</b> et le <b>Silicium</b> autour de vous, puis construisez des machines.<br>Restez près de l\'abri pour respirer.', 6), 400);
  try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) { }
}

window.addEventListener('visibilitychange', () => { if (document.hidden && running) save(); });
window.addEventListener('pagehide', () => { if (running) save(); });

// Initial scene behind the title screen
SEED = 1337;
buildTerrain();
state.pos.set(0, heightAt(0, 0) + 6, -20);
state.pitch = -0.1; state.yaw = Math.PI;
camera.position.copy(state.pos);
camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ');
updateEnvironment();
sensitivity = +(localStorage.getItem('nt_sens') || 1);
quality = +(localStorage.getItem('nt_q') || 1);
applyQuality();
$('btnSens').textContent = 'Sensibilité : ' + (sensitivity === 1 ? 'normale' : sensitivity > 1 ? 'haute' : 'basse');

$('loading').style.display = 'none';
$('title').style.display = 'flex';
if (localStorage.getItem(SAVE_KEY)) $('btnContinue').style.display = '';
$('btnContinue').addEventListener('click', () => begin(false));
$('btnNew').addEventListener('click', () => {
  if (localStorage.getItem(SAVE_KEY) && !confirm('Commencer une nouvelle partie ? La sauvegarde actuelle sera remplacée.')) return;
  begin(true);
});
requestAnimationFrame(frame);

// Android back button
window.ntBack = () => {
  if (!running) return 'exit';
  if ([...document.querySelectorAll('.modal')].some(m => m.style.display === 'flex')) { closeModals(); return 'ok'; }
  if (placing) { cancelPlacing(); return 'ok'; }
  save(); openModal('pauseMenu'); return 'ok';
};

// expose for debugging/tests
window.__nt = { state, totalTi, save };
