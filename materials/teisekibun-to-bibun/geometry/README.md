# 定積分と微分の幾何学映画

数学教材ページに、幾何学のアニメーションと横型90秒・縦型30秒のMP4を収録。ブラウザー版は２つの尺を切り替え、場面ボタンとシークバーで任意の時点から再生できる。映像は実写映画と並んで掲載する。

撮影済みの授業風景から、金と青の光を重ねた回廊を通って座標空間へ移る。背景のワイヤー曲面には x cos t、−t cos t と部分積分の積を使う。正負の項は数式の輪郭をサンプリングした粒子に変わって収束し、終盤の結論も粒子から組み上がる。ブラウザーではポインター、タップ、矢印キーで積分の上端 x と接点を動かせる。座標平面は、被積分関数の符号付き面積と、F の接線の傾き・F′ の高さの対応を示す。式の展開・相殺・境界の評価・２つの解法の合流・正弦曲線の描画は共通の時刻から決まる。数式は既存教材で使っているKaTeX素材を再利用し、境界項などを追加した。正弦曲線には x の目盛りと振幅 ±1 を表示する。

## 書き出し

@napi-rs/canvas、FFmpeg、Noto Sans CJK JPが利用できる状態で、リポジトリのルートから実行する。

    node materials/teisekibun-to-bibun/geometry/export.mjs wide /tmp/geometry-film classroom-wide.mp4
    node materials/teisekibun-to-bibun/geometry/export.mjs tall /tmp/geometry-film classroom-tall.mp4

横型1920×1080、縦型1080×1920。どちらも30fps、H.264、無音。
