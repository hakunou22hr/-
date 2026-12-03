# 実写版の素材候補と編集タイムライン

2026年12月4日（日本時間）に候補・利用条件を確認。現在の実行環境は素材配信元への接続を拒否しており、下表の素材は未取得・未使用。取得日時と実際の使用区間は素材を取得・確認できた時点で記録する。

| 想定場面 | 素材の掲載元 | 提供者 | 利用条件 |
| --- | --- | --- | --- |
| 早朝の山道・主観ショットの候補（走行は要確認） | [Mountain Hiking with Trekking Pole View](https://www.pexels.com/video/mountain-hiking-with-trekking-pole-view-36437872/) | Shital Khadgi | Pexels License |
| 山の尾根と低い雲 | [Drone Footage of a Mountain Ridgeline and Low Clouds](https://www.pexels.com/video/drone-footage-of-a-mountain-ridgeline-and-low-clouds-11362103/) | Levi Vaagenes | Pexels License |
| 夕暮れの尾根 | [Drone View of Sunset Over Mountain Ridge](https://www.pexels.com/video/drone-view-of-sunset-over-mountain-ridge-40555688/) | Sergey Guk | Pexels License |
| 岩の間を流れる渓流 | [Drone Footage of a Creek Flowing through Rocks](https://www.pexels.com/video/drone-footage-of-a-creek-flowing-through-rocks-8552785/) | RDNE Stock project | Pexels License |
| Colorado River と Roaring Fork の合流 | [Aerial views of the Two Rivers Park and Colorado River](https://commons.wikimedia.org/wiki/File:Aerial_views_of_the_Two_Rivers_Park_and_Colorado_River_at_Glenwood_Springs,_Colorado,_USA.webm) | Barry Stevenson | CC BY 3.0 |

[Pexels License](https://www.pexels.com/license/) は動画の編集を認めている。完成教材に合成した映像を公開対象とし、ストック素材としての再配布を避ける。[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) の素材には、作品名・作者・出典・ライセンス・改変の有無を併記する。

以下の指定ファイルは、添付、リポジトリの履歴、公開リリース、接続済みの Google Drive で確認できていない。

- `classroom-integral-8s-v13-orbit-natural-fix.mp4`
- `integral_cinematic_dynamic_v2.mp4`

朝露の低位置前進、上りを実際に走る一人称映像、分岐する山道、夕空と雲海の時間経過、森林内の前進、低い水面沿いの移動、水の分流と再合流、湖面反射もショットを確認して確保する必要がある。

## 90秒版の編集点

| 時間 | 映像 | 数式の動き |
| --- | --- | --- |
| 0–8秒 | 指定教室のオリジナルカット | 追加タイトルなし |
| 8–15秒 | 板書への前進から山の実写へ移る | x を金、t を水色に色分け。積分変数を表示 |
| 15–32秒 | 草原、登りの主観、山岳ドローン、尾根、分岐 | 分岐と２積分への分解を同期。金の x を積分外に移動し、積の微分を適用 |
| 32–44秒 | 夕景の尾根と雲海 | 暖色と寒色の項を中央で相殺し、金色の sin x を残す |
| 44–66秒 | 森林、渓流、流れの分岐と合流 | 部分積分の公式・対応・代入。上下の境界項を赤で示して消し、F(x) と F′(x) を順に表示 |
| 66–82秒 | 支流合流と上昇。湖面と全景 | ２解法を左右に出し、合流に同期して統合。軸付きの y = sin x を描画 |
| 82–90秒 | 板書へ引いて同じ教室に戻る | 数式を板書へ収束。87–90秒は教室を維持 |

縦型は、0–3秒を教室、3–6秒を色分け、6–13秒を積の微分と相殺、13–22秒を部分積分と境界項、22–27秒を合流、27–30秒を教室に配分。縦画面用に数式を改行し、２解法の結果は上下から中央に集める想定。自然動画、数式、発光の素材は独立したレイヤーで扱う。
