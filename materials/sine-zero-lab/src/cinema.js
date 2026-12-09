import katex from "katex";
import {
  filmState,
  filmCaption,
  pointAt,
  piLatex,
  smooth,
  clamp,
  REVEAL_TIMES,
  CUTS,
} from "./cinema-model.mjs";
import "./cinema.css";
const $ = (s, root = document) => root.querySelector(s);
function tex(el, value) {
  if (el.dataset.tex === value) return;
  el.innerHTML = katex.renderToString(value, {
    throwOnError: true,
    strict: "ignore",
  });
  el.dataset.tex = value;
}
const markup = `<div class="cinema-world"></div><div class="cinema-overlay">
<div class="cinema-kicker">SINE / ZERO LAB — 3D CINEMA</div><div class="cinema-scene"></div>
<div class="cinema-algebra"><span>2</span><span class="cinema-slot" data-power><span class="cinema-old"></span><span class="cinema-new"></span></span><span>+</span><span class="cinema-slot"><span class="cinema-old"></span><span class="cinema-new"></span></span><span>=0</span></div>
<div class="cinema-substitution"></div><div class="cinema-range"><span>高さ t</span><div><i></i></div><b>1</b><b>−1</b><output></output></div>
<div class="cinema-factor-main"></div><div class="cinema-factors"><div class="cinema-factor cinema-gold"><div data-factor-a></div><div class="cinema-factor-root" data-root-a></div></div><div class="cinema-factor cinema-purple"><div data-factor-b></div><div class="cinema-factor-root" data-root-b></div></div></div>
<div class="cinema-main-equation"></div><div class="cinema-height"></div><div class="cinema-count"></div><div class="cinema-point cinema-left"></div><div class="cinema-point cinema-right"></div><div class="cinema-triangle"></div>
<div class="cinema-conversions">${[0, 1, 2, 3].map((i) => `<div data-convert="${i}"><span class="cinema-degree"></span><span class="cinema-arrow">→</span><span class="cinema-radian"></span></div>`).join("")}</div>
<div class="cinema-domain"><span class="cinema-included">● 0 は含む</span><span class="cinema-excluded">○ 2π は含まない</span></div>
<div class="cinema-caption"></div><div class="cinema-progress"><i></i></div><div class="cinema-fade"></div></div>`;
export class Cinema {
  static async create(container, options = {}) {
    const { World } = await import("./cinema-world.js");
    return new Cinema(container, World, options);
  }
  constructor(container, World, { duration = 90, exporting = false } = {}) {
    this.container = container;
    this.duration = duration;
    this.exporting = exporting;
    container.classList.add("cinema-stage");
    container.classList.toggle("cinema-portrait", duration === 30);
    container.innerHTML = markup;
    this.world = new World($(".cinema-world", container), {
      exporting,
      portrait: duration === 30,
    });
    this.active = false;
    this.time = 0;
    this.last = 0;
    this.nodes = {};
    for (const c of [
      "algebra",
      "substitution",
      "range",
      "factor-main",
      "factors",
      "main-equation",
      "height",
      "count",
      "left",
      "right",
      "triangle",
      "conversions",
      "domain",
    ])
      this.nodes[c] = $(".cinema-" + c, container);
    [...container.querySelectorAll(".cinema-slot")].forEach((slot, i) => {
      tex($(".cinema-old", slot), i === 0 ? "\\sin^2\\theta" : "\\sin\\theta");
      tex($(".cinema-new", slot), i === 0 ? "t^2" : "t");
    });
    [0, 180, 210, 330].forEach((a, i) => {
      const el = $(`[data-convert="${i}"]`, container);
      tex($(".cinema-degree", el), `${a}^\\circ`);
      tex($(".cinema-radian", el), piLatex(a));
    });
  }
  setEdition(duration) {
    this.duration = duration;
    this.container.classList.toggle("cinema-portrait", duration === 30);
    this.world.portrait = duration === 30;
    this.world.resize();
  }
  render(raw) {
    this.time = clamp(raw, 0, this.duration);
    const s = filmState(this.time, this.duration);
    this.world.update(s, s.t);
    const { t, scene } = s;
    const node = this.nodes;
    this.container.classList.toggle("cinema-converting", scene === 4 && t < 83);
    Object.values(node).forEach((el) => (el.hidden = true));
    const show = (key) => (node[key].hidden = false);
    const math = (key, value) => {
      show(key);
      tex(node[key], value);
    };
    $(".cinema-scene", this.container).textContent =
      `0${scene + 1} / ${["sin θ を、高さ t へ", "因数分解で、2つの高さへ", "高さ0の、2つの交点", "高さ−1/2の、2つの交点", "4つの角を、弧度法へ"][scene]}`;
    const caption = $(".cinema-caption", this.container);
    const captionText = filmCaption(this.time, this.duration);
    if (caption.dataset.caption !== captionText) {
      caption.dataset.caption = captionText;
      const fractions = {
        "−1/2": "-\\frac{1}{2}",
        "7π/6": "\\frac{7\\pi}{6}",
        "11π/6": "\\frac{11\\pi}{6}",
      };
      caption.replaceChildren(
        ...captionText.split(/(−1\/2|11π\/6|7π\/6)/).map((part) => {
          if (!fractions[part]) return document.createTextNode(part);
          const fraction = document.createElement("span");
          tex(fraction, fractions[part]);
          return fraction;
        }),
      );
    }

    if (scene === 0) {
      show("algebra");
      node.algebra.style.top = `${36 - 17 * smooth((t - 2.5) / 4.5)}%`;
      node.algebra.style.opacity = smooth(t / 1.1);
      const p = smooth((t - 3) / 3);
      this.container.querySelectorAll(".cinema-slot").forEach((el) => {
        el.style.width = `${2.7 - 1.5 * p}em`;
        $(".cinema-old", el).style.cssText =
          `opacity:${1 - p};transform:translateY(${-26 * p}px) scale(${1 - 0.6 * p}) rotateY(${85 * p}deg)`;
        $(".cinema-new", el).style.cssText =
          `opacity:${p};transform:translateY(${28 * (1 - p)}px) scale(${0.35 + 0.65 * p})`;
      });
      if (t >= 6)
        math("substitution", "t=\\sin\\theta\\quad -1\\leqq t\\leqq1");
      if (t >= 7) {
        show("range");
        $(".cinema-range i", this.container).style.bottom =
          `${(s.point.y + 1) * 50}%`;
        $(".cinema-range output", this.container).textContent =
          `t ≈ ${s.point.y.toFixed(2)}`;
      }
    }
    if (scene === 1) {
      math("factor-main", t < 16 ? "2t^2+t=0" : "t(2t+1)=0");
      if (t >= 18) {
        show("factors");
        const p = smooth((t - 18) / 2);
        this.container.querySelectorAll(".cinema-factor").forEach((el, i) => {
          el.style.opacity = p;
          el.style.transform = `translateX(${(i ? 1 : -1) * (p - 1) * 40}%) rotateY(${(i ? 1 : -1) * (1 - p) * 35}deg)`;
        });
        tex($("[data-factor-a]", this.container), "t=0");
        tex($("[data-factor-b]", this.container), "2t+1=0");
        const back = smooth((t - 22) / 2);
        for (const key of ["a", "b"]) {
          const el = $(`[data-root-${key}]`, this.container);
          el.style.opacity = smooth((t - 20) / 1.5);
          tex(
            el,
            key === "a"
              ? back > 0.5
                ? "\\sin\\theta=0"
                : "t=0"
              : back > 0.5
                ? "\\sin\\theta=-\\frac12"
                : "t=-\\frac12",
          );
          el.style.transform = `translateY(${10 * (1 - back)}px)`;
        }
      }
    }
    if (scene === 2) {
      math(
        "main-equation",
        t < 33
          ? "\\sin\\theta=0"
          : t < 35
            ? "\\theta=0^\\circ"
            : t < 39
              ? "\\theta:\\ 0^\\circ\\longrightarrow180^\\circ"
              : "\\theta=0^\\circ,\\ 180^\\circ",
      );
      if (t >= 29) {
        math("height", "y=0");
        show("count");
        node.count.textContent = `交点 ${s.hits.length} 個`;
      }
      if (t >= 32) {
        math("left", "(-1,0)");
        math("right", "(1,0)");
        this.place("left", -1, 0, -150, 30);
        this.place("right", 1, 0, 22, 30);
      }
      if (t >= 33) math("triangle", "y=0\\quad\\text{半径は x 軸に重なる}");
    }
    if (scene === 3) {
      math(
        "main-equation",
        t < 47
          ? "\\sin\\theta=-\\frac12"
          : t < 49
            ? "\\text{基準角 }30^\\circ"
            : t < 52
              ? "180^\\circ+30^\\circ=210^\\circ"
              : t < 58
                ? "\\theta=210^\\circ"
                : t < 63
                  ? "\\theta:\\ 210^\\circ\\longrightarrow330^\\circ"
                  : "360^\\circ-30^\\circ=330^\\circ",
      );
      math("height", t < 47 ? `y\\approx ${s.k.toFixed(2)}` : "y=-\\frac12");
      show("count");
      node.count.textContent = `交点 ${s.hits.length} 個`;
      if (t >= 47) {
        math("left", "\\left(-\\frac{\\sqrt3}{2},-\\frac12\\right)");
        math("right", "\\left(\\frac{\\sqrt3}{2},-\\frac12\\right)");
        this.place("left", -Math.sqrt(3) / 2, -0.5, -190, 20);
        this.place("right", Math.sqrt(3) / 2, -0.5, 20, 20);
      }
      if (t >= 49)
        math(
          "triangle",
          !s.triangle
            ? Math.abs(s.point.x) < 1e-9
              ? "\\cos\\theta=0\\quad\\text{三角形は退化}"
              : "\\sin\\theta=0\\quad\\text{三角形は退化}"
            : (t >= 52 && t < 58) || t >= 63
              ? "\\text{斜辺 }1\\quad\\sin\\theta=-\\frac12\\quad\\text{基準角 }30^\\circ"
              : `\\sin\\theta\\approx ${s.point.y.toFixed(3)}`,
        );
    }
    if (scene === 4) {
      math(
        "main-equation",
        t < 79
          ? "0\\leqq\\theta<2\\pi"
          : "\\boxed{\\theta=0,\\ \\pi,\\ \\frac{7\\pi}{6},\\ \\frac{11\\pi}{6}}",
      );
      if (t < 83) {
        show("conversions");
        this.container.querySelectorAll("[data-convert]").forEach((el, i) => {
          const a = smooth((t - REVEAL_TIMES[i]) / 0.8),
            p = smooth((t - REVEAL_TIMES[i] - 1) / 1.5);
          el.style.opacity = a;
          $(".cinema-radian", el).style.cssText =
            `opacity:${p};transform:translateY(${20 * (1 - p)}px) scale(${0.5 + 0.5 * p})`;
          $(".cinema-arrow", el).style.opacity = p;
        });
      }
      if (t >= 83) show("domain");
    }
    $(".cinema-progress i", this.container).style.width =
      `${(this.time / this.duration) * 100}%`;
    const nearest = Math.min(...CUTS.slice(1, -1).map((x) => Math.abs(t - x)));
    $(".cinema-fade", this.container).style.opacity =
      1 - smooth(nearest / 0.28);
    const state = { ...s, world: this.world.snapshot() };
    window.__cinemaState = state;
    return state;
  }
  place(key, x, y, dx, dy) {
    const el = this.nodes[key],
      p = this.world.project(x, y),
      w = this.world.width,
      h = this.world.height,
      portrait = this.duration === 30;
    el.style.left = `${clamp(p.x + (portrait ? dx * 0.5 : dx), 12, w - el.offsetWidth - 12)}px`;
    el.style.top = `${clamp(p.y + dy, h * 0.27, h * 0.78)}px`;
  }
  play(onTime) {
    this.active = true;
    this.last = performance.now();
    const tick = (now) => {
      if (!this.active) return;
      this.time += Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.render(this.time);
      onTime?.(this.time);
      if (this.time >= this.duration) {
        this.active = false;
        return;
      }
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
  pause() {
    this.active = false;
    cancelAnimationFrame(this.frame);
  }
}
