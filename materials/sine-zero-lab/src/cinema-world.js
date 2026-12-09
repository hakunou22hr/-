// Rendering techniques adapted from trig-equation-unit-circle/world.js.
// Reference lesson remains unchanged. All solution geometry below uses cinema-model.mjs.
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import {
  TAU,
  pointAt,
  intersections,
  smooth,
  clamp,
  mix,
  SOLUTIONS,
  LINE_HIT_TIMES,
  EVENTS,
  REVEAL_TIMES,
} from "./cinema-model.mjs";
export const R = 3.15;
const COLORS = {
  cyan: 0x34d9ff,
  gold: 0xffc365,
  red: 0xff526c,
  blue: 0x509eff,
  purple: 0xb08cff,
  all: 0xffd994,
};
let seed = 90210;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const basic = (c, opacity = 1) =>
  new T.MeshBasicMaterial({
    color: c,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
    side: T.DoubleSide,
  });
function segments(points, color, opacity = 0.5) {
  return new T.LineSegments(
    new T.BufferGeometry().setFromPoints(
      points.map((p) => new T.Vector3(...p)),
    ),
    new T.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
}
function loop(r, n, color, opacity = 0.6) {
  const pts = Array.from(
    { length: n },
    (_, i) =>
      new T.Vector3(
        r * Math.cos((i / n) * TAU),
        r * Math.sin((i / n) * TAU),
        0,
      ),
  );
  return new T.LineLoop(
    new T.BufferGeometry().setFromPoints(pts),
    new T.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
}
function arc(color) {
  const g = new T.BufferGeometry(),
    p = new Float32Array(162 * 3),
    ix = [];
  for (let i = 0; i < 80; i++)
    ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  g.setIndex(ix);
  return new T.Mesh(g, basic(color));
}
function setArc(mesh, r, theta, width = 0.025) {
  const p = mesh.geometry.attributes.position;
  for (let i = 0; i <= 80; i++) {
    const a = (theta * i) / 80;
    for (let j = 0; j < 2; j++)
      p.setXYZ(
        i * 2 + j,
        (r + (j ? width : -width)) * Math.cos(a),
        (r + (j ? width : -width)) * Math.sin(a),
        0.035,
      );
  }
  p.needsUpdate = true;
}
function beam(color, width = 0.014) {
  return new T.Mesh(new T.CylinderGeometry(width, width, 1, 8), basic(color));
}
function connect(mesh, a, b) {
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  const v = new T.Vector3().subVectors(b, a);
  mesh.scale.y = v.length();
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
}
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d"),
    g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.1, "#fff");
  g.addColorStop(0.3, "#ffffff90");
  g.addColorStop(1, "#ffffff00");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
function text(text, size = 0.23) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const x = c.getContext("2d");
  x.font = '50px "Noto Sans", sans-serif';
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "#daefff";
  x.shadowBlur = 8;
  x.shadowColor = "#020711";
  x.fillText(text, 128, 64);
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthTest: false,
    }),
  );
  m.scale.set(size * 2, size, 1);
  return m;
}
export class World {
  constructor(container, { exporting = false, portrait = false } = {}) {
    this.container = container;
    this.portrait = portrait;
    this.exporting = exporting;
    this.low =
      !exporting &&
      ((navigator.deviceMemory || 8) <= 4 ||
        (navigator.hardwareConcurrency || 8) <= 4 ||
        innerWidth < 700);
    this.waves = [];
    this.lastView = "";
    this.frames = 0;
    this.slow = 0;
    this.scene = new T.Scene();
    this.scene.background = new T.Color(0x020711);
    this.scene.fog = new T.FogExp2(0x020711, 0.009);
    this.camera = new T.PerspectiveCamera(43, 1, 0.1, 200);
    this.flat = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 200);
    this.flat.position.set(0, 0.3, 16);
    this.flat.lookAt(0, 0.3, 0);
    this.renderer = new T.WebGLRenderer({
      antialias: !exporting,
      powerPreference: "high-performance",
    });
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.pr = exporting
      ? 0.62
      : Math.min(this.low ? 1 : 1.4, devicePixelRatio || 1);
    this.renderer.setPixelRatio(this.pr);
    container.append(this.renderer.domElement);
    this.composer = new EffectComposer(this.renderer);
    this.pass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.pass);
    this.bloom = new UnrealBloomPass(new T.Vector2(640, 360), 0.65, 0.45, 0.5);
    this.bloom.enabled = !this.low;
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 28;
    this.controls.enablePan = false;
    this.controls.enabled = false;
    this.controls.target.set(0, 0.2, 0);
    this.texture = glowTexture();
    this.buildBackground();
    this.buildMath();
    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
  }
  buildBackground() {
    this.tunnel = new T.Group();
    this.scene.add(this.tunnel);
    this.rings = [];
    // Open edge trails replace tiled rings; their radius and scale stay constant.
    for (let j = 0; j < 22; j++) {
      const group = new T.Group(),
        pts = [],
        a = j * 2.39996323,
        r = 7.8 + (j % 4) * 1.1;
      for (let i = 0; i < 24; i++) {
        const u = i / 24,
          v = (i + 1) / 24;
        const p = (t) => [
          r * Math.cos(a + t * 0.16),
          r * Math.sin(a + t * 0.16) * 0.8,
          -t * 7,
        ];
        pts.push(p(u), p(v));
      }
      const m = segments(pts, j % 4 ? COLORS.cyan : COLORS.gold, 0.16);
      group.add(m);
      this.tunnel.add(group);
      this.rings.push({ group, material: m.material, index: j });
    }
    const grid = [];
    for (let i = -26; i <= 26; i++) {
      grid.push([i * 2, -4, -110], [i * 2, -4, 25]);
    }
    for (let z = -110; z <= 25; z += 2) grid.push([-70, -4, z], [70, -4, z]);
    this.grid = segments(grid, 0x1da7c5, 0.35);
    this.gridBase = this.grid.geometry.attributes.position.array.slice();
    this.scene.add(this.grid);
    const floor = new T.Mesh(
      new T.PlaneGeometry(180, 180),
      new T.MeshStandardMaterial({
        color: 0x02101c,
        metalness: 0.35,
        roughness: 0.55,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -4.06, -45);
    this.scene.add(floor);
    this.scene.add(new T.AmbientLight(0x264d69, 0.4));
    this.keyLight = new T.PointLight(COLORS.cyan, 100, 90, 2);
    this.eventLight = new T.PointLight(COLORS.gold, 80, 55, 2);
    this.scene.add(this.keyLight, this.eventLight);
    this.horizon = new T.Sprite(
      new T.SpriteMaterial({
        map: this.texture,
        color: COLORS.cyan,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    this.horizon.position.set(0, -3, -42);
    this.horizon.scale.set(38, 13, 1);
    this.scene.add(this.horizon);
    this.lanes = [];
    for (let i = -9; i <= 9; i++) {
      const m = new T.Mesh(
        new T.PlaneGeometry(0.035, 130),
        basic(COLORS.cyan, 0.25),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(i * 3, -3.985, -40);
      this.scene.add(m);
      this.lanes.push(m);
    }
    const dp = [];
    for (let i = 0; i < (this.low ? 350 : 1100); i++) {
      let a = random() * TAU,
        r = 2 + 14 * Math.sqrt(random());
      dp.push(Math.cos(a) * r, (random() - 0.5) * 0.35, Math.sin(a) * r);
    }
    this.disk = new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(dp, 3),
      ),
      new T.PointsMaterial({
        color: 0xffc365,
        map: this.texture,
        size: 0.065,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    this.disk.position.set(0, -3.8, -7);
    this.scene.add(this.disk);
    this.orbits = new T.Group();
    this.orbits.position.set(0, -3, -7);
    this.orbits.rotation.x = 1.16;
    this.scene.add(this.orbits);
    for (let i = 0; i < 9; i++) {
      let m = loop(3 + i * 0.78, 128, i % 3 ? COLORS.gold : COLORS.cyan, 0.2);
      m.rotation.x = i * 0.018;
      m.rotation.y = i * 0.04;
      this.orbits.add(m);
    }
    const count = this.low ? 850 : 2600,
      pos = [],
      colors = [];
    for (let i = 0; i < count; i++) {
      let a = random() * TAU,
        r = 4 + random() * 35;
      pos.push(Math.cos(a) * r, Math.sin(a) * r * 0.65, random() * 120 - 95);
      const c = new T.Color(i % 4 === 0 ? COLORS.gold : COLORS.cyan);
      colors.push(c.r, c.g, c.b);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    this.starMaterial = new T.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uEnergy: { value: 0 },
        uColor: { value: new T.Color(COLORS.cyan) },
      },
      vertexShader: `attribute vec3 color; varying vec3 vColor; uniform float uTime,uEnergy; void main(){vec3 p=position;p.z=mod(p.z+uTime*(1.5+uEnergy*2.)+95.,120.)-95.;p.xy+=.16*sin(uTime*.6+p.z*.12);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((70.+uEnergy*30.)/max(1.,-mv.z),1.3,12.);vColor=color;}`,
      fragmentShader: `varying vec3 vColor;uniform vec3 uColor;uniform float uEnergy;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float a=pow(1.-d*2.,2.);gl_FragColor=vec4(mix(vColor,uColor,.45)*(2.+uEnergy*.6),a*.9);}`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    this.stars = new T.Points(g, this.starMaterial);
    this.scene.add(this.stars);
    // Deterministic branching bolts live behind the mathematics, in real 3D.
    this.lightning = new T.Group();
    this.scene.add(this.lightning);
    this.bolts = [];
    const boltColors = [COLORS.blue, COLORS.red, COLORS.gold];
    for (let j = 0; j < 6; j++) {
      const group = new T.Group(),
        side = j % 2 ? 1 : -1,
        color = boltColors[j % 3],
        points = [];
      const noise = (i) =>
        Math.sin(i * 127.1 + j * 311.7) * Math.cos(i * 53.3 + j * 17.1);
      for (let i = 0; i <= 60; i++) {
        const u = i / 60,
          coarse = Math.floor(i / 3);
        points.push(
          new T.Vector3(
            side * (5.6 + (j % 3) * 0.9) +
              noise(coarse) * 0.78 +
              noise(i + 99) * 0.19,
            11 - u * 16.94 + noise(i + 71) * 0.09,
            -15 - (j % 3) * 3 + noise(coarse + 40) * 0.45,
          ),
        );
      }
      const layers = [];
      const channel = (path, radius, tint, opacity, glow = false) => {
        const curve = new T.CatmullRomCurve3(path, false, "catmullrom", 0.08),
          g = new T.TubeGeometry(curve, path.length * 2, radius, 6, false),
          v = g.attributes.position;
        for (let n = 0; n < v.count; n++) {
          const u = Math.floor(n / 7) / (path.length * 2),
            c = curve.getPointAt(u),
            q = new T.Vector3().fromBufferAttribute(v, n).sub(c),
            taper = (1 - u * 0.62) * (0.87 + 0.13 * Math.sin(u * 97 + j));
          q.multiplyScalar(taper).add(c);
          v.setXYZ(n, q.x, q.y, q.z);
        }
        g.computeVertexNormals();
        const m = basic(tint, opacity);
        m.transparent = true;
        m.depthWrite = false;
        if (glow) m.blending = T.AdditiveBlending;
        m.color.multiplyScalar(glow ? 2.6 : 1.25);
        const mesh = new T.Mesh(g, m);
        group.add(mesh);
        layers.push({ material: m, opacity });
        return m;
      };
      // A thick, irregular hot white channel inside colored ionized air.
      channel(points, 0.32, color, 0.1, true);
      channel(points, 0.16, color, 0.48, true);
      const material = channel(points, 0.088, 0xfffbef, 1);
      const branches = [];
      for (let k = 5; k < 55; k += 5) {
        const path = [points[k].clone()],
          direction = k % 2 ? side : -side,
          steps = 4 + (k % 4);
        for (let i = 1; i <= steps; i++) {
          const next = path
            .at(-1)
            .clone()
            .add(
              new T.Vector3(
                direction * (0.25 + Math.abs(noise(k + i)) * 0.65),
                -0.22 - Math.abs(noise(k + i + 10)) * 0.45,
                noise(k + i + 70) * 0.25,
              ),
            );
          branches.push(path.at(-1).toArray(), next.toArray());
          path.push(next);
        }
        channel(path, 0.048, color, 0.5, true);
        channel(path, 0.025, 0xfff8e8, 0.9);
      }
      const fork = segments(branches, color, 0.35);
      fork.material.color.multiplyScalar(2);
      group.add(fork);
      const cloud = new T.Sprite(
        new T.SpriteMaterial({
          map: this.texture,
          color,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      cloud.position.copy(points[25]);
      cloud.scale.set(15, 19, 1);
      group.add(cloud);
      this.lightning.add(group);
      this.bolts.push({ group, material, fork, cloud, color, layers });
    }
    this.thunderLight = new T.PointLight(COLORS.blue, 0, 85, 2);
    this.thunderLight.position.set(0, 5, -12);
    this.scene.add(this.thunderLight);
    this.formation = new T.Group();
    this.scene.add(this.formation);
    const fp = [],
      target = [];
    for (let i = 0; i < 650; i++) {
      const a = (i / 650) * TAU;
      fp.push((random() - 0.5) * 25, (random() - 0.5) * 17, -random() * 30);
      target.push(R * Math.cos(a), R * Math.sin(a), 0);
    }
    const fg = new T.BufferGeometry();
    fg.setAttribute("position", new T.Float32BufferAttribute(fp, 3));
    fg.setAttribute("target", new T.Float32BufferAttribute(target, 3));
    this.formMat = new T.ShaderMaterial({
      uniforms: { uMorph: { value: 0 }, uTime: { value: 0 } },
      vertexShader: `attribute vec3 target;uniform float uMorph,uTime;void main(){vec3 p=mix(position,target,uMorph);p.xy+=.018*sin(uTime*2.+position.xy*3.);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=3.;}`,
      fragmentShader: `void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(.2,.8,1.,(1.-d*2.)*.9);}`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    this.formPoints = new T.Points(fg, this.formMat);
    this.formation.add(this.formPoints);
  }
  marker(color) {
    const group = new T.Group(),
      core = new T.Mesh(new T.SphereGeometry(0.055, 14, 10), basic(0xffffff)),
      halo = new T.Sprite(
        new T.SpriteMaterial({
          map: this.texture,
          color,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
    halo.scale.set(0.65, 0.65, 1);
    group.add(core, halo);
    this.math.add(group);
    return { group, halo, core };
  }
  buildMath() {
    this.math = new T.Group();
    this.scene.add(this.math);
    this.circle = new T.Mesh(
      new T.TorusGeometry(R, 0.017, 6, 256),
      basic(COLORS.cyan),
    );
    this.math.add(this.circle);
    this.ghost = new T.Mesh(
      new T.TorusGeometry(R, 0.006, 4, 192),
      basic(0x32617c, 0.25),
    );
    this.math.add(this.ghost);
    let axes = [];
    for (const x of [-1, -0.5, 0.5, 1]) {
      axes.push(
        [x * R, -0.065, 0],
        [x * R, 0.065, 0],
        [-0.065, x * R, 0],
        [0.065, x * R, 0],
      );
    }
    axes.push(
      [-R * 1.27, 0, 0],
      [R * 1.27, 0, 0],
      [0, -R * 1.23, 0],
      [0, R * 1.23, 0],
    );
    this.math.add(segments(axes, 0x8bcde0, 0.7));
    this.axisLabels = [];
    for (const [label, x, y] of [
      ["−1", -1.1, -0.13],
      ["1", 1.1, -0.13],
      ["−1", -0.2, -1.04],
      ["1", -0.2, 1.04],
      ["O", -0.12, -0.12],
      ["x", 1.27, -0.1],
      ["y", 0.12, 1.12],
    ]) {
      let m = text(label, label === "x" || label === "y" ? 0.5 : 0.7);
      m.position.set(x * R, y * R, 0.03);
      m.userData.top = y > 1;
      this.axisLabels.push(m);
      this.math.add(m);
    }
    this.line = beam(COLORS.gold, 0.019);
    this.math.add(this.line);
    this.radius = beam(COLORS.cyan, 0.018);
    this.math.add(this.radius);
    this.angle = arc(COLORS.gold);
    this.math.add(this.angle);
    this.referenceAngle = arc(COLORS.gold);
    this.math.add(this.referenceAngle);
    this.triangle = new T.Mesh(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.BufferAttribute(new Float32Array(9), 3),
      ),
      basic(COLORS.gold, 0.13),
    );
    this.math.add(this.triangle);
    this.base = beam(COLORS.gold, 0.012);
    this.verticalSide = beam(COLORS.gold, 0.012);
    this.math.add(this.base, this.verticalSide);
    this.corner = segments(
      [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ],
      COLORS.gold,
      0.9,
    );
    this.math.add(this.corner);
    this.active = this.marker(COLORS.cyan);
    this.hits = [this.marker(COLORS.gold), this.marker(COLORS.blue)];
    this.targets = SOLUTIONS.map((d, i) => {
      const m = this.marker(
          [COLORS.gold, COLORS.blue, COLORS.purple, COLORS.red][i],
        ),
        p = pointAt(d);
      m.group.position.set(p.x * R, p.y * R, 0.05);
      return m;
    });
    this.rays = SOLUTIONS.map((d, i) => {
      const m = beam(
        [COLORS.gold, COLORS.blue, COLORS.purple, COLORS.red][i],
        0.013,
      );
      this.math.add(m);
      return m;
    });
    this.traces = SOLUTIONS.map((d, i) => {
      const m = arc([COLORS.gold, COLORS.blue, COLORS.purple, COLORS.red][i]);
      this.math.add(m);
      return m;
    });
    this.burstVelocity = new Float32Array(256 * 3);
    for (let i = 0; i < 256; i++) {
      let a = random() * TAU,
        v = 0.4 + random() * 1.4;
      this.burstVelocity.set(
        [Math.cos(a) * v, Math.sin(a) * v, (random() - 0.5) * 0.9],
        i * 3,
      );
    }
    this.burst = new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.BufferAttribute(new Float32Array(256 * 3), 3),
      ),
      new T.PointsMaterial({
        map: this.texture,
        color: COLORS.gold,
        size: 0.055,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    this.math.add(this.burst);
    for (let i = 0; i < 8; i++) {
      const mesh = new T.Mesh(
        new T.RingGeometry(1, 1.018, 96),
        basic(COLORS.gold, 0.5),
      );
      mesh.material.depthWrite = false;
      this.math.add(mesh);
      this.waves.push(mesh);
    }
  }
  resize() {
    const w = this.container.clientWidth,
      h = this.container.clientHeight;
    if (!w || !h) return;
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const v = R * 1.48 * Math.max(1, h / w);
    this.flat.left = (-v * w) / h;
    this.flat.right = (v * w) / h;
    this.flat.top = v;
    this.flat.bottom = -v;
    this.flat.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
  }
  update(
    s,
    clock,
    {
      lab = false,
      view = "3d",
      reveal = 0,
      hitTime = -99,
      reduced = false,
    } = {},
  ) {
    const now = performance.now();
    this.clock = clock;
    this.state = s;
    const stage = s.scene,
      p = pointAt(s.theta),
      selected = new T.Color(COLORS[s.color] || COLORS.cyan),
      origin = new T.Vector3(0, 0, 0.04);
    if (lab && view === "3d") {
      if (this.lastView !== "3d") {
        this.camera.position.set(4, 2.5, 13);
        this.controls.target.set(0, 0.2, 0);
        this.controls.update();
      }
      this.controls.enabled = true;
      this.controls.update();
      this.currentCamera = this.camera;
    } else {
      this.controls.enabled = false;
      this.currentCamera = lab ? this.flat : this.camera;
      if (!lab) {
        this.camera.position.fromArray(s.camera);
        if (this.portrait) {
          this.camera.position.multiplyScalar(1.47);
          if (stage === 0) this.camera.position.y = s.look[1];
        }
        this.camera.lookAt(...s.look);
      }
    }
    this.lastView = lab ? view : "film";
    const opening = !lab && stage === 0,
      backgroundClock = reduced || opening ? 0 : clock;
    this.backgroundClock = backgroundClock;
    this.lightning.visible = opening && !reduced;
    this.lightningPower = 0;
    this.lightningColor = null;
    const strikes = [0.65, 2.65, 4.8, 6.7, 8.6, 10.25];
    this.bolts.forEach((bolt, i) => {
      const age = s.t - strikes[i],
        power =
          opening && age >= 0
            ? Math.exp(-age * 5) * (1 + 0.25 * Math.cos(age * 23))
            : 0;
      bolt.group.visible = power > 0.018;
      bolt.layers.forEach(
        (layer) =>
          (layer.material.opacity = Math.min(1, power) * layer.opacity),
      );
      bolt.fork.material.opacity = Math.min(1, power * 0.85);
      bolt.cloud.material.opacity = power * 0.15;
      if (power > this.lightningPower) {
        this.lightningPower = power;
        this.lightningColor = bolt.color;
      }
    });
    this.thunderLight.intensity =
      opening && !reduced ? this.lightningPower * 70 : 0;
    if (this.lightningColor) this.thunderLight.color.set(this.lightningColor);
    const split =
      !lab && stage === 1
        ? smooth((s.t - 17) / 3) * (1 - smooth((s.t - 23) / 2))
        : 0;
    this.rings.forEach(({ group, material, index: i }) => {
      group.position.set(
        (i % 2 ? 1 : -1) * split * 2.2,
        0,
        -8 - ((i * 4 + backgroundClock * (lab ? 0.3 : 1.1)) % 88),
      );
      group.rotation.z = backgroundClock * (lab ? 0.002 : 0.006);
      group.scale.setScalar(1);
      material.color.set(
        split
          ? i % 2
            ? COLORS.purple
            : COLORS.gold
          : i % 4
            ? COLORS.cyan
            : COLORS.gold,
      );
      material.opacity = lab ? 0.12 : 0.18;
    });
    this.keyLight.position
      .copy(this.currentCamera.position)
      .add(new T.Vector3(0, -2, -5));
    if (opening) this.eventLight.position.set(0, 0, 2);
    else this.eventLight.position.set(p.x * R, p.y * R, 2);
    this.eventLight.color.copy(selected);
    this.eventLight.intensity = 60 + s.energy * 45;
    this.horizon.material.color.set(stage === 3 ? COLORS.purple : COLORS.cyan);
    this.horizon.material.opacity = 0.3 + s.energy * 0.05;
    this.disk.rotation.y = opening
      ? 0
      : backgroundClock * 0.07 + ((s.theta * Math.PI) / 180) * 0.15;
    this.disk.material.color.copy(selected).multiplyScalar(1.5);
    this.lanes.forEach((m, i) => {
      m.material.color.set(i % 3 === 0 ? COLORS.gold : COLORS.cyan);
      m.material.color.multiplyScalar(1.5);
      m.material.opacity =
        0.18 + 0.15 * Math.sin(backgroundClock * 0.7 + i) ** 2;
    });
    this.grid.position.z = (backgroundClock * (1 + s.energy) * 1.7) % 2;
    this.orbits.rotation.z = opening
      ? 0
      : backgroundClock * 0.07 + ((s.theta * Math.PI) / 180) * 0.2;
    this.orbits.scale.setScalar(1);
    this.starMaterial.uniforms.uTime.value = backgroundClock;
    this.starMaterial.uniforms.uEnergy.value = s.energy;
    this.starMaterial.uniforms.uColor.value.copy(selected);
    this.math.visible = lab || stage !== 1;
    this.math.scale.setScalar(1);
    this.math.position.y = !lab && stage === 0 ? -0.8 : 0;
    this.circle.geometry.setDrawRange(
      0,
      Math.ceil((lab ? 1 : s.circle) * 256) * 36,
    );
    this.circle.visible = lab || s.circle > 0;
    this.ghost.visible = lab || stage >= 2;
    this.formation.visible = !lab && stage === 2 && s.t < 30;
    this.formMat.uniforms.uMorph.value = smooth((s.t - 25) / 4);
    this.formMat.uniforms.uTime.value = clock;
    const k = s.k,
      y = k * R,
      x1 = -1.45 * R,
      x2 = lab || stage === 3 ? 1.45 * R : mix(-1.45, 1.45, s.line) * R;
    this.line.visible = lab || (stage === 2 && s.t >= 29) || stage === 3;
    this.line.material.color.set(k < -0.01 ? COLORS.purple : COLORS.gold);
    connect(this.line, new T.Vector3(x1, y, 0.03), new T.Vector3(x2, y, 0.03));
    const endpoint = new T.Vector3(p.x * R, p.y * R, 0.045),
      foot = new T.Vector3(p.x * R, 0, 0.045);
    connect(this.radius, origin, endpoint);
    this.radius.visible =
      lab ||
      (stage === 0 && s.t > 7) ||
      (stage === 2 && s.t >= 33) ||
      stage === 3;
    this.active.group.visible = this.radius.visible;
    this.active.group.position.copy(endpoint);
    this.active.halo.scale.setScalar(0.7 + 0.1 * Math.sin(clock * 4));
    this.active.group.scale.setScalar(
      lab && Math.abs(p.y - k) < 1e-8 ? 1.4 : 1,
    );
    const tri =
      (lab || s.triangle) && Math.abs(p.x) > 1e-9 && Math.abs(p.y) > 1e-9;
    this.triangle.visible =
      this.base.visible =
      this.verticalSide.visible =
      this.corner.visible =
        tri;
    if (tri) {
      const a = this.triangle.geometry.attributes.position;
      a.setXYZ(0, 0, 0, 0);
      a.setXYZ(1, foot.x, 0, 0);
      a.setXYZ(2, endpoint.x, endpoint.y, 0);
      a.needsUpdate = true;
      connect(this.base, origin, foot);
      connect(this.verticalSide, foot, endpoint);
      const c = this.corner.geometry.attributes.position,
        d = 0.12,
        sx = Math.sign(p.x),
        sy = Math.sign(p.y);
      [
        [foot.x - sx * d, 0],
        [foot.x - sx * d, sy * d],
        [foot.x - sx * d, sy * d],
        [foot.x, sy * d],
      ].forEach(([x, y], i) => c.setXYZ(i, x, y, 0.06));
      c.needsUpdate = true;
    }
    this.axisLabels.forEach(
      (m) => (m.visible = lab || stage !== 4 || !m.userData.top),
    );
    this.angle.visible = lab || (stage >= 2 && stage < 4);
    setArc(this.angle, R * 0.2, (s.theta * Math.PI) / 180, 0.014);
    this.referenceAngle.visible = lab
      ? Math.abs(k + 0.5) < 1e-8 && Math.abs(p.y + 0.5) < 1e-8
      : stage === 3 && ((s.t >= 49 && s.t < 58) || s.t >= 63);
    const fourth = s.theta > 270;
    this.referenceAngle.rotation.z = fourth ? (11 * Math.PI) / 6 : Math.PI;
    setArc(this.referenceAngle, R * 0.28, Math.PI / 6, 0.02);
    const hs = lab ? intersections(k) : s.hits;
    this.hits.forEach((m, i) => {
      const h = hs[i];
      m.group.visible =
        !!h && (lab || (stage === 2 && s.t >= 29) || stage === 3);
      if (h) {
        m.group.position.set(h.x * R, h.y * R, 0.08);
        m.group.scale.setScalar(1 + 0.15 * Math.sin(clock * 5 + i) ** 2);
        m.halo.material.color.set(
          k < -0.01
            ? i
              ? COLORS.purple
              : COLORS.red
            : i
              ? COLORS.blue
              : COLORS.gold,
        );
      }
    });
    this.targets.forEach((m, i) => {
      const amount = lab ? 1 : smooth((s.t - REVEAL_TIMES[i]) / 1.4),
        q = pointAt(SOLUTIONS[i]);
      m.group.visible = lab
        ? reveal >= 3
        : stage === 4 && s.t >= REVEAL_TIMES[i];
      m.group.scale.setScalar(1 + 0.1 * Math.sin(clock * 4 + i) ** 2);
      this.rays[i].visible = !lab && m.group.visible;
      connect(
        this.rays[i],
        origin,
        new T.Vector3(q.x * R * amount, q.y * R * amount, 0.03),
      );
      this.traces[i].visible = !lab && m.group.visible && i > 0 && s.t < 82;
      this.traces[i].material.transparent = true;
      this.traces[i].material.opacity = 1 - smooth((s.t - 80) / 2);
      setArc(
        this.traces[i],
        R * (1.035 + i * 0.045),
        ((SOLUTIONS[i] * Math.PI) / 180) *
          smooth((s.t - REVEAL_TIMES[i] - 1) / 2),
        0.015,
      );
    });
    const events = lab ? [[hitTime, s.theta]] : EVENTS,
      latest = events.filter(([t]) => clock >= t && clock < t + 2.6).at(-1);
    this.burst.visible = !!latest && !reduced;
    if (latest) {
      const age = clock - latest[0],
        q = pointAt(latest[1]),
        a = this.burst.geometry.attributes.position;
      for (let i = 0; i < 256; i++)
        a.setXYZ(
          i,
          q.x * R + this.burstVelocity[i * 3] * age,
          q.y * R + this.burstVelocity[i * 3 + 1] * age,
          0.12 + this.burstVelocity[i * 3 + 2] * age,
        );
      a.needsUpdate = true;
      this.burst.material.color
        .set(
          latest[1] === 330
            ? COLORS.red
            : latest[1] === 210
              ? COLORS.purple
              : latest[1] === 180
                ? COLORS.blue
                : COLORS.gold,
        )
        .multiplyScalar(1.7);
      this.burst.material.opacity = 0.9 * (1 - age / 2.6);
    }
    this.waves.forEach((m, i) => {
      let ev = events
        .filter(([t]) => clock >= t && clock < t + 2.6)
        .at(-1 - Math.floor(i / 2));
      m.visible = !!ev && !reduced;
      if (ev) {
        let age = clock - ev[0] - (i % 2) * 0.23;
        const q = pointAt(ev[1]);
        m.position.set(q.x * R, q.y * R, 0.06);
        m.scale.setScalar(Math.max(0.01, 0.09 + age * 1.6));
        m.material.color.set(
          ev[1] === 330
            ? COLORS.red
            : ev[1] === 210
              ? COLORS.purple
              : ev[1] === 180
                ? COLORS.blue
                : COLORS.gold,
        );
        m.material.opacity = age < 0 ? 0 : 0.55 * Math.exp(-age * 1.4);
      }
    });
    this.bloom.strength = reduced ? 0.2 : 0.57 + Math.min(s.energy, 2) * 0.12;
    this.pass.camera = this.currentCamera;
    this.composer.render();
    this.frames++;
    if (!this.exporting && this.frames < 180 && performance.now() - now > 38)
      this.slow++;
    if (!this.exporting && this.frames === 180 && this.slow > 70) {
      this.pr = 0.8;
      this.renderer.setPixelRatio(0.8);
      this.stars.geometry.setDrawRange(0, 700);
      this.bloom.enabled = false;
      this.resize();
    }
  }
  project(x, y, z = 0.1) {
    this.math.updateWorldMatrix(true, false);
    const p = this.math.localToWorld(new T.Vector3(x * R, y * R, z));
    p.project(this.currentCamera || this.camera);
    return {
      x: ((p.x + 1) * this.width) / 2,
      y: ((1 - p.y) * this.height) / 2,
    };
  }
  snapshot() {
    return {
      camera: this.currentCamera.position.toArray(),
      point: this.state.point,
      renderedPoint: [
        this.active.group.position.x / R,
        this.active.group.position.y / R,
      ],
      theta: this.state.theta,
      k: this.state.k,
      hits: this.state.hits,
      triangleVisible: this.triangle.visible,
      ring: this.rings[0].group.rotation.z,
      ringCenter: this.rings[0].group.position.toArray(),
      ringScale: this.rings[0].group.scale.x,
      mathScale: this.math.scale.x,
      backgroundTime: this.clock,
      backgroundMotionClock: this.backgroundClock,
      gridZ: this.grid.position.z,
      orbitRotation: this.orbits.rotation.z,
      diskRotation: this.disk.rotation.y,
      lightning: {
        active: this.lightning.visible,
        power: this.lightningPower,
        color: this.lightningColor,
      },
      quality: this.low ? "light" : "full",
      waveCount: this.waves.filter((w) => w.visible).length,
      plane: "z=0",
    };
  }
}
