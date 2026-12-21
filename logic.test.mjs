import test from 'node:test'; import assert from 'node:assert';
import {dailyTarget,median,grade,shareText,encodeChallenge,decodeChallenge} from './site/logic.mjs';
test('daily same & range',()=>{assert.equal(dailyTarget('2026-12-21'),dailyTarget('2026-12-21'));for(let i=1;i<28;i++){const t=dailyTarget(`2026-12-${String(i).padStart(2,'0')}`);assert.ok(t>=300&&t<=999)}});
test('daily varies',()=>{const s=new Set([...Array(30)].map((_,i)=>dailyTarget(`2027-01-${String(i+1).padStart(2,'0')}`)));assert.ok(s.size>20)});
test('median',()=>{assert.equal(median([10,2,5]),5)});
test('grade order',()=>{assert.equal(grade(2).mark,'🟩');assert.equal(grade(99).mark,'🟥')});
test('share no exact timing',()=>{const t=shareText({date:'2026-12-21',targetMs:642,errors:[5,-12,3]});assert.ok(t.includes('6.42'));assert.ok(!t.includes('6.47'))});
test('challenge roundtrip',()=>{const q=encodeChallenge({date:'2026-12-21',targetMs:642,medErr:5,name:'たろう'});assert.deepEqual(decodeChallenge(q),{date:'2026-12-21',targetMs:642,medErr:5,name:'たろう'})});
test('broken challenge',()=>{assert.equal(decodeChallenge('d=x&t=1&e=2'),null);assert.equal(decodeChallenge(''),null)});
test('challenge holes rejected',()=>{
 assert.equal(decodeChallenge('d=2026-12-21&t=642'),null);
 assert.equal(decodeChallenge('d=2026-12-21&t=642&e='),null);
 assert.equal(decodeChallenge('d=2026-99-99&t=642&e=5'),null);
 assert.equal(decodeChallenge('d=2026-12-21&t=9999&e=5'),null);
});
