import katex from "katex";
import "katex/dist/katex.min.css";
import "./style.css";
import "./cinema.css";
import {
  filmState,
  pointAt as pointDegrees,
  rawTime,
  CUTS,
  intersections as cinemaIntersections,
} from "./cinema-model.mjs";
import {
  TAU,
  roots,
  rootTex,
  residual,
  inDomain,
  point,
  chapters,
  clampTheta,
  isRoot,
} from "./math.mjs";
const $ = (s) => document.querySelector(s);
document
  .querySelectorAll("[data-tex]")
  .forEach((el) =>
    katex.render(el.dataset.tex, el, { throwOnError: true, strict: "ignore" }),
  );
let theta = 0.8,
  target = 0,
  playing = false,
  last = 0,
  trail = [],
  raf = 0,
  hintIndex = 0;
const canvas = $("#scene"),
  ctx = canvas.getContext("2d");
const reduced = () => $("#reduced").checked;
$("#reduced").checked = matchMedia("(prefers-reduced-motion: reduce)").matches;
function glow(x, y, col, r = 5) {
  if (!reduced()) {
    ctx.shadowColor = col;
    ctx.shadowBlur = 20;
  }
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
}
let filmCinema = null,
  liveCinema = false,
  lab3d = null,
  labView = "2d",
  labFrame = 0,
  labClock = 0,
  labLast = 0,
  labLastHit = -99,
  labWasMatch = false,
  labDirty = true;
function draw() {
  labDirty = true;
  const width = canvas.clientWidth;
  const narrow = width < 640;
  const W = narrow ? 640 : 1200,
    H = narrow ? 850 : 450;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(W * ratio);
  canvas.height = Math.round(H * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  canvas.style.aspectRatio = `${W}/${H}`;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#0b1728";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#1c3049";
  ctx.lineWidth = 1;
  for (let x = 20; x < W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 20; y < H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  const cx = narrow ? 320 : 265,
    cy = narrow ? 230 : 225,
    r = narrow ? 162 : 151,
    gx = narrow ? 65 : 625,
    gy = narrow ? 635 : 225,
    gw = narrow ? 510 : 515,
    gh = narrow ? 145 : 151;
  const font = narrow ? 20 : 17;
  ctx.font = `${font}px system-ui`;
  ctx.fillStyle = "#adc5df";
  ctx.fillText("単位円：点の高さが sin θ", 38, 35);
  ctx.fillText("y = sin θ", gx, narrow ? 452 : 35);
  ctx.strokeStyle = "#7c96b4";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r - 20, cy);
  ctx.lineTo(cx + r + 20, cy);
  ctx.moveTo(cx, cy - r - 20);
  ctx.lineTo(cx, cy + r + 20);
  ctx.stroke();
  for (const v of [-1, -0.5, 0, 0.5, 1]) {
    const y = gy - gh * v;
    ctx.strokeStyle = v === 0 ? "#8ba1b9" : "#263e58";
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + gw, y);
    ctx.stroke();
    ctx.fillStyle = "#91abc7";
    ctx.fillText(String(v), gx - 43, y + 6);
  }
  [
    [0, "0"],
    [Math.PI / 2, "π/2"],
    [Math.PI, "π"],
    [(3 * Math.PI) / 2, "3π/2"],
    [TAU, "2π"],
  ].forEach(([a, label]) => {
    const x = gx + (gw * a) / TAU;
    ctx.strokeStyle = "#263e58";
    ctx.beginPath();
    ctx.moveTo(x, gy - gh);
    ctx.lineTo(x, gy + gh);
    ctx.stroke();
    ctx.fillStyle = "#91abc7";
    ctx.textAlign = "center";
    ctx.fillText(label, x, gy + gh + 29);
  });
  ctx.textAlign = "left";
  ctx.strokeStyle = "#71d9ff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * TAU;
    const x = gx + (gw * i) / 240,
      y = gy - gh * Math.sin(a);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = target === 0 ? "#79edb9" : "#bc9cff";
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(cx - r - 20, cy - r * target);
  ctx.lineTo(cx + r + 20, cy - r * target);
  ctx.moveTo(gx, gy - gh * target);
  ctx.lineTo(gx + gw, gy - gh * target);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fillText(
    target === 0 ? "高さ 0" : "高さ −1/2",
    cx - r,
    cy - r * target - 14,
  );
  const p = point(theta),
    px = cx + r * p.x,
    py = cy - r * p.y,
    wx = gx + (gw * theta) / TAU,
    wy = gy - gh * p.y;
  if (!reduced() && trail.length > 1) {
    ctx.strokeStyle = "#407d99";
    ctx.lineWidth = 5;
    ctx.beginPath();
    trail.forEach((t, i) => {
      const p = point(t);
      i
        ? ctx.lineTo(cx + r * p.x, cy - r * p.y)
        : ctx.moveTo(cx + r * p.x, cy - r * p.y);
    });
    ctx.stroke();
  }
  ctx.strokeStyle = "#70dbff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, py);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px, cy);
  if (!narrow) {
    ctx.moveTo(px, py);
    ctx.lineTo(wx, wy);
  }
  ctx.moveTo(wx, gy);
  ctx.lineTo(wx, wy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cx, cy, 35, -theta, 0);
  ctx.stroke();
  glow(px, py, "#70dbff");
  glow(wx, wy, "#70dbff");
  if ($("#show-answers").checked) {
    roots.forEach((a, i) => {
      const x = cx + r * Math.cos(a),
        y = cy - r * Math.sin(a);
      glow(x, y, "#ffd47f", 6);
      glow(gx + (gw * a) / TAU, gy - gh * Math.sin(a), "#ffd47f", 6);
      ctx.fillStyle = "#ffd47f";
      const labels = ["0", "π", "7π/6", "11π/6"];
      ctx.textAlign = Math.cos(a) > 0 ? "left" : "right";
      ctx.fillText(labels[i], x + (Math.cos(a) > 0 ? 15 : -15), y + 7);
      ctx.textAlign = "left";
    });
    ctx.strokeStyle = "#ffad84";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 63, (-7 * Math.PI) / 6, -Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 63, -TAU, (-11 * Math.PI) / 6);
    ctx.stroke();
    ctx.fillStyle = "#ffad84";
    ctx.fillText("π/6", cx - 95, cy + 37);
    ctx.fillText("π/6", cx + 70, cy + 37);
  }
  // Endpoint glyphs encode the half-open interval in theta-space.
  ctx.fillStyle = "#0b1728";
  ctx.strokeStyle = "#ff91a7";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(gx + gw, gy, 7, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffabb8";
  ctx.textAlign = "right";
  ctx.fillText("2π は含まない", gx + gw, gy - 21);
  ctx.textAlign = "left";
  ctx.fillStyle = "#97b4cf";
  ctx.fillText("θ", gx + gw + 22, gy + gh + 29);
  $("#angle").textContent =
    `${(theta / Math.PI).toFixed(4)}π / ${((theta * 180) / Math.PI).toFixed(1)}°`;
  const f = residual(theta);
  $("#sin-value").textContent = Math.sin(theta).toFixed(4);
  $("#second-value").textContent = (2 * Math.sin(theta) + 1).toFixed(4);
  $("#result-value").textContent =
    Math.abs(f) < 1e-10
      ? "0（解）"
      : Math.abs(f) < 0.00005
        ? f.toExponential(2)
        : f.toFixed(4);
  $("#result-value").style.color = isRoot(theta) ? "#ffd47f" : "#dbeafa";
  $("#status").textContent = isRoot(theta)
    ? "元の式の値が0です。この角は範囲内の解です。"
    : "円の高さと正弦グラフの高さは同じです。2つの因数のどちらが0になるか調べよう。";
}
function move(t) {
  theta = clampTheta(t);
  $("#theta").value = theta;
  if (!reduced()) trail.push(theta);
  if (trail.length > 100) trail.shift();
  draw();
}
function stop() {
  playing = false;
  cancelAnimationFrame(raf);
  $("#play").textContent = "▶ 回転する";
}
function animate(now) {
  if (!playing) return;
  const dt = Math.min((now - last) / 1000, 0.06);
  last = now;
  const next = theta + dt * Number($("#speed").value);
  move(next);
  if (next >= TAU - 1e-6) {
    stop();
    $("#status").textContent =
      "2π は範囲外なので、その直前で停止しました。0に戻して再生できます。";
    return;
  }
  raf = requestAnimationFrame(animate);
}
$("#play").onclick = () => {
  if (playing) {
    stop();
    return;
  }
  if (theta >= TAU - 1e-6) {
    trail = [];
    move(0);
  }
  playing = true;
  last = performance.now();
  $("#play").textContent = "Ⅱ 一時停止";
  raf = requestAnimationFrame(animate);
};
$("#theta").oninput = (e) => {
  stop();
  trail = [];
  move(Number(e.target.value));
};
$("#back").onclick = () => {
  stop();
  move(theta - Math.PI / 180);
};
$("#forward").onclick = () => {
  stop();
  move(theta + Math.PI / 180);
};
$("#show-answers").onchange = () => {
  $("#root-buttons").hidden = !$("#show-answers").checked;
  draw();
};
$("#reduced").onchange = () => {
  trail = [];
  draw();
};
roots.forEach((a, i) => {
  const button = document.createElement("button");
  button.setAttribute("aria-label", `解${i + 1}へ移動`);
  katex.render(`\\theta=${rootTex[i]}`, button);
  button.onclick = () => {
    stop();
    trail = [];
    move(a);
  };
  $("#root-buttons").appendChild(button);
});
document.querySelectorAll("[data-target]").forEach(
  (button) =>
    (button.onclick = () => {
      target = Number(button.dataset.target);
      document
        .querySelectorAll("[data-target]")
        .forEach((b) => b.classList.toggle("active", b === button));
      draw();
    }),
);
const video = $("#video");
let duration = 90;
function mode(id) {
  stop();
  video.pause();
  filmCinema?.pause();
  liveCinema = false;
  $("#cinema-stage").hidden = true;
  $("#cinema-controls").hidden = true;
  $("#return-video").hidden = true;
  video.hidden = false;
  document.querySelectorAll("[data-mode]").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === id);
    b.setAttribute("aria-pressed", String(b.dataset.mode === id));
  });
  $("#explore").hidden = id !== "explore";
  $("#film").hidden = id === "explore";
  if (id === "explore") {
    draw();
    if (labView === "3d" && lab3d) startLabLoop();
    return;
  }
  cancelAnimationFrame(labFrame);
  duration = Number(id);
  video.src = `../../media/sine-zero-lab/sine-equation-${duration}s.mp4?v=zero-cinema-v4`;
  $("#film").classList.toggle("film-portrait", duration === 30);
  video.poster = `../../media/sine-zero-lab/poster-${duration}s.jpg?v=zero-cinema-v4`;
  $("#download-film").href = video.src;
  $("#film-heading").textContent =
    duration === 90
      ? "90秒で、考え方から理解する。"
      : "30秒で、解き方を思い出す。";
  $("#chapters").replaceChildren();
  [
    { at: 0, title: "高さをtに置く" },
    { at: 12, title: "因数分解" },
    { at: 25, title: "高さ0の2点" },
    { at: 43, title: "高さ−1/2の2点" },
    { at: 70, title: "4つの解と範囲" },
  ].forEach((ch) => {
    const b = document.createElement("button");
    const t = rawTime(ch.at, duration);
    b.textContent = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")} ${ch.title}`;
    b.onclick = () => {
      if (liveCinema) {
        filmCinema.pause();
        filmCinema.render(t);
        updateCinemaClock(t);
      } else {
        video.play().catch(() => {});
        if (video.readyState >= 1) video.currentTime = t;
        else
          video.addEventListener(
            "loadedmetadata",
            () => {
              video.currentTime = t;
            },
            { once: true },
          );
      }
    };
    $("#chapters").appendChild(b);
  });
}
document
  .querySelectorAll("[data-mode]")
  .forEach((b) => (b.onclick = () => mode(b.dataset.mode)));
$("#check-prediction").onclick = () => {
  const choice = $("input[name=prediction]:checked");
  $("#prediction-result").textContent = choice
    ? `「${choice.value}個」と予想しました。2つの高さを調べ、解の表示で確かめよう。`
    : "まず解の個数を選んでください。";
};
const hints = [
  "共通する sin θ でくくろう。0になる因数はどちら？",
  "高さ0は2点。高さ−1/2も2点。後者の基準角はπ/6。",
  "π＋π/6、2π−π/6を計算し、範囲内の角だけを合わせよう。",
];
$("#hint").onclick = () => {
  $("#hint-text").textContent = hints[Math.min(hintIndex++, 2)];
};
$("#reveal").onclick = () => {
  $("#explanation").hidden = false;
  $("#show-answers").checked = true;
  $("#root-buttons").hidden = false;
  $("#reveal").textContent = "解説を表示中";
  draw();
};
$("#check-endpoint").onclick = () => {
  $("#endpoint-result").textContent =
    $("#endpoint").value === "no"
      ? "正解。2πは元の式を0にしますが、θ < 2π の条件を満たしません。"
      : $("#endpoint").value
        ? "同じ円上の点でも、2πは指定範囲外です。0と区別しよう。"
        : "選択肢を選んでください。";
};
$("#teacher").onclick = () => {
  $("#teacher-notes").hidden = !$("#teacher-notes").hidden;
};
$("#reset").onclick = () => {
  stop();
  chooseView("2d");
  labClock = 0;
  labLastHit = -99;
  labWasMatch = false;
  if (lab3d) lab3d.lastView = "";
  target = 0;
  hintIndex = 0;
  trail = [];
  $("#show-answers").checked = false;
  $("#root-buttons").hidden = true;
  $("#explanation").hidden = true;
  $("#reveal").textContent = "解説と4つの解を表示";
  $("#hint-text").textContent = "";
  document
    .querySelectorAll("[data-target]")
    .forEach((b) => b.classList.toggle("active", b.dataset.target === "0"));
  move(0.8);
  mode("90");
  scrollTo({ top: 0, behavior: reduced() ? "instant" : "smooth" });
};
new ResizeObserver(() => {
  if (!$("#explore").hidden) draw();
}).observe(canvas.parentElement);
move(0.8);
mode("90");

function updateCinemaClock(t) {
  $("#cinema-seek").max = duration;
  $("#cinema-seek").value = t;
  const stamp = (t) =>
    `${Math.floor(t / 60)
      .toString()
      .padStart(2, "0")}:${Math.floor(t % 60)
      .toString()
      .padStart(2, "0")}`;
  $("#cinema-clock").textContent = `${stamp(t)} / ${stamp(duration)}`;
}
async function activateCinema({ exporting = false, start = 0 } = {}) {
  stop();
  video.pause();
  video.hidden = true;
  liveCinema = true;
  $("#cinema-stage").hidden = false;
  $("#return-video").hidden = false;
  $("#cinema-controls").hidden = false;
  try {
    const { Cinema } = await import("./cinema.js");
    if (!filmCinema)
      filmCinema = await Cinema.create($("#cinema-stage"), {
        duration,
        exporting,
      });
    else filmCinema.setEdition(duration);
    filmCinema.world.resize();
    filmCinema.render(start);
    updateCinemaClock(start);
    $("#cinema-feedback").textContent =
      "3Dライブ再生中（無音）。停止・シークでき、音楽付きはMP4で再生できます。";
    return filmCinema;
  } catch (error) {
    $("#cinema-feedback").textContent =
      "この端末では3Dを開始できません。MP4で同じ映画を再生できます。";
    video.hidden = false;
    $("#cinema-stage").hidden = true;
    liveCinema = false;
    if (exporting) throw error;
  }
}
$("#live-cinema").onclick = async () => {
  $("#live-cinema").disabled = true;
  try {
    const film = await activateCinema();
    film?.play(updateCinemaClock);
  } finally {
    $("#live-cinema").disabled = false;
  }
};
$("#return-video").onclick = () => mode(String(duration));
$("#cinema-play").onclick = () => {
  if (filmCinema) {
    if (filmCinema.time >= duration) filmCinema.time = 0;
    filmCinema.play(updateCinemaClock);
  }
};
$("#cinema-pause").onclick = () => filmCinema?.pause();
$("#cinema-restart").onclick = () => {
  if (filmCinema) {
    filmCinema.time = 0;
    filmCinema.render(0);
    filmCinema.play(updateCinemaClock);
  }
};
$("#cinema-seek").oninput = (e) => {
  filmCinema?.pause();
  filmCinema?.render(+e.target.value);
  updateCinemaClock(+e.target.value);
};
async function chooseView(view) {
  labView = view;
  $("#lab-2d").setAttribute("aria-pressed", String(view === "2d"));
  $("#lab-3d").setAttribute("aria-pressed", String(view === "3d"));
  $(".canvas-wrap").hidden = view === "3d";
  $("#lab-3d-wrap").hidden = view !== "3d";
  cancelAnimationFrame(labFrame);
  if (view === "2d") {
    draw();
    $("#lab-view-help").textContent = "円の高さと波を同時に見る";
    return;
  }
  try {
    if (!lab3d) {
      const { World } = await import("./cinema-world.js");
      lab3d = new World($("#lab-3d-world"));
      lab3d.controls.addEventListener("change", () => (labDirty = true));
      roots.forEach((a, i) => {
        const label = document.createElement("span");
        label.dataset.root = i;
        katex.render(rootTex[i], label, { throwOnError: true });
        $("#lab-3d-labels").append(label);
      });
    }
    lab3d.resize();
    labDirty = true;
    startLabLoop();
    $("#lab-view-help").textContent =
      "ドラッグ／指で回転、ホイール／ピンチで拡大";
  } catch (error) {
    $("#lab-view-help").textContent =
      "3Dを開始できません。2Dで探究を続けられます。";
    labView = "2d";
    $("#lab-3d-wrap").hidden = true;
    $(".canvas-wrap").hidden = false;
    $("#lab-2d").setAttribute("aria-pressed", "true");
    $("#lab-3d").setAttribute("aria-pressed", "false");
  }
}
function startLabLoop() {
  if (!lab3d) return;
  cancelAnimationFrame(labFrame);
  labLast = performance.now();
  let lastRender = -99;
  const tick = (now) => {
    if (labView !== "3d" || $("#explore").hidden) return;
    const dt = Math.min((now - labLast) / 1000, 0.1);
    labLast = now;
    if (!reduced()) labClock += dt;
    if (now - lastRender > 33 && (labDirty || playing || !reduced())) {
      const match = Math.abs(Math.sin(theta) - target) < 1e-8;
      if (match && !labWasMatch) labLastHit = labClock;
      labWasMatch = match;
      const s = {
        ...filmState(52),
        theta: (theta * 180) / Math.PI,
        point: point(theta),
        k: target,
        hits: cinemaIntersections(target),
        color: target === 0 ? "gold" : "purple",
        energy: match ? 1.2 : 0.35,
      };
      lab3d.controls.enableDamping = !reduced();
      lab3d.update(s, labClock, {
        lab: true,
        view: "3d",
        reveal: $("#show-answers").checked ? 3 : 0,
        hitTime: labLastHit,
        reduced: reduced(),
      });
      $("#lab-3d-labels").hidden = !$("#show-answers").checked;
      $("#lab-3d-labels")
        .querySelectorAll("span")
        .forEach((el, i) => {
          const p = point(roots[i]),
            projected = lab3d.project(p.x, p.y);
          el.style.left = `${Math.max(4, Math.min(lab3d.width - el.offsetWidth - 4, projected.x + (p.x > 0 ? 14 : -el.offsetWidth - 14)))}px`;
          el.style.top = `${Math.max(4, Math.min(lab3d.height - 30, projected.y + 14))}px`;
        });
      window.__lab3d = {
        theta,
        sin: Math.sin(theta),
        target,
        world: lab3d.snapshot(),
      };
      labDirty = false;
      lastRender = now;
    }
    labFrame = requestAnimationFrame(tick);
  };
  labFrame = requestAnimationFrame(tick);
}
$("#lab-2d").onclick = () => chooseView("2d");
$("#lab-3d").onclick = () => chooseView("3d");
const renderParams = new URLSearchParams(location.search);
if (renderParams.has("export")) {
  duration = renderParams.get("duration") === "30" ? 30 : 90;
  mode(String(duration));
  document.body.classList.add("cinema-export");
  await document.fonts.ready;
  const film = await activateCinema({ exporting: true, start: 0 });
  video.removeAttribute("src");
  video.load();
  window.seekFilm = (t) => film.render(t);
  window.filmReady = true;
}
