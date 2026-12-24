# links 仕様

## 目的
Linktree（https://linktr.ee/kotaooka）の代わりに、GitHub Pages で自分のリンク集を公開する。Linktree の決まった見た目ではなく、動きと奥行きのある、プロのデザイナーが作ったような 1 ページにする。

## 使う人・場面
- SNS のプロフィール欄からリンクを踏んだ人が、スマホ（主）や PC で開き、目当てのサービスへ移動する
- 本人は、リンクの追加・変更を 1 つのファイルの編集だけで行う

## 機能（初版）
1. プロフィールの表示：アバター、名前「Kota Ooka」、一言「It's me!」。スマホ（960 px 未満）では、その下に `profile.quick` で選んだ主なサービスのアイコンを横一列に並べる（v1.4.0）
2. カテゴリーごとのリンク（下表）。リンクの中身は `data/links.json` の 1 か所に書く
3. 最近の活動：「Recently listened」（横で音のバーが動く）に ListenBrainz で最後に聴いた 1 曲とジャケット画像、「Recently read」に MyAnimeList で最近更新したマンガ 1 件、「GitHub」に GitHub の最新 1 件と説明文、欄を分けて表示する（YouTube は表示しない）。GitHub Actions が 3 時間ごとに取得して、公開する `data/activity.json` に書き込む。取得に失敗した日は前回（公開中）のデータを残し、データが無いときは欄ごと隠す
4. 写真：カテゴリーに `photos` があれば、リンクの下に 3 列で並べる（`assets/photos/` の写真だけ）
5. 隠し要素：アバターを 2 秒以内に 5 回押すと光の粒がはじける（動きを減らす設定では出さない）
6. 動き（デザイン案 A「オーロラ」立体版）
   - 背景：ぼかした光がゆっくり流れ、カーソルに少し寄る。浮いた球やリングが奥行きごとにずれる
   - 読み込み時：名前が下からせり上がり、リンクが順に入る
   - PC：自己紹介の部分がカーソルの方へ傾く。リンクのカードはカーソルの位置で傾いて手前に浮き、アイコンがさらに浮く
   - スマホ：傾きは無し。押したときに沈む反応を付ける
   - OS の「視差効果を減らす」設定では、動きを止めて静止画にする
7. 共有用の画像（OGP）と favicon
8. フッターにバージョン番号（`v1.0.0` の形）と GitHub リポジトリへのリンク

| カテゴリー | リンク |
|---|---|
| Tech | GitHub, YouTube, OverTake（Assetto Corsa の mod。ログインなしで見られる投稿者ページ） |
| Music | Qobuz Playlist（ライブの参戦歴。セットリストの Qobuz プレイリスト）, Last.fm, SoundCloud, TONE.NET |
| Film & Anime | IMDb, MyAnimeList |
| Photography | 500px |
| Social | X, Reddit, Weibo, Rednote |

eWRC と Rally の表記は載せない。

## 初版でやらないこと
- 日本語表示・言語の切り替え（英語のみ）
- アクセス解析
- YouTube・500px・Last.fm など、GitHub と ListenBrainz 以外の活動の自動取得（500px は公開の API も RSS も無い。Last.fm は API キーに有料の Pro が要る）
- 独自ドメイン
- ライトテーマ（ダーク×ネオンの 1 つだけ。OS の設定がライトでもダークで表示する）

## 画面と操作
- デザイン：`design/a-aurora.html`（案 A 立体版）と `design/shots/a-aurora-3d-*.png` のとおり
- PC（960 px 以上）：左に自己紹介と最近の活動（スクロールしても止まる）、右にリンクの一覧
- スマホ：上から自己紹介 → 最近の活動 → リンクの 1 列
- 書体：見出しは Unbounded（太く幅の広い字形でネオンの看板のような存在感を出す）、本文は Manrope。どちらも欧文の woff2 をリポジトリに置く（読み込み後の文字の差し替えでレイアウトがずれるのを防ぎ、外部への接続も無くすため）
- 色：夜空 `#070514`、マゼンタ `#FF3DCB`、シアン `#3DF5FF`、バイオレット `#8C7BFF`。カテゴリーごとの色は Tech シアン、Music マゼンタ、Film イエロー `#FFD23D`、Photo バイオレット、Social グリーン `#5BFF9E`
- 動きの性格：なめらかに減速する（出てくる動きは `cubic-bezier(.05,.7,.1,1)`）
- リンクはすべて新しいタブではなく同じタブで開く（スマホのアプリ内ブラウザで戻りやすくするため）
- キーボードの Tab で全リンクに移れ、フォーカスが見える
- リンクには `rel="me"` を付け、全リンクを JSON-LD（Person の `sameAs`）にも載せる（v1.4.0）
- 英語以外の説明には `lang` を付ける（Weibo・Rednote は `zh-CN`、活動の日本語の説明は `ja`）（v1.4.0）
- 「Recently listened」を押すと Last.fm の再生記録を開く（v1.4.0）

## データ
- `data/links.json`：プロフィールとリンク（本人が手で編集する）
- `data/activity.json`：最近の活動（Actions が自動で書く）
- 利用者のデータは保存しないので、書き出し・読み込みの機能は付けない
- アバター画像はリポジトリに置く（Linktree の画像を取り込む）
- サービスのアイコンは Simple Icons（CC0）の SVG をリポジトリに置く。TONE.NET はアイコンが無いので文字で表す。Qobuz Playlist は Simple Icons に無い Qobuz のロゴを単色の記号に描き直した `qobuz.svg`。OverTake も Simple Icons に無く、公式の記号（3 本の横棒）は単色だと伝わりにくいので、自作のハンドルの絵 `overtake.svg`

## 動かす環境
- 最新の Chrome / Edge / Safari / Firefox（PC・iPhone・Android）
- GitHub Pages（`https://kotaooka.github.io/links/`）

## 技術（選んだ案・比べた案・選んだ理由）
| 案 | 得失 |
|---|---|
| **素の HTML/CSS/JS ＋ Actions（推奨・採用）** | ビルド不要で軽い。依存ライブラリが無く、保守が楽。動きは CSS と Canvas で足りる |
| Astro などの静的サイト生成 | 部品化しやすいが、1 ページには大げさ。ビルドと依存の更新が増える |
| Three.js で本物の 3D | 奥行きはさらに出るが、読み込みが重く（数百 KB）、スマホの電池を使う |

- 公開：GitHub Actions で GitHub Pages に配置
- 活動の取得：3 時間ごとの Actions（GitHub と ListenBrainz の公開 API、Cover Art Archive、MyAnimeList の RSS。どれも鍵は要らない）
- リリース：`VERSION` ファイルの番号を上げて main にマージすると、Actions がタグと Release を作る

## 外部への送信
- 閲覧者のブラウザ：このサイト以外へは接続しない（書体・アイコン・アバター・活動データはすべて同梱）
- Actions は 3 時間ごとに api.github.com・api.listenbrainz.org・coverartarchive.org・myanimelist.net に接続して公開情報を取得する（ジャケット画像はサイトに同梱する）

## 完了の条件と確かめ方
| 条件 | 確かめ方 |
|---|---|
| 上表の 14 リンクがすべて表示され、正しい URL に飛ぶ | `links.json` と表示の自動テスト |
| `links.json` だけを編集すればリンクが増減する | テスト用の JSON で表示が変わるテスト |
| 最近の活動が表示され、取得に失敗しても前回の内容が残る | 取得スクリプトのテスト（通信の失敗を模擬） |
| スマホ幅 375 px と PC 幅 1280 px で崩れない | スクリーンショットと `check-web.mjs` |
| PC でカードとリンクの部分がカーソルで傾く。視差効果を減らす設定では動かない | ブラウザ自動操作で確認 |
| キーボードだけで全リンクに移れる | ブラウザ自動操作で Tab を押して確認 |
| 公開 URL で表示される | デプロイ後に URL を開いて確認 |
| Lighthouse の Performance と Accessibility が 90 以上（スマホ） | Lighthouse で計測 |

## 置いた仮定
- リポジトリ名 `links`、公開、MIT ライセンス
- GitHub の活動は、公開リポジトリへの最近の push と Release

## 未決事項
- なし（承認後に実装を始める）
