# v1.4.0 の手入れ

直す前と後：`shots/polish-1.4-before-375.png` → `shots/polish-1.4-after-375.png`（375 px、同じ活動データ、動きを減らす設定）

## 変えたこと
- **スマホの最初の画面に主なリンク**：375 px では自己紹介と活動で画面が埋まり、リンクが最初の画面にほぼ出なかった。名前の下に X・GitHub・YouTube・Reddit・Last.fm のアイコン（48 px、カテゴリーの色）を並べた。PC はリンクの一覧が最初から見えるので出さない
- **IMDb**：モバイル版の URL（m.imdb.com）を www に
- **Recently listened の行き先**：ListenBrainz の利用者ページから、一覧にある Last.fm の再生記録に
- **lang**：Weibo・Rednote の説明に zh-CN、活動の日本語の説明に ja
- **rel="me" と JSON-LD**：リンクに rel="me"、Person の sameAs に全リンク。どちらも JavaScript で描くので、JavaScript を動かさない読み手（Mastodon の確認など）には見えない
- **書体**：Unbounded を Latin-1 と太さ 500〜800 に絞り、50.9 KB → 30.1 KB

## 変えなかったこと
- 一言「It's me!」（本人の希望）
- TONE.NET の「T」：他の文字のアイコン（IMDb・MAL）と同じ形の箱に入っており、ずれていなかった
- SoundCloud の URL（user-838688370）：SoundCloud の設定で本人が変える必要がある

## v1.4.1
- スマホのアイコン列の YouTube を 500px に入れ替えた（本人の希望）
- 500px のロゴは横長の文字で、正方形の枠では小さくて読めなかった。`500px.svg` の viewBox を文字の範囲に切り詰め、アイコンの枠を横長（カード 30×20 px、アイコン列 38×22 px）にした。正方形のロゴは高さで収まるので大きさは変わらない
