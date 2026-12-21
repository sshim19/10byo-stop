// 純粋ロジック。UIから分離し、テスト可能にする（テンプレート踏襲）
// 「しこみ秒」: 送る側が目標秒数を仕込んで挑戦リンクを送る。
// 受け取った人は同じ目標に3回で寄せる。1・2回目は誤差の大きさは伏せ、
// 早い/遅いの方向だけが分かる。止めた直後、結果を見る前に自分の誤差の
// 向きを予測し、その的中も点になる。
export const TARGET_MIN = 250; // 2.50秒
export const TARGET_MAX = 1200; // 12.00秒
export const JUST_CS = 15; // ±0.15秒以内は「ぴったり圏内」
export const SCORE_MAX = 1300;

export function clampTarget(cs) {
  return Math.min(TARGET_MAX, Math.max(TARGET_MIN, Math.round(cs)));
}
export function randomTarget(rand = Math.random) {
  return TARGET_MIN + Math.floor(rand() * (TARGET_MAX - TARGET_MIN + 1));
}
// 誤差（cs、符号付き）→ 向き。大きさはここでは返さない（方向だけ開示するため）
export function direction(errCs) {
  if (Math.abs(errCs) <= JUST_CS) return 'just';
  return errCs < 0 ? 'early' : 'late';
}
export function predictionHit(errCs, pred) {
  return direction(errCs) === pred;
}
export function mark(errCs) {
  const a = Math.abs(errCs);
  if (a <= 5) return '🟩';
  if (a <= 15) return '🟨';
  if (a <= 35) return '🟧';
  return '🟥';
}
// 3回の収束スコア。最終回の近さが主、自己予測の的中と寄せ具合が加算。
export function scoreRun(errors, preds) {
  const abs = errors.map(Math.abs);
  const finalAbs = abs[abs.length - 1];
  const base = Math.max(0, 1000 - finalAbs * 8);
  const hits = errors.filter((e, i) => predictionHit(e, preds[i])).length;
  const predBonus = hits * 50;
  let convergeBonus = 0;
  if (abs.length === 3 && abs[2] < abs[1] && abs[1] < abs[0]) convergeBonus = 100;
  else if (abs.length === 3 && abs[2] < abs[0]) convergeBonus = 50;
  return { total: base + predBonus + convergeBonus, base, predBonus, convergeBonus, hits, finalAbs };
}
export function titleFor(total) {
  if (total >= 1050) return '体内時計の職人';
  if (total >= 900) return '寄せ上手';
  if (total >= 700) return 'なかなかの寄せ';
  if (total >= 450) return 'だいたい寄ってる';
  return 'のびのび体内時計';
}
// 共有文には仕込んだ秒数も正確なタイミング・誤差も載せない（開くまで秘密）
export function shareText({ errors, preds }) {
  const s = scoreRun(errors, preds);
  const marks = errors.map(mark).join('');
  const predMarks = errors.map((e, i) => (predictionHit(e, preds[i]) ? '○' : '×')).join('');
  return `しこみ秒 ${marks}\n自己予測 ${predMarks}　3回で寄せて ${s.total}点「${titleFor(s.total)}」`;
}
export function trapText({ name, score }) {
  const who = name ? `${name}が` : '';
  const bar = score == null ? '' : `（記録 ${score}点）`;
  return `${who}秒数を仕込みました${bar}。何秒かは開くまで秘密。3回で寄せられる？`;
}
export function encodeChallenge({ targetCs, score, name }) {
  const p = new URLSearchParams({ t: String(clampTarget(targetCs)) });
  if (score != null) p.set('s', String(Math.round(score)));
  if (name) p.set('n', name.slice(0, 12));
  return p.toString();
}
const intParam = (p, key) => {
  const v = p.get(key);
  if (v == null || !/^\d+$/.test(v)) return null;
  return Number(v);
};
export function decodeChallenge(qs) {
  const p = new URLSearchParams(qs);
  if (!p.has('t')) return null;
  const t = intParam(p, 't');
  if (t == null || t < TARGET_MIN || t > TARGET_MAX) return null;
  const name = (p.get('n') || '').slice(0, 12);
  // 旧「10秒ストップ」形式（d=日付&e=中央値誤差）のリンクも受け付ける
  if (p.has('e') && !p.has('s')) {
    const e = intParam(p, 'e');
    if (e == null || e > 9999) return null;
    return { targetCs: t, score: null, legacyMedErr: e, name };
  }
  let score = null;
  if (p.has('s')) {
    score = intParam(p, 's');
    if (score == null || score > SCORE_MAX) return null;
  }
  return { targetCs: t, score, legacyMedErr: null, name };
}
