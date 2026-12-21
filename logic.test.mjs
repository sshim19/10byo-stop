import test from 'node:test'; import assert from 'node:assert';
import { TARGET_MIN, TARGET_MAX, clampTarget, randomTarget, direction, predictionHit, mark, scoreRun, titleFor, shareText, trapText, encodeChallenge, decodeChallenge } from './site/logic.mjs';

test('target range & clamp', () => {
  assert.equal(clampTarget(100), TARGET_MIN);
  assert.equal(clampTarget(99999), TARGET_MAX);
  assert.equal(clampTarget(642), 642);
  for (let i = 0; i < 200; i++) { const t = randomTarget(); assert.ok(t >= TARGET_MIN && t <= TARGET_MAX); }
});
test('direction only, just zone', () => {
  assert.equal(direction(-16), 'early');
  assert.equal(direction(-15), 'just');
  assert.equal(direction(0), 'just');
  assert.equal(direction(15), 'just');
  assert.equal(direction(16), 'late');
});
test('prediction hit', () => {
  assert.ok(predictionHit(-40, 'early'));
  assert.ok(!predictionHit(-40, 'late'));
  assert.ok(predictionHit(3, 'just'));
});
test('mark order', () => { assert.equal(mark(2), '🟩'); assert.equal(mark(10), '🟨'); assert.equal(mark(99), '🟥'); });
test('score: final closeness + prediction + convergence', () => {
  const s = scoreRun([-60, -30, -5], ['early', 'early', 'just']);
  assert.equal(s.base, 960); assert.equal(s.hits, 3); assert.equal(s.predBonus, 150);
  assert.equal(s.convergeBonus, 100); assert.equal(s.total, 1210);
});
test('score: no convergence, far final', () => {
  const s = scoreRun([5, 40, 200], ['late', 'late', 'late']);
  assert.equal(s.base, 0); assert.equal(s.convergeBonus, 0); assert.equal(s.hits, 2);
});
test('score: partial convergence', () => {
  assert.equal(scoreRun([50, 80, 20], ['late', 'late', 'late']).convergeBonus, 50);
});
test('title thresholds', () => { assert.equal(titleFor(1210), '体内時計の職人'); assert.equal(titleFor(100), 'のびのび体内時計'); });
test('share leaks neither target nor exact timing/error', () => {
  const t = shareText({ errors: [5, -12, 3], preds: ['just', 'just', 'just'] });
  assert.ok(t.includes('しこみ秒'));
  assert.ok(!t.includes('6.42') && !t.includes('6.47') && !t.includes('120') && !t.includes('ミリ秒'));
});
test('trap text hides target seconds', () => {
  const t = trapText({ name: 'たろう', score: 900 });
  assert.ok(t.includes('たろう') && t.includes('900'));
  assert.ok(!/\d+\.\d+秒/.test(t));
  assert.ok(!trapText({ name: '', score: null }).includes('点）'));
});
test('challenge roundtrip with and without score', () => {
  assert.deepEqual(decodeChallenge(encodeChallenge({ targetCs: 642, score: 900, name: 'たろう' })),
    { targetCs: 642, score: 900, legacyMedErr: null, name: 'たろう' });
  assert.deepEqual(decodeChallenge(encodeChallenge({ targetCs: 723, score: null, name: '' })),
    { targetCs: 723, score: null, legacyMedErr: null, name: '' });
});
test('legacy 10byo link accepted', () => {
  assert.deepEqual(decodeChallenge('d=2026-12-21&t=642&e=5&n=%E3%81%9F%E3%82%8D%E3%81%86'),
    { targetCs: 642, score: null, legacyMedErr: 5, name: 'たろう' });
});
test('broken challenge holes rejected', () => {
  assert.equal(decodeChallenge(''), null);
  assert.equal(decodeChallenge('t='), null);
  assert.equal(decodeChallenge('t=100'), null); // 範囲外
  assert.equal(decodeChallenge('t=1201'), null);
  assert.equal(decodeChallenge('t=642.5'), null);
  assert.equal(decodeChallenge('t=642&s='), null);
  assert.equal(decodeChallenge('t=642&s=99999'), null);
  assert.equal(decodeChallenge('t=642&s=-1'), null);
  assert.equal(decodeChallenge('t=642&e='), null);
  assert.equal(decodeChallenge('s=900'), null);
});
