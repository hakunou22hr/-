const tallMathTime = oldTime => 9+(oldTime-6.9)*10/11;

export const chapters = [
  { id: 'classroom', label: '授業風景', detail: 'ホワイトボードに近づき、積分が表す形を見に行く。', wide: 0, tall: 0 },
  { id: 'tunnel', label: '光の回廊', detail: '板書から、変数を動かせる座標空間へ移る。', wide: 9.5, tall: 7 },
  { id: 'origin', label: '積分の中の x と t', detail: '積分中は x を固定し、t を 0 から x まで動かす。', wide: 12, tall: tallMathTime(6.9) },
  { id: 'split', label: '展開と定数倍', detail: ' (x−t) cos t を展開し、x を積分の外に出す。', wide: 19, tall: tallMathTime(8.5) },
  { id: 'product', label: '① 積の微分法', detail: 'x と積分を積の微分法で微分し、上端には x を代入する。', wide: 24, tall: tallMathTime(10.1) },
  { id: 'cancel', label: '正負の項を相殺', detail: 'プラスとマイナスの x cos x は打ち消し合う。', wide: 32, tall: tallMathTime(12) },
  { id: 'parts', label: '② 部分積分', detail: 'x−t を微分すると −1、cos t を積分すると sin t。', wide: 42, tall: tallMathTime(14.6) },
  { id: 'bounds', label: '上下の境界を評価', detail: '(x−x) sin x と x sin 0 はどちらもゼロ。−cos t の値の差が残る。', wide: 54, tall: tallMathTime(18.2) },
  { id: 'differentiate', label: '積分結果から微分', detail: 'F(x) = 1−cos x を x で微分すると sin x。', wide: 69, tall: tallMathTime(22.7) },
  { id: 'result', label: '２つの解法が合流', detail: 'どちらの解法でも F′(x) = sin x。F の接線の傾きが、F′ の同じ x における高さになる。', wide: 78, tall: tallMathTime(25.5) },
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

export const classroomDuration = vertical => vertical ? chapters[1].tall : chapters[1].wide;

export const openingDuration = vertical => vertical ? chapters[2].tall : chapters[2].wide;
