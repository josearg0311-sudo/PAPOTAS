const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const S='/tmp/claude-0/s/684029147059/scratchpad/', R='/home/user/PAPOTAS/peliculas/';
const b64=(p,m)=>`data:${m};base64,`+fs.readFileSync(p).toString('base64');
const F=b64('/home/user/PAPOTAS/canal/recursos/fuentes/montserrat-latin-900-normal.woff','font/woff');
const LOGO=b64(S+'pag/logo.png','image/png');
const L=JSON.parse(fs.readFileSync(S+'portadas.json'));
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const it of L){
 let bg;if(it.bg) bg=`<img class="bg" src="${b64(it.bg,'image/jpeg')}">`;
 if(it.pj) bg+=`<img class="pj" style="transform:translateY(${it.sh||0}px) scale(${it.sc||1})" src="${b64(it.pj,'image/png')}">`;
 const html=`<style>@font-face{font-family:M;src:url(${F})}
 body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#140806;font-family:M;position:relative}
 .bg,.pj{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
 .g{position:absolute;inset:0;background:linear-gradient(#140806f2 0%,#140806cc 22%,#14080600 42%,#14080600 78%,#140806aa 100%)}
 .logo{position:absolute;top:70px;left:50%;transform:translateX(-50%);width:190px;filter:drop-shadow(0 6px 14px #000a)}
 .t{position:absolute;top:290px;left:50px;right:50px;text-align:center;color:#fff;text-transform:uppercase;line-height:.98;font-size:${it.fs}px;
  -webkit-text-stroke:10px #1a0a06;paint-order:stroke fill;text-shadow:0 10px 0 #1a0a06,0 14px 30px #000c;letter-spacing:-1px}
 .row{position:absolute;left:0;right:0;display:flex;justify-content:center;gap:18px;top:var(--y)}
 .pill{font-size:54px;color:#fff;background:#e8201a;padding:14px 34px 16px;border-radius:999px;border:6px solid #1a0a06;box-shadow:0 8px 0 #1a0a06;transform:rotate(-2deg)}
 .pill.y{background:#ffc93c;color:#2a1200;transform:rotate(2deg)}</style>
 ${bg}<div class="g"></div><img class="logo" src="${LOGO}"><div class="t" id="t">${it.titulo}</div>
 <div class="row" id="r"><span class="pill">${it.p1}</span><span class="pill y">${it.p2}</span></div>`;
 await p.setContent(html);await p.evaluate(()=>document.fonts.ready);
 await p.evaluate(()=>{const t=document.getElementById('t');let f=parseFloat(getComputedStyle(t).fontSize);
  while((t.offsetHeight>520||t.scrollWidth>t.clientWidth)&&f>60){f-=4;t.style.fontSize=f+'px'}
  document.getElementById('r').style.setProperty('--y',(t.offsetTop+t.offsetHeight+40)+'px')});
 await p.waitForTimeout(80);
 await p.screenshot({path:R+'Portadas/'+it.id+' - portada.jpg',type:'jpeg',quality:90});console.log(it.id);
}
await b.close()})();
