// SL-1 reactor, Idaho desert, 3 Jan 1961: cylindrical reactor building in sagebrush
// desert, Arctic radar inset, control-rod cutaway, steam snap (no people), pressure-
// cooker analogy, buried mound + memorial plaque golden. Memorial tone throughout.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { boxGeo, V, lam, Kit } from "./build";
import { ctex, planksHD, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, smooth, clamp01, ShotDef, SENT, EXPLODE } from "./story";

const KENNEY = ["tree_cone", "plant_bushLarge", "plant_bush", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: -50, el: 10 }, 7: { az: -50, el: 10 }, 8: { az: -45, el: 9 }, 11: { az: -48, el: 9 },
};
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const box = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private desert = new THREE.Group();
  private building = new THREE.Group();
  private lid: THREE.Mesh; private annexWin: THREE.Mesh;
  private arctic = new THREE.Group(); private dish = new THREE.Group();
  private cutaway = new THREE.Group();
  private rods: THREE.Mesh[] = []; private centralRod: THREE.Mesh;
  private coreGlow: THREE.Mesh; private waterBox: THREE.Mesh; private stops = new THREE.Group();
  private mark4: THREE.Mesh; private mark20: THREE.Mesh;
  private cooker = new THREE.Group(); private cookerLid: THREE.Mesh; private plug: THREE.Mesh;
  private plaque = new THREE.Group();
  private steam: THREE.Mesh[] = []; private dust: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    const steel = twoTone(new THREE.MeshPhongMaterial({ color: "#b9c0c6", specular: "#e2e7ec", shininess: 45 }), 0.15);
    const steelD = twoTone(new THREE.MeshPhongMaterial({ color: "#767e87", specular: "#aeb6be", shininess: 40 }), 0.15);
    const cream = lam("slCream", () => ({ color: "#f0e2c4" }));
    const glass = twoTone(new THREE.MeshPhongMaterial({ color: "#7fb6c9", specular: "#ffffff", shininess: 80 }), 0.1);
    const wood = lam("slWood", () => ({ map: planksHD() }));
    const dark = lam("slDark", () => ({ color: "#33383f" }));

    // ---------- Idaho desert ----------
    {
      const D = this.desert;
      const ground = mesh(new THREE.PlaneGeometry(700, 700), lam("desertSand", () => ({ color: "#c9b183" })), 0, -0.05, -40);
      ground.rotation.x = -Math.PI / 2; ground.castShadow = false; D.add(ground);
      const scrub = mesh(new THREE.PlaneGeometry(340, 190), lam("desertScrub", () => ({ color: "#a9a06b" })), 0, 0.0, -30);
      scrub.rotation.x = -Math.PI / 2; scrub.castShadow = false; D.add(scrub);
      const pad = mesh(new THREE.CircleGeometry(19, 36), lam("gravel", () => ({ color: "#b8ab90" })), 0, 0.04, -14);
      pad.rotation.x = -Math.PI / 2; pad.castShadow = false; D.add(pad);
      D.add(box(lam("roadDirt", () => ({ color: "#9a8462" })), -2.6, 0.02, -6, 2.6, 0.09, 46));
      const mtnM = lam("mtn", () => ({ color: "#8d93ad" }));
      const mtnM2 = lam("mtn2", () => ({ color: "#767f9c" }));
      [[-95, -150, 62, 34], [-30, -175, 84, 44], [45, -165, 74, 38], [115, -145, 58, 30], [-160, -110, 70, 36], [170, -105, 66, 32]].forEach(([x, z, w, h], i) => {
        const m = mesh(new THREE.ConeGeometry(w / 2, h, 24), i % 2 ? mtnM2 : mtnM, x, h / 2 - 2, z);
        m.rotation.y = i * 0.7; m.scale.x = 1.7; m.castShadow = false; D.add(m);
        const cap = mesh(new THREE.ConeGeometry(w / 10, h / 6, 24), lam("snowCap", () => ({ color: "#f2f4f6" })), x, h - h / 12 - 2, z);
        cap.rotation.y = i * 0.7; cap.scale.x = 1.7; cap.castShadow = false; D.add(cap);
      });
      const sage = lam("sage", () => ({ color: "#7d8f66" }));
      const sage2 = lam("sage2", () => ({ color: "#93a374" }));
      for (let i = 0; i < 130; i++) {
        const x = -70 + ((i * 67) % 1400) / 10, z = -62 + ((i * 43) % 1050) / 10;
        if (Math.hypot(x, z + 14) < 20 || Math.abs(x) < 4.5) continue;
        const s = 0.5 + ((i * 29) % 10) / 14;
        const tuft = mesh(new THREE.SphereGeometry(s, 9, 7), i % 2 ? sage : sage2, x, s * 0.5, z);
        tuft.scale.y = 0.62; D.add(tuft);
      }
      for (let i = 0; i < 26; i++) {
        const x = -55 + ((i * 83) % 1100) / 10, z = -50 + ((i * 37) % 850) / 10;
        if (Math.hypot(x, z + 14) < 19) continue;
        const rock = mesh(new THREE.DodecahedronGeometry(0.35 + ((i * 17) % 10) / 22), lam("rock", () => ({ color: "#9a8a74" })), x, 0.25, z);
        rock.rotation.set(i, i * 2.1, 0); D.add(rock);
      }
      for (let i = 0; i < 5; i++) {
        const x = 19 + i * 4.5, z = 4 - i * 18;
        D.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 8.5, 8), lam("poleWood", () => ({ color: "#6e5236" })), x, 4.25, z));
        D.add(box(lam("poleWood", () => ({ color: "#6e5236" })), x - 1.7, 7.7, z - 0.1, x + 1.7, 8.0, z + 0.1));
      }
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        if (Math.abs(Math.sin(a)) < 0.18 && Math.cos(a) > 0) continue;
        D.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 6), steelD, Math.sin(a) * 21, 0.75, -14 + Math.cos(a) * 21));
      }
      R.add(D);
    }

    // ---------- SL-1 reactor building ----------
    {
      const B = this.building; B.position.set(0, 0, -14);
      B.add(mesh(new THREE.CylinderGeometry(7.2, 7.5, 11.5, 30), steel, 0, 5.75, 0));
      for (const y of [2.2, 5.2, 8.2, 11.2]) {
        const band = mesh(new THREE.TorusGeometry(7.32, 0.17, 8, 40), steelD, 0, y, 0);
        band.rotation.x = Math.PI / 2; B.add(band);
      }
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const rib = box(steelD, -0.13, 0.2, -0.13, 0.13, 11.4, 0.13);
        rib.position.set(Math.sin(a) * 7.35, 0, Math.cos(a) * 7.35); B.add(rib);
      }
      this.lid = mesh(new THREE.CylinderGeometry(5.4, 7.25, 2.0, 30), steelD, 0, 12.5, 0);
      B.add(this.lid);
      B.add(mesh(new THREE.CylinderGeometry(0.55, 0.7, 2.4, 12), steelD, 3.6, 13.2, -2.5));
      B.add(box(cream, -12.5, 0, -3.2, -6.4, 4.6, 3.4));
      B.add(box(lam("annexRoof", () => ({ color: "#8c5a44" })), -13.0, 4.6, -3.7, -5.9, 5.15, 3.9));
      B.add(box(dark, -1.15, 0, 7.05, 1.15, 3.6, 7.55));
      B.add(box(steelD, -1.7, 3.6, 7.0, 1.7, 3.95, 8.1));
      this.annexWin = box(new THREE.MeshBasicMaterial({ color: "#ffd98a" }), -11.6, 2.2, 3.42, -7.4, 3.7, 3.56);
      B.add(this.annexWin);
      for (const wx of [-3.4, 3.4]) { const win = box(glass, -0.8, 6.4, -0.12, 0.8, 8.1, 0.12);
        win.position.set(wx, 0, 6.32); win.rotation.y = wx > 0 ? 0.5 : -0.5; B.add(win); }
      B.add(mesh(new THREE.CylinderGeometry(0.5, 0.65, 13, 12), steelD, 9.6, 6.5, -3.5));
      B.add(mesh(new THREE.CylinderGeometry(2.0, 2.0, 4.6, 18), steel, 11.2, 2.3, 2.8));
      B.add(mesh(new THREE.SphereGeometry(2.0, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), steelD, 11.2, 4.6, 2.8));
      for (const [x, z] of [[-4.8, 7.6], [-3.6, 8.0], [4.2, 7.8]] as const)
        B.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.35, 14), lam("barrelOlive", () => ({ color: "#75824f" })), x, 0.68, z));
      B.add(box(wood, 5.6, 0, 6.8, 7.3, 1.5, 8.4));
      B.traverse((o) => { o.frustumCulled = false; });
      R.add(B);
    }

    // ---------- Arctic radar inset ----------
    {
      const A = this.arctic;
      const snow = mesh(new THREE.CircleGeometry(58, 40), lam("snowGround", () => ({ color: "#eef3f8" })), 0, 0.06, -14);
      snow.rotation.x = -Math.PI / 2; snow.castShadow = false; A.add(snow);
      for (let i = 0; i < 30; i++) {
        const x = -42 + ((i * 71) % 840) / 10, z = -48 + ((i * 47) % 700) / 10;
        if (Math.hypot(x, z + 12) < 13) continue;
        const mound = mesh(new THREE.SphereGeometry(1 + ((i * 23) % 10) / 6, 10, 7), lam("snowMound", () => ({ color: "#f6f9fc" })), x, 0.15, z);
        mound.scale.y = 0.36; A.add(mound);
      }
      const T = new THREE.Group(); T.position.set(0, 0, -12);
      for (const [lx, lz] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]] as const) {
        const leg = box(steelD, -0.22, 0, -0.22, 0.22, 13.5, 0.22);
        leg.position.set(lx * 0.72, 0, lz * 0.72); leg.rotation.z = -lx * 0.032; leg.rotation.x = lz * 0.032; T.add(leg);
      }
      for (const y of [3.4, 6.8, 10.2]) {
        T.add(box(steelD, -3.1 + y * 0.05, y, -3.1 + y * 0.05, 3.1 - y * 0.05, y + 0.28, -2.85 + y * 0.05));
        T.add(box(steelD, -3.1 + y * 0.05, y, 2.85 - y * 0.05, 3.1 - y * 0.05, y + 0.28, 3.1 - y * 0.05));
      }
      T.add(box(steel, -3.6, 13.4, -3.6, 3.6, 14.1, 3.6));
      T.add(box(cream, -2.5, 14.1, -2.5, 2.5, 16.3, 2.5));
      const Dd = this.dish; Dd.position.set(0, 16.9, -12);
      const bowl = mesh(new THREE.ConeGeometry(3.7, 1.7, 26, 1, true),
        twoTone(new THREE.MeshPhongMaterial({ color: "#e8ecf0", specular: "#ffffff", shininess: 35, side: THREE.DoubleSide }), 0.15));
      bowl.rotation.x = -Math.PI * 0.72; bowl.position.set(0, 0.9, -0.6); Dd.add(bowl);
      const feed = mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.6, 6), dark, 0, 0.9, 1.5);
      feed.rotation.x = 1.1; Dd.add(feed);
      Dd.add(mesh(new THREE.SphereGeometry(0.42, 12, 10), lam("dishFeed", () => ({ color: "#c2452e" })), 0, 1.75, 2.6));
      A.add(T, Dd);
      for (const [x, z, ry] of [[-11, -8, 0.3], [11.5, -9, -0.25], [-14, -20, 0.1]] as const) {
        const hut = new THREE.Group(); hut.position.set(x, 0, z); hut.rotation.y = ry;
        hut.add(box(lam("hutWall", () => ({ color: "#7a8a99" })), -3.2, 0, -2.2, 3.2, 3.1, 2.2));
        const roof = mesh(new THREE.CylinderGeometry(2.75, 2.75, 6.8, 14, 1, false, 0, Math.PI), lam("hutRoof", () => ({ color: "#f2f6fa" })), 0, 3.1, 0);
        roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; hut.add(roof);
        hut.add(box(new THREE.MeshBasicMaterial({ color: "#ffd98a" }), -0.8, 1.2, 2.22, 0.8, 2.3, 2.36));
        A.add(hut);
      }
      for (let i = 0; i < 7; i++)
        A.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.35, 12), lam("fuelDrum", () => ({ color: i % 2 ? "#8c4a3a" : "#5a6b7a" })), 6.5 + (i % 4) * 1.35, 0.68, -2.5 + Math.floor(i / 4) * 1.4));
      for (let i = 0; i < 16; i++) {
        const x = -36 + ((i * 59) % 720) / 10, z = -44 + ((i * 31) % 380) / 10;
        if (Math.hypot(x, z + 12) < 15) continue;
        const h = 4.5 + ((i * 13) % 10) / 3;
        A.add(mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 7), lam("pineTrunk", () => ({ color: "#6e5236" })), x, 0.8, z));
        A.add(mesh(new THREE.ConeGeometry(h * 0.34, h, 10), lam("pine", () => ({ color: "#3f6b4a" })), x, 1.4 + h / 2, z));
        A.add(mesh(new THREE.ConeGeometry(h * 0.16, h * 0.42, 10), lam("pineSnow", () => ({ color: "#eef3f8" })), x, 1.4 + h * 0.86, z));
      }
      A.visible = false; R.add(A);
    }

    // ---------- control-rod cutaway ----------
    {
      const C = this.cutaway; C.position.set(0, 0, -8);
      const cGround = mesh(new THREE.CircleGeometry(34, 32), lam("cutGround", () => ({ color: "#b8ab90" })), 0, 0.02, -4);
      cGround.rotation.x = -Math.PI / 2; cGround.castShadow = false; C.add(cGround);
      C.add(box(lam("pedestal", () => ({ color: "#8a7a5e" })), -6.4, 0, -3.4, 6.4, 0.7, 3.4));
      C.add(box(steelD, -5.2, 0.7, -3.0, -4.5, 9.6, 3.0));
      C.add(box(steelD, 4.5, 0.7, -3.0, 5.2, 9.6, 3.0));
      C.add(box(steelD, -5.2, 0.7, -3.0, 5.2, 1.5, -2.3));
      C.add(box(steel, -5.6, 9.6, -3.4, 5.6, 10.5, 3.4));
      const glassFront = mesh(new THREE.PlaneGeometry(9.0, 8.1),
        new THREE.MeshBasicMaterial({ color: "#bfe0ee", transparent: true, opacity: 0.16, depthWrite: false }), 0, 5.55, 3.02);
      glassFront.castShadow = false; glassFront.layers.set(NOINK); C.add(glassFront);
      this.waterBox = box(new THREE.MeshBasicMaterial({ color: "#4a9bc4", transparent: true, opacity: 0.34 }), -4.4, 1.6, -2.2, 4.4, 7.6, 2.2);
      this.waterBox.castShadow = false; this.waterBox.layers.set(NOINK); C.add(this.waterBox);
      this.coreGlow = box(new THREE.MeshBasicMaterial({ color: "#ffb03a", transparent: true, opacity: 0.35 }), -3.9, 1.8, -1.8, 3.9, 6.9, 1.8);
      this.coreGlow.castShadow = false; this.coreGlow.layers.set(NOINK); C.add(this.coreGlow);
      const fuelM = new THREE.MeshBasicMaterial({ color: "#f59b3a" });
      for (let ix = -3; ix <= 3; ix++) for (let iz = -1; iz <= 1; iz++) {
        if (ix === 0 && iz === 0) continue;
        const pin = mesh(new THREE.CylinderGeometry(0.3, 0.3, 4.9, 10), fuelM, ix * 1.12, 4.25, iz * 1.25);
        pin.castShadow = false; C.add(pin);
      }
      const rodM = lam("rodDark", () => ({ color: "#3d444c" }));
      const rodPos: [number, number][] = [[-3.4, -1.25], [-1.7, 1.25], [1.7, 1.25], [3.4, -1.25], [-3.4, 1.25], [3.4, 1.25]];
      for (const [x, z] of rodPos) {
        const rod = mesh(new THREE.CylinderGeometry(0.34, 0.34, 7.6, 12), rodM, x, 6.1, z);
        rod.add(mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.7, 12), lam("rodTip", () => ({ color: "#7a8a99" })), 0, -3.6, 0));
        this.rods.push(rod); C.add(rod);
        C.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 12), steelD, x, 10.9, z));
      }
      this.centralRod = mesh(new THREE.CylinderGeometry(0.62, 0.62, 7.6, 14), lam("centralRod", () => ({ color: "#c2452e" })), 0, 6.1, 0);
      this.centralRod.add(mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.8, 14), lam("centralTip", () => ({ color: "#c2452e" })), 0, -3.6, 0));
      C.add(this.centralRod);
      C.add(mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.3, 14), steelD, 0, 11.0, 0));
      this.mark4 = box(new THREE.MeshBasicMaterial({ color: "#5e9b4a" }), 1.15, 8.6, 2.6, 2.5, 8.95, 2.85);
      this.mark20 = box(new THREE.MeshBasicMaterial({ color: "#e2453c" }), 1.15, 11.3, 2.6, 2.9, 11.7, 2.85);
      this.mark4.castShadow = this.mark20.castShadow = false;
      C.add(this.mark4, this.mark20);
      C.add(box(steelD, 1.15, 7.4, 2.68, 1.38, 11.9, 2.8));
      for (const [x, z] of [...rodPos, [0, 0] as [number, number]]) {
        const collar = mesh(new THREE.TorusGeometry(x === 0 ? 0.85 : 0.62, 0.2, 8, 18), lam("lockGold", () => ({ color: "#e8b93a" })), x, 10.55, z);
        collar.rotation.x = Math.PI / 2; this.stops.add(collar);
        this.stops.add(box(lam("lockGold", () => ({ color: "#e8b93a" })), x - 0.16, 10.5, z - 0.16, x + 0.16, 11.7, z + 0.16));
      }
      this.stops.visible = false; C.add(this.stops);
      const gauge = mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.28, 20), cream, 6.1, 7.6, 1.6);
      gauge.rotation.z = Math.PI / 2; C.add(gauge);
      C.visible = false; R.add(C);
    }

    // ---------- pressure-cooker analogy ----------
    {
      const K = this.cooker; K.position.set(0, 0, -6);
      const floor = mesh(new THREE.CircleGeometry(30, 32), lam("kitchenFloor", () => ({ color: "#d9c9a8" })), 0, 0.02, -4);
      floor.rotation.x = -Math.PI / 2; floor.castShadow = false; K.add(floor);
      K.add(box(wood, -6.2, 2.55, -2.6, 6.2, 2.95, 2.6));
      for (const [lx, lz] of [[-5.6, -2.1], [5.6, -2.1], [-5.6, 2.1], [5.6, 2.1]] as const)
        K.add(box(lam("tableLeg", () => ({ color: "#6e4e30" })), lx - 0.22, 0, lz - 0.22, lx + 0.22, 2.55, lz + 0.22));
      K.add(box(dark, -3.4, 2.95, -2.3, 3.4, 3.35, 2.3));
      for (const [bx, bz] of [[-1.8, -1.1], [1.8, -1.1], [-1.8, 1.15], [1.8, 1.15]] as const)
        K.add(mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 20), lam("burner", () => ({ color: "#22262c" })), bx, 3.43, bz));
      const flame = mesh(new THREE.ConeGeometry(1.15, 0.85, 16), new THREE.MeshBasicMaterial({ color: "#4a9bc4" }), 0, 3.75, 0);
      flame.castShadow = false; flame.layers.set(NOINK); K.add(flame);
      K.add(mesh(new THREE.CylinderGeometry(2.55, 2.3, 3.1, 26), steel, 0, 5.55, 0));
      const potBand = mesh(new THREE.TorusGeometry(2.52, 0.14, 8, 36), steelD, 0, 6.55, 0);
      potBand.rotation.x = Math.PI / 2; K.add(potBand);
      for (const sx of [-1, 1]) {
        const handle = mesh(new THREE.TorusGeometry(0.85, 0.17, 8, 18, Math.PI), dark, sx * 2.75, 6.15, 0);
        handle.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; K.add(handle);
      }
      this.cookerLid = mesh(new THREE.CylinderGeometry(1.7, 2.6, 1.05, 26), steelD, 0, 7.6, 0);
      K.add(this.cookerLid);
      this.plug = mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.95, 14), lam("plugRed", () => ({ color: "#c2452e" })), 0, 8.55, 0);
      K.add(this.plug);
      const kettle = mesh(new THREE.SphereGeometry(1.05, 18, 12), steel, -4.7, 4.0, 0.6);
      kettle.scale.y = 0.82; K.add(kettle);
      for (const [x, col] of [[4.5, "#e8b93a"], [5.5, "#c25a7a"]] as const) {
        K.add(mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.35, 14), lam("jar" + col, () => ({ color: col })), x, 3.65, -0.7));
        K.add(mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.24, 14), dark, x, 4.42, -0.7));
      }
      K.visible = false; R.add(K);
    }

    // ---------- memorial plaque + buried mound ----------
    {
      const P = this.plaque; P.position.set(0, 0, -10);
      const mound = mesh(new THREE.SphereGeometry(9.5, 26, 16), lam("burialMound", () => ({ color: "#a9a06b" })), 0, -2.6, -13);
      mound.scale.set(1.35, 0.52, 1); P.add(mound);
      for (let i = 0; i < 34; i++) {
        const x = -13 + ((i * 53) % 260) / 10, z = -19 + ((i * 37) % 110) / 10;
        const tuft = mesh(new THREE.SphereGeometry(0.55, 9, 7), lam("sage", () => ({ color: "#7d8f66" })), x, 1.15, z);
        tuft.scale.y = 0.6; P.add(tuft);
      }
      P.add(box(lam("plaqueStone", () => ({ color: "#b8ab90" })), -2.6, 0, -0.8, 2.6, 3.4, 0.8));
      P.add(box(lam("plaqueStoneD", () => ({ color: "#9a8a72" })), -3.0, 3.4, -1.0, 3.0, 3.85, 1.0));
      const bronze = box(twoTone(new THREE.MeshPhongMaterial({ color: "#c9974a", specular: "#e8c98a", shininess: 55 }), 0.15),
        -2.1, 0.85, 0.8, 2.1, 2.95, 1.02);
      P.add(bronze);
      for (let i = 0; i < 3; i++)
        P.add(box(lam("plaqueLine", () => ({ color: "#6e5230" })), -1.55, 2.45 - i * 0.55, 1.02, 1.55 - i * 0.4, 2.62 - i * 0.55, 1.1));
      const wreath = mesh(new THREE.TorusGeometry(1.05, 0.27, 10, 26), lam("wreathGreen", () => ({ color: "#3f6b3a" })), 3.9, 1.35, 0.6);
      P.add(wreath);
      const cols = ["#e2453c", "#f4f1ea", "#e8b93a", "#c25a7a"];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        P.add(mesh(new THREE.SphereGeometry(0.2, 10, 8), lam("memFl" + (i % 4), () => ({ color: cols[i % 4] })),
          3.9 + Math.cos(a) * 1.05, 1.35 + Math.sin(a) * 1.05, 0.92));
      }
      P.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8), lam("poleWood", () => ({ color: "#6e5236" })), 3.9, 0.45, 0.35));
      for (let i = 0; i < 12; i++)
        P.add(mesh(new THREE.SphereGeometry(0.27, 10, 8), lam("memFl" + (i % 4), () => ({ color: cols[i % 4] })),
          -3.6 + i * 0.66, 0.3, 2.1 + ((i * 29) % 3) * 0.35));
      P.visible = false; R.add(P);
    }

    for (let i = 0; i < 26; i++) {
      const puff = mesh(new THREE.SphereGeometry(1, 14, 10),
        new THREE.MeshBasicMaterial({ color: "#f6f3ec", transparent: true, opacity: 0.55 }), 0, -60, 0);
      puff.castShadow = false; puff.visible = false; puff.layers.set(NOINK);
      this.steam.push(puff); R.add(puff);
    }
    for (let i = 0; i < 14; i++) {
      const puff = mesh(new THREE.SphereGeometry(1, 12, 9),
        new THREE.MeshBasicMaterial({ color: "#cbb98a", transparent: true, opacity: 0.3 }), 0, -60, 0);
      puff.castShadow = false; puff.visible = false; puff.layers.set(NOINK);
      this.dust.push(puff); R.add(puff);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }

    this.desert.visible = ![3, 5, 6, 9, 10].includes(id);
    this.building.visible = [1, 2, 4, 7, 8].includes(id);
    this.arctic.visible = id === 3;
    this.cutaway.visible = [5, 6, 10].includes(id);
    this.cooker.visible = id === 9;
    this.plaque.visible = id === 11;
    this.stops.visible = id === 10;
    this.mark4.visible = this.mark20.visible = id === 6;
    if (id === 3) this.dish.rotation.y = tau * 0.55;

    let lidU = 0;
    if (id === 1) lidU = smooth((tau - 2.25) / 0.85);
    if (id === 7) lidU = smooth((tau - EXPLODE) / 0.8);
    if (id === 8) lidU = 1;
    const rest = smooth((lidU - 0.72) / 0.28);
    this.lid.position.set(
      lidU * 4.6 + rest * 3.4,
      12.5 + Math.sin(Math.min(1, lidU) * Math.PI) * 5.2 - lidU * 3.4 - rest * 7.9,
      lidU * 2.4 + rest * 2.6);
    this.lid.rotation.set(lidU * 0.55 + rest * 0.75, 0, lidU * 0.4 + rest * 0.35);
    (this.annexWin.material as THREE.MeshBasicMaterial).color.set(id === 1 || id === 7 ? "#ffd98a" : "#bfe0ee");

    const brake = id === 5 ? smooth((tau - SENT[4]) / 2.6) : 1;
    this.rods.forEach((rod, i) => { rod.position.y = 7.6 - brake * 1.5 + Math.sin(tau * 0.9 + i) * 0.03; });
    let lift = 0;
    if (id === 5) lift = 0.25 * smooth((tau - SENT[5]) / 3);
    if (id === 6) lift = 0.55 * smooth((tau - (SENT[6] + 0.85)) / 0.9) + 2.35 * smooth((tau - (SENT[7] + 0.95)) / 1.0);
    if (id === 10) lift = 0.3 * (1 - smooth((tau - SENT[13]) / 1.6)) + 0.08 * Math.sin(tau * 2.2) * smooth((tau - SENT[13] - 1.6) / 1);
    this.centralRod.position.y = 6.1 + lift;
    const surge = id === 6 ? smooth((tau - SENT[7] - 1.7) / 1.2) : id === 10 ? 0.25 : 0.45 + 0.2 * Math.sin(tau * 1.7);
    (this.coreGlow.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.34 * clamp01(surge);
    (this.coreGlow.material as THREE.MeshBasicMaterial).color.set(surge > 0.75 ? "#fff0b0" : "#ffb03a");
    (this.waterBox.material as THREE.MeshBasicMaterial).opacity = 0.34 - 0.16 * clamp01(surge);

    const plugU = id === 9 ? smooth((tau - SENT[12] - 0.45) / 1.3) : 0;
    this.plug.position.set(plugU * 1.7, 8.55 + Math.sin(Math.min(1, plugU) * Math.PI) * 1.5 - plugU * 0.7, plugU * 0.7);
    this.plug.rotation.z = plugU * 1.1;
    const lidPop = id === 9 ? smooth((tau - SENT[12] - 1.55) / 0.7) : 0;
    this.cookerLid.position.set(lidPop * 0.85, 7.6 + Math.sin(Math.min(1, lidPop) * Math.PI) * 0.85 - lidPop * 0.25, 0);
    this.cookerLid.rotation.z = lidPop * 0.28;

    let steamK = 0; const origin: [number, number, number] = [0, 13.4, -14];
    if (id === 1) steamK = smooth((tau - 2.25) / 0.7);
    if (id === 7) steamK = smooth((tau - EXPLODE) / 0.6);
    if (id === 8) steamK = 0.45 * (1 - smooth((tau - SENT[9]) / 3.5));
    if (id === 2 || id === 4) steamK = 0.16;
    if (id === 9) { steamK = 0.35 + 0.65 * plugU; origin[0] = 0; origin[1] = 8.9; origin[2] = -6; }
    this.steam.forEach((pf, i) => {
      const cyc = id === 9 ? 2.6 : 4.2;
      const rise = ((tau * (id === 9 ? 0.9 : 0.62) + i * 0.37) % cyc);
      const u = rise / cyc;
      pf.visible = steamK > 0.03 && u < steamK + 0.25;
      if (!pf.visible) return;
      const spread = id === 9 ? 0.55 : 2.6;
      pf.position.set(
        origin[0] + Math.sin(i * 2.39) * spread * (0.25 + u) + u * u * (id === 9 ? 0.7 : 5.5),
        origin[1] + rise * (id === 9 ? 1.55 : 2.5),
        origin[2] + Math.cos(i * 1.71) * spread * 0.7 * (0.25 + u));
      const sc = (id === 9 ? 0.5 : 1.7) + u * (id === 9 ? 1.5 : 5.2);
      pf.scale.set(sc * 1.25, sc * 0.78, sc);
      (pf.material as THREE.MeshBasicMaterial).opacity = (id === 9 ? 0.62 : 0.5) * steamK * (1 - u * 0.75);
    });
    const dustK = id === 1 ? smooth((tau - 2.4) / 1.0) : id === 7 ? smooth((tau - EXPLODE - 0.15) / 1.1) : id === 8 ? 0.5 : 0;
    this.dust.forEach((pf, i) => {
      pf.visible = dustK > 0.03;
      if (!pf.visible) return;
      const a = (i / this.dust.length) * Math.PI * 2;
      const r = 8 + dustK * 9 + (i % 3);
      pf.position.set(Math.cos(a) * r, 1.1 + (i % 4) * 0.55, -14 + Math.sin(a) * r * 0.8);
      const sc = 2.2 + dustK * 3.2;
      pf.scale.set(sc * 1.4, sc * 0.55, sc);
      (pf.material as THREE.MeshBasicMaterial).opacity = 0.3 * dustK * (id === 8 ? 0.6 : 1);
    });

    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
