const slider = document.querySelector('#input-x');
const area = document.querySelector('#area');
const curves = document.querySelector('#curves');
const limit = 2 * Math.PI;
const left = 42;
const right = 458;
const top = 15;
const bottom = 228;
const sx = (value) => left + (value + limit) / (2 * limit) * (right - left);
const yScale = (low, high) => (value) => bottom - (value - low) / (high - low) * (bottom - top);
const ticks = [[-limit, '−2π'], [-Math.PI, '−π'], [0, '0'], [Math.PI, 'π'], [limit, '2π']];

function path(fn, y, start = -limit, end = limit) {
  return Array.from({ length: 161 }, (_, i) => {
    const t = start + (end - start) * i / 160;
    return (i ? 'L' : 'M') + sx(t).toFixed(2) + ',' + y(fn(t)).toFixed(2);
  }).join(' ');
}

function frame(y, levels, horizontal) {
  return `
    <g stroke="#263e49" stroke-width="1">
      ${ticks.map(([value]) => `<line x1="${sx(value)}" x2="${sx(value)}" y1="${top}" y2="${bottom}"/>`).join('')}
      ${levels.map(value => `<line x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}"/>`).join('')}
    </g>
    <path d="M${left},${y(0)}H${right} M${sx(0)},${top}V${bottom}" stroke="#75939f"/>
    <g fill="#cadce2" font-size="14" text-anchor="middle">
      ${ticks.map(([value, label]) => `<text x="${sx(value)}" y="249">${label}</text>`).join('')}
      ${levels.map(value => `<text x="21" y="${y(value) + 4}">${value}</text>`).join('')}
      <text x="474" y="249">${horizontal}</text>
    </g>`;
}

function point(x, value, y, color) {
  return `<circle cx="${sx(x)}" cy="${y(value)}" r="4.5" fill="${color}" stroke="#0a1820" stroke-width="1.4"/>`;
}

function draw() {
  const x = Number(slider.value);
  const f = (t) => (x - t) * Math.cos(t);
  const F = (u) => 1 - Math.cos(u);
  const low = Math.min(0, x);
  const high = Math.max(0, x);
  const zeros = [-1.5, -.5, .5, 1.5].map((n) => n * Math.PI).filter((t) => t > low && t < high);
  const breaks = [low, ...zeros, high];
  const domain = Math.abs(x) > 3 ? 13 : 10;
  const ya = yScale(-domain, domain);
  const yc = yScale(-1.28, 2.28);
  const sign = Math.sign(x);
  const integral = F(x);
  const gradient = Math.sin(x);
  let shading = '';
  for (let i = 1; i < breaks.length && sign; i += 1) {
    const start = breaks[i - 1];
    const end = breaks[i];
    const color = sign * f((start + end) / 2) > 0 ? '#8fddff' : '#ffa195';
    shading += `<path d="${path(f, ya, start, end)} L${sx(end)},${ya(0)} L${sx(start)},${ya(0)} Z" fill="${color}" fill-opacity=".48"/>`;
  }
  area.innerHTML = `${frame(ya, [-domain, 0, domain], 't')}
    ${shading}
    <path d="${path(f, ya)}" stroke="#e8f4f7" stroke-width="2" fill="none"/>
    ${point(x, 0, ya, '#ffda88')}`;
  const tangent = (u) => integral + gradient * (u - x);
  curves.innerHTML = `${frame(yc, [-1, 0, 1, 2], 'x')}
    <defs><clipPath id="plot"><rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}"/></clipPath></defs>
    <g clip-path="url(#plot)" fill="none" stroke-width="2.5">
      <path d="${path(F, yc)}" stroke="#ffda88"/>
      <path d="${path(Math.sin, yc)}" stroke="#8fddff"/>
      <path d="M${sx(-limit)},${yc(tangent(-limit))} L${sx(limit)},${yc(tangent(limit))}" stroke="#a7e7bb" stroke-dasharray="6 4"/>
      <line x1="${sx(x)}" x2="${sx(x)}" y1="${top}" y2="${bottom}" stroke="#75939f" stroke-dasharray="2 4"/>
      ${point(x, integral, yc, '#ffda88')}
      ${point(x, gradient, yc, '#8fddff')}
    </g>`;
  document.querySelector('#x-value').textContent = x.toFixed(2);
  document.querySelector('#values').textContent = `F(x) = ${integral.toFixed(3)} ／ 接線の傾き = F′(x) = ${gradient.toFixed(3)}`;
  document.querySelector('#orientation').textContent = sign < 0
    ? '0 → x（左向き）。グラフの高さと逆の符号で積分に寄与する。'
    : sign > 0 ? '0 → x（右向き）。グラフの高さと同じ符号で積分に寄与する。'
      : '積分区間の幅が 0 なので、積分値は 0。';
}

slider.addEventListener('input', draw);
draw();
