# links

Kota Ooka のリンク集。Linktree の代わりに GitHub Pages で公開している。

**https://kotaooka.github.io/links/**

## 特徴

- ぼかした光が流れる背景、ネオンの光をまとって漂うリングと球、瞬く光の粒（スマホでも動く）
- PC では、プロフィールがカーソルの方へ傾き、リンクのカードがカーソルの位置で傾いて手前に浮く
- 「Recently」に Last.fm で最後に聴いた曲と GitHub の新着を合わせて最大 5 件表示する（スマホでは新しい 3 件。毎日自動更新）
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

`.github/workflows/deploy.yml` が毎日（日本時間 6:23）と main への push のたびに `scripts/fetch-activity.mjs` を実行する。

- GitHub：公開リポジトリのうち最近 push したもの 5 件（フォークとアーカイブは除く）
- Last.fm：最後に聴き終えた 1 曲（再生中の曲は除く）。残りの枠を GitHub で埋める
- 取得に失敗したとき・鍵が無いときは、そのサービスの前回（公開中のページ）の内容を残す。全部無いときは欄ごと隠す
- 取得した内容は公開するファイルにだけ書き、リポジトリにはコミットしない
- Last.fm には無料の API キーが要る。リポジトリの Secrets に `LASTFM_API_KEY` として登録する（GitHub は鍵が要らない）

手元で更新するとき：

```powershell
$env:LASTFM_API_KEY = "<API キー>"; node scripts/fetch-activity.mjs
```

鍵を設定しないと Last.fm は取得せず、前回の内容を使う。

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
- GitHub Actions：毎日 api.github.com と ws.audioscrobbler.com（Last.fm）に接続して、公開されている情報を取得する

## ライセンス

- コード：MIT（`LICENSE`）
- 書体：Unbounded、Manrope（SIL Open Font License 1.1）
- アイコン：[Simple Icons](https://github.com/simple-icons/simple-icons)（CC0 1.0）。各ロゴの商標はそれぞれの権利者に帰属する
