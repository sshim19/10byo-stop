// 純粋ロジック。UIから分離し、テスト可能にする（テンプレート踏襲）
export function hashSeed(str){let h=2166136261;for(const c of str){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
export function dailyTarget(dateStr){ // 3.00〜9.99秒、全員同じ
  const h=hashSeed('10byo:'+dateStr); return 300 + (h % 700);
}
export function randomTarget(rand=Math.random){return 300+Math.floor(rand()*700)}
export function median(a){const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)]}
export function grade(errCs){ // 誤差→色と称号
  const a=Math.abs(errCs);
  if(a<=3)return{mark:'🟩',label:'人間ストップウォッチ'};
  if(a<=8)return{mark:'🟩',label:'体内時計の達人'};
  if(a<=15)return{mark:'🟨',label:'なかなかの時間感覚'};
  if(a<=30)return{mark:'🟧',label:'だいたい合ってる'};
  return{mark:'🟥',label:'時間は自由だ'};
}
export function shareText({date,targetMs,errors}){
  const med=median(errors.map(Math.abs));
  const marks=errors.map(e=>grade(e).mark).join('');
  return `10秒ストップ ${date}\n目標 ${(targetMs/100).toFixed(2)}秒 ${marks}\n誤差の中央値 ${med*10}ミリ秒「${grade(med).label}」`;
}
export function encodeChallenge({date,targetMs,medErr,name}){
  const p=new URLSearchParams({d:date,t:String(targetMs),e:String(medErr)});
  if(name)p.set('n',name.slice(0,12));
  return p.toString();
}
export function decodeChallenge(qs){
  const p=new URLSearchParams(qs);
  const d=p.get('d');if(!p.has('t')||!p.has('e')||p.get('t')===''||p.get('e')==='')return null;const t=Number(p.get('t')),e=Number(p.get('e'));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d||''))return null;const dt=new Date(d+'T00:00:00Z');if(isNaN(dt)||dt.toISOString().slice(0,10)!==d)return null;
  if(!Number.isInteger(t)||t<300||t>999)return null;
  if(!Number.isInteger(e)||e<0||e>9999)return null;
  return{date:d,targetMs:t,medErr:e,name:(p.get('n')||'').slice(0,12)};
}
