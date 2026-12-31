"""Un mundo por pantalla: composición, letra, forma y color de acción propios.
Escribe el bloque final de estilo.css (marco) y partes.css (dentro de cada parte).
En el texto: @H @A @D @V = pantalla Hoy, Agenda, Dinero, Deudas."""
import re
from pathlib import Path
A=Path(__file__).parent
K={'H':'papel','A':'cielo','D':'cobalto','V':'vino'}
FU=''
MARCO=FU+r'''
/* ---- cabecera, barra y menú: cada pantalla con su pieza ---- */
@H #top{box-shadow:none!important}@H #tit{font-weight:500;font-size:22px;letter-spacing:-.03em}
@H #logo{border-radius:50%!important}@H #top>button{border-radius:50%;background:#0000;box-shadow:none!important}
@H #frase{border-radius:28px}@H #nav .mas>i,@H #nav .mas{border-radius:50%!important}@H #nav .mas>i{width:54px;height:54px}@H #frase{background:var(--mup)!important}@H body{background:linear-gradient(var(--mu1),var(--mu2) 38%,var(--mu3))}
@A #top{box-shadow:none!important;border:0}@A #tit{font-weight:600;font-size:23px;letter-spacing:-.035em}@A #logo{border-radius:13px!important}
@A #top>button{border-radius:50%;background:#ffffff14;box-shadow:none!important}
@A #frase{border-radius:18px;background:var(--mup)!important;outline:0;box-shadow:none!important}@A #frase button{border-radius:14px}
@A #nav [aria-current]>i{border-radius:14px!important;background:var(--mub)!important;color:#fff!important;box-shadow:none!important}
@A #nav .mas,@A #nav .mas>i{border-radius:18px!important}@A body{background:linear-gradient(var(--mu1),var(--mu2) 42%,var(--mu3))}
@D #tit{font-weight:600;font-size:22px;letter-spacing:-.03em}@D #logo{border-radius:10px!important}
@D #top>button{border-radius:10px;background:none;box-shadow:inset 0 0 0 1px #ffffff2b!important}
@D #frase{border-radius:12px;background:var(--mup);outline:1px solid #ffffff2b}@D #frase button{border-radius:9px}
@D #nav [aria-current]>i{background:none!important;box-shadow:none!important;color:var(--d2)!important}@D #nav [aria-current]{color:var(--d2)}
@D #nav .mas,@D #nav .mas>i{border-radius:12px!important}
@V #tit{font-weight:700;font-size:23px;letter-spacing:-.035em}@V #logo{border-radius:14px!important}
@V #top>button{border-radius:14px;background:#ffffff14;box-shadow:none!important}
@V #frase{border-radius:16px;background:var(--mup);outline:0;box-shadow:none!important}@V #frase button{border-radius:12px}
@V #nav [aria-current]>i{border-radius:10px!important;background:var(--btn)!important;color:var(--on)!important;box-shadow:none!important}
@V #nav .mas,@V #nav .mas>i{border-radius:16px!important}

/* ---- DINERO: la billetera de CAJA. Fondo casi negro, tarjetas de metal que se deslizan ---- */
@D body{background:linear-gradient(var(--mu1),var(--mu2) 46%,var(--mu3))}
@D .col .hero.din{background:none!important;box-shadow:none!important;border:0!important;border-radius:0!important;outline:0!important;padding:4px 0 0;overflow:visible}
@D .hero.din .fe{font-size:16px;font-weight:500;color:var(--mut)}
@D .hero.din .nu{font-size:clamp(34px,10.6vw,44px)!important;line-height:1.1;letter-spacing:-.05em!important;font-weight:650!important}
.rue{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:12px -16px 0;padding:6px max(16px,10.5%) 22px}.deq{margin-top:24px}.deq header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}.deq h2{margin:0;overflow-wrap:anywhere}.deq header button{color:var(--d2);font-weight:650;font-size:15px;min-height:44px;padding:0 4px}.rue::-webkit-scrollbar{display:none}
.rue .tj{flex:0 0 100%;scroll-snap-align:center;margin:0;opacity:.6;transform:scale(.94);transition:transform .28s cubic-bezier(.2,.8,.3,1),opacity .28s}.rue .tj.sel{box-shadow:0 18px 30px -14px #000b;opacity:1;transform:none}
@D body .rue .tj.fr_{height:auto;aspect-ratio:1.62;border-radius:20px;animation:none!important}
@D body .rue .tj.nva{height:auto;aspect-ratio:1.62;filter:none;width:auto;border-radius:20px;background:var(--mup);box-shadow:inset 0 0 0 1.5px #ffffff3d!important;display:grid;place-content:center;justify-items:center;gap:10px;font-weight:600;font-size:17px;opacity:1;text-shadow:none}.tj.nva>svg.i{position:static;width:30px;height:30px;color:var(--d2)}
.rue .sel::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(105deg,#fff0 40%,#ffffff52 50%,#fff0 60%) 130% 0/260% 100% no-repeat}
@media(prefers-reduced-motion:no-preference){.rue .sel::after{animation:brillo .95s .1s ease-out both}}@keyframes brillo{from{background-position:130% 0}to{background-position:-60% 0}}@media(prefers-reduced-motion:reduce){.rue .tj{transition:none}}
.pun{display:flex;justify-content:center;gap:7px;margin:-8px 0 0}.pun i{width:7px;height:7px;border-radius:4px;background:#ffffff4d;transition:width .2s}.pun i.on{width:22px;background:var(--btn)}
.gx{margin-top:16px;border-radius:18px;background:var(--mup);box-shadow:inset 0 0 0 1px #ffffff2b}.gx>p{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:10px;padding:15px 18px 0}.gx>p span{font-size:15.5px;color:var(--mut)}.gx>p b{font:650 clamp(23px,7.4vw,30px)/1.15 var(--tit);letter-spacing:-.045em;white-space:nowrap}.gx>p b.r{color:#ffb3a3}.gx>i{display:block;height:5px;margin:11px 18px 15px;border-radius:3px;background:linear-gradient(90deg,var(--d2) max(5px,var(--p)),#ffffff24 0)}
@D body .gx .cua{margin:0;padding:0;gap:0;border:0;border-top:1px solid #ffffff24;background:none!important;box-shadow:none!important;border-radius:0}@D body .gx .cua button{padding:13px 0 13px;border-radius:0;background:none;box-shadow:none!important;gap:5px;font-size:14px}@D body .gx .cua button+button{border-left:1px solid #ffffff24!important}@D body .gx .cua i{width:28px;height:28px;background:none;box-shadow:none!important}@D body .gx .cua svg{color:var(--d2)!important}
.tr3{display:grid;grid-template-columns:1.1fr 1.1fr .8fr;border-block:1px solid #ffffff24}.tr3 p{padding:12px 0 12px 12px;min-width:0}.tr3 p:first-child{padding-left:0}.tr3 p+p{border-left:1px solid #ffffff1f}.tr3 small{display:block;font-size:14px;color:var(--mut)}.tr3 b{font:650 19px/1.3 var(--tit);letter-spacing:-.03em}
@D body #curva{background:none!important;box-shadow:none!important;border-radius:0!important;padding:0;margin-top:26px;overflow:visible}#curva h2{font-size:19px;font-weight:600;letter-spacing:-.025em;margin:0 0 6px}
@D #cab{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px}@D #curva #cab .et{font-size:14.5px;color:var(--mut);font-weight:500}@D #curva #cab .num{font:650 17px/1.3 var(--tit);letter-spacing:-.02em}@D #curva #cab .ba{width:100%;font-size:13.5px}
@D #linea{margin:6px 0 0}@D #linea .g1{fill:none;stroke:var(--d2);stroke-width:2;stroke-linejoin:round}@D #linea .gp{fill:none;stroke:#fff;stroke-width:2;stroke-linejoin:round}@D #linea .gr_{fill:none;stroke:#ffffff14;stroke-width:1}@D #linea .g4{stroke:#ffffffa6;stroke-width:1;stroke-dasharray:3 4}@D #linea .g5{fill:#fff;stroke:var(--mu2);stroke-width:2}@D #linea .g3{fill:var(--mu2);stroke:var(--d2);stroke-width:1.5}
@D body :is(.cj,.rac,.al,.cons,.vr,.pul){border-radius:18px!important;box-shadow:inset 0 0 0 1px #ffffff1f!important;background:var(--mup)!important;-webkit-mask:none!important;mask:none!important}
@D section h2{font-size:19px;font-weight:600;letter-spacing:-.025em}@D section h2::before{display:none!important}
@D body .p{border-radius:10px!important}@D body .p.oro{background:none!important;color:var(--d2)!important;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--d2) 60%,#0000)!important}
@D .fch{background:none;box-shadow:none;width:36px}@D .fch.ya small{color:var(--d2)}

/* ---- DEUDAS: las monedas de CrediCero de pie, y una hoja que sube encima ---- */
@V body{background:linear-gradient(var(--mu1),var(--mu2) 40%,var(--mu3))}@V #top{background:none}
@V .col .hero.deu{background:none!important;box-shadow:none!important;border:0!important;outline:0!important;border-radius:0!important;padding:2px 0 0;overflow:visible!important}
@V .hero.deu .fe{font-size:16px;font-weight:500;color:var(--mut)}@V .hero.deu .nu{font-size:clamp(40px,12.6vw,52px)!important;line-height:1.08;letter-spacing:-.05em!important;font-weight:700!important}
.av_{height:7px;border-radius:4px;background:#ffffff29;margin:10px 0 9px;overflow:hidden}.av_ i{display:block;height:100%;min-width:9px;border-radius:4px;background:var(--btn)}
@V .hero.deu .de_{font-size:15px;color:var(--mut);margin:0}@V .hero.deu .de_ b{color:#fff}@V .hero.deu .de_ b.me_{color:var(--ac)}
.mns{display:flex;align-items:flex-end;justify-content:safe center;gap:6px;overflow-x:auto;scrollbar-width:none;margin:14px -16px 0;padding:4px 16px 0;min-height:150px}.mns::-webkit-scrollbar{display:none}
.mn{flex:0 0 auto;min-width:98px;max-width:128px;display:grid;justify-items:center;gap:2px;padding:8px 6px 14px;border-radius:18px 18px 0 0;border:0;background:none;position:relative}.mn b{font:650 16px/1.3 var(--tit);letter-spacing:-.02em}.mn>span{font-size:14.5px;color:var(--mut);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mn.on{background:linear-gradient(#fff0,#ffffff1a)}.mn.on>span{color:#fff;font-weight:650}.mn.on::after{content:"";position:absolute;bottom:0;left:50%;translate:-50%;border:9px solid #0000;border-bottom-color:var(--mup);border-top:0}
.mn .hu{fill:#ffffff0a;stroke:#ffffff70;stroke-width:1;stroke-dasharray:3 3}
@media(prefers-reduced-motion:no-preference){.ent .mo{animation:cae_ .42s calc(var(--i)*36ms) cubic-bezier(.3,.9,.4,1) both}@keyframes cae_{from{transform:translateY(-90px);opacity:0}}.mo.va,.ent .mo.va{animation:sube_ .85s .12s cubic-bezier(.4,0,.8,.6) forwards}@keyframes sube_{30%{transform:translateY(-12px)}to{transform:translate(26px,-120px) rotate(14deg);opacity:0}}}@media(prefers-reduced-motion:reduce){.mo.va{display:none}}
.hj{display:flow-root;background:var(--mup);margin:0 -16px;padding:22px 16px 4px;border-radius:26px 26px 0 0;box-shadow:inset 0 1px 0 #ffffff3d}.h2_{border-radius:0;box-shadow:0 60px 0 var(--mup);padding-block:0 18px;margin-top:-1px}
#dj h2{font-size:24px;line-height:1.15;font-weight:700;letter-spacing:-.035em;margin:0 0 6px}#dj p{font-size:16px;color:var(--mut)}.jb{display:flex;gap:9px;margin:15px 0 20px}#dt .tri b{font-size:clamp(15px,4.6vw,19px);letter-spacing:-.04em}#dt .tri p{min-width:0}@V body .jb .p{flex:1;line-height:1.15;padding-block:6px;min-height:50px;font-size:16px;border-radius:14px!important;padding-inline:8px}@V body .jb .p:not(.oro){background:none!important;box-shadow:inset 0 0 0 1px #ffffff66!important}@V body .jb .p.oro{flex:1.5}
@V #dc section>.cj{background:none!important;box-shadow:none!important;border-radius:0!important;padding:0!important;display:grid;gap:10px}
.deu_{border-radius:16px;background:var(--muq);padding:15px 16px 13px}.dt_{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:11px 12px;width:100%;text-align:left}.dt_ b{font-size:18px;font-weight:650;overflow-wrap:anywhere}.dt_ b.m{font-size:19px;font-variant-numeric:tabular-nums;letter-spacing:-.02em}.dt_>i{grid-column:1/-1;display:block;height:8px;border-radius:4px;background:#ffffff26;overflow:hidden}.dt_>i u{display:block;height:100%;min-width:8px;background:var(--btn);border-radius:4px}
.deu_ p{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:11px}.deu_ p span{font-size:15px;font-weight:550}.deu_ small{display:block;font-size:14px;font-weight:400;color:var(--mut)}.deu_.ve{box-shadow:inset 0 0 0 1px var(--mut)}.deu_.ve small{color:#fff;font-weight:600}
@V body :is(#dl .cj,#de .cj,.cae,.cons,.tri){border-radius:16px!important;background:var(--muq)!important;box-shadow:none!important;corner-shape:round!important}
@V .vd i{border-radius:3px}@V section h2{font-size:20px;font-weight:650;letter-spacing:-.03em}@V section h2::before{display:none!important}@V body .p{border-radius:12px!important}
@media(max-width:350px){@H #tit{font-size:18px!important;letter-spacing:-.045em}.rue,.mns{margin-inline:-12px}.hj{margin-inline:-12px;padding-inline:12px}.mn{min-width:88px}.deu_{padding:13px}@D body .gx .cua button{font-size:12.5px}.gx>p{padding-inline:13px}.gx>i{margin-inline:13px}.tr3 b{font-size:17px}#dj h2{font-size:21px}}
@media(min-width:960px){@D .col,@V .col{max-width:1148px}.rue{margin-inline:0;padding-inline:9%}@D body .rue .tj{max-width:430px}.mns{margin-inline:0}.hj{margin-inline:0;border-radius:24px;padding:24px 24px 20px;box-shadow:inset 0 0 0 1px #ffffff24}.h2_{padding-top:4px}@V .hero.deu .nu{font-size:54px!important}}
'''
PARTE=FU.replace('url(letra','url(letra')+r'''
/* ---- HOY: el día de FOCO. Reloj, avance y una franja de cielo donde tocas la hora y agendas ---- */
@H .dayhead.orbit[data-tod]{background:radial-gradient(120% 90% at 0 0,var(--mu1),var(--mup) 52%,var(--mu2))!important;box-shadow:inset 0 0 0 1.5px #e9c27a!important;border:0!important;border-radius:28px!important;overflow:hidden!important;display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;gap:0 12px!important;padding:20px 18px 16px!important;margin:0!important;align-items:center}
@H .dayhead.orbit::before,@H .dayhead.orbit::after{display:none!important}
@H .dayhead.orbit>.ring{display:grid!important;position:relative!important;inset:auto!important;grid-column:2;grid-row:1;width:98px!important;height:98px!important;margin:0!important}
@H .dayhead.orbit>.dayinfo{grid-column:1;grid-row:1;display:grid;padding:0!important}@H .dayhead .date{font-size:16px!important;font-weight:600!important;color:#ffdc93!important}@H .or-clock{font-size:clamp(44px,14vw,58px)!important;line-height:1.05!important;font-weight:600!important;letter-spacing:-.055em!important}@H .dayhead .msg{font-size:15.5px!important;margin-top:4px!important;color:#fff!important}
@H .dayhead.orbit>.rib-wrap{grid-column:1/-1;background:none!important;border:0!important;box-shadow:none!important;padding:0!important;margin:18px 0 0!important}@H .rib-wrap .rib-h{display:none!important}
@H .ribbon{height:64px!important;border-radius:14px!important;overflow:hidden!important;cursor:copy;background:linear-gradient(90deg,#8a6a3c 0,#e2b863 12%,#ffe7b0 32%,#f6d489 52%,#c79a5a 66%,#6b6478 78%,var(--mup) 90%,var(--mu3))!important;box-shadow:inset 0 0 0 1px #ffffff40!important}
@H .ribbon .rb-m{border-color:#0b0f1f40!important}@H .ribbon .rb-ev{top:16px!important;height:34px!important;border-radius:9px!important;background:#0b0f1f!important;color:#fff!important;box-shadow:0 0 0 1.5px #fff!important}@H .ribbon .rb-ev span{color:#fff!important}
@H .ribbon .rb-now{width:4px!important;margin-left:-2px;background:#fff!important;box-shadow:0 0 0 1.5px #0b0f1f!important;top:0!important;bottom:0!important;height:auto!important}@H .ribbon .rb-now::before,@H .dayhead.orbit .ribbon .rb-now::after{display:none!important}@H .rb-h{margin-top:7px!important}@H .rb-h i{color:#efe9da!important}
@H .dayhead.orbit>.ahs{grid-column:1/-1;width:auto;margin:16px -16.5px -14.5px!important;padding:14px 17px!important;background:var(--mu3)!important;box-shadow:none!important;border:0!important;border-radius:0 0 26px 26px!important;gap:10px!important}@H .ahs-t b{font-size:19px!important;font-weight:650!important;letter-spacing:-.03em!important;line-height:1.2!important;white-space:normal!important}@H .ahs-t small{font-size:15px!important;color:#ffdc93!important;margin-top:2px}@H .ahs>button:not(.ahs-t){border-radius:50%!important;width:48px!important;height:48px!important}
@H .plz button{border-radius:14px!important}@H .plz :is(.o,button:not(.v,.h)){background:var(--mup)!important}@H .plz .v{background:#f4efe4!important}
@H .ret button{border-radius:14px!important}
@H :is(.caja,.focus-card,.pick-btn,.mood,.top3,.lcard){border-radius:18px!important;box-shadow:none!important;background:var(--mup)!important}
@H .caja .caja{background:none!important}@H .hab-bub .c{border-radius:50%!important}@H .view h3{font-size:20px!important;font-weight:600!important;letter-spacing:-.03em!important}@H .view h3::before,@H .ret p b::before{display:none!important}@H .ret p b{font-size:20px!important;font-weight:600!important;letter-spacing:-.03em}

/* ---- AGENDA: la de FOCO, más limpia. Semana en cápsulas y el día como itinerario ---- */
@A body{background:none!important}
@A :is(.ag-views,.ag-views button){border-radius:14px!important}@A .ag-views{background:#ffffff12!important;box-shadow:none!important;border:0!important;padding:4px!important}@A .ag-views button{border-radius:11px!important;background:none!important;box-shadow:none!important;font-size:15px!important;font-weight:600!important}@A .ag-views button[aria-selected=true]{background:#f4efe4!important;color:var(--mu2)!important}
@A .ag-acts .btn{border-radius:14px!important;border:0!important;box-shadow:none!important;min-height:44px;background:#ffffff12!important}@A .ag-acts .btn.primary{background:var(--btn)!important;color:var(--on)!important}
@A .cal-head h2{font-size:22px!important;font-weight:650!important;letter-spacing:-.035em!important}@A .cal-nav{border-radius:50%!important;background:#ffffff12!important;border:0!important;box-shadow:none!important}@A .cal-nav[aria-label=Hoy]{border-radius:20px!important}
@A .tira{background:none!important;box-shadow:none!important;border:0!important;border-radius:0!important;padding:0!important;gap:6px!important}@A .tira button{border-radius:20px!important;background:#ffffff0f!important;box-shadow:none!important;border:0!important;padding:11px 0 9px!important;min-height:78px}@A .tira b{font-size:20px!important;font-weight:650!important}@A .tira [aria-pressed=true]{background:linear-gradient(var(--mua),var(--mub))!important}@A .tira [aria-pressed=true] :is(b,small){color:#fff!important}@A .tira button span i{background:var(--mut)!important}@A .tira [aria-pressed=true] span i{background:#fff!important}@A .tira .hoy:not([aria-pressed=true]){box-shadow:inset 0 0 0 1.5px var(--mut)!important}
.iti{margin:16px 0 4px;padding:16px 16px 8px;border-radius:22px;background:var(--mup);box-shadow:inset 0 0 0 1px #ffffff1c}.it-s{display:flex;justify-content:space-between;gap:12px;margin:0;font-size:15px;color:var(--mut)}.it-s b{color:#fff;font-weight:650;font-size:17px}.it-b{height:6px;border-radius:3px;background:#ffffff21;margin:10px 0 6px;overflow:hidden}.it-b i{display:block;height:100%;border-radius:3px;background:#ffd787}
.it{position:relative;display:grid;grid-template-columns:50px 16px minmax(0,1fr);gap:0 10px;align-items:center;width:100%;min-height:58px;padding:8px 0;border:0;background:none;color:#fff;font:inherit;text-align:left;cursor:pointer}.it time{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}.it>i{width:14px;height:14px;border-radius:50%;background:var(--ec);box-shadow:0 0 0 4px var(--mup);z-index:1}.it::before{content:"";position:absolute;left:66px;top:0;bottom:0;width:2px;background:#ffffff2b}.it:last-of-type::before{bottom:50%}.it-b+.it::before{top:50%}
.it span{display:block;min-width:0}.it b{display:block;font-size:17px;font-weight:650;letter-spacing:-.02em;overflow-wrap:anywhere}.it small{font-size:14px;color:var(--mut)}.it.li{color:var(--mut)}.it.li>i{width:10px;height:10px;margin-left:2px;background:var(--mup);box-shadow:0 0 0 2px var(--mut)}.it.li span{display:flex;justify-content:space-between;gap:10px;font-size:15px}.it.li em{font-style:normal;font-weight:650;color:#fff}.it.li time{font-weight:500}.it.ya{opacity:.62}.it.aho small{color:#ffd787;font-weight:600}.it-0{margin:6px 0 10px;font-size:15px;color:var(--mut)}
@A :is(.task,.caja,.sch,.lcard,.hab-row,.dia-banner){border-radius:18px!important;box-shadow:none!important;border:0!important}@A .task{background:#ffffff12!important}@A .caja .task{background:none!important}@A .caja{background:#ffffff0f!important}
@A .card.empty{display:none!important}@A .view h3{font-size:19px!important;font-weight:600!important;letter-spacing:-.03em!important}@A .view h3::before{display:none!important}
@A .tl-hours{border:0!important}@A .tl-hours span{color:var(--mut)!important}@A .tl-col .ev{border-radius:12px!important}@A .tl-now{background:#ffd787!important}@A .tl-now::before{background:#ffd787!important}@A .tl-now span{background:#ffd787!important;color:#241700!important;border-radius:8px!important}
@A #qaForm{border-radius:18px!important;background:var(--mup)!important;box-shadow:none!important}@A #qaForm button{border-radius:14px!important}
@media(max-width:350px){@A .tira{gap:4px!important}@A .tira b{font-size:18px!important}@A .cal-head h2{font-size:19px!important}.iti{padding-inline:12px}}
/* DINERO y DEUDAS por dentro: misma forma que su pantalla */
@D :is(.btn,.go){border-radius:9px!important}
@V :is(.tj,.carta,.sigue,.dime,.conse,.gris,.par,.fila){border-radius:16px!important;background:var(--mup)!important;box-shadow:none!important;border-color:#0000!important}@V :is(.bt,.in,.btn){border-radius:10px!important}
'''
def pon(f,t,ids):
    # cada regla con @X se reparte por selector
    for k,p in K.items():t=t.replace('@'+k+' ','[data-paleta=%s]:is(html,%s) '%(p,'#_'*ids))
    p=A/f;s=p.read_text('utf8');m='\n/* ==== MUNDOS (lo escribe mundos.py) ==== */\n'
    p.write_text(s.split(m)[0].rstrip('\n')+'\n'+m+t.replace('\n\n','\n'),'utf8')
pon('estilo.css',MARCO,9);pon('partes.css',PARTE,32)
