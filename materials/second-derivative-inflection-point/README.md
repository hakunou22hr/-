# 第二次導関数と変曲点

教材ライブラリの入口は `index.html`。90秒・30秒の動画は同一オリジンの H.264 MP4 で配信する。操作画面と映像は `math.mjs` の導関数と接線角を共有する。

## 確認

リポジトリのルートで `npm run dev` を起動し、`/materials/second-derivative-inflection-point/` を開く。数学とタイムラインは `node materials/second-derivative-inflection-point/math.check.mjs` で検証する。

`stills/` の横型11枚は、完成した90秒版のMP4から指定秒で抽出したフレーム。冒頭と帰還には、平均値の定理【改訂版】の授業映像（`public/media/mean-value-theorem-revised/classroom-v10/`）と黒板位置の計測を再利用する。教室を前進する映像に例19の曲線を重ね、既存の3D場面へつなぐ。縦型は教室中央を切り出す。数学世界の映像は透視投影した3D形状を Canvas 2D に描画する。地形は曲線の凹凸の比喩。グラフごとに縦横の表示縮尺を変えているため、リングはグラフの画面上の角度ではなく、数学上の角度 arctan(f′) に従う。

## 映像と操作画面

映像と操作画面は同じシーンを描画する。金属リングは厚みのある面に角度依存の反射を描き、青い山と橙の谷は同じ曲面上で高さを変える。変曲点に集まる青と橙の光は独立した立体パスで描き、接点が境界を通過したときに衝撃波が広がる。投影台座の上に浮かぶガラス面の傾斜は表示上の変換で、接点・接線・同じ x の光の柱には同じ座標変換を使う。90秒版では接線の傾きを並べる計測画面、項別の微分、符号の読み取り、変曲点の座標と凹凸表を個別の画面で表す。教材ページの場面カードから、90秒版の該当箇所を再生できる。

## 固定フレーム書き出し

Chromium、Playwright、FFmpeg、Noto CJK JP がある環境で `npm run dev` を起動し、このフォルダで `node export.mjs lesson` と `node export.mjs reel` を実行する。既存の Playwright や Chromium を使う場合は、環境変数 `PLAYWRIGHT_MODULE_PATH` と `CHROMIUM_EXECUTABLE` で指定できる。`window.frame(edition,t,width,height)` が1フレームを描画する。時間刻みは30 fpsで、`lesson` は 1920×1080・2700フレーム、`reel` は 1080×1920・900フレーム。フレーム画像を時間順に FFmpeg へ入力して、libx264・yuv420p・faststart でエンコードする。字幕の書き出しに Noto CJK JP を使用した。
