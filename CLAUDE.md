# CLAUDE.md

Kota Ooka のリンク集（GitHub Pages）。素の HTML/CSS/JS でビルドは無い。仕様は SPEC.md、使い方は README.md。

- `index.html` / `assets/style.css` / `assets/app.js`（動き）/ `assets/render.js`（表示の組み立て。テスト対象）
- `data/links.json`：リンク。`data/activity.json`：Actions が公開のたびに取得して書く（リポジトリの値は初期値）
- `scripts/fetch-activity.mjs`：活動の取得。`scripts/e2e.mjs`：ブラウザでの動作確認。`scripts/check-web.mjs`：表示の検査

<!-- common-rules:begin kotaooka/kotaooka.github.io の rules/common.md から tools/sync_rules.py で同期する。この区画は直接直さない -->
## 共通の規則
- 返答は日本語。コード内コメントは書かない。
- 頼まれていない機能・画面要素・変更は足さない。範囲外の変更が必要なら、先に理由を添えて確認する。
- 作業中に依頼の範囲外の問題・改善点を見つけたら、直さずに Issue に起票して報告する。ラベルはリポジトリにあるもの（不具合・改善など）から選ぶ。`.github/ISSUE_TEMPLATE/` があれば、本文はその欄（現象・期待する動き・根拠・完了の条件など）に沿って書く。
- テストを通すために期待値・許容差を緩めたり、テストを消したり飛ばしたりしない。合わないときは原因を調べ、直せなければ報告する。
- Issue の「完了の条件」を満たしたことを確かめてから閉じる。満たせない点が残れば、Issue にコメントで書いて開いたままにする。
- コミットの作者・コミッタは `kotaooka <115392256+kotaooka@users.noreply.github.com>`。コミット前にこのリポジトリで次を実行する。
  ```
  git config user.name "kotaooka"
  git config user.email "115392256+kotaooka@users.noreply.github.com"
  ```
- Issue を直すコミットには `Fixes #番号` を付ける。1 つのコミットに複数の Issue の修正を混ぜない。
<!-- common-rules:end -->

## 作業ルール
- 「できた」と言う前に実際に動かして確かめる（`node --test`、`scripts/e2e.mjs`、`scripts/check-web.mjs`）。確かめていないものは未確認と書く。
- 挙動を変えたら README も同じコミットで直す。

## この PC（Windows 11）の環境
- 個人の情報（ユーザー名を含むパスなど）は `CLAUDE.local.md`（`.gitignore` 済み）に書く。
- Playwright はグローバルに入っていない。手元では `playwright-core` を入れて Edge（`channel: "msedge"`、`PW_CHANNEL=msedge`）で動かした。
- Git Bash から heredoc で複雑なコマンドを送ると安全確認で止まることがある。スクリプトはファイルに書いてから実行する。

## リリース・公開
- main への push と 3 時間ごと（毎時 41 分）に `deploy.yml` が活動とジャケット画像を取得して Pages に公開する。取得の失敗に備えて、公開中の `data/activity.json` を前回の値として使う。リポジトリにはコミットしない。
- `version.js` を上げた PR を main にマージすると `release.yml` が Release を作る。Claude はタグを作らない。
- Secrets は不要（GitHub と ListenBrainz は鍵なしで読める）。
