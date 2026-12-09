import { describe, it, expect } from "vitest";
import {
  TAU,
  roots,
  point,
  residual,
  factor,
  inDomain,
  isRoot,
  clampTheta,
} from "../src/math.mjs";
import katex from "katex";
import { readFileSync } from "node:fs";
describe("三角方程式の数学", () => {
  it("4つの解は範囲内で元の式を0にする", () => {
    expect(roots).toHaveLength(4);
    roots.forEach((t) => {
      expect(inDomain(t)).toBe(true);
      expect(isRoot(t)).toBe(true);
      expect(residual(t)).toBeCloseTo(0, 12);
    });
  });
  it("因数分解は全区間で元の式と等しい", () => {
    for (let i = 0; i <= 1000; i++) {
      const t = (TAU * i) / 1000;
      expect(factor(t)).toBeCloseTo(residual(t), 12);
    }
  });
  it("単位円・波の高さはsinで一致する", () => {
    for (const t of [...roots, 0.7, 2, 4.5, 6]) {
      const p = point(t);
      expect(p.x * p.x + p.y * p.y).toBeCloseTo(1, 12);
      expect(p.y).toBeCloseTo(Math.sin(t), 12);
    }
  });
  it("高さの2条件はそれぞれ2つの解を持つ", () => {
    expect(roots.filter((t) => Math.abs(Math.sin(t)) < 1e-10)).toHaveLength(2);
    expect(
      roots.filter((t) => Math.abs(Math.sin(t) + 0.5) < 1e-10),
    ).toHaveLength(2);
  });
  it("2πは式を0にするが、範囲には含まれない", () => {
    expect(residual(TAU)).toBeCloseTo(0, 12);
    expect(inDomain(TAU)).toBe(false);
    expect(isRoot(TAU)).toBe(false);
    expect(isRoot(0)).toBe(true);
    expect(inDomain(-0.1)).toBe(false);
    expect(inDomain(NaN)).toBe(false);
  });
  it("操作と再生は2πの直前で止める", () => {
    expect(clampTheta(TAU)).toBeLessThan(TAU);
    expect(clampTheta(-1)).toBe(0);
    expect(clampTheta(NaN)).toBe(0);
  });
  it("基準角はπ/6", () => {
    expect(Math.PI + Math.PI / 6).toBeCloseTo(roots[2], 14);
    expect(TAU - Math.PI / 6).toBeCloseTo(roots[3], 14);
    expect(Math.sin(Math.PI / 6)).toBeCloseTo(0.5, 14);
  });
  it("表示したLaTeXがすべて解析できる", () => {
    const html = readFileSync(
      new URL("../index.html", import.meta.url),
      "utf8",
    );
    const tex = [...html.matchAll(/data-tex="([^"]+)"/g)].map((m) => m[1]);
    expect(tex.length).toBeGreaterThan(8);
    tex.forEach((t) =>
      expect(() =>
        katex.renderToString(t, { throwOnError: true, strict: "ignore" }),
      ).not.toThrow(),
    );
  });
});
