# 漸化式から一般項を求める

数学Bの教材。90秒本編と縦型30秒版を、Canvas の透視投影と KaTeX でリアルタイムに描画する。シーン選択と進捗バーから各場面へ移動できる。MP4 は同じ描画を24 fpsで書き出した無音版。

- 90秒本編は `?film=90` を開く。
- 縦型30秒版は `?film=30` を開く。短編独自の7カットで、数学都市の場面を省き、時間停止から固定点の発見へ直接つなぐ。
- 数直線を操作するには `?mode=lab#lab` を開く。

## 授業で確認する流れ

1. 初項6に「3倍して4を引く」を繰り返すと、6、14、38、110と進む。
2. 同じ操作で動かない数は、c = 3c − 4 を満たす c = 2。
3. 数直線で2からの距離を比べると、4、12、36、108と毎回3倍になる。
4. 差を bₙ = aₙ − 2 とおくと、初項4、公比3の等比数列。差に2を戻して aₙ = 4 · 3ⁿ⁻¹ + 2 を得る。

操作画面では、p = 1 かつ q ≠ 0 なら固定点がなく、p = 1 かつ q = 0 ならすべての値が固定点。p が負のとき、初項が固定点と異なれば左右へ交互に移り、|p| に応じて近づく、遠ざかる、または距離が一定になる。図は各設定で最初の6項を表示する。

## ファイル

- `index.html` と `src/style.css` に教材ページとレイアウトを実装。
- `src/model.ts` に数列の計算、各版のタイムライン、数式と字幕を収録。
- `src/world.ts` に透視投影、発光や粒子、数直線の描画を実装。
- `src/main.ts` に動画の操作と数直線の入力を実装。
- `material.json` と `thumbnail.webp` でライブラリに登録。
- `render/export.mjs` で動画を書き出し、`tests/` で数学とブラウザー動作を確認。
- リポジトリの `public/media/recurrence-fixed-point-cinematic/` に横型・縦型MP4を収録。

## 検証と書き出し

ルートで Vite を起動して教材が表示されるURLを `APP_URL` に指定する。

```sh
npx vitest run materials/recurrence-fixed-point-cinematic/tests/math.test.ts
REAL_TIME=1 node materials/recurrence-fixed-point-cinematic/tests/browser.mjs
node materials/recurrence-fixed-point-cinematic/render/export.mjs 90
node materials/recurrence-fixed-point-cinematic/render/export.mjs 30
```

ブラウザー検証と書き出しには Playwright または `PLAYWRIGHT_MODULE` で指定した Playwright Core を使用する。書き出しには FFmpeg が必要。教材ページの動作にはどちらも不要。

## 映像の改訂版

`assets/cinema-atlas.png` の4つの背景画を場面ごとに切り替え、カメラの寄りと横移動に合わせて構図を変える。粒子・光束・数直線は Canvas 上で別々に描画する。固定点の発見では青い都市から金色の機構へ切り替わり、距離の場面では光帯の先端と周囲の光が連動する。

粒子は時刻から位置を再計算するため、同じ場面へ戻ると同じ光の位置・軌跡が再現される。トンネルでは透視投影で奥行きごとの速度差を出し、固定点の発見と一般項の完成では集束から減速・消散へ移る。数直線では光が起点から伸びる距離帯の中を流れる。動きを減らす設定では、速い光跡・集束・飛散を抑える。
