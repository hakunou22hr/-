import { describe, it, expect } from "vitest";
import {
  filmState,
  pointAt,
  intersections,
  residual,
  SOLUTIONS,
  filmCaption,
  shortTime,
  rawTime,
  LINE_HIT_TIMES,
  EVENTS,
  piLatex,
} from "../src/cinema-model.mjs";
describe("3D映画の数学と時間軸", () => {
  it("冒頭は揺れず一定速度で前進する", () => {
    for (const t of [0, 2, 4, 6, 8, 10, 11.5]) {
      const s = filmState(t, 90);
      expect(s.camera).toEqual([0, 0.6, 18 - 0.08 * t]);
      expect(s.look).toEqual([0, 0.6, 0]);
      expect(s.energy).toBe(0.35);
    }
  });
  it("全フレームで点・高さ・角度・定義域が一致する", () => {
    for (const duration of [90, 30])
      for (let frame = 0; frame < duration * 24; frame++) {
        const s = filmState(frame / 24, duration);
        expect(s.theta).toBeGreaterThanOrEqual(0);
        expect(s.theta).toBeLessThan(360);
        expect(s.point.x * s.point.x + s.point.y * s.point.y).toBeCloseTo(
          1,
          12,
        );
        expect(s.point.y).toBeCloseTo(Math.sin((s.theta * Math.PI) / 180), 12);
        expect(
          [...s.camera, ...s.look, s.k, s.energy].every(Number.isFinite),
        ).toBe(true);
        s.hits.forEach((p) => {
          expect(p.x * p.x + p.y * p.y).toBeCloseTo(1, 12);
          expect(p.y).toBe(s.k);
        });
        if (s.triangle) {
          expect(Math.abs(s.point.x)).toBeGreaterThan(1e-10);
          expect(Math.abs(s.point.y)).toBeGreaterThan(1e-10);
        }
      }
  });
  it("参考問題の3解を流用せず、この式の4解だけを使う", () => {
    expect(SOLUTIONS).toEqual([0, 180, 210, 330]);
    SOLUTIONS.forEach((a) => expect(residual(a)).toBeCloseTo(0, 12));
    expect(filmState(89).known).toEqual(SOLUTIONS);
    EVENTS.forEach(([, a]) => expect(residual(a)).toBeCloseTo(0, 12));
  });
  it("高さ0と−1/2はそれぞれ2つの交点", () => {
    expect(intersections(0)).toEqual([
      { x: 1, y: 0, deg: 0, allowed: true },
      { x: -1, y: 0, deg: 180, allowed: true },
    ]);
    expect(intersections(-0.5)).toHaveLength(2);
    expect(intersections(1)).toHaveLength(1);
    expect(intersections(-1)).toHaveLength(1);
    expect(intersections(1.01)).toHaveLength(0);
    expect(intersections(NaN)).toHaveLength(0);
  });
  it("伸びる線が円に触れる時点から交点を表示する", () => {
    expect(filmState(LINE_HIT_TIMES.left - 1e-4).hits).toHaveLength(0);
    expect(filmState(LINE_HIT_TIMES.left + 1e-4).hits).toHaveLength(1);
    expect(filmState(LINE_HIT_TIMES.right + 1e-4).hits).toHaveLength(2);
  });
  it("第3・第4象限の点と直角三角形は正しい符号を持つ", () => {
    const a = filmState(52),
      b = filmState(64);
    expect(a.theta).toBe(210);
    expect(b.theta).toBe(330);
    expect(a.point.x).toBeLessThan(0);
    expect(b.point.x).toBeGreaterThan(0);
    expect(a.point.y).toBeCloseTo(-0.5, 12);
    expect(b.point.y).toBeCloseTo(-0.5, 12);
    expect(a.triangle).toBe(true);
    expect(b.triangle).toBe(true);
  });
  it("x軸上と270°では三角形を正しく退化させる", () => {
    expect(filmState(49).triangle).toBe(false);
    const a = filmState(60.5);
    expect(a.theta).toBe(270);
    expect(a.point.x).toBe(0);
    expect(a.triangle).toBe(false);
  });
  it("30秒は場面ごとに再編集し、同じ数学状態を再現する", () => {
    expect(shortTime(0)).toBe(0);
    expect(shortTime(30)).toBe(90);
    for (const t of [0, 8, 12, 18, 25, 35, 43, 52, 60.5, 64, 70, 80, 89, 90])
      expect(shortTime(rawTime(t, 30))).toBeCloseTo(t, 10);
    for (const duration of [90, 30])
      for (const t of [0, 1, 3, 8, 12, 18, 24, 29])
        expect(filmCaption(t, duration)).toBeTruthy();
  });
  it("4つの角を正確な弧度法で表示する", () => {
    expect(SOLUTIONS.map(piLatex)).toEqual([
      "0",
      "\\pi",
      "\\frac{7\\pi}{6}",
      "\\frac{11\\pi}{6}",
    ]);
    expect(pointAt(360)).toEqual(pointAt(0));
  });
});
