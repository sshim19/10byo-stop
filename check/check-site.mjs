// 出荷前検査：共有文に正確なタイミングが漏れない・目標範囲・必須ファイル
import {dailyTarget,shareText} from '../site/logic.mjs';
import {existsSync} from 'node:fs';
let fail=0;
for(const f of ['site/index.html','site/ui.js','site/logic.mjs','site/styles.css','site/meta.json','site/og.png','site/manifest.webmanifest','site/icon.svg','DESIGN.md'])
  if(!existsSync(new URL('../'+f,import.meta.url))){console.error('missing',f);fail++}
for(let m=1;m<=12;m++)for(let d=1;d<=28;d++){
  const t=dailyTarget(`2026-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`);
  if(t<300||t>999){console.error('range',t);fail++}
}
const s=shareText({date:'2026-12-21',targetMs:642,errors:[5,-12,3]});
if(s.includes('6.47')||s.includes('6.30')){console.error('leak');fail++}
console.log(fail?'FAIL':'OK');process.exit(fail?1:0);
