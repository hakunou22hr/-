# ∞ ― 無限の未来を見通す光 ―

数学Ⅲ「数列の極限」の教材です。ページのURLに次のフラグメントを付けて各画面を開けます。

| 画面 | フラグメント |
| --- | --- |
| 本編（150秒、16:9） | `#film` |
| 縦型（30秒、9:16） | `#reel` |
| 探究（12数列、1〜1,000,000項） | `#lab` |
| 分類表 | `#classify` |
| 確認問題（10題） | `#quiz` |

本編・縦型版の画面から、それぞれの MP4 を保存できます。

映画では新規制作した光のトンネル、収束光、青と赤の立体空間、緑と紫の平面、観測レンズ、教室の背景画を使います。数学を表す粒子、測定線、座標面、破片は、背景画とは別に毎フレーム描画します。映画と探究の数列空間は Canvas 2D に透視投影します。カメラの位置と注視点から座標系を計算し、奥行きで拡大率を変え、近接面で線を切り取ります。発光にはスクリーン合成と半透明の幾何学面を使います。数式は KaTeX で表示します。無音です。

映画の時間と、数列の値・光の壁を突破する項番号・視点が連動します。横方向の奥行きは項番号の対数、発散を扱う場面の高さは符号付き対数です。収束の場面では、光の軸または平面からの差を拡大して観測します。背景の格子と演出用の破片は数列の点と区別されます。探究画面の 2D 表示では観測中の項の近傍を線形の横軸で描きます。

## 確認

```sh
node --test materials/sequence-limits-future-light/verification/model.test.js
node materials/sequence-limits-future-light/verification/browser.cjs
```

ブラウザ検査は開発サーバーと Playwright を使います。任意の Playwright モジュールは `PLAYWRIGHT_MODULE`、Chromium 実行ファイルは `CHROMIUM_PATH`、教材のURLは `LESSON_URL` で指定できます。

各場面の確認画像は [verification](verification/) にあります。背景画は [art](art/) に収録しています。参考画像の金色の光路、中心への収縮、青い壁の破片、赤い落下空間、光学パネルを演出の基準としました。モバイルは幅390pxと768pxの Chromium 表示を確認しています。

## MP4 書き出し

開発サーバー、Playwright、FFmpeg のある環境で次のコマンドを実行します。出力パスは任意です。映像はH.264、24fpsで、音声トラックはありません。

```sh
node materials/sequence-limits-future-light/render.cjs 150 work/future-light-150s.mp4
node materials/sequence-limits-future-light/render.cjs 30 work/future-light-30s.mp4
```
