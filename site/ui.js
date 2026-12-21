import { TARGET_MIN, TARGET_MAX, clampTarget, randomTarget, direction, predictionHit, mark, scoreRun, titleFor, shareText, trapText, encodeChallenge, decodeChallenge } from './logic.mjs';

const app = document.getElementById('app');
const chal = decodeChallenge(location.search.slice(1));
const brokenLink = location.search.length > 1 && !chal;
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = cs => (cs / 100).toFixed(2);
const DIR_LABEL = { early: '早かった', just: 'ぴったり圏内', late: '遅かった' };

let myName = '';
try { myName = localStorage.getItem('shikomi:name') || ''; } catch (e) {}
function saveName(n) { myName = n; try { localStorage.setItem('shikomi:name', n); } catch (e) {} }

// screen: 'setup'（仕込む）| 'play'（挑む）| 'result'
let screen = chal ? 'play' : 'setup';
let trapTarget = 642; // 仕込み中の秒数
let target = chal ? chal.targetCs : trapTarget;
let fromChallenge = !!chal; // 受け取った仕込みに挑んでいるか
let errors = [], preds = [], running = false, startAt = 0, pendingErr = null, feedback = '';

async function shareOrCopy(text, doneMsg) {
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
    throw 0;
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    await navigator.clipboard.writeText(text);
    alert(doneMsg);
  }
}
const challengeUrl = (targetCs, score, name) =>
  location.origin + location.pathname + '?' + encodeChallenge({ targetCs, score, name });

function header(sub) {
  return `<h1>✉️ しこみ秒</h1><p class="sub">${sub}</p>`;
}

function renderSetup() {
  app.innerHTML = `
   ${header('秒数を仕掛けて、友だちに送ろう')}
   ${brokenLink ? '<p class="warn">リンクが壊れているようです。自分で仕込むところから始められます。</p>' : ''}
   <p class="note">仕込む秒数を決めて挑戦リンクを送るだけ。何秒かは、相手が開くまで秘密です。<br>
   相手は数字を見ずに止めて、早い／遅いの方向だけを頼りに<b>3回で寄せます</b>。</p>
   <div class="target">${fmt(trapTarget)}<small> 秒を仕込む</small></div>
   <input type="range" id="slider" min="${TARGET_MIN}" max="${TARGET_MAX}" step="1" value="${trapTarget}" aria-label="仕込む秒数">
   <div class="row">
     <button class="chip" data-d="-10">−0.10</button>
     <button class="chip" data-d="-1">−0.01</button>
     <button class="chip" data-d="1">＋0.01</button>
     <button class="chip" data-d="10">＋0.10</button>
     <button class="chip" id="dice">🎲 おまかせ</button>
   </div>
   <div class="row">
     ${[333, 555, 777, 999].map(v => `<button class="chip" data-v="${v}">${fmt(v)}秒</button>`).join('')}
   </div>
   <input id="name" placeholder="ニックネーム（任意）" maxlength="12" value="${esc(myName)}">
   <button class="act" id="send">✉️ この秒数で仕込んで送る</button>
   <button class="act ghost" id="self">まず自分で止めて、記録も仕込む</button>
   <p class="note">誕生日や記念日の数字を仕込むのもおすすめ（例：7月23日なら7.23秒）。</p>`;
  const slider = document.getElementById('slider');
  slider.oninput = () => { trapTarget = clampTarget(Number(slider.value)); document.querySelector('.target').innerHTML = `${fmt(trapTarget)}<small> 秒を仕込む</small>`; };
  document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { trapTarget = clampTarget(trapTarget + Number(b.dataset.d)); renderSetup(); });
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { trapTarget = Number(b.dataset.v); renderSetup(); });
  document.getElementById('dice').onclick = () => { trapTarget = randomTarget(); renderSetup(); };
  document.getElementById('send').onclick = async () => {
    const name = document.getElementById('name').value.trim(); saveName(name);
    const text = trapText({ name, score: null }) + '\n' + challengeUrl(trapTarget, null, name);
    await shareOrCopy(text, '仕込みリンクをコピーしました');
  };
  document.getElementById('self').onclick = () => {
    saveName(document.getElementById('name').value.trim());
    startPlay(trapTarget, false);
  };
}

function startPlay(t, isChallenge) {
  target = t; fromChallenge = isChallenge;
  errors = []; preds = []; running = false; pendingErr = null; feedback = '';
  screen = 'play'; renderPlay();
}

function renderPlay() {
  const attempt = errors.length + 1;
  const intro = fromChallenge && errors.length === 0 && pendingErr == null && !running
    ? `<p class="note">${chal.name ? esc(chal.name) + 'さんから' : ''}仕込みが届いています。${chal.score != null ? `相手の記録は <b>${chal.score}点</b>。これを超えれば勝ち。` : chal.legacyMedErr != null ? `相手の誤差の中央値は ${chal.legacyMedErr * 10}ミリ秒でした。` : '記録なしの仕込みです。'}</p>` : '';
  const marksRow = [0, 1, 2].map(i =>
    i < errors.length ? mark(errors[i]) : i === errors.length && pendingErr != null ? '❓' : '・').join(' ');
  let body = '';
  if (pendingErr != null) {
    body = `
     <p class="big">止めた！ 結果を見る前に予測して</p>
     <p class="note">今のストップ、目標よりどうだったと思う？ 当たると＋50点。</p>
     <div class="predrow">
       <button class="pred" data-p="early">早かった<br>と思う</button>
       <button class="pred" data-p="just">ぴったり圏内<br>だと思う</button>
       <button class="pred" data-p="late">遅かった<br>と思う</button>
     </div>`;
  } else {
    body = `
     <button class="pad ${running ? 'running' : ''}" id="pad">${running ? '…今だと思ったらタップ！' : `${attempt}回目。タップでスタート`}</button>
     <p class="note">${feedback || 'スタートすると数字は見えなくなります。1・2回目は早い／遅いの方向だけ分かります。方向を頼りに3回目で寄せてください。'}</p>`;
  }
  app.innerHTML = `
   ${header(fromChallenge ? '仕込まれた秒数に挑む' : '自分の仕込みに挑む')}
   ${intro}
   <div class="target">${running ? '…' : fmt(target) + '<small> 秒</small>'}</div>
   <div class="marks">${marksRow}</div>
   ${body}
   ${!running && pendingErr == null ? '<button class="act ghost" id="back">✉️ 自分で秒数を仕込む</button>' : ''}`;
  if (pendingErr != null) {
    document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      const pred = b.dataset.p;
      const err = pendingErr; pendingErr = null;
      errors.push(err); preds.push(pred);
      if (errors.length >= 3) { screen = 'result'; renderResult(); return; }
      const hit = predictionHit(err, pred);
      feedback = `${errors.length}回目は「${DIR_LABEL[direction(err)]}」。予測は${hit ? '的中 ○' : '外れ ×'}。大きさはまだ秘密。${direction(err) === 'just' ? 'その感覚をもう一度。' : direction(err) === 'early' ? '次は少し長めに待ってみて。' : '次は少し早めに止めてみて。'}`;
      renderPlay();
    });
  } else {
    document.getElementById('pad').onclick = () => {
      if (!running) { running = true; startAt = performance.now(); feedback = ''; renderPlay(); return; }
      const elapsed = Math.round((performance.now() - startAt) / 10); // cs
      if (elapsed < 30) return; // 誤タップは無視して計測続行
      running = false; pendingErr = elapsed - target; renderPlay();
    };
    const back = document.getElementById('back');
    if (back) back.onclick = () => { screen = 'setup'; renderSetup(); };
  }
}

function renderResult() {
  const s = scoreRun(errors, preds);
  const verdict = fromChallenge && chal.score != null
    ? `<p class="big">${s.total > chal.score ? '🏆 勝ち！' : s.total === chal.score ? '🤝 引き分け' : '😢 負け…'}（相手 ${chal.score}点）</p>` : '';
  const rows = errors.map((e, i) =>
    `<div class="rrow"><span>${i + 1}回目 ${mark(e)}</span><span>${Math.abs(e) * 10}ミリ秒${e > 0 ? '遅い' : e < 0 ? '早い' : 'ぴったり'}</span><span>予測 ${predictionHit(e, preds[i]) ? '○' : '×'}</span></div>`).join('');
  app.innerHTML = `
   ${header('3回で寄せた結果')}
   <div class="target">${s.total}<small> 点</small></div>
   <p class="big">「${titleFor(s.total)}」</p>
   ${verdict}
   <div class="marks result-marks">${errors.map(mark).join(' ')}</div>
   ${rows}
   <p class="note">内訳：最終回の近さ ${s.base}点 ＋ 自己予測 ${s.hits}/3的中 ${s.predBonus}点 ＋ 寄せ具合 ${s.convergeBonus}点<br>
   仕込まれていたのは ${fmt(target)}秒でした。</p>
   <input id="name" placeholder="ニックネーム（任意）" maxlength="12" value="${esc(myName)}">
   <button class="act" id="share">✉️ この秒数と記録を仕込んで送る</button>
   <button class="act ghost" id="retry">同じ秒数でもう一度</button>
   <button class="act ghost" id="newtrap">別の秒数を仕込む</button>
   <button class="act ghost" id="card">結果カード画像を保存</button>`;
  document.getElementById('share').onclick = async () => {
    const name = document.getElementById('name').value.trim(); saveName(name);
    const text = shareText({ errors, preds }) + '\n' + trapText({ name, score: s.total }) + '\n' + challengeUrl(target, s.total, name);
    await shareOrCopy(text, '仕込みリンクをコピーしました');
  };
  document.getElementById('retry').onclick = () => startPlay(target, fromChallenge);
  document.getElementById('newtrap').onclick = () => { screen = 'setup'; renderSetup(); };
  document.getElementById('card').onclick = () => saveCard(s);
}

function saveCard(s) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  x.fillStyle = '#0f172a'; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = '#f8fafc'; x.textAlign = 'center';
  x.font = 'bold 84px sans-serif'; x.fillText('✉️ しこみ秒', 540, 220);
  x.font = '110px sans-serif'; x.fillText(errors.map(mark).join(''), 540, 440);
  x.font = 'bold 110px sans-serif'; x.fillText(`${s.total}点`, 540, 640);
  x.font = '64px sans-serif'; x.fillText(`「${titleFor(s.total)}」`, 540, 780);
  x.font = '56px sans-serif';
  x.fillText(`自己予測 ${errors.map((e, i) => predictionHit(e, preds[i]) ? '○' : '×').join('')}`, 540, 920);
  x.fillStyle = '#94a3b8'; x.font = '44px sans-serif';
  x.fillText('秒数を仕掛けて送るゲーム', 540, 1120);
  const a = document.createElement('a'); a.download = 'shikomi-byo.png'; a.href = c.toDataURL('image/png'); a.click();
}

// 計測中に画面を離れたらその回はやり直し（外部の時計確認防止）
document.addEventListener('visibilitychange', () => {
  if (document.hidden && running) {
    running = false; feedback = '画面を離れたので、この回はやり直しです。';
    if (screen === 'play') renderPlay();
  }
});

if (screen === 'setup') renderSetup(); else renderPlay();
