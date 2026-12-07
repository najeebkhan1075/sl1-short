// SL-1 reactor, Idaho, 3 Jan 1961. Timed to voice/words.json (196 words, 56.343 s).
// Memorial tone: no people in hook/steam-snap shots, no bodies, no death jokes.
export const FPS = 30;
export const TOTAL = 1690;
export const D0 = 0.0;
export const PARK: V3 = [70, D0, -75];
export const POND_AT: V3 = [70, D0, -75];
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
// sentence starts (s, from sentences.json; refined after words.json)
export const SENT = [0,3.315,8.65,13.017,17.442,20.7,24.726,26.648,28.797,32.283,35.2,38.259,42.371,45.487,49.741,53.113];
export const EXPLODE = 31.25; // "flashed into steam" snap
export const LIFT4 = 25.6; export const LIFT20 = 27.6;
export const PATCH = 46.8; export const KETTLE = 38.259;
export type Light = "day" | "golden";
export type Crowd = "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
// 1 hook lid/steam golden no people, 2 Idaho desert building, 3 Arctic radar inset,
// 4 three operators return, 5 control-rod cutaway brakes, 6 lift 4 vs 20 in,
// 7 steam snap exterior no people, 8 empty desert luckily/unluckily golden,
// 9 pressure-cooker analogy, 10 hard rule cutaway stops, 11 buried mound + plaque golden
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 99, light: "golden", crowd: "none", tau: (t) => t },
  { id: 2, a: 99, b: 260, light: "day", crowd: "none", tau: (t) => t },
  { id: 3, a: 260, b: 391, light: "day", crowd: "none", tau: (t) => t },
  { id: 4, a: 391, b: 523, light: "day", crowd: "none", tau: (t) => t },
  { id: 5, a: 523, b: 742, light: "day", crowd: "none", tau: (t) => t },
  { id: 6, a: 742, b: 864, light: "day", crowd: "none", tau: (t) => t },
  { id: 7, a: 864, b: 968, light: "golden", crowd: "none", tau: (t) => t },
  { id: 8, a: 968, b: 1148, light: "golden", crowd: "none", tau: (t) => t },
  { id: 9, a: 1148, b: 1365, light: "day", crowd: "none", tau: (t) => t },
  { id: 10, a: 1365, b: 1492, light: "day", crowd: "none", tau: (t) => t },
  { id: 11, a: 1492, b: TOTAL, light: "golden", crowd: "none", tau: (t) => t },
];
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 8: 10, 9: 8, 11: 10 };
export const FLASH_AT = 99;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera (bridge grammar: glides 18-40 f, creeping holds, rolls) ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });


const S1a=(f:number)=>dolly([14,9,27],[0,6,-14],pushK(f,0,0.002),{fov:47});
const S1b=(f:number)=>dolly([-12,8.5,25],[0,6.5,-14],pushK(f,48,0.0018,0.004,28),{fov:45,roll:-0.04});
const S2a=(f:number)=>dolly([22,14,38],[0,6,-16],pushK(f,99,0.0016),{fov:47});
const S2b=(f:number)=>dolly([-18,11,34],[0,5.5,-16],pushK(f,185,0.0016),{fov:45,roll:0.035});
const S3a=(f:number)=>dolly([16,11,31],[0,7.5,-12],pushK(f,260,0.0018),{fov:46});
const S3b=(f:number)=>dolly([-14,10,29],[0,7,-12],pushK(f,330,0.0018),{fov:44,roll:-0.04});
const S4a=(f:number)=>dolly([11,6.5,22],[0,3.5,-10],pushK(f,391,0.0018),{fov:46});
const S4b=(f:number)=>dolly([-9,6,20],[0,3.2,-10],pushK(f,462,0.0018),{fov:44,roll:0.035});
const S5a=(f:number)=>dolly([13,9,27],[0,5,-8],pushK(f,523,0.0018),{fov:45});
const S5b=(f:number)=>dolly([-11,8.5,25],[0,4.8,-8],pushK(f,635,0.0018),{fov:43,roll:-0.04});
const S6a=(f:number)=>dolly([11,9,24],[0,5.4,-8],pushK(f,742,0.002),{fov:44});
const S6b=(f:number)=>dolly([-10,8.5,23],[0,5.4,-8],pushK(f,805,0.002),{fov:42,roll:0.04});
const S7a=(f:number)=>dolly([16,10,32],[0,6,-14],pushK(f,864,0.0016),{fov:47});
const S7b=(f:number)=>dolly([-14,9,30],[0,6.5,-14],pushK(f,915,0.0016),{fov:45,roll:-0.04});
const S8a=(f:number)=>zoom([24,15,44],[0,5,-18],47,pushK(f,968,0.0014));
const S8b=(f:number)=>dolly([-16,10,36],[0,5,-16],pushK(f,1056,0.0014),{fov:45,roll:0.035});
const S9a=(f:number)=>dolly([8.5,6.5,19],[0,3,-6],pushK(f,1148,0.0018),{fov:44});
const S9b=(f:number)=>dolly([-7.5,6,17],[0,3,-6],pushK(f,1260,0.0018),{fov:42,roll:-0.04});
const S10a=(f:number)=>dolly([13,9,27],[0,5,-8],pushK(f,1365,0.0018),{fov:45});
const S10b=(f:number)=>dolly([-11,8.5,25],[0,4.8,-8],pushK(f,1430,0.0018),{fov:43,roll:0.04});
const S11a=(f:number)=>dolly([11,7,24],[0,3.2,-10],pushK(f,1492,0.0015),{fov:46});
const S11b=(f:number)=>dolly([-8,5.5,20],[0,2.8,-9],pushK(f,1595,0.0015),{fov:43,roll:-0.035});
const CAMS: Record<number, Key[]> = {
 1:[{f:0,s:S1a},{f:48,dur:28,s:S1b}],2:[{f:99,s:S2a},{f:185,dur:28,s:S2b}],
 3:[{f:260,s:S3a},{f:330,dur:26,s:S3b}],4:[{f:391,s:S4a},{f:462,dur:26,s:S4b}],
 5:[{f:523,s:S5a},{f:635,dur:28,s:S5b}],6:[{f:742,s:S6a},{f:805,dur:24,s:S6b}],
 7:[{f:864,s:S7a},{f:915,dur:24,s:S7b}],8:[{f:968,s:S8a},{f:1056,dur:28,s:S8b}],
 9:[{f:1148,s:S9a},{f:1260,dur:28,s:S9b}],10:[{f:1365,s:S10a},{f:1430,dur:24,s:S10b}],
 11:[{f:1492,s:S11a},{f:1595,dur:28,s:S11b}],
};
const KICKS: [number, number][] = [[2.3,0.9],[EXPLODE, 1.0],[43.9,0.55]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
 {f:0,cInf:0},{f:99,cInf:3,focus:()=>[0,6,-16]},{f:260,cInf:6,focus:()=>[0,6,-12]},
 {f:391,cInf:7,focus:()=>[0,3.5,-10]},{f:523,cInf:7,focus:()=>[0,4.6,-8]},
 {f:742,cInf:8,focus:()=>[0,5,-8]},{f:864,cInf:2,focus:()=>[0,6,-14]},
 {f:968,cInf:0},{f:1148,cInf:8,focus:()=>[0,3,-6]},{f:1365,cInf:7,focus:()=>[0,4.6,-8]},
 {f:1492,cInf:5,focus:()=>[0,2.8,-9]},
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
