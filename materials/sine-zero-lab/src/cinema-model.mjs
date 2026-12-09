// A deterministic timeline shared by the live WebGL film and exported videos.
export const TAU = 2 * Math.PI,
  EPS = 1e-10;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export const mix = (a, b, p) => a + (b - a) * p;
export const SOLUTIONS = [0, 180, 210, 330];
export const CUTS = [0, 12, 25, 43, 70, 90];
export const REVEAL_TIMES = [70, 72, 74, 76];
export const snap = (x) =>
  Math.abs(x) < EPS
    ? 0
    : Math.abs(x - 1) < EPS
      ? 1
      : Math.abs(x + 1) < EPS
        ? -1
        : x;
export function pointAt(degrees) {
  const a = (degrees * Math.PI) / 180;
  return { x: snap(Math.cos(a)), y: snap(Math.sin(a)) };
}
export function intersections(k) {
  if (!Number.isFinite(k) || Math.abs(k) > 1) return [];
  const x = Math.sqrt(Math.max(0, 1 - k * k));
  return (x < EPS ? [0] : [x, -x]).map((x) => {
    const p = { x: snap(x), y: snap(k) };
    let a = Math.atan2(p.y, p.x);
    if (a < 0) a += TAU;
    return { ...p, deg: (a * 180) / Math.PI, allowed: true };
  });
}
export const inDomain = (degrees) =>
  Number.isFinite(degrees) && degrees >= 0 && degrees < 360;
export const residual = (degrees) => {
  const s = pointAt(degrees).y;
  return s * (2 * s + 1);
};
export function piLatex(degrees) {
  let n = Math.round(degrees),
    d = 180;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const g = gcd(Math.abs(n), d);
  n /= g;
  d /= g;
  return !n
    ? "0"
    : d === 1
      ? n === 1
        ? "\\pi"
        : `${n}\\pi`
      : `\\frac{${n === 1 ? "" : n}\\pi}{${d}}`;
}
const inverseSmooth = (v) => {
  let a = 0,
    b = 1;
  for (let i = 0; i < 45; i++) {
    let m = (a + b) / 2;
    if (smooth(m) < v) a = m;
    else b = m;
  }
  return (a + b) / 2;
};
export const LINE_HIT_TIMES = {
  left: 29 + 3 * inverseSmooth(0.45 / 2.9),
  right: 29 + 3 * inverseSmooth(2.45 / 2.9),
};
export const EVENTS = [
  [LINE_HIT_TIMES.left, 180],
  [LINE_HIT_TIMES.right, 0],
  [33, 0],
  [39, 180],
  [52, 210],
  [63, 330],
  [70, 0],
  [72, 180],
  [74, 210],
  [76, 330],
];
export function shortTime(raw) {
  const t = clamp(raw, 0, 30);
  return t < 3
    ? 4 * t
    : t < 7
      ? 12 + ((t - 3) * 13) / 4
      : t < 13
        ? 25 + (t - 7) * 3
        : t < 24
          ? 43 + ((t - 13) * 27) / 11
          : 70 + ((t - 24) * 20) / 6;
}
export function rawTime(t, duration = 90) {
  if (duration === 90) return t;
  return t < 12
    ? t / 4
    : t < 25
      ? 3 + ((t - 12) * 4) / 13
      : t < 43
        ? 7 + (t - 25) / 3
        : t < 70
          ? 13 + ((t - 43) * 11) / 27
          : 24 + ((t - 70) * 6) / 20;
}
export function filmState(raw, duration = 90) {
  const t = duration === 30 ? shortTime(raw) : clamp(raw, 0, 90),
    scene = t < 12 ? 0 : t < 25 ? 1 : t < 43 ? 2 : t < 70 ? 3 : 4;
  let theta = 0,
    k = 0,
    circle = 0,
    line = 0,
    triangle = false,
    color = "cyan",
    energy = 0.4,
    camera = [0, 0.6, 15],
    look = [0, 0.45, 0];
  if (scene === 0) {
    theta = 359.8 * smooth((t - 6.4) / 5.2);
    circle = smooth((t - 6.4) / 1.6);
    camera = [
      mix(1.1, 0, smooth(t / 12)),
      mix(1.2, 0.6, smooth(t / 12)),
      mix(18, 14, smooth(t / 12)),
    ];
    energy = 0.35 + 0.32 * Math.sin(t * 2.5) ** 2;
  }
  if (scene === 1) {
    const p = smooth((t - 12) / 13);
    camera = [
      Math.sin(p * Math.PI) * 1.6,
      0.8,
      t < 23
        ? mix(16, 13, smooth((t - 12) / 11))
        : mix(13, 8, smooth((t - 23) / 2)),
    ];
    color = "gold";
    energy = 0.5 + smooth((t - 16) / 4);
  }
  if (scene === 2) {
    circle = smooth((t - 25) / 4);
    line = smooth((t - 29) / 3);
    theta = t < 35 ? 0 : 180 * smooth((t - 35) / 4);
    const p = smooth((t - 25) / 8);
    camera = [mix(5.8, 0, p), mix(3.2, 0.5, p), mix(17, 13.1, p)];
    color = "gold";
    energy =
      0.5 +
      Math.exp(-(((t - 33) / 0.8) ** 2)) +
      Math.exp(-(((t - 39) / 0.8) ** 2));
  }
  if (scene === 3) {
    circle = 1;
    line = 1;
    k = mix(0, -0.5, smooth((t - 43) / 4));
    theta =
      t < 49
        ? 180
        : t < 58
          ? 180 + 30 * smooth((t - 49) / 3)
          : 210 + 120 * smooth((t - 58) / 5);
    triangle = t >= 49;
    const p = smooth((t - 43) / 4);
    camera = [mix(2.8, 0, p), mix(1.5, 0.5, p), mix(15, 13.1, p)];
    color = "purple";
    energy =
      0.55 +
      Math.exp(-(((t - 52) / 0.7) ** 2)) +
      Math.exp(-(((t - 63) / 0.7) ** 2));
  }
  if (scene === 4) {
    circle = 1;
    k = -0.5;
    theta = t < 72 ? 0 : t < 74 ? 180 : t < 76 ? 210 : 330;
    const p = smooth((t - 70) / 20);
    camera = [
      Math.sin(p * Math.PI) * 1.6,
      0.6,
      mix(14.3, 16.8, smooth((t - 76) / 14)),
    ];
    color = "all";
    energy = 0.7;
  }
  const point = pointAt(theta),
    hits = intersections(k).filter(
      (h) => scene !== 2 || h.x <= mix(-1.45, 1.45, line) + EPS,
    );
  return {
    raw: clamp(raw, 0, duration),
    duration,
    t,
    scene,
    theta,
    k,
    circle,
    line,
    triangle: triangle && Math.abs(point.x * point.y) > EPS,
    point,
    hits,
    camera,
    look,
    energy,
    color,
    known: scene === 4 ? SOLUTIONS.filter((a, i) => t >= REVEAL_TIMES[i]) : [],
    domain: "0<=theta<360",
  };
}
export function filmCaption(raw, duration = 90) {
  const { t, scene } = filmState(raw, duration);
  const short = duration === 30;
  if (scene === 0)
    return short
      ? "単位円の高さ sin θ を、t と置く。"
      : t < 3
        ? "4つの角が、この方程式を0にする。"
        : t < 7
          ? "sin θ を、ひとつの数 t に置き換える。"
          : "単位円の高さだから、−1 ≦ t ≦ 1。";
  if (scene === 1)
    return short
      ? "t(2t＋1)＝0。sin θ では割らない。"
      : t < 17
        ? "共通する t でくくり、積の形にする。"
        : t < 22
          ? "積が0なら、どちらかの因数が0。"
          : "t を sin θ に戻す。sin θ で割ると解を落とす。";
  if (scene === 2)
    return short
      ? "高さ0の2点。θ＝0、π。"
      : t < 29
        ? "粒子が集まり、半径1の単位円になる。"
        : t < 33
          ? "水平線 y＝0 が、円と2か所で交わる。"
          : t < 39
            ? "右の点が0°。半径を反時計回りに回す。"
            : "左の点が180°。sin θ＝0 の解は0、π。";
  if (scene === 3)
    return short
      ? t < 58
        ? "高さ−1/2。基準角30°から210°。"
        : "もう一方は330°。高さは同じ−1/2。"
      : t < 47
        ? "水平線を下げて、y＝−1/2 の交点へ。"
        : t < 52
          ? "第3象限へ。180°＋30°＝210°。"
          : t < 58
            ? "高さは−1/2、斜辺は1。基準角は30°。"
            : t < 63
              ? "反時計回りに回し、第4象限の交点へ。"
              : "360°−30°＝330°。2つの交点の高さは同じ。";
  return short
    ? "0、π、7π/6、11π/6。2πは含めない。"
    : t < 79
      ? "4つの半径と光る円弧を、弧度法に結びつける。"
      : t < 85
        ? "解は 0、π、7π/6、11π/6。元の式へ戻すと0。"
        : "0 は含み、2π は含まない。同じ点でも範囲は区別する。";
}
