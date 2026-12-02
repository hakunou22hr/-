# 領域と最大・最小｜最初に触れる円

例題110の90秒映像、半平面の切り替え、円の半径の操作と解説。図と動画は同じ数学モデルを使う。

三角形の頂点は A(2,1)、B(0,2)、C(3/2,3)。最小値 16/5 は辺 AB 上の H(4/5,8/5)、最大値 45/4 は C。確認コマンドは `node materials/region-extrema-110/math.check.mjs`。

## 構成と再生成

0–10秒は金色と青緑の光が広がる回廊で問いを提示し、10–26秒は回廊から座標平面へ移って半平面を重ねる。26–35秒は三角形、35–45秒は円への読み替え、45–62秒は接点、62–75秒は最遠点、75–90秒は接点と最遠点の比較。円周と辺の交点は二次方程式で求め、H・B・A・C への到達時に光が広がる。回廊は Three.js で組み、左右の照明、鏡面反射、ブルームを合成する。動画の不等号は等号部分の2本を個別に描画する。投影図の奥行きは映画の演出で、操作実験では等倍率の平面図を表示する。

書き出しには Chromium、Playwright、FFmpeg、Python と NumPy、Noto CJK JP を使う。リポジトリのルートで `npm run dev` を起動し、教材フォルダから `node export.mjs http://127.0.0.1:5173/materials/region-extrema-110/render.html` を実行すると、90秒・30 fps の H.264/AAC MP4 を生成する。既存の Chromium や Playwright を使う場合は `CHROMIUM_EXECUTABLE`、`PLAYWRIGHT_MODULE_PATH` でパスを指定できる。音源は `soundtrack.py` で生成する。
