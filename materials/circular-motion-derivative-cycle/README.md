# 等速円運動と微分 ― 90°回転の連鎖

教材ページでは90秒の横型映画、30秒の縦型映画とMP4のダウンロード、操作型の実験を利用できます。映画は無音です。指定時刻の場面画像はページ下部から確認できます。

## 実装

- `math.mjs` は任意の半径と符号付き角速度でベクトルを計算します。軌跡は各ベクトルの先端を時刻で標本化して描画します。実験では描画済みの時刻範囲を各微分次数で保持し、シーク時はその時刻までの曲線を再計算します。
- `stage.mjs` は教室、観測施設、回転装置、エネルギー施設、4層の観測室、融合空間を個別の3D座標で組み立て、透視投影で描きます。回転装置、ベクトル、数式パネルは同じ補間値を使います。描画は Canvas 2D によるソフトウェア投影と発光合成です。生成した各施設の環境画像を奥行きの異なる投影メッシュに割り当て、カメラ移動時の視差を付けています。回転装置、ガラス層、ベクトル、光源と金色の波は独立した立体形状です。「軽量」では環境メッシュと装飾を省略できます。
- `timeline.mjs` は横型と縦型の演出時間を別々に定義し、数学上の時刻を独立して管理します。映画書き出しは秒間30フレームの固定ステップです。
- 教室の導入は既存の平均値の定理教材の黒板配置と接近カメラを参照し、新規の教室環境を用意し、黒板上の座標軸とゲートを立体投影しています。既存教材の撮影クリップは組み込んでいません。
- 実験の数式は KaTeX で描画します。角速度が負の場合は微分ごとに時計回りに回転し、角速度がゼロの場合は1回目以降がゼロベクトルになります。物理表示に切り替えると微分ベクトルの始点を点Pへ平行移動します。

## 確認・再生成

リポジトリ直下で `npm ci`、`npm run dev` を実行し、`/materials/circular-motion-derivative-cycle/` を開きます。数学と2つのタイムラインは `node materials/circular-motion-derivative-cycle/math.check.mjs` で確認できます。

映画の再書き出しには Node.js、`@napi-rs/canvas`、FFmpeg（libx264）、日本語フォント（Noto Sans CJK JP）と DejaVu Serif を使用します。リポジトリ直下から下記を実行します。`CANVAS_PACKAGE` は外部にインストールした Canvas パッケージのエントリーファイルを利用する場合に指定します。

```sh
node materials/circular-motion-derivative-cycle/render.mjs 90 public/media/circular-motion-90s.mp4 public/media/circular-motion-review
node materials/circular-motion-derivative-cycle/render.mjs 30 public/media/circular-motion-30s.mp4 public/media/circular-motion-review
```
