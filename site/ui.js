import {dailyTarget,randomTarget,median,grade,shareText,encodeChallenge,decodeChallenge} from './logic.mjs';
const app=document.getElementById('app');
const today=new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD local
const chal=decodeChallenge(location.search.slice(1));
const brokenLink=location.search.length>1&&!chal;
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let mode=chal?'challenge':'daily';
let target=chal?chal.targetMs:dailyTarget(today);
let errors=[],startAt=0,running=false;
if(mode==='daily'){try{const saved=JSON.parse(localStorage.getItem('10byo:'+today)||'null');if(saved&&saved.target===target&&Array.isArray(saved.errors)&&saved.errors.length===3)errors=saved.errors}catch(e){}}
const fmt=cs=>(cs/100).toFixed(2);
function render(msg){
  const done=errors.length>=3;
  const med=done?median(errors.map(Math.abs)):null;
  app.innerHTML=`
   <h1>⏱️ 10秒ストップ</h1>
   <p class="sub">${mode==='daily'?'今日の目標（全員同じ）':mode==='challenge'?'挑戦状が届いています':'練習（ランダム）'}</p>
   ${chal&&mode==='challenge'?`<p class="note">${chal.name?esc(chal.name)+'さんの':'相手の'}誤差の中央値は ${chal.medErr*10}ミリ秒。これより小さく止めれば勝ち。</p>`:''}
   <div class="target">${running?'…':fmt(target)+'<small> 秒</small>'}</div>
   <div class="marks">${errors.map(e=>grade(e).mark).join('')||'・ ・ ・'}</div>
   ${done?`<p style="font-size:22px">誤差の中央値 <b>${med*10}ミリ秒</b><br>「${grade(med).label}」</p>
     ${mode==='challenge'?`<p style="font-size:20px">${med<chal.medErr?'🏆 勝ち！':med===chal.medErr?'🤝 引き分け':'😢 負け…'}</p>`:''}
     <input id="name" placeholder="ニックネーム（任意）" maxlength="12">
     <button class="act" id="share">⚔️ 友だちに挑戦状を送る</button>
     <button class="act ghost" id="card">結果カード画像を保存</button>
     <button class="act ghost" id="practice">🎲 練習（ランダムな目標）</button>
     ${mode!=='daily'?'<button class="act ghost" id="daily">今日の目標に戻る</button>':''}`
   :`<button class="pad ${running?'running':''}" id="pad">${running?'…今だと思ったらタップ！':errors.length?`あと${3-errors.length}回。タップでスタート`:'タップでスタート'}</button>
     <p class="note">${msg||'スタートすると数字は見えなくなります。体内時計だけで止めてください。3回測って中央値が記録です。'}</p>`}`;
  if(done){
    document.getElementById('share').onclick=async()=>{
      const name=document.getElementById('name').value.trim();
      const url=location.origin+location.pathname+'?'+encodeChallenge({date:mode==='challenge'?chal.date:today,targetMs:target,medErr:med,name});
      const text=shareText({date:mode==='practice'?'練習':mode==='challenge'?chal.date:today,targetMs:target,errors})+'\n挑戦状：'+url;
      try{ if(navigator.share){await navigator.share({text})}else throw 0 }
      catch(e){ if(e&&e.name==='AbortError')return; await navigator.clipboard.writeText(text); alert('挑戦状をコピーしました'); }
    };
    document.getElementById('card').onclick=()=>saveCard(med);
    document.getElementById('practice').onclick=()=>{mode='practice';target=randomTarget();errors=[];render()};
    const d=document.getElementById('daily'); if(d)d.onclick=()=>{mode='daily';target=dailyTarget(today);errors=[];render()};
  }else{
    document.getElementById('pad').onclick=()=>{
      if(!running){running=true;startAt=performance.now();render();return}
      const elapsed=Math.round((performance.now()-startAt)/10); // cs
      const err=elapsed-target; errors.push(err); running=false;
      if(mode==='daily'&&errors.length===3){try{localStorage.setItem('10byo:'+today,JSON.stringify({target,errors}))}catch(e){}}
      render(errors.length<3?`${fmt(elapsed)}秒でストップ（誤差 ${Math.abs(err)*10}ミリ秒${err>0?'遅い':err<0?'早い':'ぴったり'}）`:'');
    };
  }
}
function saveCard(med){
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');
  x.fillStyle='#0f172a';x.fillRect(0,0,1080,1350);x.fillStyle='#f8fafc';x.textAlign='center';
  x.font='bold 84px sans-serif';x.fillText('⏱️ 10秒ストップ',540,220);
  x.font='64px sans-serif';x.fillText(`目標 ${fmt(target)} 秒`,540,420);
  x.font='110px sans-serif';x.fillText(errors.map(e=>grade(e).mark).join(''),540,620);
  x.font='bold 76px sans-serif';x.fillText(`誤差 ${med*10}ミリ秒`,540,820);
  x.font='64px sans-serif';x.fillText(`「${grade(med).label}」`,540,960);
  x.fillStyle='#94a3b8';x.font='44px sans-serif';x.fillText(today,540,1180);
  const a=document.createElement('a');a.download='10byo-stop.png';a.href=c.toDataURL('image/png');a.click();
}
render();
