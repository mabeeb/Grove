// Grove's live avatar. One figure, shown as a mannequin until a skin tone is picked.
// It runs on its own page with no internet access and only talks to the app that opened it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { unzlibSync } from 'fflate';

const DATA = window.GROVE_AVATAR; const HEAD = DATA.head; const TEX = DATA.tex;
const raw = unzlibSync(Uint8Array.from(atob(DATA.bin), (c) => c.charCodeAt(0)));
delete window.GROVE_AVATAR;
const TYPES = { H: Uint16Array, h: Int16Array, B: Uint8Array };
const get = ([o, n, t]) => new TYPES[t](raw.buffer, raw.byteOffset + o, n);
const R = 1.8 / 32767;
const floats = (ref) => Float32Array.from(get(ref), (v) => v * R);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------- the look
export const DEFAULTS = {
  tone: null, figure: 'female', body: 'average', chest: 'medium', face: 'natural', chin: 'natural', nose: 'natural', lips: 'natural', eyes: 'natural',
  brows: 'natural', eyeColor: 'dark', hair: 'none', hairColor: 'black', beard: 'none',
  outfit: 'none', outfitColor: 'blue', top: 'tee', topColor: 'stone', bottom: 'joggers', bottomColor: 'stone', shoeStyle: 'trainers', shoes: 'stone', extras: [], bg: 'mint',
};
const SKIN = [['#D9A27C', '#b5685b'], ['#BE814C', '#99513f'], ['#A8693D', '#96503f'], ['#7A4A2A', '#74392f'], ['#4E2F1E', '#4f2823'],
  ['#F0C5A3', '#c47c6f'], ['#CC9264', '#a85c4c'], ['#B47646', '#985140'], ['#935738', '#8a4738'], ['#86522F', '#7f3e31'], ['#633B23', '#602f27'], ['#392218', '#40211d']];
const HAIR = { black: '#0d0a09', brown: '#2c1a10', honey: '#8a5a2b', burgundy: '#4a1220', grey: '#8b8782', copper: '#8c3f16' };
const CLOTH = { denim: '#3D6690', teal: '#0D9488', orange: '#F97316', yellow: '#F5B301', red: '#DC2F45', blue: '#2563EB', purple: '#7C3AED', pink: '#EC6FA0', green: '#3F8F4F', navy: '#1B2A4A', brown: '#7A4524', wine: '#6D1A2E', black: '#17191C', white: '#F2F1ED', stone: '#BDB8AE' };
const EYE = { dark: ['#2a1409', '#140904'], brown: ['#6b3c17', '#2b1508'], hazel: ['#8a6a2c', '#3c2a10'], grey: ['#76848a', '#2e383d'] };
const BG = { mint: ['#C9F7E4', '#5CC9A7'], sunset: ['#FFE0A8', '#F97344'], sky: ['#CFE8FF', '#4C8DF0'], berry: ['#F7D0EC', '#9B4DE0'], lime: ['#EFF9B5', '#79BF3A'], night: ['#3B4A6B', '#10172A'] };
const BROWS = { natural: 'brow001', thick: 'brow008', straight: 'brow004', arched: 'brow002', thin: 'brow006', soft: 'brow010' };

// ---------- control points: the one thing that changes shape; everything else follows it
const base = floats(HEAD.states['female-average']); const C = base.length / 3; const NB = HEAD.body.n;
const states = Object.fromEntries(Object.entries(HEAD.states).map(([k, v]) => [k, floats(v)]));
const morphs = {};
for (const g in HEAD.morphs) { morphs[g] = {}; for (const n in HEAD.morphs[g]) { const m = HEAD.morphs[g][n]; morphs[g][n] = { i: get(m.i), d: Float32Array.from(get(m.d), (v) => v * 0.06 / 32767) }; } }
const now = base.slice(); let goal = base.slice(); const pose = base.slice();
function addMorph(out, g, n, w = 1) { const m = morphs[g]?.[n]; if (!m) return; for (let k = 0; k < m.i.length; k++) { const o = m.i[k] * 3; out[o] += m.d[k * 3] * w; out[o + 1] += m.d[k * 3 + 1] * w; out[o + 2] += m.d[k * 3 + 2] * w; } }

const CELL = 0.03; const key = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
const grid = new Map();
const EYE0 = Math.min(HEAD.eyes.l[0], HEAD.eyes.r[0]);
for (let i = 0; i < EYE0; i++) { const k = key(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i); }
const NN = 6;
/** For each point: the nearest control points and how much each one counts. */
function bind(p, skirt) {
  const n = p.length / 3; const id = new Uint16Array(n * NN); const wt = new Float32Array(n * NN); const best = new Float64Array(NN); const who = new Int32Array(NN);
  for (let v = 0; v < n; v++) {
    const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
    best.fill(1e9); who.fill(0); let found = 0;
    for (let ring = 0; ring < 12; ring++) {
      for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) for (let c = -ring; c <= ring; c++) {
        if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) !== ring) continue;
        const l = grid.get(`${cx + a},${cy + b},${cz + c}`); if (!l) continue;
        for (const i of l) {
          const d = (base[i * 3] - x) ** 2 + (base[i * 3 + 1] - y) ** 2 + (base[i * 3 + 2] - z) ** 2;
          if (d >= best[NN - 1] || (skirt && y < 0.86 && base[i * 3 + 1] < 0.88 && Math.abs(base[i * 3]) < 0.115)) continue; let k = NN - 1; while (k > 0 && best[k - 1] > d) { best[k] = best[k - 1]; who[k] = who[k - 1]; k--; } best[k] = d; who[k] = i; found++;
        }
      }
      if (found >= NN && best[NN - 1] < (ring * CELL) ** 2) break; if (found >= NN * 3) break;
    }
    let s = 0; for (let k = 0; k < NN; k++) { const w = 1 / (best[k] + 2e-5); wt[v * NN + k] = w; s += w; id[v * NN + k] = who[k]; } for (let k = 0; k < NN; k++) wt[v * NN + k] /= s;
  }
  return { id, wt };
}
function normals(pos, idx, weld, out) {
  out.fill(0);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { const o = weld ? weld[k / 3] * 3 : k; out[o] += nx; out[o + 1] += ny; out[o + 2] += nz; }
  }
  const n = pos.length / 3;
  if (weld) for (let i = 0; i < n; i++) { const o = weld[i]; if (o !== i) { out[i * 3] = out[o * 3]; out[i * 3 + 1] = out[o * 3 + 1]; out[i * 3 + 2] = out[o * 3 + 2]; } }
  for (let i = 0; i < n; i++) { const l = Math.hypot(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]) || 1; out[i * 3] /= l; out[i * 3 + 1] /= l; out[i * 3 + 2] /= l; }
}
const allParts = [];
class Part {
  constructor(p, idx, { uv, weld, skirt } = {}) {
    this.p0 = p; this.idx = idx; this.b = bind(p, skirt); this.weld = weld; this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(p); this.nor = new Float32Array(p.length);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); this.geo.setAttribute('aBase', new THREE.BufferAttribute(p.slice(), 3));
    if (uv) this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
    normals(p, idx, weld, this.nor); this.n0 = this.nor.slice(); this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 1.6); this.stamp = -1; allParts.push(this);
  }
  follow(stamp) {
    if (this.stamp === stamp) return; this.stamp = stamp; const { id, wt } = this.b; const n = this.p0.length / 3;
    for (let v = 0; v < n; v++) { let x = 0, y = 0, z = 0; for (let k = 0; k < NN; k++) { const i = id[v * NN + k] * 3, w = wt[v * NN + k]; x += (pose[i] - base[i]) * w; y += (pose[i + 1] - base[i + 1]) * w; z += (pose[i + 2] - base[i + 2]) * w; } this.pos[v * 3] = this.p0[v * 3] + x; this.pos[v * 3 + 1] = this.p0[v * 3 + 1] + y; this.pos[v * 3 + 2] = this.p0[v * 3 + 2] + z; }
    normals(this.pos, this.idx, this.weld, this.nor); this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
const meshPart = (name) => { const m = HEAD.meshes[name]; const uv = m.uv ? Float32Array.from(get(m.uv), (v) => v / 65535) : undefined; const q = floats(m.p); let weld; if (uv) { const seen = new Map(); weld = new Uint32Array(q.length / 3); for (let i = 0; i < weld.length; i++) { const k = `${Math.round(q[i * 3] * 1e4)},${Math.round(q[i * 3 + 1] * 1e4)},${Math.round(q[i * 3 + 2] * 1e4)}`; if (!seen.has(k)) seen.set(k, i); weld[i] = seen.get(k); } } const p = new Part(q, Uint32Array.from(get(m.i)), { uv, weld, skirt: ['dress', 'maxidress', 'kaftan', 'boubou', 'agbada', 'longskirt', 'kneeskirt'].includes(name) }); if (m.edge) p.geo.setAttribute('aEdge', new THREE.BufferAttribute(Float32Array.from(get(m.edge), (v) => v / 255 * 0.08), 1)); return p; };

// ---------- pictures made on the spot: pores, weave, plaits, prints, eyes
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
function texture(c, { srgb = false, repeat } = {}) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.repeat.set(...repeat); return t; }
/** A picture of heights, turned into bumps. */
function bumps(size, height, strength) {
  const [c, g] = canvas(size); const im = g.createImageData(size, size); const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (h[y * size + ((x + 1) % size)] - h[y * size + ((x + size - 1) % size)]) * strength, dy = (h[((y + 1) % size) * size + x] - h[((y + size - 1) % size) * size + x]) * strength;
    const l = 1 / Math.hypot(dx, dy, 1), o = (y * size + x) * 4; im.data[o] = (-dx * l * 0.5 + 0.5) * 255; im.data[o + 1] = (dy * l * 0.5 + 0.5) * 255; im.data[o + 2] = (l * 0.5 + 0.5) * 255; im.data[o + 3] = h[y * size + x] * 255;
  }
  g.putImageData(im, 0, 0); return texture(c);
}
function cells(n, seed) { const r = rng(seed); const p = Array.from({ length: n * n }, () => [r(), r()]); return (u, v) => { const x = u * n, y = v * n, cx = Math.floor(x), cy = Math.floor(y); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = p[((cy + j + n) % n) * n + ((cx + i + n) % n)]; const d = Math.hypot(cx + i + q[0] - x, cy + j + q[1] - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b]; }; }
const c1 = cells(46, 3), c2 = cells(22, 9), c3 = cells(9, 4);
const PORES = bumps(512, (u, v) => { const [a, b] = c1(u, v); const [d, e] = c2(u, v); return clamp(smooth(0, 0.3, b - a) * 0.3 + smooth(0.03, 0.3, a) * 0.45 + smooth(0, 0.2, e - d) * 0.25); }, 2.4);
const KNIT = bumps(256, (u, v) => { const x = u * 32, y = v * 32; const s = Math.abs(((x + (Math.floor(y) % 2) * 0) % 1) - 0.5) * 2; const w = ((y + s * 0.55) % 1); return clamp((1 - s * s) * 0.6 + Math.sin(w * Math.PI) * 0.55); }, 2.2);
const FLEECE = bumps(256, (u, v) => { const [a] = c1(u, v); const [b] = c2(u, v); return 1 - a * 0.7 - b * 0.35; }, 1.6);
/** Little coils at different heights: what makes hair look like hair, not felt. */
function coils(size, n, rad, seed) {
  const [c, g] = canvas(size); g.fillStyle = '#000'; g.fillRect(0, 0, size, size); const r = rng(seed); g.lineCap = 'round';
  const list = Array.from({ length: n }, () => [r() * size, r() * size, r(), r() * 6.3, 2.6 + r() * 3, rad * (0.55 + r() * 0.8)]).sort((a, b) => a[2] - b[2]);
  for (const [x, y, h, a, l, q] of list) { const k = Math.round(40 + h * 215); g.strokeStyle = `rgb(${k},${Math.round(r() * 255)},0)`; g.lineWidth = 1.7; for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { if (x + ox < -q * 2 || x + ox > size + q * 2 || y + oy < -q * 2 || y + oy > size + q * 2) continue; g.beginPath(); g.arc(x + ox, y + oy, q, a, a + l); g.stroke(); } }
  const t = texture(c); t.anisotropy = 4; return t;
}
const COILS = coils(512, 5200, 6.5, 5); const FINE = coils(512, 12000, 3.0, 8);
const PLAIT = bumps(128, (u, v) => { const a = Math.abs(((u * 2 + 0.0) % 1) - 0.5) * 2; const y = (v * 2 + a * 0.6) % 1; const s = Math.sin(y * Math.PI); return clamp(Math.pow(s, 0.6) * 0.8 + 0.2 * Math.sin((u * 34 + y * 5) * 6.283) * 0.35 + 0.1); }, 3.4);
const TWIST = bumps(128, (u, v) => { const y = (v * 2 + u * 2) % 1; return clamp(Math.pow(Math.sin(y * Math.PI), 0.7) * 0.6 + 0.25 * c3(u, v)[0]); }, 3);
/** Our own bold print, inspired by wax cloth: rings, petals and dots. */
function printCloth(a, b, c) {
  const S = 512; const [cv, g] = canvas(S); g.fillStyle = a; g.fillRect(0, 0, S, S);
  const flower = (x, y, r) => { g.save(); g.translate(x, y); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(0, 0, r * 0.9, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = i % 2 ? c : a; g.beginPath(); g.ellipse(0, -r * 0.56, r * 0.12, r * 0.3, 0, 0, 7); g.fill(); } g.fillStyle = a; g.beginPath(); g.arc(0, 0, r * 0.27, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * 0.15, 0, 7); g.fill(); g.restore(); };
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { g.strokeStyle = c; g.lineWidth = 5; for (const q of [0.31, 0.345]) { g.setLineDash(q > 0.32 ? [3, 13] : []); g.lineCap = 'round'; g.beginPath(); g.arc(x * S, y * S, S * q, 0, 7); g.stroke(); } g.setLineDash([]); flower(x * S, y * S, S * 0.25); }
  for (const [x, y] of [[0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]]) { g.fillStyle = b; g.beginPath(); g.arc(x * S, y * S, S * 0.055, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x * S, y * S, S * 0.028, 0, 7); g.fill(); }
  return texture(cv, { srgb: true });
}
const made = {}; const once = (k, f) => made[k] || (made[k] = f());
const bright = (c) => new THREE.Color(c).getHSL({}).l > 0.5;
/** Adire: tie-dyed rings in one colour on pale cloth. */
function adire(name) { return once('a' + name, () => { const S = 512; const [c, g] = canvas(S); const im = g.createImageData(S, S); const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const a = hex(CLOTH[name] || CLOTH.navy), b = [238, 241, 244]; const r = rng(12); const C = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) C.push([(i + 0.5 + (r() - 0.5) * 0.3) / 4, (j + 0.5 + (r() - 0.5) * 0.3) / 4, 0.1 + r() * 0.04, r() * 6]); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, w0 = y / S; const n = Math.sin(u * 37.7 + Math.sin(w0 * 25.1) * 2) * Math.sin(w0 * 31.4 + Math.sin(u * 18.8) * 2); let w = 0.1 + 0.1 * n; for (const [p, q, R0, f] of C) { let dx = u - p, dy = w0 - q; dx -= Math.round(dx); dy -= Math.round(dy); const an = Math.atan2(dy, dx); const d = Math.hypot(dx, dy) * (1 + 0.1 * Math.sin(an * 11 + f) + 0.05 * Math.sin(an * 23)); for (const [k, s] of [[0.15, 0.016], [0.45, 0.012], [0.75, 0.01], [1, 0.008]]) w = Math.max(w, smooth(s, 0, Math.abs(d - R0 * k)) * (0.95 - k * 0.15)); } const o = (y * S + x) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = lerp(a[k], b[k], clamp(w)); im.data[o + 3] = 255; } g.putImageData(im, 0, 0); return texture(c, { srgb: true }); }); }
function bands(name) { return once('b' + name, () => { const [c, g] = canvas(128); const k = CLOTH[name] || CLOTH.navy; g.fillStyle = k; g.fillRect(0, 0, 128, 128); g.fillStyle = bright(k) ? '#1B2A4A' : '#F3EFE6'; g.fillRect(0, 0, 128, 30); g.fillRect(0, 64, 128, 30); return texture(c, { srgb: true }); }); }
/** A football top of our own, painted on the T-shirt's pattern pieces. */
function jersey(name) { return once('j' + name, () => { const S = 1024; const [c, g] = canvas(S); const k = CLOTH[name] || CLOTH.green; const ink = bright(k) ? '#17304f' : '#FFFFFF'; g.fillStyle = k; g.fillRect(0, 0, S, S); g.globalAlpha = 0.14; g.fillStyle = ink; for (let i = -20; i < 40; i++) { g.save(); g.translate(i * 46, 0); g.rotate(0.35); g.fillRect(0, -200, 12, 1500); g.restore(); } g.globalAlpha = 1; const num = (x, y, h) => { g.font = `900 ${h}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = h * 0.09; g.strokeStyle = bright(k) ? '#FFFFFF' : 'rgba(0,0,0,.55)'; g.strokeText('10', x, y); g.fillStyle = ink; g.fillText('10', x, y); }; num(560, 220, 170); num(183, 210, 78); return texture(c, { srgb: true }); }); }
function eyePicture([a, b]) {
  const S = 512; const [c, g] = canvas(S); const m = S / 2; const r = rng(4);
  g.fillStyle = '#d3c8bd'; g.fillRect(0, 0, S, S);
  const red = g.createRadialGradient(m, m, S * 0.2, m, m, S * 0.5); red.addColorStop(0, 'rgba(190,110,90,0)'); red.addColorStop(1, 'rgba(176,92,78,.55)'); g.fillStyle = red; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) { let w = r() * 6.28, q = S * 0.49; g.strokeStyle = `rgba(165,50,44,${0.1 + r() * 0.16})`; g.lineWidth = 0.6 + r(); g.beginPath(); g.moveTo(m + Math.cos(w) * q, m + Math.sin(w) * q); for (let k = 0; k < 8; k++) { q -= S * 0.022 * r() * 1.6; w += (r() - 0.5) * 0.14; g.lineTo(m + Math.cos(w) * q, m + Math.sin(w) * q); } g.stroke(); }
  const I = S * 0.122; const gr = g.createRadialGradient(m, m, I * 0.25, m, m, I); gr.addColorStop(0, a); gr.addColorStop(0.62, a); gr.addColorStop(0.9, b); gr.addColorStop(1, '#0b0605'); g.fillStyle = gr; g.beginPath(); g.arc(m, m, I, 0, 7); g.fill();
  for (let i = 0; i < 260; i++) { const w = r() * 6.283, s = I * (0.4 + r() * 0.1), e = I * (0.7 + r() * 0.24); g.strokeStyle = r() > 0.45 ? `rgba(255,205,150,${r() * 0.2})` : `rgba(0,0,0,${r() * 0.35})`; g.lineWidth = 0.7 + r() * 1.3; g.beginPath(); g.moveTo(m + Math.cos(w) * s, m + Math.sin(w) * s); g.lineTo(m + Math.cos(w + (r() - 0.5) * 0.1) * e, m + Math.sin(w + (r() - 0.5) * 0.1) * e); g.stroke(); }
  g.strokeStyle = 'rgba(8,5,4,.55)'; g.lineWidth = S * 0.012; g.filter = 'blur(2px)'; g.beginPath(); g.arc(m, m, I, 0, 7); g.stroke(); g.filter = 'none';
  g.fillStyle = '#050302'; g.beginPath(); g.arc(m, m, I * 0.36, 0, 7); g.fill(); const t = texture(c, { srgb: true }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// ---------- the room and its light
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const stage = document.getElementById('stage'); stage.appendChild(renderer.domElement);
const scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.42;
const keyL = new THREE.DirectionalLight('#fff5ea', 2.0); keyL.position.set(1.1, 2.7, 2.4); keyL.target.position.set(0, 1.0, 0); keyL.castShadow = true; keyL.shadow.mapSize.set(2048, 2048); Object.assign(keyL.shadow.camera, { left: -0.75, right: 0.75, top: 0.95, bottom: -1.15, near: 0.5, far: 6 }); keyL.shadow.bias = -0.0008; keyL.shadow.normalBias = 0.014; keyL.shadow.radius = 5;
const fill = new THREE.DirectionalLight('#dbeaff', 0.55); fill.position.set(-2.4, 1.6, 1.6); const rim = new THREE.DirectionalLight('#ffffff', 2.0); rim.position.set(-1.3, 2.3, -2.4); const rim2 = new THREE.DirectionalLight('#ffe7cf', 1.1); rim2.position.set(2.0, 1.7, -1.8);
scene.add(keyL, keyL.target, fill, rim, rim2); const person = new THREE.Group(); scene.add(person);
{ const [c, g] = canvas(256); const s = g.createRadialGradient(128, 128, 8, 128, 128, 126); s.addColorStop(0, 'rgba(10,20,24,.55)'); s.addColorStop(0.45, 'rgba(10,20,24,.22)'); s.addColorStop(1, 'rgba(10,20,24,0)'); g.fillStyle = s; g.fillRect(0, 0, 256, 256); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.7), new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.001; scene.add(m); }

// ---------- materials
const loader = new THREE.TextureLoader(); const load = (src, srgb) => { const t = loader.load(src, () => touch()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const tri = `
vec3 gWeights(vec3 n){vec3 w=pow(abs(n),vec3(6.));return w/(w.x+w.y+w.z);}
vec4 gTri(sampler2D t,vec3 p,vec3 w,float s){return texture2D(t,p.zy*s)*w.x+texture2D(t,p.xz*s)*w.y+texture2D(t,p.xy*s)*w.z;}
float gHash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float gNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(gHash(i),gHash(i+vec3(1,0,0)),f.x),mix(gHash(i+vec3(0,1,0)),gHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(gHash(i+vec3(0,0,1)),gHash(i+vec3(1,0,1)),f.x),mix(gHash(i+vec3(0,1,1)),gHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gFbm(vec3 p){return gNoise(p)*.5+gNoise(p*2.1)*.25+gNoise(p*4.3)*.125+gNoise(p*8.7)*.0625;}
vec3 gBump(vec3 pos,vec3 n,float h){vec3 a=dFdx(pos),b=dFdy(pos);vec3 r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}
`;
const softLight = (m) => { // light bleeds a little past the edge of a shadow, as it does in real skin
  m.fragmentShader = m.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'float rawNL=dot(geometryNormal,directLight.direction); vec3 wrapNL=vec3(.30,.15,.11); vec3 softNL=clamp((rawNL+wrapNL)/(1.+wrapNL),0.,1.); vec3 irradiance = dotNL * directLight.color; vec3 irradianceSoft = softNL*softNL * directLight.color;').replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );', 'reflectedLight.directDiffuse += irradianceSoft * BRDF_Lambert( material.diffuseContribution );').replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += irradianceSoft * BRDF_Lambert( material.diffuseColor );'));
};
const skinTex = { female: load(TEX.skin_female, true), male: load(TEX.skin_male, true) };
const U = { lip: { value: new THREE.Color() }, tint: { value: new THREE.Color() }, avg: { value: new THREE.Color('#7d4f3a') }, hair: { value: new THREE.Color() }, scalp: { value: 0 }, beard: { value: 0 }, scalpMode: { value: 0 }, fine: { value: FINE }, real: { value: 1 } };
const skinMat = new THREE.MeshPhysicalMaterial({ roughness: 0.52, specularIntensity: 0.55, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color('#c98a6a') });
skinMat.onBeforeCompile = (m) => {
  Object.assign(m.uniforms, { uLip: U.lip, uTint: U.tint, uAvg: U.avg, uHair: U.hair, uScalp: U.scalp, uBeard: U.beard, uFine: U.fine, uPores: { value: PORES }, uReal: U.real });
  m.vertexShader = m.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aBase;attribute vec4 aSkin;attribute float aCover;varying float vC;varying vec3 vB;varying vec4 vS;varying vec3 vBn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=aBase;vC=aCover;vS=aSkin;vBn=normal;');
  m.fragmentShader = m.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uLip,uTint,uAvg,uHair;uniform float uScalp,uBeard,uReal;uniform sampler2D uFine,uPores;varying float vC;varying vec3 vB;varying vec4 vS;varying vec3 vBn;${tri}`)
    .replace('#include <map_fragment>', `
      if(vC>.6) discard; vec3 tx=texture2D(map,vMapUv).rgb; vec3 rel=clamp(tx/uAvg,.25,1.9); float mot=gFbm(vB*70.)+gFbm(vB*260.)*.5;
      vec3 sk=uTint*mix(vec3(1.),rel,.72)*(.86+.22*mot); float cheek=smoothstep(.05,.0,abs(vB.y-1.515))*smoothstep(.02,.05,abs(vB.x)); sk*=mix(vec3(1.),vec3(1.07,.96,.94),cheek*.6);
      sk=mix(sk,uLip*(.82+.3*mot),smoothstep(.12,.62,vS.x)*.62);
      float ao=vS.y; sk*=mix(vec3(1.),pow(vec3(ao),vec3(.75,1.05,1.15)),.75); sk*=mix(.16,1.,smoothstep(.26,.46,ao));
      vec3 w=gWeights(normalize(vBn)); float px=max(length(dFdx(vB)),length(dFdy(vB))); float pore=mix(.75,gTri(uPores,vB,w,21.).a,1.-smoothstep(.0002,.0009,px)); sk*=.86+.18*pore; sk*=.93+.14*gNoise(vB*900.)*(1.-smoothstep(.0003,.0012,px)); float dots=gTri(uFine,vB,w,16.).r; float sc=smoothstep(-.5,5.,vS.z+gNoise(vB*420.)*3.-1.5)*uScalp; float bd=smoothstep(.12,.75,vS.w+gNoise(vB*300.)*.16-.08)*uBeard*(1.-smoothstep(.15,.4,vS.x));
      float hd=max(sc,bd); sk=mix(sk,uHair*1.2,clamp(hd*(.74+.3*dots),0.,1.)*uReal);
      diffuseColor.rgb=mix(uTint*mix(1.,ao,.55),sk,uReal);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.46,clamp(roughnessFactor+(gFbm(vB*90.)-.45)*.35-smoothstep(.2,.7,vS.x)*.12+max(sc,bd)*.25,.28,.95),uReal);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=gBump(-vViewPosition,normal,(pore*.00017*(1.-smoothstep(.2,.6,vS.x)*.5)+gNoise(vB*vec3(700.,170.,700.))*.00012*smoothstep(.25,.7,vS.x)+gFbm(vB*150.)*.00022)*uReal);')
    .replace('#include <aomap_fragment>', 'float aoI=mix(1.,vS.y,.85); reflectedLight.indirectDiffuse*=aoI; reflectedLight.indirectSpecular*=aoI*aoI; reflectedLight.directSpecular*=smoothstep(.1,.6,vS.y);');
  softLight(m);
};
const hairShared = { uHair: U.hair };
function clothMat(opts = {}) {
  const u = { uA: { value: new THREE.Color('#888') }, uB: { value: new THREE.Color('#fff') }, uFab: { value: opts.fleece ? FLEECE : KNIT }, uScale: { value: opts.scale || 26 }, uPrint: { value: null }, uPr: { value: 0 }, uPs: { value: opts.printScale || 5.5 }, uRib: { value: opts.rib || 0 }, uFold: { value: opts.fold ?? 1 }, uStripe: { value: 0 }, uTop: { value: 9 }, uKeep: { value: opts.keep || 0 }, uBtn: { value: new THREE.Vector4(...(opts.buttons || [0, 0, 0, 0])) }, uZip: { value: new THREE.Vector2(...(opts.zip || [9, 9])) }, uSew: { value: new THREE.Vector4(...(opts.sew || [0, 0, 0, 0])) }, uCut: { value: new THREE.Vector3(...(opts.cut || [0, 0, 0])) }, uPocket: { value: opts.pocket || 0 }, uTuck: { value: 0 }, uFace: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const m = new THREE.MeshPhysicalMaterial({ roughness: opts.rough ?? 0.86, sheen: 0.22, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide, specularIntensity: 0.25 }); m.userData.u = u; if (opts.folds) { m.normalMap = picture(opts.folds + '_normal'); m.normalScale.set(1.7, 1.7); m.aoMap = picture(opts.folds + '_ao'); m.aoMapIntensity = 0.8; } if (opts.denim) m.map = picture('jeans', true); if (opts.map) m.map = picture(opts.map, true);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aBase;attribute float aEdge;varying float vEd;varying vec3 vB;varying vec3 vBn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=aBase;vBn=normal;vEd=aEdge;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uA,uB;uniform sampler2D uFab,uPrint;uniform float uScale,uPr,uPs,uFold,uStripe;uniform float uRib,uTop,uTuck,uKeep,uPocket;uniform vec4 uFace,uBtn,uSew;uniform vec2 uZip;uniform vec3 uCut;varying float vEd;varying vec3 vB;varying vec3 vBn;${tri}`)
      .replace('#include <map_fragment>', `if((uTuck<.5&&vB.y>uTop)||(uTuck>.5&&vB.y+.10*vB.z<uTop-1.)) discard; if(uCut.z>.5&&(vB.y<uCut.x||abs(vB.x)>uCut.y||vB.z<0.)) discard; if(uFace.y>0.&&vB.z>uFace.w){vec2 fq=vec2(vB.x/uFace.x,(vB.y-uFace.z)/(vB.y>uFace.z?uFace.y:uFace.y*1.04)); if(dot(fq,fq)<1.) discard;} vec3 gw=gWeights(normalize(vBn)); vec4 fb=gTri(uFab,vB,gw,uScale); float fh=fb.a; vec3 cc=uA;
        if(uPr>1.5){
        #ifdef USE_NORMALMAP
        cc=texture2D(uPrint,vNormalMapUv).rgb;
        #endif
        } else if(uPr>.5) {
        #ifdef USE_NORMALMAP
        cc=texture2D(uPrint,vNormalMapUv*uPs*1.25).rgb;
        #else
        cc=gTri(uPrint,vB,pow(gw,vec3(6.))/dot(pow(gw,vec3(6.)),vec3(1.)),uPs).rgb;
        #endif
        }
        #ifdef USE_MAP
        vec3 dn=texture2D(map,vMapUv).rgb; float dl=dot(dn,vec3(.3,.55,.15)); if(uKeep>3.5){cc=dn.b>dn.r+.04?uA*(.16+3.4*dl):dn;} else if(uKeep>2.5){cc=dn;} else if(uKeep>1.5){cc=dl>.16?dn:uA*(.30+16.*dl);} else if(uKeep>.5){cc=uA*(.35+9.*dl);} else cc=uA*(.22+4.4*dl)*mix(vec3(1.),dn/max(dl,.02),.12);
        #endif
        float rib=smoothstep(uRib+.002,uRib-.002,vEd)*step(.0001,uRib); float fine=1.-smoothstep(.1,.42,max(length(dFdx(vB)),length(dFdy(vB)))*uScale*32.); fh=mix(.62,fh,fine); float st=smoothstep(.0011,.0003,abs(vEd-max(.017,uRib)))+smoothstep(.0011,.0003,abs(vEd-.0205))*(1.-step(.0001,uRib)); float stitch=clamp(st,0.,1.)*step(.0005,vEd)*(1.-smoothstep(.0007,.0018,max(length(dFdx(vB)),length(dFdy(vB))))); float ribs=.5+.5*sin(atan(vB.x-sign(vB.x)*step(.16,abs(vB.x))*.0,vB.z)*170.+vB.x*900.*step(.2,abs(vB.x)));
        float detail=0.; float fr=step(0.,vB.z); float px3=max(length(dFdx(vB)),length(dFdy(vB)));
        if(uPocket>.5&&vB.z>0.){ vec2 k=vec2(abs(vB.x),vB.y-${(HEAD.joints.pelvis[1] - 0.015).toFixed(4)}); float w=mix(.105,.066,smoothstep(.02,.075,k.y)); float ins=step(k.x,w)*step(0.,k.y)*step(k.y,.095); float ln=ins*(1.-step(k.x,w-.004)*step(.004,k.y)*step(k.y,.091)); cc*=1.-.22*ln; detail+=ins*.0014; }
        if(uBtn.z>.5){ float k=clamp(floor((uBtn.x-vB.y)/uBtn.y+.5),0.,uBtn.z-1.); vec2 bd=vec2(vB.x-uBtn.w,vB.y-(uBtn.x-k*uBtn.y)); float bl=length(bd); float bt=smoothstep(.0056,.0048,bl)*fr; float holes=smoothstep(.0011,.0007,length(abs(bd)-.0013)); cc=mix(cc,mix(vec3(.82,.78,.70)*(1.-smoothstep(.003,.0052,bl)*.35),vec3(.1),holes),bt); detail+=bt*.0012; float seam=smoothstep(.0007,.0002,abs(abs(vB.x-uBtn.w)-.013))*fr*step(uBtn.x-uBtn.y*(uBtn.z-.3),vB.y); cc*=1.-.28*seam; }
        if(vB.y<uZip.x&&uZip.x<5.){ float zx=abs(vB.x); float tape=smoothstep(.0085,.0078,zx)*fr; float teeth=smoothstep(.0030,.0026,zx)*fr; float tt=step(.5,fract(vB.y*300.+step(0.,vB.x)*.5)); cc=mix(cc,uA*.45,tape); cc=mix(cc,mix(vec3(.16),vec3(.78),tt),teeth); detail+=teeth*(.0009+.0006*tt); vec2 pl=vec2(vB.x,vB.y-(uZip.x-.020)); float tab=smoothstep(.0042,.0036,abs(pl.x))*smoothstep(.0125,.0118,abs(pl.y+.006))*fr; cc=mix(cc,vec3(.7),tab); detail+=tab*.0015; }
        if(uSew.w>.5){ float ex=uSew.z; vec2 p2=vec2(abs(vB.x),vB.y); float band=step(uSew.y,p2.y)*fr; float edge=smoothstep(.0022,.0012,abs(p2.x-ex))+smoothstep(.0016,.0008,abs(p2.x-ex+.006)); float ph=p2.y*115.; float vine=smoothstep(.0030,.0016,abs(p2.x-ex*.45-sin(ph)*ex*.22)); float leaf=smoothstep(.0065,.0045,length(vec2(p2.x-ex*.72,(fract(p2.y*36.6)-.5)*.0273))); float diamond=smoothstep(.0045,.0035,abs(vB.x)+abs((fract(p2.y*26.)-.5)/26.)); float sw=clamp(edge+vine+leaf*.85+diamond,0.,1.)*band*step(p2.x,ex+.003); sw=clamp(sw+smoothstep(.0022,.0012,abs(p2.y-uSew.y))*step(p2.x,ex+.002)*fr,0.,1.); float thread=.78+.3*sin((vB.x+vB.y)*5200.)*(1.-smoothstep(.0002,.0005,px3)); cc=mix(cc,uB*thread,sw); detail+=sw*.0008; float cuff=smoothstep(.0022,.0012,abs(vEd-.022))+smoothstep(.0016,.0008,abs(vEd-.030)); cuff*=step(.24,abs(vB.x))*step(.72,vB.y); cc=mix(cc,uB*thread,clamp(cuff,0.,1.)); }
        float side=smoothstep(.016,.0145,abs(vB.z-.012+ (1.-vB.y)*.012))*smoothstep(.2,.4,gw.x)*step(0.,vBn.x*vB.x)*uStripe; cc=mix(cc,uB,side);
        cc*=1.-stitch*.25; cc*=1.-rib*(1.-ribs)*.16; cc*=.84+.24*fh; cc*=.95+.1*gNoise(vB*9.); diffuseColor.rgb=cc;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float px2=max(length(dFdx(vB)),length(dFdy(vB))); ribs=mix(.5,ribs,1.-smoothstep(.0006,.0016,px2)); float folds=gNoise(vB*vec3(34.,15.,34.))*.0012+gNoise(vB*vec3(70.,40.,70.))*.0004; float hh=fh*.00042+folds*uFold*(1.-rib*.7)-stitch*.0008+rib*ribs*.0011+detail; normal=gBump(-vViewPosition,normal,hh);`);
  };
  return m;
}
function strandMat(map, rep) { const m = new THREE.MeshPhysicalMaterial({ roughness: 0.5, normalMap: map, normalScale: new THREE.Vector2(1.1, 1.1), sheen: 0.4, sheenRoughness: 0.4, sheenColor: new THREE.Color('#6b5a50'), specularIntensity: 0.6 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, hairShared); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHair;').replace('#include <map_fragment>', 'float hgt=texture2D(normalMap,vNormalMapUv).a; diffuseColor.rgb=uHair*(.4+.8*hgt);'); }; return m; }
/** Hair grown in layers from a surface. len: metres. */
function furMat({ tex, scale, layers, len, puffCentre, droop = 0, dense = 0.2 }) {
  const u = { uLen: { value: len }, uFl: { value: len }, uLayers: { value: layers }, uCoil: { value: tex }, uS: { value: scale }, uDense: { value: dense }, uDroop: { value: droop } };
  const m = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, hairShared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aBase;attribute vec4 aFur;uniform float uLen,uLayers,uDroop;varying float vL;varying vec3 vB;varying vec3 vBn;varying float vEdge;')
      .replace('#include <begin_vertex>', 'vec3 transformed=position; vL=(float(gl_InstanceID)+.5)/uLayers; vB=aBase; vBn=aFur.xyz; vEdge=aFur.w; transformed+=normalize(normal*.35+aFur.xyz)*uLen*vL*aFur.w; transformed.y-=uDroop*vL*vL*aFur.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uHair;uniform sampler2D uCoil;uniform float uS,uDense,uFl;varying float vL;varying vec3 vB;varying vec3 vBn;varying float vEdge;${tri}`)
      .replace('#include <map_fragment>', `float en=gNoise(vB*520.)*.55+gNoise(vB*210.)*.3; if(vEdge<.03+en*.5) discard; vec3 fw=gWeights(normalize(vBn)); fw=step(max(fw.yzx,fw.zxy),fw); vec4 cl=gTri(uCoil,vB+vBn*vL*uFl*.6+.0032*vec3(sin(vL*uFl*420.+gNoise(vB*60.)*9.),cos(vL*uFl*390.+gNoise(vB*55.+7.)*9.),sin(vL*uFl*450.+2.)),fw,uS); float clump=gNoise(vB*95.)*.35+gNoise(vB*38.)*.3; if(cl.r<uDense+pow(vL,2.6)*(.55+clump*.5)) discard; diffuseColor.rgb=uHair*(.12+.75*vL*vL+.5*(cl.g-.35)*vL);`);
  };
  m.userData = { layers, u }; return m;
}
const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, ...o });

// ---------- build the body
const P = {}; const J = Object.fromEntries(Object.entries(HEAD.joints).map(([k, v]) => [k, new THREE.Vector3(...v)])); const HC = new THREE.Vector3(...HEAD.hc);
const hairline = (az) => { const X = [0,24,40,56,70,92,112,180], Y = [33,31.5,28,14,-5,-13,-28,-40]; for (let i = 1; i < X.length; i++) if (az <= X[i]) return lerp(Y[i - 1], Y[i], (az - X[i - 1]) / (X[i] - X[i - 1])); return -40; };
const scalpAt = (x, y, z) => { const dx = x - HC.x, dy = y - HC.y, dz = z - HC.z, l = Math.hypot(dx, dy, dz); return Math.asin(dy / l) * 57.3 - hairline(Math.abs(Math.atan2(dx, dz)) * 57.3); };
const mouthY = (() => { const l = get(HEAD.body.lips); let s = 0, n = 0; for (let i = 0; i < NB; i++) if (l[i] > 150) { s += base[i * 3 + 1]; n++; } return s / n; })(); const eyeY = J['l-eye'].y;
{
  const q = get(HEAD.body.quads), uvq = get(HEAD.body.uv), lips = get(HEAD.body.lips), ao = get(HEAD.body.ao); const map = new Map(), own = [], uv = [], idx = []; const firsts = new Int32Array(NB).fill(-1), weld = [];
  for (let f = 0; f < q.length; f += 4) { const v = []; for (let k = 0; k < 4; k++) { const i = q[f + k], a = uvq[(f + k) * 2], b = uvq[(f + k) * 2 + 1], id = `${i},${a},${b}`; let n = map.get(id); if (n === undefined) { n = own.length; map.set(id, n); own.push(i); uv.push(a / 65535, b / 65535); if (firsts[i] < 0) firsts[i] = n; weld.push(firsts[i]); } v.push(n); } idx.push(v[0], v[1], v[2]); if (v[3] !== v[2]) idx.push(v[0], v[2], v[3]); }
  const n = own.length; const p = new Float32Array(n * 3); const extra = new Float32Array(n * 4);
  // ear tips, for earrings and to keep hair off the ears
  let ear = 0; for (let i = 0; i < NB; i++) if (Math.abs(base[i * 3 + 1] - eyeY) < 0.07) ear = Math.max(ear, Math.abs(base[i * 3]));
  P.ear = ear; let lobe = [0, 9, 0]; for (let i = 0; i < NB; i++) { const x = base[i * 3], y = base[i * 3 + 1]; if (x > ear * 0.88 && y > mouthY - 0.02 && y < eyeY && y < lobe[1]) lobe = [x, y, base[i * 3 + 2]]; } P.lobe = lobe;
  const chinY = (() => { let m = 9; for (let i = 0; i < NB; i++) if (Math.abs(base[i * 3]) < 0.012 && base[i * 3 + 2] > HC.z + 0.055 && base[i * 3 + 1] > mouthY - 0.08) m = Math.min(m, base[i * 3 + 1]); return m; })(); P.chinY = chinY;
  for (let i = 0; i < n; i++) {
    const o = own[i]; const x = base[o * 3], y = base[o * 3 + 1], z = base[o * 3 + 2]; p.set([x, y, z], i * 3); extra[i * 4] = lips[o] / 255; extra[i * 4 + 1] = ao[o] / 255;
    const isEar = Math.abs(x) > ear * 0.86 && y < eyeY + 0.016; extra[i * 4 + 2] = y < mouthY - 0.02 || isEar ? -20 : scalpAt(x, y, z);
    const ax = Math.abs(x); const fz = z - HC.z; const side = smooth(0.02, ear * 0.8, ax); const upper = lerp(mouthY + 0.006, P.lobe[1] + 0.012, Math.pow(side, 1.9)); let b = smooth(upper + 0.005, upper - 0.006, y) * smooth(lerp(chinY - 0.016, chinY + 0.022, side), lerp(chinY + 0.002, chinY + 0.04, side), y) * smooth(-0.004, 0.018, fz); if (ax < 0.034 && y > mouthY) b = smooth(mouthY + 0.021, mouthY + 0.014, y); if (isEar) b = 0; extra[i * 4 + 3] = b;
  }
  P.body = new Part(p, Uint32Array.from(idx), { uv: Float32Array.from(uv), weld: Uint32Array.from(weld) }); P.body.b = null;
  P.body.follow = function (stamp) { if (this.stamp === stamp) return; this.stamp = stamp; for (let i = 0; i < n; i++) { const o = own[i] * 3; this.pos[i * 3] = pose[o]; this.pos[i * 3 + 1] = pose[o + 1]; this.pos[i * 3 + 2] = pose[o + 2]; } normals(this.pos, this.idx, this.weld, this.nor); this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true; };
  P.body.geo.setAttribute('aCover', new THREE.BufferAttribute(new Float32Array(n), 1)); P.body.geo.setAttribute('aSkin', new THREE.BufferAttribute(extra, 4)); const fur = new Float32Array(n * 4); for (let i = 0; i < n; i++) fur.set([P.body.n0[i * 3], P.body.n0[i * 3 + 1], P.body.n0[i * 3 + 2], extra[i * 4] < 0.2 ? extra[i * 4 + 3] * smooth(0.22, 0.06, extra[i * 4]) : 0], i * 4); P.body.geo.setAttribute('aFur', new THREE.BufferAttribute(fur, 4));
}
const shown = []; // what is on the figure now: {part, mesh}
const meshOf = (part, mat, o = {}) => { const m = new THREE.Mesh(part.geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = o.order || 0; return m; };
const furOf = (part, mat) => { const m = new THREE.InstancedMesh(part.geo, mat, mat.userData.layers); const id = new THREE.Matrix4(); for (let i = 0; i < mat.userData.layers; i++) m.setMatrixAt(i, id); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; return m; };

const lazy = (f) => { let v; return () => (v === undefined ? (v = f()) : v); };
const CAP = lazy(() => { const c = meshPart('cap'); const n = c.p0.length / 3; const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const x = c.p0[i * 3], y = c.p0[i * 3 + 1], z = c.p0[i * 3 + 2]; const d = new THREE.Vector3(x - HC.x, y - HC.y, z - HC.z).normalize(); a.set([d.x, d.y, d.z, smooth(-3, 11, scalpAt(x, y, z))], i * 4); } c.geo.setAttribute('aFur', new THREE.BufferAttribute(a, 4)); return c; });
/** Round ropes along lines: braids, locs and cornrows. */
function ropes(name, { sides = 6, every = 1, per = 3.2, mul = 1, ring = false } = {}) {
  const L = HEAD.lines[name]; const n = get(L.n), p = floats(L.p), r = get(L.r); const pos = [], uv = [], idx = []; let o = 0; const T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3();
  for (const cnt of n) {
    const keep = []; for (let i = 0; i < cnt; i++) if (i < 6 || i % every === 0 || i === cnt - 1) keep.push(i); let along = 0; const start = pos.length / 3; up.set(0.31, 0.2, 0.93);
    keep.forEach((i, k) => {
      const a = (o + keep[Math.max(0, k - 1)]) * 3, b = (o + keep[Math.min(keep.length - 1, k + 1)]) * 3, c = (o + i) * 3; T.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]).normalize(); A.crossVectors(T, up).normalize(); B.crossVectors(T, A); up.copy(B).negate();
      const rr = r[o + i] / 65535 * 0.02 * mul; if (k) { const q = (o + keep[k - 1]) * 3; along += Math.hypot(p[c] - p[q], p[c + 1] - p[q + 1], p[c + 2] - p[q + 2]) / (rr * per); }
      for (let s = 0; s <= sides; s++) { const w = s / sides * 6.28319; const end = k === keep.length - 1 && !ring ? 0.35 : 1; pos.push(p[c] + (A.x * Math.cos(w) + B.x * Math.sin(w)) * rr * end, p[c + 1] + (A.y * Math.cos(w) + B.y * Math.sin(w)) * rr * end, p[c + 2] + (A.z * Math.cos(w) + B.z * Math.sin(w)) * rr * end); uv.push(s / sides * 2, along); }
      if (k) for (let s = 0; s < sides; s++) { const a0 = start + (k - 1) * (sides + 1) + s, b0 = a0 + sides + 1; idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
    }); o += cnt;
  }
  const weld = new Uint32Array(pos.length / 3); for (let i = 0; i < weld.length; i++) weld[i] = i % (sides + 1) === sides ? i - sides : i; return new Part(Float32Array.from(pos), Uint32Array.from(idx), { uv: Float32Array.from(uv), weld });
}
const withEdge = (p) => { p.geo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(p.p0.length / 3).fill(0.079), 1)); return p; };
/** A shape made from simple solids, placed in the figure's own space. */
function solid(list) { const pos = [], idx = []; for (const g0 of list) { const g = g0.index ? g0 : g0; const o = pos.length / 3; pos.push(...g.attributes.position.array); for (const i of g.index.array) idx.push(i + o); } const p = Float32Array.from(pos); const seen = new Map(), weld = new Uint32Array(p.length / 3); for (let i = 0; i < weld.length; i++) { const k = `${Math.round(p[i * 3] * 5e4)},${Math.round(p[i * 3 + 1] * 5e4)},${Math.round(p[i * 3 + 2] * 5e4)}`; if (!seen.has(k)) seen.set(k, i); weld[i] = seen.get(k); } return new Part(p, Uint32Array.from(idx), { weld }); }
const curve = (pts, r, closed = false, seg = 80, sides = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, sides, closed);

// ---------- single hairs: every one is its own thin curl, grown from the skin
const hairU = { uPix: { value: 0.0005 } };
function strandsMat({ width = 0.00032, sheen = 1 }) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.42, specularIntensity: 0.9, side: THREE.DoubleSide }); const u = { uW: { value: width } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, hairShared, hairU);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aRoot;attribute vec3 aN;attribute vec4 aRand;attribute vec4 aForm;uniform float uW,uPix;varying float vT;varying float vR;varying float vSide;
vec3 gPath(float t,vec3 n,vec3 a,vec3 b){float ph=aRand.x*6.283;float w=ph+t*aForm.z*6.283;float r=aForm.y*min(1.,t*3.);vec3 lean=normalize(n+a*(aRand.y-.5)*1.3+b*(aRand.z-.5)*1.3);return lean*aForm.x*t+(a*(cos(w)-cos(ph))+b*(sin(w)-sin(ph)))*r+vec3(0.,-1.,.12)*aForm.w*t*t;}`)
      .replace('#include <beginnormal_vertex>', `vec3 hn=normalize(aN);vec3 ha=normalize(abs(hn.y)<.9?cross(hn,vec3(0.,1.,0.)):cross(hn,vec3(1.,0.,0.)));vec3 hb=cross(hn,ha);float ht=position.y;vec3 hp=gPath(ht,hn,ha,hb);vec3 hd=normalize(gPath(ht+.04,hn,ha,hb)-gPath(ht-.04,hn,ha,hb)+1e-6);
vec3 eyeObj=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vec3 toEye=normalize(eyeObj-(aRoot+hp));vec3 hs=normalize(cross(hd,toEye)+1e-6);float hw=max(uW*(1.-.65*ht),uPix*distance(eyeObj,aRoot)*.45);vT=ht;vR=aRand.w;vSide=position.x;
vec3 objectNormal=normalize(normalize(cross(hs,hd))*.75*sign(dot(cross(hs,hd),toEye))+hs*position.x*.85+hn*.55);`)
      .replace('#include <begin_vertex>', 'vec3 transformed=aRoot+hp+hs*position.x*hw;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHair;varying float vT;varying float vR;varying float vSide;').replace('#include <map_fragment>', 'diffuseColor.rgb=uHair*(.35+.95*vT)*(.7+.75*vR);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  }; return m;
}
/** Roots scattered over a surface. keep(i) says how thickly hair grows at point i; form(r, k) gives length, curl size, turns and droop. */
function strands(surface, mask, count, segs, form, seed, matOpts) {
  const r = rng(seed); const idx = surface.idx, p = surface.p0; const tris = []; let sum = 0; const A = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; const k = (mask(a) + mask(b) + mask(c)) / 3; if (k < 0.02) continue; A.fromArray(p, b * 3).sub(V.fromArray(p, a * 3)); B.fromArray(p, c * 3).sub(V); sum += A.cross(B).length() * Math.pow(k, 1.2); tris.push([t, sum]); }
  const root = new Float32Array(count * 3), nor = new Float32Array(count * 3), rand = new Float32Array(count * 4), frm = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const q = r() * sum; let lo = 0, hi = tris.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m][1] < q) lo = m + 1; else hi = m; } const t = tris[lo][0]; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v; let k = 0;
    for (const [j, c] of [[idx[t], w], [idx[t + 1], u], [idx[t + 2], v]]) { k += mask(j) * c; for (let d = 0; d < 3; d++) { root[i * 3 + d] += p[j * 3 + d] * c; nor[i * 3 + d] += surface.n0[j * 3 + d] * c; } } rand.set([r(), r(), r(), r()], i * 4); const here = [root[i * 3], root[i * 3 + 1], root[i * 3 + 2]]; frm.set(form(r, k, here), i * 4);
  }
  const rail = new THREE.InstancedBufferGeometry(); const vs = [], ix = []; for (let s = 0; s <= segs; s++) { vs.push(-1, s / segs, 0, 1, s / segs, 0); if (s) { const o = s * 2; ix.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
  rail.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); rail.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(vs.length), 3)); rail.setIndex(ix); rail.instanceCount = count;
  const part = new Part(root, new Uint32Array(0), {}); const at = new THREE.InstancedBufferAttribute(part.pos, 3); rail.setAttribute('aRoot', at); rail.setAttribute('aN', new THREE.InstancedBufferAttribute(nor, 3)); rail.setAttribute('aRand', new THREE.InstancedBufferAttribute(rand, 4)); rail.setAttribute('aForm', new THREE.InstancedBufferAttribute(frm, 4));
  rail.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 1.6); const follow = part.follow.bind(part); part.follow = (s) => { follow(s); at.needsUpdate = true; }; part.geo = rail;
  const mesh = new THREE.Mesh(rail, strandsMat(matOpts || {})); mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
}
// ---------- hair
const hairMats = { braid: lazy(() => strandMat(PLAIT)), loc: lazy(() => { const m = strandMat(TWIST); m.roughness = 0.85; m.normalScale.set(0.55, 0.55); m.sheen = 0.15; return m; }) };
const fur = { low: lazy(() => furMat({ tex: FINE, scale: 13, layers: 7, len: 0.0045, dense: 0.05 })), short: lazy(() => furMat({ tex: COILS, scale: 8, layers: 14, len: 0.017, dense: 0.1 })), afro: lazy(() => furMat({ tex: COILS, scale: 6.5, layers: 34, len: 0.068, dense: 0.14 })), puffcap: lazy(() => furMat({ tex: FINE, scale: 12, layers: 7, len: 0.006, dense: 0.03 })), ball: lazy(() => furMat({ tex: COILS, scale: 6.5, layers: 22, len: 0.03, dense: 0.12 })), stubble: lazy(() => furMat({ tex: FINE, scale: 13, layers: 6, len: 0.004, dense: 0.1 })), full: lazy(() => furMat({ tex: COILS, scale: 9, layers: 16, len: 0.016, dense: 0.1, droop: 0.004 })) };
const PUFF = lazy(() => { const d = new THREE.Vector3(0, 1, -0.5).normalize(); const c = HC.clone().addScaledVector(d, 0.150); const g = new THREE.SphereGeometry(0.052, 48, 32); g.translate(c.x, c.y, c.z); const part = solid([g]); const n = part.p0.length / 3; const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const v = new THREE.Vector3(part.p0[i * 3] - c.x, part.p0[i * 3 + 1] - c.y, part.p0[i * 3 + 2] - c.z).normalize(); a.set([v.x, v.y, v.z, smooth(-1.1, -0.2, v.dot(d))], i * 4); } part.geo.setAttribute('aFur', new THREE.BufferAttribute(a, 4)); return part; });
const PUFFBAND = lazy(() => { const d = new THREE.Vector3(0, 1, -0.5).normalize(); const g = new THREE.TorusGeometry(0.027, 0.0085, 14, 48); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d)); const c = HC.clone().addScaledVector(d, 0.104); g.translate(c.x, c.y, c.z); return solid([g]); });
const L = { cornrows: lazy(() => ropes('cornrows-rows', { sides: 10, per: 3.2 })), braids: lazy(() => ropes('braids-strands', { sides: 6, every: 2, per: 3.4 })), locs: lazy(() => ropes('locs-strands', { sides: 8, per: 9, mul: 1.05 })), wraps: lazy(() => withEdge(ropes('headwrap-wraps', { sides: 18, per: 6 }))), knot: lazy(() => withEdge(ropes('headwrap-knot', { sides: 18, per: 6 }))), wrapcap: lazy(() => withEdge(meshPart('wrapcap'))), hijab: lazy(() => withEdge(drape(meshPart('hijab')))) };
const wrapMat = lazy(() => clothMat({ scale: 22, printScale: 8, fold: 0.5 })); const hijabMat = lazy(() => clothMat({ scale: 24, fold: 0.8 }));
const flat = (c, o) => gloss(c, { roughness: 0.7, ...o });
// the face opening of the hijab: from just under the hairline to under the chin
/** Lets a scarf rest on the shoulders: every point that would sit inside the thickest top is lifted onto it, then smoothed. */
function drape(part) {
  const p = part.p0.slice(), n = p.length / 3, ix = part.idx; const nb = Array.from({ length: n }, () => new Set()); for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { nb[ix[t + k]].add(ix[t + (k + 1) % 3]); nb[ix[t + k]].add(ix[t + (k + 2) % 3]); }
  const w = wearPart('sweatshirt'), g = new Map(), S = 0.03; const k3 = (x, y, z) => `${Math.floor(x / S)},${Math.floor(y / S)},${Math.floor(z / S)}`; const pts = [], ns = []; for (let i = 0; i < w.p0.length; i++) { pts.push(w.p0[i]); ns.push(w.n0[i]); } for (let i = 0; i < NB; i++) if (base[i * 3 + 1] > J.neck.y - 0.02 && base[i * 3 + 1] < P.chinY + 0.02) { pts.push(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]); const l = Math.hypot(base[i * 3], base[i * 3 + 2] - J.neck.z) || 1; ns.push(base[i * 3] / l, 0, (base[i * 3 + 2] - J.neck.z) / l); } for (let i = 0; i < pts.length / 3; i++) { const q = k3(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]); let a = g.get(q); if (!a) g.set(q, a = []); a.push(i); }
  const low = P.chinY - 0.005;
  for (let turn = 0; turn < 10; turn++) {
    for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; if (y > low) continue; let best = 9, hit = -1; const cx = Math.floor(x / S), cy = Math.floor(y / S), cz = Math.floor(z / S); for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) for (let c = -2; c < 3; c++) for (const j of g.get(`${cx + a},${cy + b},${cz + c}`) || []) { const d = (pts[j * 3] - x) ** 2 + (pts[j * 3 + 1] - y) ** 2 + (pts[j * 3 + 2] - z) ** 2; if (d < best) { best = d; hit = j; } } if (hit < 0) continue; const d = (x - pts[hit * 3]) * ns[hit * 3] + (y - pts[hit * 3 + 1]) * ns[hit * 3 + 1] + (z - pts[hit * 3 + 2]) * ns[hit * 3 + 2]; const want = 0.007; const move = d < want ? want - d : d > 0.02 ? (0.02 - d) * 0.5 : 0; for (let q = 0; q < 3; q++) p[i * 3 + q] += ns[hit * 3 + q] * move; }
    if (turn < 9) { const o = p.slice(); for (let i = 0; i < n; i++) { if (o[i * 3 + 1] > low - 0.01 || nb[i].size < 4) continue; for (let q = 0; q < 3; q++) { let s = 0; for (const j of nb[i]) s += o[j * 3 + q]; p[i * 3 + q] = o[i * 3 + q] * 0.55 + (s / nb[i].size) * 0.45; } } }
  }
  return new Part(p, ix);
}
const faceHole = () => { const top = HC.y + Math.sin(0.50) * 0.105, low = P.chinY - 0.010; const c = (top + low) / 2; return [P.ear * 0.80, (top - low) / 2, c]; };
const HEM = lazy(() => { const [fx, fy, fc] = faceHole(); const p = L.hijab().p0; const pts = []; for (let i = 0; i < 64; i++) { const a = i / 64 * 6.28319; const x = Math.sin(a) * fx, y = fc + Math.cos(a) * (Math.cos(a) > 0 ? fy : fy * 1.04); let b = [], w = 0, z = 0; for (let k = 0; k < p.length; k += 3) if (p[k + 2] > HC.z - 0.01) { const d = (p[k] - x) ** 2 + (p[k + 1] - y) ** 2; if (d < 0.00012) { const q = 1 / (d + 4e-6); w += q; z += p[k + 2] * q; } } pts.push([x, y, w ? z / w : NaN]); } for (let i = 0; i < 64; i++) if (Number.isNaN(pts[i][2])) { let a = i, b = i; while (Number.isNaN(pts[(a + 64) % 64][2])) a--; while (Number.isNaN(pts[b % 64][2])) b++; pts[i][2] = lerp(pts[(a + 64) % 64][2], pts[b % 64][2], (i - a) / (b - a)); } const z = pts.map((q) => q[2]); for (let i = 0; i < 64; i++) pts[i][2] = (z[(i + 62) % 64] + z[(i + 63) % 64] + z[i] + z[(i + 1) % 64] + z[(i + 2) % 64]) / 5; return withEdge(solid([curve(pts, 0.0036, true, 160, 10)])); });
/** scalp: how dark the skin under the hair is painted. */
const HAIRS = {
  none: { scalp: 0.0, parts: () => [] }, shaved: { scalp: 0.45, parts: () => [] }, low: { scalp: 0.93, parts: () => [S.low()] }, curls: { scalp: 1, parts: () => [furOf(CAP(), fur.short()), S.curls()] }, afro: { scalp: 1, parts: () => [furOf(CAP(), fur.afro()), S.afro()] },
  puff: { scalp: 1, parts: () => [S.sleek(), meshOf(PUFF(), flat('#060505')), furOf(PUFF(), fur.ball()), S.ball(), meshOf(PUFFBAND(), flat(CLOTH.orange))] },
  cornrows: { scalp: 0.8, parts: () => [S.sleek(), meshOf(L.cornrows(), hairMats.braid())] }, braids: { scalp: 0.96, parts: () => [S.sleek(), meshOf(L.braids(), hairMats.braid())] }, locs: { scalp: 0.96, parts: () => [S.sleek(), meshOf(L.locs(), hairMats.loc())] },
  headwrap: { scalp: 0.9, cover: true, parts: (k) => { const m = wrapMat(); m.userData.u.uPr.value = 1; m.userData.u.uPrint.value = prints(k.wrapColor); return [meshOf(L.wrapcap(), m), meshOf(L.wraps(), m), meshOf(L.knot(), m)]; } },
  hijab: { scalp: 0.5, cover: true, parts: (k) => { const m = hijabMat(); m.userData.u.uA.value.set(CLOTH[k.wrapColor] || CLOTH.teal); const hp = L.hijab().p0; let hy = 9; for (let i = 0; i < hp.length; i += 3) hy = Math.min(hy, hp[i + 1]); m.userData.u.uTuck.value = 1; m.userData.u.uTop.value = hy + 1.022; const [fx, fy, fc] = faceHole(); m.userData.u.uFace.value.set(fx, fy, fc, HC.z); return [meshOf(L.hijab(), m), meshOf(HEM(), m)]; } },
};
const capMask = (i) => CAP().geo.attributes.aFur.array[i * 4 + 3]; const beardMask = (i) => P.body.geo.attributes.aFur.array[i * 4 + 3];
const S = {
  low: lazy(() => strands(CAP(), capMask, 30000, 4, (r, k) => [0.0022 + 0.0022 * k * (0.6 + r() * 0.6), 0.0009, 0.9 + r() * 0.8, 0], 11, { width: 0.00022 })),
  curls: lazy(() => strands(CAP(), capMask, 14000, 14, (r, k) => [(0.012 + 0.016 * r()) * (0.35 + 0.65 * k), 0.0028 + 0.0014 * r(), 1.8 + r() * 1.6, 0.002], 12, { width: 0.00034 })),
  afro: lazy(() => strands(CAP(), capMask, 9000, 20, (r, k) => [(0.05 + 0.028 * Math.sqrt(r())) * (0.25 + 0.75 * k), 0.0024 + 0.0016 * r(), 2.6 + r() * 2, 0.001], 13, { width: 0.0003 })),
  sleek: lazy(() => strands(CAP(), capMask, 26000, 4, (r, k) => [0.0028 + 0.002 * k, 0.0006, 0.6 + r() * 0.5, 0], 14, { width: 0.00022 })),
  ball: lazy(() => strands(PUFF(), (i) => PUFF().geo.attributes.aFur.array[i * 4 + 3], 7000, 16, (r) => [0.022 + 0.018 * r(), 0.0026 + 0.0014 * r(), 1.8 + r() * 1.4, 0.001], 15, { width: 0.0003 })),
  stubble: lazy(() => strands(P.body, beardMask, 15000, 3, (r, k) => [0.0009 + 0.0009 * r() * k, 0.0002, 0.4, 0.0003], 16, { width: 0.00016 })),
  short: lazy(() => strands(P.body, beardMask, 13000, 7, (r, k) => [(0.0045 + 0.004 * r()) * (0.4 + 0.6 * k), 0.0009 + 0.0007 * r(), 0.8 + r() * 0.9, 0.0016], 17, { width: 0.00022 })),
  full: lazy(() => strands(P.body, beardMask, 14000, 11, (r, k, p) => { const low = smooth(mouthY + 0.004, P.chinY + 0.004, p[1]); return [(0.007 + 0.006 * r() + 0.013 * low) * (0.35 + 0.65 * k), 0.0013 + 0.001 * r(), 1.4 + r() * 1.5, 0.004 + 0.006 * low]; }, 18, { width: 0.00026 })),
};
const BEARDS = { none: [0], stubble: [0.22, 'stubble'], short: [0.86, 'short'], full: [0.93, 'full'] };

// ---------- clothes
const printCache = {}; const PAIRS = { teal: ['#0B5F66', '#F59E0B', '#FFF1D0'], orange: ['#C2410C', '#134E4A', '#FFE9B8'], yellow: ['#E3A008', '#1E3A8A', '#FFF7DB'], red: ['#9F1239', '#FACC15', '#FFF1E0'], blue: ['#1E3A8A', '#F97316', '#FDE68A'], purple: ['#4C1D95', '#F472B6', '#FDE68A'], pink: ['#BE185D', '#0E7490', '#FFF1D0'], green: ['#14532D', '#FACC15', '#FEF3C7'], navy: ['#172554', '#E11D48', '#F8FAFC'], black: ['#18181B', '#F59E0B', '#FAFAF9'], white: ['#F5F0E1', '#0F766E', '#B45309'], stone: ['#A8A29E', '#78716C', '#E7E5E4'] };
function prints(c) { return printCache[c] || (printCache[c] = printCloth(...(PAIRS[c] || PAIRS.blue))); }
const pic = {}; const picture = (n, srgb) => pic[n] || (pic[n] = load(TEX[n], srgb));
const T6 = 'male_casualsuit06', T2 = 'male_casualsuit02', T3 = 'male_casualsuit03', T5 = 'male_casualsuit05'; const NECK = HEAD.joints.neck[1];
// [shape, how the cloth looks, other pieces worn with it]
const WEAVE = { scale: 22 }, TROUSERS = { scale: 34, map: 'suit', keep: 2, rough: 0.78 }, COLLAR = ['kaftancollar', { scale: 26, rough: 0.75 }]; const SEW = [0, NECK - 0.2, 0.022, 1]; const SPORT = { rib: 0.035, scale: 40, rough: 0.6, folds: T2, zip: [NECK + 0.004, 0] }, SPORTCOLLAR = ['standcollar', { scale: 40, rough: 0.6, zip: [NECK + 0.02, 0] }];
const TOPS = {
  tee: ['tee', { scale: 30, folds: T6 }], longsleeve: ['longsleeve', { scale: 30, folds: T2 }], sweatshirt: ['sweatshirt', { rib: 0.04, fleece: 1, scale: 18, rough: 0.95, folds: T2 }],
  hoodie: ['sweatshirt', { rib: 0.04, fleece: 1, scale: 18, rough: 0.95, folds: T2, pocket: 1 }, [['hood', { fleece: 1, scale: 18, rough: 0.95 }], ['hoodstrings', { fixed: '#f1ede4', scale: 60 }]]],
  polo: ['tee', { scale: 44, folds: T6, buttons: [NECK - 0.062, 0.03, 2, 0] }, [['polocollar', { scale: 44 }]]],
  shirt: ['shirt', { scale: 60, folds: T3, buttons: [NECK - 0.125, 0.072, 6, 0], under: 1 }], stripeshirt: ['shirt', { scale: 60, folds: T3, map: 'stripeshirt', keep: 3, under: 1 }],
  jacket: ['jacket', { scale: 24, folds: T5, map: 'jacket', keep: 1, rough: 0.82 }, [['jacketshirt', { scale: 60, map: 'jacket', keep: 3 }]]], tracktop: ['sweatshirt', SPORT, [SPORTCOLLAR]],
  jersey: ['tee', { scale: 26, folds: T6, decal: 'jersey', rough: 0.7 }], adire: ['tee', { scale: 26, folds: T6, print: 'adire' }], stripetee: ['longsleeve', { scale: 30, folds: T2, print: 'bands' }], print: ['tee', { scale: 22, folds: T6, print: 'wax' }],
  senator: ['kaftan', { scale: 26, sew: SEW, rough: 0.75 }, [COLLAR]],
};
const BOTTOMS = {
  jeans: ['jeans', { scale: 40, denim: 1, folds: T6, rough: 0.8 }], trousers: ['suittrousers', TROUSERS], joggers: ['joggers', { rib: 0.035, fleece: 1, scale: 18, rough: 0.95 }], trackpants: ['joggers', { rib: 0.03, scale: 40, rough: 0.6, stripe: 1 }],
  leggings: ['leggings', { scale: 34, rough: 0.62 }], capri: ['capri', { scale: 34, rough: 0.62 }], shorts: ['shorts', { scale: 26 }], widetrousers: ['widetrousers', WEAVE], printtrousers: ['widetrousers', { ...WEAVE, print: 'wax' }],
  kneeskirt: ['kneeskirt', { scale: 34, folds: 'female_elegantsuit01' }], longskirt: ['longskirt', WEAVE], printskirt: ['longskirt', { ...WEAVE, print: 'wax' }],
};
const OUTFITS = {
  ankaradress: ['dress', { scale: 22, print: 'wax' }], maxidress: ['maxidress', WEAVE], boubou: ['boubou', { scale: 22, sew: [0, NECK - 0.24, 0.045, 1], rough: 0.6 }],
  agbada: ['agbada', { scale: 22, sew: [0, NECK - 0.26, 0.075, 1], rough: 0.7 }, [['longsleeve', { scale: 26, rough: 0.75, folds: T2 }], ['suittrousers', TROUSERS], COLLAR]], senatorset: ['kaftan', { scale: 26, sew: SEW, rough: 0.75 }, [['suittrousers', TROUSERS], COLLAR]],
  suit: ['suitjacket', { scale: 50, map: 'suit', keep: 2, rough: 0.8 }, [['suittrousers', { scale: 50, map: 'suit', keep: 2, rough: 0.8 }]]], tracksuit: ['sweatshirt', SPORT, [SPORTCOLLAR, ['joggers', { rib: 0.03, scale: 40, rough: 0.6, stripe: 1 }]]],
  dungarees: ['overalls', { scale: 40, map: 'overalls', keep: 4, folds: 'male_worksuit01', rough: 0.8 }, [['worktee', { scale: 30, top: 1 }]]],
};
const partCache = {}; const wearPart = (n) => partCache[n] || (partCache[n] = n === 'sweatshirt' ? thicker('longsleeve', 0.008) : n === 'suittrousers' ? thicker('suittrousers_', 0.004) : n === 'undershirt' ? thicker('tee', -0.007) : n === 'hoodstrings' ? withEdge(ropes('hoodstrings', { sides: 8, per: 5 })) : meshPart(n));
/** The same cut in a thicker cloth: pushed out a little, less at the edges. */
function thicker(name, by) { const src = meshPart(name.replace('_', '')); const p = src.p0.slice(); const ed = src.geo.attributes.aEdge.array; for (let i = 0; i < ed.length; i++) { const k = by * (0.45 + 0.55 * smooth(0.0, 0.05, ed[i])); for (let d = 0; d < 3; d++) p[i * 3 + d] += src.n0[i * 3 + d] * k; } const out = new Part(p, src.idx, { uv: src.geo.attributes.uv.array, weld: src.weld }); out.geo.setAttribute('aEdge', src.geo.attributes.aEdge); return out; }
const matCache = {}; /** Which skin a garment covers: worked out once for each garment. */
const SKIRTS = ['dress', 'maxidress', 'kaftan', 'boubou', 'agbada', 'longskirt', 'kneeskirt']; const coverCache = {};
function covers(name) {
  if (coverCache[name]) return coverCache[name]; const out = new Uint8Array(P.body.p0.length / 3); const part = wearPart(name); const p = part.p0, ed = part.geo.attributes.aEdge.array; const g = new Map(); const k = (x, y, z) => `${Math.floor(x / 0.04)},${Math.floor(y / 0.04)},${Math.floor(z / 0.04)}`;
  for (let i = 0; i < ed.length; i++) { const q = k(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); let a = g.get(q); if (!a) g.set(q, a = []); a.push(i); } const b = P.body.p0;
  for (let i = 0; i < out.length; i++) { const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2]; if (y > J.neck.y + (z < J.neck.z ? 0.034 : 0.012) && Math.abs(x) < 0.1) continue; if (SKIRTS.includes(name) && y < 0.7 && y > hemOf(name) + 0.03) { out[i] = 1; continue; } let best = ['joggers', 'shorts', 'widetrousers', 'kaftan', 'boubou', 'agbada', 'jacket', 'suitjacket', 'suittrousers', 'overalls'].includes(name) ? 0.0016 : 0.0005, hit = -1; const cx = Math.floor(x / 0.04), cy = Math.floor(y / 0.04), cz = Math.floor(z / 0.04); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (let d = -1; d < 2; d++) for (const n of g.get(`${cx + a},${cy + c},${cz + d}`) || []) { const q = (p[n * 3] - x) ** 2 + (p[n * 3 + 1] - y) ** 2 + (p[n * 3 + 2] - z) ** 2; if (q < best) { best = q; hit = n; } } if (hit >= 0 && ed[hit] > 0.013) { const N = P.body.n0; const gx = p[hit * 3] - x, gy = p[hit * 3 + 1] - y, gz = p[hit * 3 + 2] - z; const l = Math.hypot(gx, gy, gz); if (l < 0.006 || (gx * N[i * 3] + gy * N[i * 3 + 1] + gz * N[i * 3 + 2]) / l > 0.35) out[i] = 1; } }
  return (coverCache[name] = out);
}
function hideCovered(names) { const a = P.body.geo.attributes.aCover; a.array.fill(0); for (const n of names) { const c = covers(n); for (let i = 0; i < c.length; i++) if (c[i]) a.array[i] = 1; } a.needsUpdate = true; }
const wearMat = (slot, k, o) => matCache[slot + k] || (matCache[slot + k] = clothMat(o));
const named = { wax: (c) => prints(c), adire: (c) => adire(c), bands: (c) => bands(c), jersey: (c) => jersey(c) };
/** One garment and everything worn with it. */
function pieces(slot, entry, color) {
  const out = []; const one = (mesh, o, n) => { const part = wearPart(mesh); const m = wearMat(slot, `${mesh}${n}${JSON.stringify(o)}`, o); const u = m.userData.u; const c = CLOTH[o.top ? look.topColor : color] || CLOTH.stone; const light = new THREE.Color(c).getHSL({}).l > 0.5; u.uA.value.set(o.fixed || c); u.uB.value.set(o.sew ? (light ? '#9a6b1f' : '#E9C56A') : light ? '#1b2a4a' : '#f3efe6'); m.sheenColor.set(o.fixed || c).lerp(new THREE.Color('#fff'), 0.35); const pr = o.print || o.decal; if (pr) { u.uPr.value = o.decal ? 2 : 1; u.uPrint.value = named[pr](color); } u.uStripe.value = o.stripe || 0; u.uTop.value = 9; const g = meshOf(part, m); g.userData.mesh = mesh; out.push(g); };
  one(entry[0], entry[1], 0); (entry[2] || []).forEach(([m, o], n) => one(m, o, n + 1)); const cn = `${entry[0]}-collar`; if (HEAD.lines[cn]) out.push(meshOf(partCache[cn] || (partCache[cn] = withEdge(ropes(cn, { sides: 12, per: 6, ring: true }))), out[0].material));
  if (entry[1].under) { const m = wearMat(slot, 'under', { scale: 30, folds: T6, cut: [NECK - 0.135, 0.05, 1] }); m.userData.u.uA.value.set(CLOTH.white); out.push(meshOf(wearPart('undershirt'), m)); }
  return out;
}
/** Our own trainer: knit upper, laces, a foam sole and a rubber grip. Two pictures: colour, and height. */
function trainer(color, plain) {
  const K = 1024 / 900, S = 1024; const [a, g] = canvas(S), [b, h] = canvas(S); const c = new THREE.Color(color); const hsl = {}; c.getHSL(hsl); const tone = (dl, ds = 1) => `#${new THREE.Color().setHSL(hsl.h, clamp(hsl.s * ds), clamp(hsl.l + dl)).getHexString()}`; const r = rng(7);
  const both = (f) => { f(g, false); f(h, true); }; both((x) => x.scale(K, K));
  const outline = (x, d = 0) => { x.beginPath(); x.moveTo(33 + d, 298); x.bezierCurveTo(75 + d, 430, 100 + d, 505, 165 + d, 620); x.bezierCurveTo(250 + d * 0.9, 780 - d * 0.5, 330 + d * 0.3, 890 - d, 450, 892 - d); x.bezierCurveTo(540 - d * 0.3, 892 - d, 610 - d * 0.8, 810 - d * 0.6, 645 - d, 765 - d * 0.3); x.bezierCurveTo(710 - d, 640, 760 - d, 560, 865 - d, 273); };
  g.fillStyle = tone(0); g.fillRect(0, 0, 900, 900); h.fillStyle = '#777'; h.fillRect(0, 0, 900, 900);
  // knit
  for (let y = 215; y < 895; y += 5) for (let x = (y / 5 % 2) * 3; x < 900; x += 6) { const k = r(); g.fillStyle = k > 0.5 ? tone(0.035) : tone(-0.05); g.fillRect(x, y, 3.4, 3); h.fillStyle = k > 0.25 ? '#8d8d8d' : '#5c5c5c'; h.beginPath(); h.ellipse(x + 2, y + 1.5, 2.2, 1.6, 0, 0, 7); h.fill(); }
  // breathing holes over the toes
  for (let j = 0; j < 9; j++) for (let i = -8 + j * 0.5; i < 9 - j * 0.5; i++) { const x = 452 + i * 12 + (j % 2) * 6, y = 672 + j * 11 + Math.abs(i) * 0.8; g.fillStyle = tone(-0.2); h.fillStyle = '#222'; both((q) => { q.beginPath(); q.arc(x, y, 2.5, 0, 7); q.fill(); }); }
  // smooth overlays: the heel and the lace stays
  const panel = (f, dl) => { both((x, isH) => { x.save(); x.beginPath(); f(x); x.closePath(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = isH ? 0 : 5; x.fillStyle = isH ? '#b4b4b4' : tone(dl); x.fill(); x.restore(); }); g.save(); g.beginPath(); f(g); g.closePath(); g.setLineDash([4, 3]); g.lineWidth = 1.3; g.strokeStyle = tone(dl + 0.22, 0.7); g.translate(0, 0); g.stroke(); g.restore(); };
  panel((x) => { x.moveTo(20, 280); x.lineTo(250, 235); x.bezierCurveTo(255, 330, 190, 420, 120, 520); x.lineTo(60, 420); }, -0.11); panel((x) => { x.moveTo(880, 250); x.lineTo(655, 215); x.bezierCurveTo(640, 320, 715, 410, 775, 500); x.lineTo(840, 400); }, -0.11);
  panel((x) => { x.moveTo(335, 262); x.bezierCurveTo(345, 340, 370, 470, 405, 628); x.bezierCurveTo(430, 655, 475, 655, 500, 628); x.bezierCurveTo(530, 470, 545, 340, 560, 250); x.lineTo(612, 232); x.bezierCurveTo(608, 400, 575, 560, 545, 660); x.bezierCurveTo(500, 712, 405, 712, 365, 662); x.bezierCurveTo(330, 560, 290, 400, 285, 245); }, -0.07);
  // tongue
  both((x, isH) => { x.fillStyle = isH ? '#969696' : tone(0.07); x.beginPath(); x.moveTo(350, 262); x.bezierCurveTo(365, 420, 385, 520, 412, 622); x.bezierCurveTo(430, 640, 475, 640, 493, 622); x.bezierCurveTo(522, 520, 535, 400, 548, 250); x.closePath(); x.fill(); });
  // laces
  if (plain) both((x, isH) => { x.fillStyle = isH ? '#b4b4b4' : tone(-0.04); x.fillRect(330, 235, 250, 480); for (const s of [-1, 1]) { x.fillStyle = isH ? '#8a8a8a' : tone(-0.22); x.beginPath(); x.moveTo(450 + s * 95, 245); x.lineTo(450 + s * 150, 240); x.lineTo(450 + s * 92, 470); x.closePath(); x.fill(); } }); else for (let i = 0; i < 7; i++) { const y = 392 + i * 36, w = 78 - i * 5.5, x0 = 450; for (const s of [1, -1]) { both((x, isH) => { x.save(); x.lineCap = 'round'; x.strokeStyle = isH ? '#555' : 'rgba(0,0,0,.4)'; x.lineWidth = 16; x.beginPath(); x.moveTo(x0 - s * w, y + 2); x.quadraticCurveTo(x0, y + 16, x0 + s * (w - 5), y + 30); x.stroke(); x.strokeStyle = isH ? '#efefef' : '#f1eee7'; x.lineWidth = 11; x.stroke(); x.restore(); }); g.strokeStyle = 'rgba(120,112,100,.35)'; g.lineWidth = 1; for (let q = 0; q < 14; q++) { const t = q / 14, px = lerp(lerp(x0 - s * w, x0, t), lerp(x0, x0 + s * (w - 5), t), t), py = lerp(lerp(y + 2, y + 16, t), lerp(y + 16, y + 30, t), t); g.beginPath(); g.moveTo(px - 3, py - 5); g.lineTo(px + 3, py + 5); g.stroke(); } both((x, isH) => { x.fillStyle = isH ? '#222' : '#2b2723'; x.beginPath(); x.arc(x0 - s * (w + 3), y + 1, 4.5, 0, 7); x.fill(); }); } }
  // toe guard and the foam sole
  both((x, isH) => { x.save(); outline(x); x.lineTo(880, 900); x.lineTo(0, 900); x.closePath(); x.restore(); for (const [w, col, hh] of [[124, 'rgba(0,0,0,.28)', null], [112, '#f3f0ea', '#e2e2e2'], [40, '#dcd7cd', '#cfcfcf']]) { if (isH && !hh) continue; outline(x); x.lineWidth = w; x.strokeStyle = isH ? hh : col; x.lineJoin = 'round'; x.stroke(); } });
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(95,88,78,.5)'; h.lineWidth = 3; h.strokeStyle = '#6a6a6a'; both((x) => { outline(x, 36); x.stroke(); }); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(90,82,70,${r() * 0.07})`; g.fillRect(r() * 900, 240 + r() * 660, 1 + r() * 4, 1 + r() * 2); }
  // grip
  both((x, isH) => { x.fillStyle = isH ? '#555' : '#2a2826'; x.fillRect(200, 0, 700, 212); x.fillStyle = isH ? '#ccc' : '#3b3835'; for (let i = 0; i < 46; i++) for (let j = 0; j < 14; j++) { x.beginPath(); const X = 215 + i * 15 + (j % 2) * 7, Y = 12 + j * 15; x.moveTo(X, Y - 5); x.lineTo(X + 6, Y); x.lineTo(X, Y + 5); x.lineTo(X - 6, Y); x.fill(); } });
  // sock
  both((x, isH) => { x.fillStyle = isH ? '#888' : '#ece9e2'; x.fillRect(690, 760, 210, 140); for (let i = 690; i < 900; i += 5) { x.fillStyle = isH ? '#444' : 'rgba(120,112,100,.28)'; x.fillRect(i, 760, 2, 140); } });
  const m = texture(a, { srgb: true }), q = texture(b); m.wrapS = m.wrapT = q.wrapS = q.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshPhysicalMaterial({ map: m, bumpMap: q, bumpScale: 2.2, roughness: 0.78, side: THREE.DoubleSide });
}
const shoeMats = {}; const shoeMat = (k, plain) => shoeMats[k + !!plain] || (shoeMats[k + !!plain] = trainer(CLOTH[k] || CLOTH.stone, plain));
const hems = {}; const hemOf = (n) => { if (hems[n] === undefined) { const p = wearPart(n).p0; let a = 9; for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i]) < 0.14) a = Math.min(a, p[i + 1]); hems[n] = a; } return hems[n]; };
const leathers = {}; const leatherMat = (k) => leathers[k] || (leathers[k] = (() => { const m = new THREE.MeshPhysicalMaterial({ map: picture('leather', true), normalMap: picture('leather_normal'), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, side: THREE.DoubleSide }); const u = { uA: { value: new THREE.Color(CLOTH[k] || CLOTH.brown) } }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uA;').replace('#include <map_fragment>', 'vec3 lt=texture2D(map,vMapUv).rgb; float ll=dot(lt,vec3(.35,.5,.15)); diffuseColor.rgb=lt.r>lt.b*1.35?uA*(.18+4.6*ll):lt;'); }; return m; })());

// ---------- extras
const E3 = { l: new THREE.Vector3(), r: new THREE.Vector3() }; const eyeInfo = {};
for (const s of ['l', 'r']) { const [a, n] = HEAD.eyes[s]; const c = new THREE.Vector3(); for (let i = a; i < a + n; i++) c.add(new THREE.Vector3(base[i * 3], base[i * 3 + 1], base[i * 3 + 2])); c.divideScalar(n); let r = 0; for (let i = a; i < a + n; i++) r = Math.max(r, Math.abs(base[i * 3 + 1] - c.y)); eyeInfo[s] = { a, n, r0: r }; E3[s].copy(c); }
const faceZ = (x, y) => { let z = -9; for (let i = 0; i < NB; i++) if (Math.abs(base[i * 3] - x) < 0.012 && Math.abs(base[i * 3 + 1] - y) < 0.009) z = Math.max(z, base[i * 3 + 2]); return z; };
const headRing = (elv, grow, from = 0, to = 360, step = 10) => { const out = []; for (let a = from; a <= to; a += step) { const az = a * Math.PI / 180; const el = elv(a) * Math.PI / 180; const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); let best = -2, r = 0.1; const p = CAP().p0; const v = new THREE.Vector3(); const scan = (arr, n) => { for (let i = 0; i < n; i++) { v.set(arr[i * 3] - HC.x, arr[i * 3 + 1] - HC.y, arr[i * 3 + 2] - HC.z); const l = v.length(); const c = v.dot(d) / l; if (c > best) { best = c; r = l; } } }; scan(p, p.length / 3); if (best < 0.9985) { best = -2; scan(base, NB); } out.push(HC.clone().addScaledVector(d, r + grow).toArray()); } return out; };
const metal = () => gloss('#E9B949', { metalness: 1, roughness: 0.22, envMapIntensity: 1.6 });
const EXTRAS = {
  glasses: lazy(() => { const z = faceZ(0.032, E3.l.y) + 0.016; const g = [], arms = []; const w = 0.0245, h = 0.0205; for (const s of [1, -1]) { const c = s * 0.0325; const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; const sx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.72), sy = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.72); pts.push([c + sx * w, E3.l.y - 0.002 + sy * h, z - Math.abs(c + sx * w) ** 2 * 3.2]); } g.push(curve(pts, 0.0019, true, 72)); const ex = Math.abs(c) + w; arms.push(curve([[s * ex, E3.l.y + 0.008, z - ex * ex * 3.2], [s * (P.ear * 0.95), E3.l.y + 0.008, z - 0.03], [s * (P.ear * 0.965), E3.l.y + 0.008, HC.z + 0.012], [s * (P.ear * 0.95), E3.l.y - 0.006, HC.z - 0.012]], 0.0017, false, 40)); } g.push(curve([[-0.0085, E3.l.y + 0.004, z], [0, E3.l.y + 0.008, z + 0.002], [0.0085, E3.l.y + 0.004, z]], 0.0018, false, 20)); const lens = solid([1, -1].map((s) => { const c = s * 0.0325; const q = new THREE.CircleGeometry(1, 40); const a = q.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = c + a[i] * w, y = E3.l.y - 0.002 + a[i + 1] * h; a[i] = x; a[i + 1] = y; a[i + 2] = z - x * x * 3.2; } return q; })); return [meshOf(solid(g), gloss('#14100e', { clearcoat: 1, roughness: 0.25 })), meshOf(lens, gloss('#ffffff', { transparent: true, opacity: 0.1, roughness: 0.03, depthWrite: false, side: THREE.DoubleSide }), { cast: false, order: 6 }), meshOf(solid(arms), gloss('#14100e', { clearcoat: 1, roughness: 0.25 }))]; }),
  sunglasses: lazy(() => { const [f, l, a] = EXTRAS.glasses(); return [meshOf(f_(f), gloss('#0e0d0d', { clearcoat: 1, roughness: 0.2 })), meshOf(f_(l), gloss('#140f10', { transparent: true, opacity: 0.93, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide }), { cast: false, order: 6 }), meshOf(f_(a), gloss('#0e0d0d', { clearcoat: 1, roughness: 0.2 }))]; }),
  earrings: lazy(() => { const [x, y, z] = P.lobe; return [meshOf(solid([1, -1].map((s) => { const g = new THREE.TorusGeometry(0.0125, 0.0013, 12, 48); g.rotateY(Math.PI / 2 - s * 0.45); g.translate(s * (x + 0.0005), y - 0.0095, z); return g; })), metal())]; }),
  studs: lazy(() => { const [x, y, z] = P.lobe; return [meshOf(solid([1, -1].map((s) => { const g = new THREE.SphereGeometry(0.003, 20, 14); g.translate(s * (x + 0.0015), y + 0.004, z + 0.001); return g; })), metal())]; }),
  headband: lazy(() => { const band = []; const el = (a) => { const q = a > 180 ? 360 - a : a; return lerp(27, -14, smooth(0, 150, q)); }; const g = headRing(el, 0.0035, 0, 350, 10); const ring = new THREE.CatmullRomCurve3(g.map((q) => new THREE.Vector3(...q)), true); const M = 140, Q = 20; const vs = [], ix = []; for (let i = 0; i < M; i++) { const c = ring.getPoint(i / M), d = ring.getTangent(i / M); const out = c.clone().sub(HC).normalize(); const up = new THREE.Vector3().crossVectors(out, d).normalize(); const o2 = new THREE.Vector3().crossVectors(d, up).normalize(); if (o2.dot(out) < 0) o2.negate(); for (let k = 0; k < Q; k++) { const w = k / Q * 6.28319; const a = Math.sign(Math.cos(w)) * Math.pow(Math.abs(Math.cos(w)), 0.6) * 0.0165, b = Math.sign(Math.sin(w)) * Math.pow(Math.abs(Math.sin(w)), 0.7) * 0.0034; vs.push(c.x + up.x * a + o2.x * b, c.y + up.y * a + o2.y * b, c.z + up.z * a + o2.z * b); } for (let k = 0; k < Q; k++) { const a0 = i * Q + k, a1 = i * Q + (k + 1) % Q, b0 = ((i + 1) % M) * Q + k, b1 = ((i + 1) % M) * Q + (k + 1) % Q; ix.push(a0, b0, a1, a1, b0, b1); } } const t = [new THREE.BufferGeometry()]; t[0].setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); t[0].setIndex(ix); const m = clothMat({ scale: 40, fold: 0 }); return [meshOf(withEdge(solid(t)), m)]; }),
  necklace: lazy(() => { const tp = wearPart('tee').p0; const N = 48; const c = [0, J.neck.z + 0.004]; const ys = [], rs = []; for (let i = 0; i < N; i++) { const a = i / N * 6.28319; const f = (1 + Math.cos(a)) / 2; const y = J.neck.y + 0.052 - Math.pow(f, 1.6) * 0.085; let q = 0.03; const scan = (p, n) => { for (let k = 0; k < n; k++) { if (Math.abs(p[k * 3 + 1] - y) > 0.011) continue; const x = p[k * 3] - c[0], z = p[k * 3 + 2] - c[1]; const l = Math.hypot(x, z); if (l > 0.13) continue; const d = Math.abs(Math.atan2(Math.sin(Math.atan2(x, z) - a), Math.cos(Math.atan2(x, z) - a))); if (d < 0.11) q = Math.max(q, l); } }; scan(base, NB); scan(tp, tp.length / 3); ys.push(y); rs.push(q); } for (let t = 0; t < 3; t++) { const o = rs.slice(); for (let i = 0; i < N; i++) rs[i] = (o[(i + N - 1) % N] + 2 * o[i] + o[(i + 1) % N]) / 4; } const g = []; const at = (i) => { const k = ((i % N) + N) % N; const i0 = Math.floor(k), t = k - i0, i1 = (i0 + 1) % N; const a = k / N * 6.28319; const q = lerp(rs[i0], rs[i1], t) + 0.0024; return new THREE.Vector3(c[0] + Math.sin(a) * q, lerp(ys[i0], ys[i1], t), c[1] + Math.cos(a) * q); }; const M = 132; for (let i = 0; i < M; i++) { const p = at(i / M * N), d = at((i + 0.5) / M * N).sub(p).normalize(); const l = new THREE.TorusGeometry(0.0021, 0.00062, 6, 12); l.scale(1.45, 1, 1); l.rotateX(i % 2 ? 1.57 : 0); l.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d)); l.translate(p.x, p.y, p.z); g.push(l); } const p = at(0); const drop = new THREE.SphereGeometry(0.0052, 24, 18); drop.scale(0.85, 1.25, 0.5); drop.translate(p.x, p.y - 0.0085, p.z + 0.001); g.push(drop); return [meshOf(solid(g), metal())]; }),
  watch: lazy(() => { const h = J['l-hand'], e = J['l-elbow']; const d = e.clone().sub(h).normalize(); const c = h.clone().addScaledVector(d, 0.03); let r = 0; const near = []; for (let i = 0; i < NB; i++) { const v = new THREE.Vector3(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]).sub(c); const t = v.dot(d); if (Math.abs(t) < 0.012 && v.length() < 0.06) near.push(v.addScaledVector(d, -t)); } const m = new THREE.Vector3(); near.forEach((v) => m.add(v)); m.divideScalar(near.length); const o = c.clone().add(m); const a = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 0, 1)).normalize(), b = new THREE.Vector3().crossVectors(d, a); const rad = (w) => { const u = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); let q = 0; near.forEach((v) => { q = Math.max(q, v.clone().sub(m).dot(u)); }); return u.multiplyScalar(q + 0.0022).add(o); }; const t = []; for (const k of [-0.006, -0.002, 0.002, 0.006]) { const pts = []; for (let i = 0; i < 24; i++) pts.push(rad(i / 24 * 6.283).addScaledVector(d, k).toArray()); t.push(curve(pts, 0.0026, true, 72, 8)); } let wOut = 0, mx = -9; for (let i = 0; i < 24; i++) { const p = rad(i / 24 * 6.283); if (p.x > mx) { mx = p.x; wOut = i / 24 * 6.283; } } const top = rad(wOut); const n = top.clone().sub(o).normalize(); const face = new THREE.CylinderGeometry(0.0155, 0.0165, 0.007, 40); face.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)); face.translate(top.x + n.x * 0.003, top.y + n.y * 0.003, top.z + n.z * 0.003); const glass = new THREE.CylinderGeometry(0.0132, 0.0132, 0.0012, 40); glass.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)); glass.translate(top.x + n.x * 0.0068, top.y + n.y * 0.0068, top.z + n.z * 0.0068); return [meshOf(solid(t), flat('#1b1d21')), meshOf(solid([face]), gloss('#c9ccd1', { metalness: 1, roughness: 0.25 })), meshOf(solid([glass]), gloss('#0b1512', { clearcoat: 1, roughness: 0.08, emissive: new THREE.Color('#0D9488'), emissiveIntensity: 0.25 }))]; }),
  headphones: lazy(() => { const y = P.lobe[1] + 0.03, x = P.ear + 0.006; let top = 0; { const c = CAP().p0; for (let i = 1; i < c.length; i += 3) top = Math.max(top, c[i]); top += 0.012; } const pts = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; pts.push([Math.cos(a) * (x + 0.006), y + 0.02 + Math.pow(Math.sin(a), 0.85) * (top - y - 0.02), HC.z + 0.004]); } const cups = [1, -1].map((s) => { const g = new THREE.CylinderGeometry(0.031, 0.034, 0.02, 40); g.rotateZ(Math.PI / 2); g.translate(s * (x + 0.012), y, HC.z + 0.004); return g; }); const pads = [1, -1].map((s) => { const g = new THREE.TorusGeometry(0.024, 0.0095, 16, 40); g.rotateY(Math.PI / 2); g.translate(s * (x - 0.001), y, HC.z + 0.004); return g; }); return [meshOf(solid([curve(pts, 0.0062, false, 80, 12), ...cups]), gloss('#F97316', { clearcoat: 0.6, roughness: 0.4 })), meshOf(solid(pads), flat('#1d1a19'))]; }),
};
const f_ = (m) => ({ geo: m.geometry }); // the same shape again, with another surface

// ---------- eyes, brows, lashes
const eyes = {}; const eyeMat = new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 0.6, envMapIntensity: 0.45 });
eyeMat.onBeforeCompile = (m) => { m.uniforms.uReal = U.real; m.vertexShader = m.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=position;'); m.fragmentShader = m.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;uniform float uReal;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat lid=mix(.42,1.,smoothstep(.52,.02,vE.y))*mix(.55,1.,smoothstep(.95,.45,abs(vE.x)))*mix(.75,1.,smoothstep(-.62,-.2,vE.y)); diffuseColor.rgb*=mix(1.,lid,uReal);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(1.,.75,uReal);'); };
{ const g = new THREE.SphereGeometry(1, 64, 48); g.rotateX(Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const r = Math.hypot(x, y); if (z > 0.8) { const k = 1 + 0.055 * smooth(0.5, 0, r); p.setXYZ(i, x * k, y * k, z * k); } const a = Math.acos(clamp(z, -1, 1)) / (Math.PI * 0.6) * 0.5; uv.setXY(i, 0.5 + (r ? x / r : 0) * a, 0.5 + (r ? y / r : 0) * a); } g.computeVertexNormals(); for (const s of ['l', 'r']) { eyes[s] = new THREE.Mesh(g, eyeMat); person.add(eyes[s]); } }
const eyeTex = {}; const planeMat = (src) => new THREE.MeshStandardMaterial({ map: load(src), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const browMats = {}; const lashes = lazy(() => { const m = planeMat(TEX.lashes); m.map.colorSpace = THREE.NoColorSpace; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor=vec4(.012,.009,.008,min(1.,texture2D(map,vMapUv).a*1.15));'); }; return meshOf(meshPart('lashes'), m, { cast: false, order: 3 }); });
const brows = (k) => { const n = BROWS[k] || BROWS.natural; if (!browMats[n]) { const m = planeMat(TEX[n]); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, hairShared); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHair;').replace('#include <map_fragment>', 'diffuseColor=vec4(uHair*.9,min(1.,texture2D(map,vMapUv).a*.9));'); }; browMats[n] = meshOf(meshPart(n), m, { cast: false, order: 2 }); } return browMats[n]; };
const bodyMesh = meshOf(P.body, skinMat); person.add(bodyMesh);

// ---------- put a look on
let look = { ...DEFAULTS }; const wearing = new THREE.Group(); person.add(wearing); let stamp = 0, moving = 0, blink = 0, dirty = 3;
function touch() { dirty = Math.max(dirty, 3); }
function setLook(next, instant) {
  look = { ...DEFAULTS, ...next }; const real = look.tone !== null && look.tone !== undefined; const st = states[`${look.figure}-${look.body}`] || states['female-average']; goal = st.slice();
  for (const g of ['face', 'chin', 'nose', 'lips', 'eyes']) if (look[g] !== 'natural') addMorph(goal, g, look[g]);
  if (look.figure === 'female' && look.chest !== 'medium') addMorph(goal, 'chest', look.chest);
  if (instant) now.set(goal); moving = instant ? 1 : 14;
  U.real.value = real ? 1 : 0; const [sk, lip] = real ? SKIN[look.tone] || SKIN[3] : ['#b9b2a6', '#b9b2a6']; U.tint.value.set(sk); U.lip.value.set(lip); skinMat.map = skinTex[look.figure] || skinTex.female; skinMat.sheen = real ? 0.22 : 0.1;
  U.avg.value.setRGB(...(look.figure === 'male' ? DATA.avg.male : DATA.avg.female)); U.hair.value.set(HAIR[look.hairColor] || HAIR.black);
  if (real) { eyeMat.map = eyeTex[look.eyeColor] || (eyeTex[look.eyeColor] = eyePicture(EYE[look.eyeColor] || EYE.dark)); eyeMat.color.set('#fff'); } else { eyeMat.map = null; eyeMat.color.set('#b9b2a6'); } eyeMat.needsUpdate = true;
  wearing.clear(); const add = (m) => wearing.add(m); const hair = real ? HAIRS[look.hair] || HAIRS.none : HAIRS.none; U.scalp.value = hair.scalp; const beard = real ? BEARDS[look.beard] || BEARDS.none : BEARDS.none; U.beard.value = beard[0];
  hair.parts(look).forEach(add); if (beard[1]) add(S[beard[1]]()); if (real) { add(brows(look.brows)); add(lashes()); }
  const pick = (table, k, other) => (Object.hasOwn(table, k) ? table[k] : other); const whole = pick(OUTFITS, look.outfit, null), topE = pick(TOPS, look.top, TOPS.tee), botE = pick(BOTTOMS, look.bottom, BOTTOMS.joggers);
  const on = []; if (whole) on.push(...pieces('outfit', whole, look.outfitColor)); else { const b = pieces('bottom', botE, look.bottomColor); b[0].material.userData.u.uTop.value = hemOf(topE[0]) + 0.03; on.push(...b, ...pieces('top', topE, look.topColor)); }
  if (whole) for (const g of on.slice(1)) if (['suittrousers', 'joggers'].includes(g.userData.mesh)) g.material.userData.u.uTop.value = hemOf(whole[0]) + 0.03;
  on.forEach(add); hideCovered([...new Set(on.map((g) => g.userData.mesh).filter((n) => n && HEAD.meshes[n === 'sweatshirt' ? 'longsleeve' : n]?.edge))]); const formal = look.shoeStyle === 'leather'; add(meshOf(wearPart(formal ? 'leather' : 'shoes'), formal ? leatherMat(look.shoes) : shoeMat(look.shoes, look.shoeStyle === 'slipons')));
  if (real) for (const k of look.extras || []) { if (!Object.hasOwn(EXTRAS, k)) continue; if (hair.cover && ['earrings', 'studs', 'headband', 'headphones'].includes(k)) continue; EXTRAS[k]().forEach((m, q) => { if (hair.cover && q === 2 && /glasses/.test(k)) return; if (k === 'headband') m.material.userData.u.uA.value.set(CLOTH[look.bandColor] || CLOTH.orange); add(m); }); }
  paintBack(); touch();
}
function paintBack() { const [a, b] = BG[look.bg] || BG.mint; document.body.style.background = `radial-gradient(120% 85% at 50% 22%, ${a} 0%, ${b} 100%)`; }
function pose_() {
  stamp++; pose.set(now); if (blink > 0.01) addMorph(pose, 'x', 'blink', blink); P.body.follow(stamp); wearing.children.forEach((m) => partOf(m)?.follow(stamp));
  for (const s of ['l', 'r']) { const { a, n, r0 } = eyeInfo[s]; let x = 0, y = 0, z = 0; for (let i = a; i < a + n; i++) { x += now[i * 3]; y += now[i * 3 + 1]; z += now[i * 3 + 2]; } x /= n; y /= n; z /= n; let r = 0; for (let i = a; i < a + n; i++) r = Math.max(r, Math.abs(now[i * 3 + 1] - y)); eyes[s].position.set(x, y, z); eyes[s].scale.setScalar(r); eyes[s].rotation.set(0.0, s === 'l' ? 0.05 : -0.05, 0); }
}
const owners = new Map(); const partOf = (m) => { let p = owners.get(m.geometry); if (!p) { for (const c of allParts) if (c.geo === m.geometry) { p = c; break; } if (p) owners.set(m.geometry, p); } return p; };

// ---------- camera
const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20); const VIEWS = { full: [0.86, 1.95], upper: [1.36, 0.9], face: [1.53, 0.42], feet: [0.2, 0.75], portrait: [1.5, 0.5] };
const eye = { y: 0.86, h: 1.95, ty: 0.86, th: 1.95, yaw: -0.35, tyaw: -0.35, spin: 0, pitch: 0.03, tpitch: 0.03 };
function place(c, y, h, yaw, pitch, aspect) { const need = Math.max(h, h * 0.62 / aspect); const d = need / 2 / Math.tan(c.fov * Math.PI / 360); c.aspect = aspect; c.position.set(0, y + Math.sin(pitch) * d, Math.cos(pitch) * d); c.lookAt(0, y, 0); c.updateProjectionMatrix(); person.rotation.y = yaw; }
function size() { const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); touch(); }
window.addEventListener('resize', size);
const el = renderer.domElement; const ptr = new Map(); let pinch = 0, lastTap = 0;
el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); eye.spin = 0; const t = performance.now(); if (t - lastTap < 280 && ptr.size === 1) { view('full'); eye.tyaw = 0; } lastTap = t; });
el.addEventListener('pointermove', (e) => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (ptr.size === 1) { eye.tyaw += dx * 0.011; eye.spin = dx * 0.011; eye.tpitch = clamp(eye.tpitch + dy * 0.0016, -0.12, 0.32); } else { const [a, b] = [...ptr.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; } touch(); });
const up = (e) => { ptr.delete(e.pointerId); pinch = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
el.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
function zoom(k) { eye.th = clamp(eye.th * k, 0.34, 2.1); const t = clamp((eye.th - 0.34) / 1.6); eye.ty = lerp(1.53, 0.86, t); touch(); }
function view(v) { const q = VIEWS[v]; if (!q) return; [eye.ty, eye.th] = q; eye.tpitch = 0.03; touch(); }
const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function step(dt) {
  let busy = false; const k = calm ? 1 : 1 - Math.pow(0.0009, dt);
  if (!ptr.size && Math.abs(eye.spin) > 0.0004) { eye.tyaw += eye.spin; eye.spin *= 0.94; busy = true; }
  for (const [a, b] of [['y', 'ty'], ['h', 'th'], ['yaw', 'tyaw'], ['pitch', 'tpitch']]) { const d = eye[b] - eye[a]; if (Math.abs(d) > 1e-4) { eye[a] += d * (a === 'yaw' ? Math.min(1, k * 2.4) : k); busy = true; } else eye[a] = eye[b]; }
  if (moving > 0) { moving--; const q = moving === 0 || calm ? 1 : 0.28; for (let i = 0; i < now.length; i++) now[i] += (goal[i] - now[i]) * q; pose_(); busy = true; }
  place(cam, eye.y, eye.h, eye.yaw, eye.pitch, stage.clientWidth / Math.max(1, stage.clientHeight)); return busy;
}
let last = performance.now(), nextBlink = last + 2600, blinkAt = 0; let paused = false;
function frame(t) {
  if (!paused) requestAnimationFrame(frame); const dt = Math.min(0.05, (t - last) / 1000); last = t;
  if (!calm && U.real.value && t > nextBlink && !blinkAt) { blinkAt = t; } if (blinkAt) { const q = (t - blinkAt) / 190; const b = q >= 1 ? 0 : Math.sin(Math.PI * q); if (q >= 1) { blinkAt = 0; nextBlink = t + 2400 + Math.random() * 3600; } blink = b; if (!moving) pose_(); touch(); }
  if (step(dt) || dirty > 0) { hairU.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / renderer.domElement.height; renderer.render(scene, cam); dirty--; }
}
/** The profile picture: head and shoulders of this same figure, on its colour. */
function snap(sizePx = 320) {
  const keep = { yaw: person.rotation.y, b: blink }; blink = 0; now.set(goal); pose_(); const c2 = new THREE.PerspectiveCamera(22, 1, 0.1, 20); const big = look.hair === 'afro' || look.hair === 'puff'; renderer.setPixelRatio(1); renderer.setSize(sizePx * 2, sizePx * 2, false); place(c2, big ? 1.5 : 1.475, big ? 0.56 : 0.5, -0.3, 0.02, 1); hairU.uPix.value = 2 * Math.tan(c2.fov * Math.PI / 360) / (sizePx * 2); renderer.render(scene, c2);
  const [c, g] = canvas(sizePx); const [a, b] = BG[look.bg] || BG.mint; const r = g.createRadialGradient(sizePx * 0.5, sizePx * 0.28, 0, sizePx * 0.5, sizePx * 0.4, sizePx * 0.75); r.addColorStop(0, a); r.addColorStop(1, b); g.fillStyle = r; g.fillRect(0, 0, sizePx, sizePx); g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, sizePx, sizePx); blink = keep.b; size(); moving = 1; return c.toDataURL('image/jpeg', 0.86);
}

// ---------- talking to the app
const inApp = window.ReactNativeWebView; const say = (m) => { const s = JSON.stringify(m); if (inApp) inApp.postMessage(s); else if (window.parent !== window) window.parent.postMessage(s, '*'); };
function hear(text) { let m; try { m = typeof text === 'string' ? JSON.parse(text) : text; } catch { return; } if (!m || m.to !== 'grove-avatar') return; if (m.type === 'look') setLook(m.look || {}, m.instant); else if (m.type === 'view') view(m.view); else if (m.type === 'turn') { eye.tyaw = m.yaw; touch(); } else if (m.type === 'snap') { try { say({ from: 'grove-avatar', type: 'snap', id: m.id, picture: snap() }); } catch { say({ from: 'grove-avatar', type: 'snap', id: m.id, picture: null }); } } }
window.addEventListener('message', (e) => { if (inApp || e.source === window.parent) hear(e.data); }); document.addEventListener('message', (e) => hear(e.data));
window.__avatar = { setLook: (l) => setLook(l, true), still(v, yaw = 0, w, h) { paused = true; if (w) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); } const q = VIEWS[v] || v; now.set(goal); moving = 0; pose_(); place(cam, q[0], q[1], yaw, 0.03, w / h); hairU.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / h; renderer.render(scene, cam); return renderer.domElement.toDataURL(); }, snap };
window.__hear = hear; size(); setLook(DEFAULTS, true); requestAnimationFrame(frame); say({ from: 'grove-avatar', type: 'ready' });
