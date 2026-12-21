# 10秒ストップ

今日の目標秒数（全員同じ）を、数字を見ずに体内時計だけでぴったり止めるスマホ用ウェブゲーム。
3回測って誤差の中央値が記録。挑戦リンクで友だちと勝敗比較ができます。

遊ぶ：https://sshim19.github.io/10byo-stop/ （GitHub Pages有効化後）

構成は ai-purpose-org `games/` のテンプレート踏襲：`DESIGN.md`＋`check/`＋`site/`＋`logic.test.mjs`＋`sample/`。
サーバーなし・外部送信なしの静的サイトです。公開は `.github/workflows/pages.yml` が `site/` だけを GitHub Pages へ出す形で、リポジトリの Settings → Pages → Source は「GitHub Actions」を選んでください（Deploy from a branch では `site/` を指定できません）。
