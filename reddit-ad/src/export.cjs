// node export.cjs <out dir>: renders c1-final.html at every Reddit image size, plus the 400×300 thumbnail
const {chromium}=require('/Users/kobe/rh/exp1/researchhub/.claude/worktrees/activity-page-redesign-fe9114/node_modules/playwright');
const fs=require('fs'),path=require('path');
const SIZES=[['4x5',1080,1350,960,236,118],['3x4',1080,1440,960,266,124],['1x1',1080,1080,900,196,104],['4x3',1440,1080,1160,190,104],['16x9',1920,1080,1420,190,104],['thumb',1440,1080,1160,190,104]];
(async()=>{const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();
for(const [n,W,H,CW,TH,HS] of SIZES){const thumb=n=='thumb';const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:thumb?400/W:1});p.on('pageerror',e=>console.log(n,e.message));
await p.goto(`file://${path.join(__dirname,'c1-final.html')}#${W},${H},${CW},${TH},${HS}`);await p.waitForSelector('body[data-ready]');await p.waitForTimeout(400);
const f=thumb?'conscious-thumbnail-400x300.png':`conscious-${n}-${W}x${H}.png`;await p.screenshot({path:path.join(out,f)});console.log(f,await p.evaluate(()=>k.style.transform));await p.close()}
await b.close()})()
