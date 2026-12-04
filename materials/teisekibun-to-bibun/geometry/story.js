export const chapters = [
  { id: 'origin', label: '積分の中の x と t', detail: '積分中は x を固定し、t を 0 から x まで動かす。', wide: 0, tall: 0 },
  { id: 'split', label: '展開と定数倍', detail: ' (x−t) cos t を展開し、x を積分の外に出す。', wide: 9, tall: 3 },
  { id: 'product', label: '① 積の微分法', detail: 'x と積分を積の微分法で微分し、上端には x を代入する。', wide: 21, tall: 7 },
  { id: 'cancel', label: '正負の項を相殺', detail: 'プラスとマイナスの x cos x は打ち消し合う。', wide: 32, tall: 10 },
  { id: 'parts', label: '② 部分積分', detail: 'x−t を微分すると −1、cos t を積分すると sin t。', wide: 42, tall: 13 },
  { id: 'bounds', label: '上下の境界を評価', detail: '(x−x) sin x と x sin 0 はどちらもゼロ。−cos t の値の差が残る。', wide: 54, tall: 17 },
  { id: 'differentiate', label: '積分結果から微分', detail: 'F(x) = 1−cos x を x で微分すると sin x。', wide: 69, tall: 22 },
  { id: 'result', label: '２つの解法が合流', detail: 'どちらの解法でも F′(x) = sin x。金色の曲線は y = sin x。', wide: 78, tall: 25 },
];

export function cueAt(time, vertical = false) {
  const key = vertical ? 'tall' : 'wide';
  const duration = vertical ? 30 : 90;
  const current = Math.max(0, Math.min(duration, time));
  const index = chapters.findLastIndex(chapter => current >= chapter[key]);
  const cue = chapters[index];
  const start = cue[key];
  const span = (chapters[index + 1]?.[key] ?? duration) - start;
  return { cue, progress: (current - start) / span, elapsed: current - start };
}
