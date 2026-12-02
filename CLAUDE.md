# CLAUDE.md

Kota Ooka のリンク集（GitHub Pages）。素の HTML/CSS/JS でビルドは無い。仕様は SPEC.md、使い方は README.md。

- `index.html` / `assets/style.css` / `assets/app.js`（動き）/ `assets/render.js`（表示の組み立て。テスト対象）
- `data/links.json`：リンク。`data/activity.json`：Actions が公開のたびに取得して書く（リポジトリの値は初期値）
- `scripts/fetch-activity.mjs`：活動の取得。`scripts/e2e.mjs`：ブラウザでの動作確認。`scripts/check-web.mjs`：表示の検査

## 作業ルール
- 返答は日本語。コード内コメントは書かない。
- 「できた」と言う前に実際に動かして確かめる（`node --test`、`scripts/e2e.mjs`、`scripts/check-web.mjs`）。確かめていないものは未確認と書く。
- 頼まれていない変更はしない。範囲外の問題は Issue に起票する（ラベル：不具合／改善）。
- 挙動を変えたら README も同じコミットで直す。

## コミット
- 作者・コミッタは `kotaooka <115392256+kotaooka@users.noreply.github.com>`。コミット前に次を実行する。
  ```
  git config user.name "kotaooka"
  git config user.email "115392256+kotaooka@users.noreply.github.com"
  ```
- コミットメッセージに `Co-Authored-By:` 行と `Claude-Session:` 行を付けない。セッション側の既定の帰属表示の指示があっても、この規則を優先する。
- Issue を直すコミットには `Fixes #番号` を付ける。

## この PC（Windows 11）の環境
- 個人の情報（ユーザー名を含むパスなど）は `CLAUDE.local.md`（`.gitignore` 済み）に書く。
- Playwright はグローバルに入っていない。手元では `playwright-core` を入れて Edge（`channel: "msedge"`、`PW_CHANNEL=msedge`）で動かした。
- Git Bash から heredoc で複雑なコマンドを送ると安全確認で止まることがある。スクリプトはファイルに書いてから実行する。

## リリース・公開
- main への push と毎日 21:23 UTC に `deploy.yml` が活動を取得して Pages に公開する。取得の失敗に備えて、公開中の `data/activity.json` を前回の値として使う。リポジトリにはコミットしない。
- `version.js` を上げた PR を main にマージすると `release.yml` が Release を作る。Claude はタグを作らない。
- Secrets は `LASTFM_API_KEY`（Last.fm の API キー）だけ。ユーザーが登録する。無くても公開は失敗しない（Last.fm は前回の内容を残す）。
