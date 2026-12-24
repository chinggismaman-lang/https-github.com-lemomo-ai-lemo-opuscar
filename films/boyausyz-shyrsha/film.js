import { makeComp } from './gl.js';
import { CAM, BOIL, layer, clear, line, fill, text, sx, sy, ellipse, handCircle, smooth, dab, xf } from './crayon.js';
import { group, clearGroup, part as part0, tube, curve, erase } from './rig.js';
import { clamp, lerp, seg, ss, eo, back, hash } from '/core/lib.js';

const K = { ink: '#4b2c52', green: '#4f9a4a', dgreen: '#2f7350', red: '#d6402f', yellow: '#f5c02f', orange: '#ec8a3c', pink: '#ee8ea4',
  peach: '#f4c7a4', brown: '#8a5633', sky: '#79acd9', blue: '#3f6fb5', white: '#fbfaf4' };
const DUR = 30;
// part() expects a closed polygon: close it here so no stray diagonal is drawn
const part = (C, p, ...a) => { const e = p[p.length - 1]; part0(C, Math.hypot(p[0][0] - e[0], p[0][1] - e[1]) > 1 ? [...p, p[0]] : p, ...a); };
const SUBS = [
  { t0: 0.9, t1: 4.4, text: 'Орманда бояусыз шырша тұрды.' },
  { t0: 5.0, t1: 8.7, text: 'Қоян оған жасыл түс сыйлады.' },
  { t0: 9.2, t1: 12.8, text: 'Торғай қызыл шарлар ілді.' },
  { t0: 13.4, t1: 17.6, text: 'Айша жұлдыз әкелді, бірақ бойы жетпеді.' },
  { t0: 18.1, t1: 21.6, text: 'Сонда шырша өзі еңкейді.' },
];
const BALLS = [[-120, 120], [95, 150], [-122, 236], [122, 238], [-42, 392], [26, 448]];   // tree-local: x, height
const BALL_T = [10, 10.5, 11, 11.5, 12, 12.5];
const TX = 960, TY = 880, TH = 590;

// ---- tree: every point goes through one bend, so all decorations follow the trunk ----
const bendAt = t => {
  if (t < 18) return 0;
  if (t < 20.5) return 1.86 * ss(seg(t, 18, 19.6));
  const u = t - 20.5; return 1.86 * Math.exp(-4.2 * u) * Math.cos(6.2 * u);
};
function bent(x, h, k) {
  if (Math.abs(k) < 1e-3) return [TX + x, TY - h];
  const c = k / TH, a = c * h;
  return [TX + (1 - Math.cos(a)) / c + x * Math.cos(a), TY - Math.sin(a) / c + x * Math.sin(a)];
}
function tier(h0, h1, w, seed) {           // scalloped skirt
  const p = [], n = 5;
  for (let i = 0; i <= 10; i++) { const u = i / 10; p.push([-w * Math.pow(1 - u, 1.12), lerp(h0 + 14, h1, u)]); }
  for (let i = 1; i <= 10; i++) { const u = i / 10; p.push([w * Math.pow(u, 1.12), lerp(h1, h0 + 14, u)]); }
  for (let i = 0; i < n; i++) for (let j = 1; j <= 6; j++) { const u = (i + j / 6) / n; p.push([w - 2 * w * u, h0 + 14 - 24 * Math.sin(j / 6 * Math.PI)]); }
  return p;
}
const TIERS = [tier(70, 330, 225, 1), tier(215, 460, 175, 2), tier(350, TH, 125, 3)];
function starPts(cx, cy, R, rot = 0) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rot + i * Math.PI / 5, r = i % 2 ? R * .47 : R; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
function star(C, cx, cy, R, rot) { part(C, starPts(cx, cy, R, rot), { col: K.yellow, p: 1, gap: 6, w: 9, over: 2, seed: 71 }, { col: K.ink, w: 6, seed: 72 }); }
function rays(L, cx, cy, r0, r1, n, t, seed, w = 6) {
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .15, k = 1 + .18 * Math.sin(i * 2.4 + Math.floor(t * 6)); line(L, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1 * k, cy + Math.sin(a) * r1 * k]], { col: K.yellow, w, p: .95, seed: seed + i }); }
}

function drawTree(C, t, top = C) {
  const k = bendAt(t), B = ([x, h]) => bent(x, h, k);
  const d = i => seg(t, .5 + i * .45, 1.3 + i * .45);
  if (t > .3) part(C, [[-28, 0], [-24, 50], [-22, 95], [22, 95], [24, 50], [28, 0]].map(B), t > 6.3 ? { col: K.brown, p: .85, gap: 8, w: 10, seed: 5, draw: seg(t, 6.3, 6.8) } : null, { col: K.ink, w: 7, seed: 6, draw: seg(t, .3, .7) });
  TIERS.forEach((T, i) => {
    if (d(i) <= 0) return;
    const g = seg(t, 6.6 + i * .75, 7.45 + i * .75);
    part(C, T.map(B), g > 0 ? { col: i % 2 ? K.dgreen : K.green, p: .85, gap: 10, w: 13, ang: .5 + k * .5, seed: 20 + i, draw: g, boil: .6, cross: g >= 1 } : null, { col: K.ink, w: 8, seed: 10 + i, draw: d(i) }, { occ: d(i) >= 1, kn: d(i) >= 1 });
  });
  // baubles
  BALLS.forEach(([x, h], i) => {
    const u = t - BALL_T[i]; if (u < 0) return;
    const [bx, by] = B([x, h]); const r = 25 * back(seg(u, 0, .25), 2.6); if (r < 2) return;
    part(C, handCircle(bx, by, r, 30 + i, 0, 26), { col: K.red, p: 1, gap: 5, w: 8, over: 1, seed: 40 + i }, { col: K.ink, w: 5, seed: 50 + i });
    line(C.l, [[bx - r * .45, by - r * .2], [bx - r * .1, by - r * .55]], { col: K.white, w: 5, p: 1, seed: 60 + i });
  });
  // face, on the middle of the tree
  if (t > 2.3) {
    const fh = 325, e = 46, mood = t < 7.4 ? 'sad' : t > 16.6 && t < 18 ? 'think' : 'happy';
    const blink = [3.4, 8.9, 13.1, 17.4, 25.5, 28].some(b => t >= b && t < b + .13);
    let look = [0, 0];
    if (t > 4.6 && t < 7.4) look = [-7, -4]; else if (t > 9.2 && t < 12.6) look = [6, 4]; else if (t > 13.2 && t < 20.5) look = [8, -5];
    for (const s of [-1, 1]) {
      const p = B([s * e + look[0], fh + look[1]]);
      const eye = B([s * e, fh]);
      part(C, handCircle(eye[0], eye[1], 24, 80 + s, 0, 24), null, { col: K.ink, w: 5, seed: 82 + s });
      fill(C.f, handCircle(eye[0], eye[1], 20, 80, 0, 20), { col: K.white, p: 1, gap: 4, w: 9, over: 0, seed: 84 });
      if (blink) line(C.l, [B([s * e - 16, fh]), B([s * e + 16, fh])], { col: K.ink, w: 7, seed: 85 });
      else { dab(C.l, p[0], p[1], 11, { col: K.ink, p: 1, gap: 3, w: 6, over: 0, seed: 86 + s }); dab(C.l, p[0] - 4, p[1] - 5, 3, { col: K.white, p: 1, gap: 2, w: 4, over: 0, seed: 88 }); }
      if (mood === 'sad') line(C.l, [B([s * (e - 20), fh + 42]), B([s * (e + 20), fh + 30])], { col: K.ink, w: 6, seed: 90 + s });
      if (mood === 'happy') { const c = B([s * 82, fh - 32]); dab(C.f, c[0], c[1], 15, { col: K.pink, p: .95, seed: 92 + s }); }
    }
    const m = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1; m.push(B(mood === 'sad' ? [u * 22, fh - 58 - 11 * u * u] : mood === 'think' ? [u * 12, fh - 52] : [u * 30, fh - 60 + 20 * u * u])); }
    line(C.l, m, { col: K.ink, w: 7, seed: 95 });
  }
  if (t >= 20) {
    const [x, y] = B([0, TH + 26]); star(t < 21 ? top : C, x, y, 56, k);   // in front of the girl while she lets go
    if (t >= 22) return [x, y];
  }
  return null;
}

// ---- friends ----
function hop(t, t0, n, d, h) { const u = (t - t0) / d; return u < 0 || u > n ? 0 : h * Math.sin((u % 1) * Math.PI); }
function hareState(t) {
  const x = lerp(120, 610, seg(t, 4.5, 6.5));
  let y = hop(t, 4.5, 4, .5, 95);
  if (t > 22) y = hop(t, 22, 16, .5, 60);
  return { x, y: 885 - y, up: y > 20 };
}
function hare(C, t) {
  if (t < 4.4) return;
  const { x, y, up } = hareState(t), q = p => p.map(([a, b]) => [x + a, y + b]);
  const L = { col: K.ink, w: 7, seed: 200 }, F = { col: K.white, p: .7, gap: 9, w: 9, seed: 201 };
  const ear = up ? -.45 : (t > 16.6 && t < 18 ? -.9 : -.08);
  for (const s of [-1, 1]) {
    const e = xf(ellipse(0, -62, 17, 66, 26), { x: x + s * 24, y: y - 232, r: ear * .6 + s * .14 }); part(C, e, F, { ...L, seed: 205 + s });
    fill(C.f, xf(ellipse(0, -60, 7, 44, 18), { x: x + s * 24, y: y - 232, r: ear * .6 + s * .14 }), { col: K.pink, p: .9, gap: 5, w: 7, over: 0, seed: 208 });
  }
  part(C, q(ellipse(-62, -46, 20, 19, 20)), F, { ...L, seed: 210 });
  for (const s of [-1, 1]) part(C, q(ellipse(s * 32 + (up ? -14 : 6), up ? 4 : -10, 34, 15, 22)), F, { ...L, seed: 212 + s });
  part(C, q(ellipse(0, -78, 62, 74, 34)), F, { ...L, seed: 214 });
  part(C, q(ellipse(4, -190, 62, 54, 34)), F, { ...L, seed: 215 });
  // scarf
  part(C, q([[-46, -146], [0, -134], [52, -146], [54, -124], [0, -110], [-48, -124]]), { col: K.orange, p: 1, gap: 6, w: 9, seed: 216 }, { ...L, w: 5, seed: 217 });
  for (const s of [-1, 1]) { dab(C.l, x + 12 + s * 24, y - 198, 7, { col: K.ink, p: 1, gap: 3, w: 5, over: 0, seed: 218 }); dab(C.f, x + 12 + s * 40, y - 178, 9, { col: K.pink, p: .8, seed: 219 }); }
  dab(C.l, x + 14, y - 184, 6, { col: K.red, p: 1, gap: 3, w: 5, over: 0, seed: 220 });
  line(C.l, q([[2, -170], [14, -164], [26, -170]]), { col: K.ink, w: 5, seed: 221 });
  // arm + green crayon, scribbling while it colours
  const work = t > 6.5 && t < 9, j = work ? Math.sin(Math.floor(t * 12) * 1.9) * 22 : 0, cheer = t > 22;
  const hx = cheer ? 78 : 92, hy = cheer ? -190 : -128 + j;
  part(C, q(tube(curve([[34, -104], [66, -96], [hx, hy]]), 24, 22)), F, { ...L, seed: 222 });
  if (t < 9.2) part(C, xf([[-10, 24], [-10, -52], [0, -78], [10, -52], [10, 24]], { x: x + hx, y: y + hy, r: .9 }), { col: K.green, p: 1, gap: 5, w: 8, seed: 223 }, { ...L, w: 5, seed: 224 });
  if (cheer) part(C, q(tube(curve([[-34, -104], [-66, -120], [-82, -186]]), 24, 22)), F, { ...L, seed: 225 });
}
function birdPos(t) {
  const pts = [[9, 1560, 250], ...BALLS.map(([x, h], i) => [BALL_T[i], TX + x + 74, TY - h - 38]), [13, 612, 0]];
  const hs = hareState(t); pts[pts.length - 1][2] = hs.y - 246;
  if (t >= 13) return { x: hs.x + 4, y: hs.y - 252, fly: false };
  let i = 0; while (i < pts.length - 2 && t >= pts[i + 1][0]) i++;
  const u = ss(seg(t, pts[i][0], pts[i + 1][0]));
  return { x: lerp(pts[i][1], pts[i + 1][1], u), y: lerp(pts[i][2], pts[i + 1][2], u) - 26 * Math.sin(u * Math.PI), fly: true, n: i };
}
function bird(C, t) {
  if (t < 9) return;
  const b = birdPos(t), q = p => p.map(([a, c]) => [b.x + a, b.y + c]), L = { col: K.ink, w: 6, seed: 300 }, F = { col: K.brown, p: .85, gap: 6, w: 8, seed: 301 };
  const d = b.fly ? -1 : 1, m = p => q(p.map(([a, c]) => [a * d, c]));
  part(C, m([[-34, -6], [-78, -22], [-74, 4], [-34, 12]]), F, { ...L, seed: 302 });
  part(C, m(ellipse(0, 0, 44, 36, 28)), F, { ...L, seed: 303 });
  fill(C.f, m(ellipse(10, 12, 24, 18, 20)), { col: K.peach, p: 1, gap: 5, w: 8, over: 0, seed: 304 });
  part(C, m([[38, -12], [62, -4], [38, 6]]), { col: K.orange, p: 1, gap: 4, w: 7, over: 0, seed: 305 }, { ...L, w: 5, seed: 306 });
  dab(C.l, b.x + 22 * d, b.y - 12, 5.5, { col: K.ink, p: 1, gap: 3, w: 5, over: 0, seed: 307 });
  const up = Math.floor(t * 12) % 2, w = b.fly ? (up ? [[-14, -8], [-44, -70], [10, -60], [14, -10]] : [[-14, -4], [-46, 42], [2, 44], [14, 0]]) : [[-20, -8], [-34, 16], [4, 18], [14, -6]];
  part(C, m(smooth(w, 6)), { ...F, p: 1, seed: 308 }, { ...L, seed: 309 });
  if (b.fly && b.n < 6) { const x = b.x - 66, y = b.y + 26; part(C, handCircle(x, y, 20, 4, 0, 22), { col: K.red, p: 1, gap: 5, w: 7, over: 0, seed: 310 }, { ...L, w: 5, seed: 311 }); }
}
const GX = 1445;
function girl(C, t) {
  if (t < 12.9) return;
  const walk = t < 14.5, x = lerp(1960, GX, seg(t, 12.9, 14.5)), step = walk ? Math.floor(t * 6) % 2 : 0;
  let j = 0, crouch = 0;
  for (const t0 of [15, 16]) { j += hop(t, t0, 1, .55, t0 === 15 ? 70 : 95); if (t > t0 - .25 && t < t0) crouch = 12; if (t > t0 + .55 && t < t0 + .7) crouch = 14; }
  if (t > 22) j = hop(t, 22.25, 15, .5, 48);
  const slump = seg(t, 16.75, 17) * (1 - seg(t, 18.7, 19)), y = 885 - j, hd = crouch + slump * 10;
  const q = p => p.map(([a, b]) => [x + a, y + b]), L = { col: K.ink, w: 7, seed: 400 };
  for (const s of [-1, 1]) {
    const lift = walk && (s > 0) === !!step ? 16 : 0;
    part(C, q(tube([[s * 24, -78], [s * 26, -12 - lift]], 30, 28)), { col: K.brown, p: .9, gap: 6, w: 8, seed: 401 }, { ...L, seed: 402 + s });
    part(C, q(ellipse(s * 26 - 8, -8 - lift, 27, 14, 20)), { col: K.brown, p: 1, gap: 6, w: 8, seed: 404 }, { ...L, seed: 405 + s });
  }
  // braids behind the coat
  for (const s of [-1, 1]) part(C, q(tube(curve([[s * 50, -238 + hd], [s * 74, -190 + hd], [s * 66, -128 + hd]]), 24, 14)), { col: K.brown, p: 1, gap: 6, w: 8, seed: 407 }, { ...L, w: 5, seed: 408 + s });
  part(C, q([[-36, -196 + hd], [36, -196 + hd], [56, -130], [74, -58], [0, -50], [-74, -58], [-56, -130]]), { col: K.blue, p: .95, gap: 8, w: 11, seed: 410 }, { ...L, seed: 411 });
  line(C.l, q([[-68, -76], [-46, -88], [-24, -74], [0, -86], [24, -74], [46, -88], [68, -76]]), { col: K.yellow, w: 8, p: 1, seed: 412 });
  line(C.l, q([[0, -190 + hd], [0, -96]]), { col: K.yellow, w: 7, p: 1, seed: 413 });
  // arms; the star sits between the palms until 20.0
  const reach = t > 14.6 && t < 16.75 ? seg(t, 14.6, 14.85) : t >= 18.9 ? seg(t, 18.9, 19.35) : 1;
  const up = (t < 14.6 || (t >= 16.75 && t < 18.9)) ? (t >= 16.75 ? 1 - seg(t, 16.75, 17) : 0) : reach;
  const hx = lerp(-46, -62, up), hy = lerp(-120, -330, up) + 63 * ss(seg(t, 19.6, 20));
  const cheer = t >= 20.6;
  const hands = cheer ? [[-88, -300], [88, -300]] : [[hx - 14, hy + 8], [hx + 22, hy + 10]];
  const arms = () => {
  [-1, 1].forEach((s, i) => { const h = hands[i], sh = [s * 38, -176 + hd]; const mx = cheer ? s * 82 : lerp((sh[0] + h[0]) / 2 + s * 26, (sh[0] + h[0]) / 2 + s * 30, up);
    part(C, q(tube(curve([sh, [mx, (sh[1] + h[1]) / 2 + 14], h]), 28, 24)), { col: K.blue, p: .95, gap: 6, w: 9, seed: 430 + i }, { ...L, seed: 432 + i });
    part(C, q(ellipse(h[0], h[1] - 6, 15, 14, 18)), { col: K.red, p: 1, gap: 5, w: 7, seed: 434 }, { ...L, w: 5, seed: 435 + i }); });
  };
  if (up > .5) arms();   // raised arms go behind the head, so the face stays visible
  // head + borik (Kazakh fur-trimmed hat)
  part(C, q(ellipse(0, -248 + hd, 58, 54, 34)), { col: K.peach, p: .85, gap: 7, w: 10, seed: 415 }, { ...L, seed: 416 });
  part(C, q(smooth([[-56, -276 + hd], [-46, -324 + hd], [0, -350 + hd], [46, -324 + hd], [56, -276 + hd]], 6)), { col: K.red, p: 1, gap: 7, w: 10, seed: 418 }, { ...L, seed: 419 });
  part(C, q(smooth([[-66, -290 + hd], [0, -302 + hd], [66, -290 + hd], [66, -266 + hd], [0, -276 + hd], [-66, -266 + hd]], 6)), { col: K.white, p: .8, gap: 6, w: 8, seed: 420 }, { ...L, w: 6, seed: 421 });
  line(C.l, q([[0, -348 + hd], [6, -376 + hd], [-4, -392 + hd]]), { col: K.orange, w: 9, p: 1, seed: 422 });
  const sad = slump > .5, f = walk || t < 22 ? -10 : 0;
  for (const s of [-1, 1]) { dab(C.l, x + f + s * 21, y - 246 + hd + (sad ? 5 : 0), 6.5, { col: K.ink, p: 1, gap: 3, w: 5, over: 0, seed: 425 }); dab(C.f, x + f + s * 35, y - 226 + hd, 10, { col: K.pink, p: .9, seed: 426 }); }
  line(C.l, q(sad ? [[f - 13, -212 + hd], [f, -219 + hd], [f + 13, -212 + hd]] : [[f - 15, -224 + hd], [f, -212 + hd], [f + 15, -224 + hd]]), { col: K.ink, w: 6, seed: 428 });
  if (up <= .5) arms();
  if (t < 20) star(C, x + hx + 4, y + hy - 34, lerp(50, 56, seg(t, 19.6, 20)), slump * .3 + 1.86 * ss(seg(t, 19.5, 20)));
}

// ---- the page behind ----
const hill = (x0, x1, y, a, s) => { const p = []; for (let i = 0; i <= 40; i++) { const u = i / 40; p.push([lerp(x0, x1, u), y - a * Math.sin(u * Math.PI) - 7 * Math.sin(u * 9 + s)]); } return p; };
const H1 = hill(-160, 900, 800, 180, 1), H2 = hill(880, 2080, 800, 215, 4);
function yurt(F, L, x, y, s, d, c) {
  const P = p => p.map(([a, b]) => [x + a * s, y + b * s]);
  const wall = P([[-90, 0], [-90, -70], [90, -70], [90, 0]]), roof = P([[-102, -66], [-88, -98], [-56, -126], [-20, -142], [20, -142], [56, -126], [88, -98], [102, -66]]);
  erase(F, [...wall]); erase(L, wall); erase(F, roof); erase(L, roof);
  if (c > 0) { fill(F, wall, { col: K.white, p: .8, gap: 9, seed: 501, draw: c, boil: 0 }); fill(F, roof, { col: K.orange, p: .85, gap: 9, seed: 502, draw: c, boil: 0 }); fill(F, P([[-24, 0], [-24, -56], [24, -56], [24, 0]]), { col: K.red, p: 1, gap: 6, w: 8, seed: 503, draw: c, boil: 0 }); }
  line(L, [...wall, wall[0]], { col: K.ink, w: 5, seed: 504, boil: .6, draw: d }); line(L, [...roof, roof[0]], { col: K.ink, w: 5, seed: 505, boil: .6, draw: d });
  line(L, P([[-24, 0], [-24, -56], [24, -56], [24, 0]]), { col: K.ink, w: 4, seed: 506, boil: .6, draw: d });
  line(L, P([[-20, -142], [-14, -154], [14, -154], [20, -142]]), { col: K.ink, w: 5, seed: 508, boil: .6, draw: d });
  const z = []; for (let i = 0; i <= 12; i++) z.push([-88 + i * 14.6, i % 2 ? -62 : -46]); line(L, P(z), { col: c > .3 ? K.red : K.ink, w: 4, seed: 507, boil: .6, draw: d });
}
function backdrop(F, L, t) {
  const c = seg(t, 22, 24.2), d = seg(t, 2.6, 4.4);
  if (c > 0) {
    fill(F, [[-60, -40], [1980, -40], [1980, 830], [-60, 830]], { col: K.sky, p: .74, gap: 19, w: 21, ang: .34, over: 0, seed: 510, draw: c, boil: 0 });
    for (const [h, cl, s] of [[H1, K.white, 511], [H2, K.white, 512]]) { const poly = [...h, [h[h.length - 1][0], 885], [h[0][0], 885]]; erase(F, poly); fill(F, poly, { col: cl, p: .5, gap: 16, w: 13, seed: s, boil: 0, draw: c }); fill(F, poly, { col: K.sky, p: .42, gap: 34, w: 9, ang: -.35, seed: s + 5, boil: 0, draw: c }); }
  }
  line(L, H1, { col: K.ink, w: 5, p: .7, seed: 520, boil: .6, draw: d }); line(L, H2, { col: K.ink, w: 5, p: .7, seed: 521, boil: .6, draw: d });
  if (d > 0) { yurt(F, L, 270, 735, 1, d, c); yurt(F, L, 1730, 715, .85, d, c); }
  for (const [x, y, s, i] of [[480, 760, .22, 0], [110, 770, .26, 1], [1530, 735, .24, 2], [1880, 760, .28, 3]]) TIERS.forEach((T, k) => { const p = T.map(([a, h]) => [x + a * s, y - h * s]); if (d <= 0) return; erase(L, p); erase(F, p); if (c > 0) fill(F, p, { col: K.dgreen, p: .85, gap: 8, w: 9, over: 2, seed: 530 + i, draw: c, boil: 0 }); line(L, [...p, p[0]], { col: K.ink, w: 4, seed: 540 + i * 3 + k, boil: .6, draw: d }); });
  line(L, [[-80, 886], [400, 892], [960, 884], [1500, 892], [2000, 886]], { col: K.ink, w: 7, seed: 550, boil: .6, draw: seg(t, 0, .7) });
}
function snow(L, t) {
  const q = Math.floor(t * 12) / 12;
  for (let i = 0; i < 46; i++) {
    const v = 46 + 40 * hash(i + 3), y = (hash(i) * 900 + q * v) % 900 - 20, x = hash(i + 50) * 2000 - 40 + 22 * Math.sin(q * .8 + i), r = 8 + 7 * hash(i + 9);
    if (y > 850 || q < 1.2 + hash(i + 70) * 3) continue;
    const c = t > 22 + 2.2 * (y / 850) ? K.white : K.sky;
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + i; line(L, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], { col: c, w: 4, p: 1, seed: 600 + i + k, streak: 0, wob: .2 }); }
  }
}
const KEYS = [[0, 960, 632, 1.48], [3.9, 960, 640, 1.56], [5.4, 800, 604, 1.3], [8.8, 830, 606, 1.34], [10.2, 985, 628, 1.48], [12.7, 985, 632, 1.52], [14.6, 1215, 618, 1.42], [17.9, 1240, 630, 1.5], [19.6, 1215, 624, 1.46], [21.4, 1140, 590, 1.3], [21.95, 1132, 588, 1.3], [24, 960, 540, 1], [30, 960, 532, 1.035]];
function cam(t) { let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], u = ss(seg(t, a[0], b[0])); return [1, 2, 3].map(k => lerp(a[k], b[k], u)); }

const F = layer(), L = layer(), FX = layer(), SK = layer(), ST = layer(), TR = group(), FR = group();
const comp = makeComp(document.getElementById('gl'));
function patch(cx, cy, hw, hh) { const g = SK.g; g.fillStyle = '#000'; g.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.2832, c = Math.cos(a), n = 1 + .05 * Math.sin(a * 7 + 1.3) + .03 * Math.sin(a * 17); g.lineTo(cx + Math.pow(Math.abs(c), .3) * Math.sign(c) * hw * (1 + (n - 1) * .3), cy + Math.sin(a) * hh * n); } g.fill(); }
function frame(t) {
  BOIL.step = Math.floor(t * 12 + 1e-6); BOIL.amp = t > 16.75 && t < 18 ? .5 : t > 21.3 && t < 22 ? .4 : 1;
  [CAM.x, CAM.y, CAM.s] = cam(t);
  [F, L, FX, SK, ST].forEach(clear); clearGroup(TR); clearGroup(FR);
  backdrop(F, L, t); snow(FX, t);
  hare(FR, t); bird(FR, t); girl(FR, t);
  const lit = drawTree(TR, t, FR);
  if (lit) { const r = eo(seg(t, 22, 22.35)); rays(FX, lit[0], lit[1], 72, 72 + 62 * r, 12, t, 700, 8);
    if (t > 23) BALLS.forEach(([x, h], i) => { if ((Math.floor(t * 2) + i) % 2) { const [bx, by] = bent(x, h, bendAt(t)); rays(TR.l, bx, by, 33, 47, 8, t, 720 + i * 9, 4); } }); }
  if (t > 24) {
    const o = { font: 'Shantell', weight: 700, col: K.red, p: 1, stroke: 3 };
    const r1 = seg(t, 24, 24.7), r2 = seg(t, 24.75, 25.7);
    SK.g.globalAlpha = 1; patch(468, 218, 345 * eo(seg(t, 23.8, 24.2)), 92); patch(1447, 218, 398 * eo(seg(t, 24.5, 24.95)), 92);
    text(ST, 'Жаңа жыл', 468, 256, { ...o, size: 124, reveal: r1, seed: 31 }); text(ST, 'құтты болсын!', 1447, 254, { ...o, size: 100, reveal: r2, seed: 37 });
  }
  const S = SUBS.find(s => t >= s.t0 && t < s.t1);
  if (S) { SK.g.font = '400 58px Pangolin'; patch(960, 1000, SK.g.measureText(S.text).width / 2 + 50, 48); text(ST, S.text, 960, 1019, { size: 58, font: 'Pangolin', col: K.ink, reveal: seg(t, S.t0, S.t0 + .4), seed: 11 + S.t0, p: 1, stroke: 1.2 }); }
  const go = [hash(BOIL.step) * 300, hash(BOIL.step + 7) * 300];
  comp.paperCam(CAM.x * .7, CAM.y * .7, CAM.s / .7);
  comp.begin(); comp.crayon(F.c); comp.crayon(L.c); comp.crayon(FX.c, { goff: go });
  comp.group(TR, { goff: [0, 0] }); comp.group(FR, { goff: go });
  comp.knock(SK.c); comp.crayon(ST.c); comp.finish({ vig: .2 });
}
await Promise.all(['400 40px Pangolin', '700 40px Shantell'].map(f => document.fonts.load(f, 'Жаңа құтты іӘ!')));
window.DUR = DUR; window.SUBS = SUBS; window.EV = [];
window.TEXTS = t => { const o = []; const S = SUBS.find(s => t >= s.t0 && t < s.t1); if (S) o.push({ id: S.text, text: S.text, x0: 400, y0: 950, x1: 1520, y1: 1050 }); if (t > 24) o.push({ id: 'title', text: 'Жаңа жыл құтты болсын!', x0: 120, y0: 130, x1: 1850, y1: 300 }); return o; };
window.render = frame; window.READY = true;
