# しこみ秒

目標の秒数を「仕込んで」友だちに送るスマホ用ウェブゲーム。何秒かは開くまで秘密。
受け取った人は数字を見ずに体内時計で止め、早い／遅いの方向だけを頼りに3回で寄せます。
止めた直後、結果を見る前に自分の誤差の向きを予測する自己予測も点になります。

遊ぶ：https://sshim19.github.io/10byo-stop/ （GitHub Pages有効化後。リポジトリ名は旧名のまま）

構成は ai-purpose-org `games/` のテンプレート踏襲：`DESIGN.md`＋`check/`＋`site/`＋`logic.test.mjs`＋`sample/`。
サーバーなし・外部送信なしの静的サイトです。公開は `.github/workflows/pages.yml` が `site/` だけを GitHub Pages へ出す形で、リポジトリの Settings → Pages → Source は「GitHub Actions」を選んでください（Deploy from a branch では `site/` を指定できません）。
