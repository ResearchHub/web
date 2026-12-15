// node render.cjs <out dir> [files…]: renders each concept at 1080×1350
const {chromium}=require('/Users/kobe/rh/exp1/researchhub/.claude/worktrees/activity-page-redesign-fe9114/node_modules/playwright');
const fs=require('fs'),path=require('path');
(async()=>{const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const files=process.argv.slice(3).length?process.argv.slice(3):fs.readdirSync(__dirname).filter(f=>/^[a-e]-.*html$/.test(f));
const b=await chromium.launch();const brain='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'brain.png')).toString('base64');
for(const f of files){const p=await b.newPage({viewport:{width:1080,height:1350}});p.on('pageerror',e=>console.log(f,e.message));
await p.addInitScript(`window.BRAIN=${JSON.stringify(brain)}`);await p.goto('file://'+path.join(__dirname,f));await p.waitForSelector('body[data-ready]');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
await p.screenshot({path:path.join(out,f.replace('.html','.png'))});await p.close()}
await b.close()})()
