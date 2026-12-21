// 出荷前検査：共有文に仕込んだ秒数・正確なタイミングが漏れない・目標範囲・必須ファイル
import { TARGET_MIN, TARGET_MAX, randomTarget, shareText, trapText, decodeChallenge, encodeChallenge } from '../site/logic.mjs';
import { existsSync, readFileSync } from 'node:fs';
let fail = 0;
for (const f of ['site/index.html', 'site/ui.js', 'site/logic.mjs', 'site/styles.css', 'site/meta.json', 'site/og.png', 'site/manifest.webmanifest', 'site/icon.svg', 'DESIGN.md'])
  if (!existsSync(new URL('../' + f, import.meta.url))) { console.error('missing', f); fail++; }
for (let i = 0; i < 500; i++) {
  const t = randomTarget();
  if (t < TARGET_MIN || t > TARGET_MAX) { console.error('range', t); fail++; }
}
const s = shareText({ errors: [5, -12, 3], preds: ['just', 'just', 'just'] });
if (s.includes('6.42') || s.includes('6.47') || s.includes('ミリ秒')) { console.error('leak in share', s); fail++; }
if (/\d+\.\d+秒/.test(trapText({ name: 'x', score: 900 }))) { console.error('leak in trap text'); fail++; }
// 旧名が画面・メタに残っていないこと（リポジトリ名10byo-stopは除く）
for (const f of ['site/index.html', 'site/ui.js', 'site/meta.json', 'site/manifest.webmanifest', 'index.html', 'README.md']) {
  const body = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  if (body.includes('10秒ストップ')) { console.error('old name remains in', f); fail++; }
  if (!body.includes('しこみ秒')) { console.error('new name missing in', f); fail++; }
}
// 挑戦リンクの往復と検証穴
if (!decodeChallenge(encodeChallenge({ targetCs: 642, score: null, name: '' }))) { console.error('roundtrip'); fail++; }
if (decodeChallenge('t=642&s=99999')) { console.error('score hole'); fail++; }
console.log(fail ? 'FAIL' : 'OK'); process.exit(fail ? 1 : 0);
