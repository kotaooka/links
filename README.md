<div align="center">

<img src="assets/favicon.svg" width="112" alt="">

<h1>links</h1>

<p><b>Kota Ooka のリンク集。</b><br>
Linktree の代わりに GitHub Pages で公開している。</p>

<p>
<a href="https://kotaooka.github.io/links/"><b>サイトを開く</b></a> ·
<a href="#特徴"><b>特徴</b></a> ·
<a href="#リンクを変える"><b>リンクを変える</b></a>
</p>

<p>
<a href="https://github.com/kotaooka/links/releases/latest"><img src="https://img.shields.io/github/v/release/kotaooka/links?style=flat&color=A99CFF" alt="Release"></a>
<img src="https://img.shields.io/badge/GitHub%20Pages-live-A99CFF?style=flat" alt="GitHub Pages live">
<a href="LICENSE"><img src="https://img.shields.io/github/license/kotaooka/links?style=flat&color=A99CFF" alt="License"></a>
</p>

<p>
<img src="assets/og.png" width="720" alt="Kota Ooka のリンク集">
</p>

</div>

## 特徴

- ぼかした光が流れる背景、ネオンの光をまとって漂うリングと球、瞬く光の粒（スマホでも動く）
- PC では、プロフィールがカーソルの方へ傾き、リンクのカードがカーソルの位置で傾いて手前に浮く
- プロフィールの下に「Recently listened」（ListenBrainz で最後に聴いた 1 曲とジャケット画像）、「Recently read」（MyAnimeList で最近更新したマンガ 1 件）、「GitHub」（最新の 1 件と説明文）を分けて表示する（3 時間ごとに自動更新）。「Recently listened」の横で音のバーが動く
- スマホでは、名前の下に主なサービス（X・GitHub・500px・Reddit・Last.fm）のアイコンを横一列に並べ、最初の画面からすぐ移れるようにする（PC ではリンクの一覧が最初から見えるので出さない）
- Android では、スマホを傾けると背景と浮かぶ形が傾きに合わせて動く
- OS の「視差効果を減らす」「アニメーションを削除」の設定では動きを止める
- 外部へは接続しない（書体・アイコン・アバターはすべて同梱）

## リンクを変える

`data/links.json` を編集して main にマージするだけ。

```json
{ "label": "GitHub", "sub": "Apps & tools", "url": "https://github.com/kotaooka", "icon": "github" }
```

- `icon` は `assets/icons/<名前>.svg` のファイル名。[Simple Icons](https://simpleicons.org/) から SVG を入れる
- アイコンが無いサービスは `icon` の代わりに `"glyph": "T"` のように 1 文字を書く
- カテゴリー（`groups`）ごとに `color` で色を変えられる
- `sub` が英語以外なら `"lang": "zh-CN"` のように言語を書く（読み上げや字形のため）
- スマホで名前の下に並べるアイコンは、`profile.quick` にリンクの `label` を並べて決める（3〜6 個）
- リンクには `rel="me"` が付き、全リンクが検索エンジン向けの人物情報（JSON-LD の `sameAs`）にも入る

## 写真を載せる

`data/links.json` のカテゴリーに `photos` を書くと、その欄のリンクの下に 3 列で並ぶ。写真は `assets/photos/` に置く（ファイル名は小文字・数字・ハイフン、`.jpg` か `.webp`）。

```json
"photos": [{ "src": "assets/photos/night-street.jpg", "alt": "夜の商店街", "url": "https://500px.com/photo/..." }]
```

- `url` は省略できる（書くと写真を押したときにそのページを開く）
- 載せる前に、長辺 800px 程度に縮め、位置情報などのメタデータを消す

## 隠し要素

アバターを 2 秒以内に 5 回押すと、光の粒がはじける。動きを減らす設定では出ない。

## 最近の活動

`.github/workflows/deploy.yml` が 3 時間ごと（毎時 41 分。日本時間 0:41・3:41・6:41 …）と main への push のたびに `scripts/fetch-activity.mjs` を実行する。

- GitHub：公開リポジトリのうち最近 push したもの 5 件（フォークとアーカイブは除く）
- MyAnimeList（利用者 `kotaooka`）：マンガのリストの RSS から、最近更新した 1 作品と状態・話数
- ListenBrainz（利用者 `kotaooka`）：最後に聴いた 1 曲。押すと Last.fm の再生記録を開く（リンクの一覧にある Last.fm とそろえるため）。ジャケット画像は Cover Art Archive から 250px の JPEG（300KB まで）を取って `data/cover-<番号>.jpg` に置く。取れなければ画像なしで出す。Last.fm の再生記録を ListenBrainz に取り込む設定にしてある
- 取得に失敗したとき・再生記録が無いときは、そのサービスの前回（公開中のページ）の内容を残す。全部無いときは欄ごと隠す
- 取得した内容は公開するファイルにだけ書き、リポジトリにはコミットしない
- 鍵（API キー）は要らない

手元で更新するとき：

```powershell
node scripts/fetch-activity.mjs
```

## 手元で見る・テストする

```powershell
python -m http.server 8000
```

ブラウザで http://localhost:8000/ を開く。

```powershell
node --test
```

ブラウザでの確認（傾き・キーボード操作・動きを減らす設定）と表示の検査は Playwright を使う。PR のたびに `ci.yml` が実行する。

```powershell
npm install --no-save playwright; npx playwright install chromium
```

```powershell
node scripts/e2e.mjs http://localhost:8000/index.html
```

## リリース

`version.js` の番号を上げた PR を main にマージすると、`release.yml` がタグと Release を作る。

## 外部への送信

- 閲覧者のブラウザ：このサイト以外へは接続しない
- GitHub Actions：3 時間ごとに api.github.com・api.listenbrainz.org・coverartarchive.org（ジャケット画像）・myanimelist.net（RSS）に接続して、公開されている情報を取得する。画像はサイトに同梱するので、閲覧者のブラウザは外部へ接続しない

## ライセンス

- コード：MIT（`LICENSE`）
- 書体：Unbounded、Manrope（SIL Open Font License 1.1）。Unbounded は欧文（Latin-1）と使う太さ 500〜800 だけに絞って軽くしてある
- アイコン：[Simple Icons](https://github.com/simple-icons/simple-icons)（CC0 1.0）。各ロゴの商標はそれぞれの権利者に帰属する。`qobuz.svg` は Simple Icons に無いため、Qobuz のロゴを単色に描き直したもの。`overtake.svg` は OverTake のロゴではなく、自作のハンドルの絵
