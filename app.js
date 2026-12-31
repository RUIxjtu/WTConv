'use strict';
const $ = (id) => document.getElementById(id);
const ctx = (id) => $(id).getContext('2d');
const peak = new Image();
let level = 2,
  focal = [0.44, 0.35];
const cover = $('cover'),
  c = ctx('cover'),
  lime = '#d5ff68';
function line(g, points, color, width = 2) {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function grid(g, x, y, size, n, color, width) {
  for (let i = 0; i <= n; i++) {
    const u = (i * size) / n;
    line(
      g,
      [
        [x + u, y],
        [x + u, y + size],
      ],
      color,
      width,
    );
    line(
      g,
      [
        [x, y + u],
        [x + size, y + u],
      ],
      color,
      width,
    );
  }
}
function hero() {
  if (!peak.naturalWidth) return;
  const m = 2 ** level,
    side = 3 * m;
  c.drawImage(peak, 0, 0, 1200, 820);
  // One display cell represents one sample of a 150 x 102 reference grid.
  const step = m * 8,
    s = side * 8;
  const ox =
    Math.min(Math.floor((1200 - s) / step), Math.max(0, Math.round((focal[0] * 1200 - s / 2) / step))) * step;
  const oy =
    Math.min(Math.floor((816 - s) / step), Math.max(0, Math.round((focal[1] * 820 - s / 2) / step))) * step;
  const right = ox + s / 2 < 600,
    zx = right ? 856 : 48,
    zy = 466,
    w = 296;
  const source = c.getImageData(ox, oy, s, s).data;
  const ax = right ? ox + s : ox,
    bx = right ? zx : zx + w;
  c.setLineDash([8, 7]);
  line(
    c,
    [
      [ax, oy],
      [bx, zy],
    ],
    lime,
    2,
  );
  line(
    c,
    [
      [ax, oy + s],
      [bx, zy + w],
    ],
    lime,
    2,
  );
  c.setLineDash([]);
  c.fillStyle = '#d5ff681c';
  c.fillRect(ox, oy, s, s);
  grid(c, ox, oy, s, 3, lime, 2);
  c.strokeStyle = lime;
  c.lineWidth = 4;
  c.strokeRect(ox, oy, s, s);
  for (let i = 0; i < side; i++)
    for (let j = 0; j < side; j++) {
      const rgb = [0, 0, 0];
      for (let a = 0; a < 8; a++)
        for (let b = 0; b < 8; b++) {
          const idx = ((i * 8 + a) * s + j * 8 + b) * 4;
          for (let k = 0; k < 3; k++) rgb[k] += source[idx + k] / 64;
        }
      c.fillStyle = 'rgb(' + rgb.join(',') + ')';
      c.fillRect(zx + (j * w) / side, zy + (i * w) / side, w / side + 1, w / side + 1);
    }
  grid(c, zx, zy, w, side, 'rgba(255,255,255,.23)', 1);
  grid(c, zx, zy, w, 3, lime, 3);
  c.fillStyle = lime;
  c.fillRect(zx - 1, zy - 44, w + 2, 44);
  c.fillStyle = '#112340';
  c.font = 'bold 23px monospace';
  c.fillText('3 × 3    /    L' + level, zx + 23, zy - 14);
  c.fillStyle = 'white';
  c.font = '23px monospace';
  c.fillText('×  ' + side + ' PX', right ? 46 : 1008, 760);
}
function updateLevel(n) {
  level = n;
  $('explain').textContent = n
    ? '每个低频系数对应输入上的 ' + 2 ** n + ' × ' + 2 ** n + ' 个位置。'
    : '直接在原始特征图上做 3 × 3 卷积。';
  document.querySelectorAll('.steps button').forEach((b, i) => b.setAttribute('aria-pressed', n === i));
  [...$('levels').children].forEach((b, i) => {
    b.classList.toggle('active', n === i);
    b.setAttribute('aria-pressed', i === n);
  });
  const a = 3 * 2 ** n;
  $('area').textContent = a + ' × ' + a;
  $('exp').textContent = $('level').textContent = n;
  $('span').textContent = a;
  $('weights').textContent = 9 * (4 * n + 1);
  hero();
  const g = ctx('diagram');
  g.clearRect(0, 0, 1440, 380);
  for (let i = 0; i < 4; i++) {
    const size = 288 - 48 * i,
      x = 180 + i * 360 - size / 2,
      y = 182 - size / 2,
      count = 32 / 2 ** i;
    const r = 3 * 2 ** Math.max(n - i, 0),
      focus = (size * r) / count;
    g.fillStyle = i <= n ? '#f1f6ff' : '#fafbfc';
    g.fillRect(x, y, size, size);
    grid(g, x, y, size, count, '#c8d3e8', 1.2);
    if (i <= n) {
      const start = Math.floor((32 / 2 ** n - 3) / 2) * 2 ** (n - i);
      const u = x + (size * start) / count,
        v = y + (size * start) / count;
      g.fillStyle = i === n ? '#2756ef' : '#b5ceff';
      g.fillRect(u, v, focus, focus);
      grid(g, u, v, focus, r, i === n ? 'white' : '#759cff', 1);
      g.strokeStyle = '#2756ef';
      g.lineWidth = 3;
      g.strokeRect(u, v, focus, focus);
    }
    if (i !== 3) {
      const p = 360 * (i + 1) + 9;
      line(
        g,
        [
          [p - 20, 182],
          [p + 20, 182],
          [p + 10, 172],
          [p + 20, 182],
          [p + 10, 192],
        ],
        i < n ? '#2856ee' : '#ced6e4',
        3,
      );
    }
  }
}
let timer;
function stop() {
  clearInterval(timer);
  timer = null;
  $('play').textContent = '▷　播放分解过程';
}
function pick(i) {
  stop();
  updateLevel(i);
}
document.querySelectorAll('#levels button, .steps button').forEach((b, i) => (b.onclick = () => pick(i % 4)));
$('diagram').onclick = (e) => pick(Math.min(3, Math.floor((4 * e.offsetX) / $('diagram').clientWidth)));
$('play').onclick = () => {
  if (timer) {
    stop();
    return;
  }
  updateLevel(0);
  $('play').textContent = 'Ⅱ　暂停';
  timer = setInterval(() => {
    updateLevel(level + 1);
    if (level === 3) stop();
  }, 1300);
};
function move(e) {
  const r = cover.getBoundingClientRect();
  focal = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  hero();
}
cover.onpointermove = move;
cover.onpointerdown = move;
updateLevel(level);

// Orthonormal Haar transform, RGB channels processed independently.
const N = 384,
  names = ['LL', 'LH', 'HL', 'HH'],
  enabled = [true, true, true, true];
let original, levels;
const cards = names.map((name, i) => {
  const b = document.createElement('button');
  b.innerHTML = '<canvas width="192" height="192"></canvas><span></span>';
  b.onclick = () => {
    enabled[i] = !enabled[i];
    reconstruct();
  };
  $('bands').append(b);
  return b;
});
function transform() {
  if (!original) return;
  let prev = original,
    n = N;
  levels = [];
  $('depthLabel').textContent = $('depth').value;
  while (levels.length < Number($('depth').value)) {
    const m = n / 2,
      bands = names.map(() => new Float32Array(m * m * 3));
    for (let y = 0; y < m; y++)
      for (let x = 0; x < m; x++)
        for (let k = 0; k < 3; k++) {
          const p = (2 * y * n + 2 * x) * 3 + k,
            q = (y * m + x) * 3 + k;
          const a = prev[p],
            b = prev[p + 3],
            d = prev[p + n * 3],
            e = prev[p + n * 3 + 3];
          bands[0][q] = (a + b + d + e) / 2;
          bands[1][q] = (a - b + d - e) / 2;
          bands[2][q] = (a + b - d - e) / 2;
          bands[3][q] = (a - b - d + e) / 2;
        }
    levels.push(bands);
    prev = bands[0];
    n = m;
  }
  const last = levels.at(-1);
  cards.forEach((button, i) => {
    const g = button.firstChild.getContext('2d'),
      data = g.createImageData(192, 192);
    for (let y = 0; y < 192; y++)
      for (let x = 0; x < 192; x++) {
        const p = (y * 192 + x) * 4,
          q = (Math.floor((y * n) / 192) * n + Math.floor((x * n) / 192)) * 3;
        for (let k = 0; k < 3; k++) {
          const value = last[i][q + k] / 2 ** levels.length;
          data.data[p + k] = i ? 128 + value * 5 : value;
        }
        data.data[p + 3] = 255;
      }
    g.putImageData(data, 0, 0);
  });
  reconstruct();
}
function reconstruct() {
  if (!levels) return;
  cards.forEach((b, i) => {
    b.setAttribute('aria-pressed', enabled[i]);
    b.lastChild.textContent = (enabled[i] ? '✓ ' : '+ ') + names[i];
  });
  let low = levels.at(-1)[0];
  if (!enabled[0]) low = new Float32Array(low.length);
  let n = N / 2 ** levels.length;
  for (let l = levels.length - 1; l >= 0; l--) {
    const out = new Float32Array(12 * n * n),
      bands = levels[l];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        for (let k = 0; k < 3; k++) {
          const q = (y * n + x) * 3 + k,
            p = (4 * y * n + 2 * x) * 3 + k;
          const a = low[q],
            b = enabled[1] ? bands[1][q] : 0,
            d = enabled[2] ? bands[2][q] : 0,
            e = enabled[3] ? bands[3][q] : 0;
          out[p] = (a + b + d + e) / 2;
          out[p + 3] = (a - b + d - e) / 2;
          out[p + 6 * n] = (a + b - d - e) / 2;
          out[p + 6 * n + 3] = (a - b - d + e) / 2;
        }
    low = out;
    n *= 2;
  }
  const g = ctx('recon'),
    image = g.createImageData(N, N);
  let mse = 0;
  for (let i = 0; i < low.length; i++) {
    const p = Math.floor(i / 3) * 4;
    image.data[p + (i % 3)] = low[i];
    image.data[p + 3] = 255;
    mse += (image.data[p + (i % 3)] - original[i]) ** 2;
  }
  g.putImageData(image, 0, 0);
  $('psnr').textContent = mse
    ? 'PSNR ' + (10 * Math.log10((255 ** 2 * low.length) / mse)).toFixed(2) + ' dB'
    : '无损还原';
}
function loadSource(img) {
  const s = Math.min(img.width, img.height),
    g = ctx('orig');
  g.fillStyle = 'white';
  g.fillRect(0, 0, N, N);
  g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, N, N);
  original = Float32Array.from(g.getImageData(0, 0, N, N).data.filter((v, i) => i % 4 !== 3));
  enabled.fill(true);
  transform();
}
$('depth').oninput = transform;
$('choose').onclick = () => $('file').click();
$('lowonly').onclick = () => {
  enabled.fill(false);
  enabled[0] = true;
  reconstruct();
};
$('file').onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const img = await createImageBitmap(f);
    loadSource(img);
    img.close();
    $('status').textContent = '已载入 ' + f.name;
  } catch {
    $('status').textContent = '无法读取这张图片，请试试 JPG、PNG 或 WebP。';
  }
  e.target.value = '';
};
$('reset').onclick = () => {
  $('depth').value = 3;
  loadSource(peak);
  $('status').textContent = '';
};
peak.onload = () => {
  hero();
  loadSource(peak);
};
peak.src = window.PEAK;

const rows = window.WT_DATA.rows;
function model(r) {
  return r.depth ? 'WTConv L' + r.depth : '卷积 ' + r.k + '×' + r.k;
}
const pct = (x) => (x < 0.000001 ? '≈ 0%' : (100 * x).toFixed(2) + '%');
rows.forEach((r, i) => {
  const b = document.createElement('button');
  b.className = 'row';
  b.innerHTML = [model(r), r.params, pct(r.nmse), r.ms.toFixed(2)]
    .map((v) => '<span>' + v + '</span>')
    .join('');
  b.onclick = () => select(i);
  $('scores').append(b);
});
function select(idx) {
  [...$('scores').children].forEach((b, i) => {
    b.classList.toggle('active', idx === i);
    b.setAttribute('aria-pressed', idx === i);
  });
  const r = rows[idx],
    g = ctx('map'),
    max = Math.max(...r.gradient);
  r.gradient.forEach((v, i) => {
    const t = Math.sqrt(v / max);
    g.fillStyle = 'rgb(' + [18 + 212 * t * t, 42 + 204 * t, 81 + 170 * Math.min(t * 2, 1)].join(',') + ')';
    g.fillRect((i % 32) * 10, Math.floor(i / 32) * 10, 10, 10);
  });
  const p = ctx('plot');
  p.clearRect(0, 0, 400, 320);
  p.font = '22px monospace';
  p.fillStyle = '#cbd8ef';
  for (let j = 0; j <= 5; j++) {
    const y = 275 - j * 50;
    line(
      p,
      [
        [55, y],
        [384, y],
      ],
      '#334566',
      1.5,
    );
    p.fillText((j / 10).toFixed(1), 2, y + 6);
  }
  const points = r.shifts.map((v, i) => [60 + 40 * i, 275 - v * 500]);
  line(p, points, '#a5ecff', 4);
  points.forEach(([x, y], i) => {
    p.beginPath();
    p.arc(x, y, 6, 0, 7);
    p.fill();
    if (i % 2 === 0) p.fillText(i, x - 6, 310);
  });
  $('insight').textContent =
    model(r) +
    '　相对均方误差为 ' +
    pct(r.nmse) +
    '，三次训练的样本标准差为 ' +
    (r.sd * 100).toFixed(2) +
    ' 个百分点。' +
    (r.depth
      ? '右移 1 像素的相对误差为 ' + r.shifts[1].toFixed(3) + '，右移 ' + 2 ** r.depth + ' 像素时接近零。'
      : '在测试的 0 至 8 像素范围内，平移误差均接近零。');
}
select(4);
$('delta').textContent = ((rows[4].nmse - rows[5].nmse) * 100).toFixed(2);
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('bib').textContent);
    $('copy').textContent = '已复制';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('bib'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $('copy').textContent = '已选中，请复制';
  }
  setTimeout(() => ($('copy').textContent = '复制 BibTeX'), 2400);
};
