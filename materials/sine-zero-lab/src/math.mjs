export const TAU = 2 * Math.PI;
export const roots = [0, Math.PI, (7 * Math.PI) / 6, (11 * Math.PI) / 6];
export const rootTex = ["0", "\\pi", "\\frac{7\\pi}{6}", "\\frac{11\\pi}{6}"];
export const residual = (t) => 2 * Math.sin(t) ** 2 + Math.sin(t);
export const factor = (t) => Math.sin(t) * (2 * Math.sin(t) + 1);
export const inDomain = (t) => Number.isFinite(t) && t >= 0 && t < TAU;
export const point = (t) => ({ x: Math.cos(t), y: Math.sin(t) });
export const isRoot = (t) => inDomain(t) && Math.abs(residual(t)) < 1e-9;
export function clampTheta(t) {
  return Math.max(0, Math.min(TAU - 1e-6, Number.isFinite(t) ? t : 0));
}
export const chapters = [
  { at: 0, title: "円と波をつなぐ" },
  { at: 6, title: "因数分解する" },
  { at: 18, title: "sin θ = 0" },
  { at: 36, title: "sin θ = −1/2" },
  { at: 51, title: "第3象限" },
  { at: 66, title: "第4象限" },
  { at: 78, title: "4つの解と端点" },
];
