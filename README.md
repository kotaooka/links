# links

Kota Ooka のリンク集。Linktree の代わりに GitHub Pages で公開している。

**https://kotaooka.github.io/links/**

## 特徴

- ぼかした光が流れる背景、ネオンの光をまとって漂うリングと球、瞬く光の粒（スマホでも動く）
- PC では、プロフィールがカーソルの方へ傾き、リンクのカードがカーソルの位置で傾いて手前に浮く
- プロフィールの下に「Recently listened」（ListenBrainz で最後に聴いた 1 曲とジャケット画像）と「GitHub」（新着を説明文つきで PC は 2 件、スマホは 1 件）を分けて表示する（3 時間ごとに自動更新）。「Recently listened」の横で音のバーが動く
- Android では、スマホを傾けると背景と浮かぶ形が傾きに合わせて動く
- OS の「視差効果を減らす」「アニメーションを削除」の設定では動きを止める
- 外部へは接続しない（書体・アイコン・アバターはすべて同梱）

## リンクを変える

`data/links.json` を編集して main にマージするだけ。

```json
{ "label": "GitHub", "sub": "kotaooka", "url": "https://github.com/kotaooka", "icon": "github" }
```

- `icon` は `assets/icons/<名前>.svg` のファイル名。[Simple Icons](https://simpleicons.org/) から SVG を入れる
- アイコンが無いサービスは `icon` の代わりに `"glyph": "T"` のように 1 文字を書く
- カテゴリー（`groups`）ごとに `color` で色を変えられる

## 最近の活動

`.github/workflows/deploy.yml` が 3 時間ごと（毎時 23 分。日本時間 0:23・3:23・6:23 …）と main への push のたびに `scripts/fetch-activity.mjs` を実行する。

- GitHub：公開リポジトリのうち最近 push したもの 5 件（フォークとアーカイブは除く）
- ListenBrainz（利用者 `kotaooka`）：最後に聴いた 1 曲。ジャケット画像は Cover Art Archive から 250px の JPEG（300KB まで）を取って `data/cover-<番号>.jpg` に置く。取れなければ画像なしで出す。Last.fm の再生記録を ListenBrainz に取り込む設定にしてある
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
- GitHub Actions：3 時間ごとに api.github.com・api.listenbrainz.org・coverartarchive.org（ジャケット画像）に接続して、公開されている情報を取得する。画像はサイトに同梱するので、閲覧者のブラウザは外部へ接続しない

## ライセンス

- コード：MIT（`LICENSE`）
- 書体：Unbounded、Manrope（SIL Open Font License 1.1）
- アイコン：[Simple Icons](https://github.com/simple-icons/simple-icons)（CC0 1.0）。各ロゴの商標はそれぞれの権利者に帰属する
