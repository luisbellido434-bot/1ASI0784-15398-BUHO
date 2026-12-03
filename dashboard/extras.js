// ===== BÚHO · Panel de empresa — extras: tema, historial, calendario, búsqueda y botones funcionales =====
(function(){
window.BUHO_CONDUCTORES=D.map(d=>d[0]);
const H=BUHO_HIST,pad=n=>String(n).padStart(2,"0"),hoyD=()=>new Date(),hoyISO=()=>H.iso(hoyD());
const norm=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},S=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const MES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"],DIA=["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const fFecha=iso=>{const d=new Date(iso+"T12:00:00");return DIA[d.getDay()]+" "+pad(d.getDate())+"/"+pad(d.getMonth()+1)};
const fDur=m=>Math.floor(m/60)+" h "+pad(m%60)+" min",TIPO={micro:"Micro-sueño",bostezo:"Bostezo",distraccion:"Distracción"};
function toast(t){let e=$("toast");if(!e){e=document.createElement("div");e.id="toast";e.setAttribute("role","status");document.body.appendChild(e)}e.textContent=t;e.className="show";clearTimeout(toast.t);toast.t=setTimeout(()=>e.className="",2800)}
// ---------- viajes: históricos + los reales guardados por la app del conductor ----------
const fatiga=v=>Math.min(100,v.eventos.filter(e=>e.tipo=="micro").length*30+v.eventos.filter(e=>e.tipo=="bostezo").length*12+v.eventos.filter(e=>e.tipo=="distraccion").length*6);
const nivel=v=>{const f=fatiga(v);return f>=60?"danger":f>=30?"warn":"ok"},puntos=v=>100-fatiga(v);
let CACHE=null;
function viajes(){if(CACHE)return CACHE;const r=J("buho_viajes",[]),u=localStorage.getItem("buho_usuario")||"Conductor BÚHO";
 const reales=r.map(v=>{const R=H.RT[v.origen+">"+v.destino]||{km:0,via:"—"},i=+v.horaInicio.slice(0,2)*60+ +v.horaInicio.slice(3);return Object.assign({id:"r"+v.fecha+v.horaInicio,conductor:u,placa:"—",km:R.km,via:R.via,paradas:[],pausaMin:0,conduccionMin:v.duracionMin,velProm:v.duracionMin?Math.round(R.km/(v.duracionMin/60)):0,horaFin:H.hm(i+v.duracionMin),real:true},v)});
 return CACHE=[...reales,...H.todos()].sort((a,b)=>(b.fecha+b.horaInicio).localeCompare(a.fecha+a.horaInicio))}
const porFecha=iso=>viajes().filter(v=>v.fecha==iso).sort((a,b)=>a.horaInicio.localeCompare(b.horaInicio));
function prog(iso){const hoy=iso==hoyISO();return D.filter((d,i)=>hoy?(d[3]>0||i%2==0):d[4]!="off"&&H.hash(iso+d[0])%3).slice(0,5).map(d=>({conductor:d[0],origen:d[1],destino:d[2],ini:d[7],est:hoy?d[4]:"prog"}))}
const horaFinP=p=>{const R=H.RT[p.origen+">"+p.destino]||H.RT[p.destino+">"+p.origen]||{km:300},i=+p.ini.slice(0,2)*60+ +p.ini.slice(3)||0;return H.hm(i+Math.round(R.km/70*60+R.km/200*25))};
// ---------- modal / popover ----------
function cerrar(){document.querySelectorAll(".ov,.pop").forEach(e=>e.remove())}
function modal(titulo,html,cls){cerrar();const o=document.createElement("div");o.className="ov";o.innerHTML=`<div class="md ${cls||""}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="mh2"><h3>${titulo}</h3><button class="x" aria-label="Cerrar">✕</button></div><div class="mb">${html}</div></div>`;
 o.onclick=e=>{if(e.target==o||e.target.closest(".x"))cerrar()};document.body.appendChild(o);return o.querySelector(".mb")}
function pop(anchor,html,cls){const had=document.querySelector(".pop."+cls);cerrar();if(had)return null;const p=document.createElement("div");p.className="pop "+cls;p.innerHTML=html;document.body.appendChild(p);const r=anchor.getBoundingClientRect();p.style.top=(r.bottom+8)+"px";p.style.right=Math.max(8,innerWidth-r.right-10)+"px";return p}
document.addEventListener("keydown",e=>{if(e.key=="Escape")cerrar();if((e.key=="Enter"||e.key==" ")&&e.target.matches('[role=button]')){e.preventDefault();e.target.click()}});
document.addEventListener("mousedown",e=>{if(!e.target.closest(".pop,#bell,#usr,#chat"))document.querySelectorAll(".pop").forEach(p=>p.remove())});
// ---------- 1) Tema claro / oscuro ----------
const SOL='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',LUNA='<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1111.2 3 7 7 0 0021 12.8z"/></svg>';
function iconoTema(){const o=esOscuro();$("tema").innerHTML=o?SOL:LUNA;$("tema").title=o?"Cambiar a modo claro":"Cambiar a modo oscuro";document.querySelector('meta[name=theme-color]').content=o?"#15163f":"#26275f"}
new MutationObserver(iconoTema).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});iconoTema();
matchMedia("(prefers-color-scheme:dark)").addEventListener("change",iconoTema);
// ---------- navegación: botón Historial + data-go ----------
const nav=$("nav"),bH=document.createElement("button");bH.innerHTML='<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg><span class="t">Historial</span>';
nav.insertBefore(bH,[...nav.children].find(b=>b.textContent.trim()=="Reportes"));bH.onclick=()=>ver("Historial");
// Herramienta de accesibilidad ubicada en el menú lateral (no en la cabecera).
const bA=document.createElement("button");
bA.type="button";
bA.className="nav-tool";
bA.setAttribute("aria-label","Abrir opciones de accesibilidad");
bA.title="Opciones de accesibilidad";
bA.innerHTML='<span aria-hidden="true">♿</span><span class="t">Accesibilidad</span>';
nav.appendChild(bA);

const A0=A.length;function ir(v){cerrar();if(v=="camp")return campana();ver(v);scrollTo(0,0)}
document.addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(g&&!e.target.closest("button:not([data-go])"))ir(g.dataset.go)});
document.querySelectorAll(".dots i").forEach(i=>i.onclick=()=>go(+i.dataset.s-si));
$("kp").onclick=e=>{const i=[...$("kp").children].indexOf(e.target.closest("div"));if(i<0)return;if(i==2){filt="ok";ir("Conductores")}else ir(i==1?"Alertas":"Flota en vivo")};
$("kp").title="Clic para ver el detalle";
[...$("hrs").children].forEach((b,i)=>{const n=[1,2,1,3,4,6,8,9][i];b.title=b.firstChild.textContent+": "+n+" alertas";b.style.cursor="pointer";b.onclick=()=>ir("Alertas")});
function campana(){modal("Campaña de seguridad vial",`<p>Pausa obligatoria de <b>20 minutos cada 4 horas</b> en rutas de más de 6 h, y descanso mínimo de 8 h entre jornadas.</p><ul class="ls"><li>Las franjas de 02:00–05:00 y 13:00–15:00 concentran la mayoría de micro-sueños.</li><li>Los viajes con pausas cada 3 h tienen ~40 % menos alertas.</li><li>BÚHO avisa al conductor y a la central al superar 8 h continuas.</li></ul><div class="fb"><button class="pill" id="c1">Ver horas de conducción</button><button class="pill" id="c2">Ajustar umbrales</button></div>`);$("c1").onclick=()=>ir("Conductores");$("c2").onclick=()=>ir("Configuración")}
// ---------- 2) Búsqueda de conductores ----------
let bq="",bf="todos";const placaDe=n=>(H.FLOTA.find(f=>f[0]==n)||[])[4]||"";
const marca=(t,q)=>{if(!q)return esc(t);const i=norm(t).indexOf(norm(q));return i<0?esc(t):esc(t.slice(0,i))+"<mark>"+esc(t.slice(i,i+q.length))+"</mark>"+esc(t.slice(i+q.length))};
function pintaAcc(){const q=norm(bq.trim()),L=D.filter(d=>(bf=="todos"||d[4]==bf)&&(!q||norm([d[0],d[1],d[2],d[1]+" "+d[2],placaDe(d[0]),tx[d[4]]].join(" ")).includes(q)));
 $("chf").innerHTML=["todos","danger","warn","ok","off"].map(k=>`<button class="${k==bf?"on":""}" data-f="${k}">${k=="todos"?"Todos":tx[k]} <small>${k=="todos"?D.length:D.filter(d=>d[4]==k).length}</small></button>`).join("");
 $("acc").innerHTML=L.map(d=>{const o=sel==d[0]||(q&&L.length==1);return`<div class="acc ${o?"open":""}"><button onclick="pick('${d[0]}')">${marca(d[0],bq.trim())}<b>${o?"−":"+"}</b></button><div><span class="chip c-${d[4]}">${tx[d[4]]}</span><br>${d[1]} → ${d[2]} · ${d[6]} h al volante · somnolencia ${d[5]}%<br><span class="acts"><button class="mini" data-drv="${d[0]}">Ver viajes</button><button class="mini" data-loc="${d[0]}">Ubicar en mapa</button></span></div></div>`}).join("");
 $("bqv").hidden=!!L.length;$("bqx").hidden=!bq;$("acc").hidden=!L.length}
const _draw=draw;draw=function(){_draw();pintaAcc()};
$("bq").oninput=e=>{bq=e.target.value;pintaAcc()};$("bqx").onclick=()=>{bq="";$("bq").value="";pintaAcc();$("bq").focus()};
$("chf").onclick=e=>{const b=e.target.closest("[data-f]");if(b){bf=b.dataset.f;pintaAcc()}};
$("acc").onclick=e=>{const a=e.target.closest("[data-drv]"),b=e.target.closest("[data-loc]");if(a)conductor(a.dataset.drv);if(b){sel=null;pick(b.dataset.loc);$("fleet-map").scrollIntoView({behavior:"smooth",block:"center"})}};
document.addEventListener("keydown",e=>{if(e.key=="/"&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&cur=="Inicio"){e.preventDefault();$("bq").focus()}});
// ---------- 3) Calendario con cambio de fecha + Mis viajes ----------
let selF=hoyISO();
cal=function(){$("mes").textContent=MES[m.getMonth()][0].toUpperCase()+MES[m.getMonth()].slice(1)+" - "+m.getFullYear();
 const off=(m.getDay()+6)%7,dim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),hoy=hoyISO();
 let h=["Lu","Ma","Mi","Ju","Vi","Sá","Do"].map(x=>`<b>${x}</b>`).join("")+"<span></span>".repeat(off);
 for(let d=1;d<=dim;d++){const f=m.getFullYear()+"-"+pad(m.getMonth()+1)+"-"+pad(d),T=f<hoy?porFecha(f):[],crit=T.some(v=>nivel(v)=="danger"),fut=f>=hoy&&prog(f).length;
  h+=`<span role="button" tabindex="0" data-f="${f}" title="${f<hoy?T.length+" viajes"+(crit?" · con alertas críticas":""):"Programados: "+(fut||0)}" class="in${f==hoy?" hoy":""}${f==selF?" selc":""}${T.length||fut?" ev":""}${crit?" crit":""}">${d}</span>`}
 $("cg").innerHTML=h+`<div class="cleg"><i></i>Con viajes <i class="r"></i>Alerta crítica</div>`};
$("cg").onclick=e=>{const s=e.target.closest("[data-f]");if(s){selF=s.dataset.f;cal();viajesDia()}};
$("mes").parentElement.insertAdjacentHTML("beforeend",'<button id="hoyb" title="Ir a hoy" style="font-size:12px;text-transform:none;border:1px solid var(--danger);border-radius:999px;padding:2px 8px;margin-left:6px">Hoy</button>');
$("hoyb").onclick=()=>{m=new Date();m.setDate(1);selF=hoyISO();cal();viajesDia()};
mv=function(s){m.setMonth(m.getMonth()+s);cal()};
function tabsDia(){const h=hoyISO(),mn=H.iso(new Date(Date.now()+864e5)),T=[[h,"Hoy "+fFecha(h)],[mn,"Mañana "+fFecha(mn)]];if(selF!=h&&selF!=mn)T.push([selF,fFecha(selF)]);
 $("tabs").innerHTML=T.map(t=>`<button class="${t[0]==selF?"on":""}" data-f="${t[0]}">${t[1]}</button>`).join("")+`<input type="date" id="dsel" value="${selF}" aria-label="Elegir otra fecha" title="Elegir otra fecha">`}
function viajesDia(){tabsDia();const h=hoyISO(),pas=selF<h;let html="";
 if(pas){const T=porFecha(selF);html=T.length?T.slice(0,6).map(v=>`<div class="trip" role="button" tabindex="0" data-v="${v.id}"><small>${v.horaInicio} - ${v.horaFin}${v.llegaDiaSig?" (+1)":""}</small><b>${v.origen} → ${v.destino}</b><small>${v.conductor}</small><span class="chip c-${nivel(v)}">${v.eventos.length?v.eventos.length+" alertas":"Sin alertas"} · ${puntos(v)} pts</span></div>`).join("")+(T.length>6?`<a class="vm" role="button" tabindex="0" data-hd="${selF}">Ver los ${T.length} viajes de este día ›</a>`:""):'<p class="vacio">No hubo viajes registrados este día.</p>'}
 else{const P=prog(selF);html=P.length?P.map(p=>`<div class="trip" role="button" tabindex="0" data-d="${p.conductor}"><small>${p.ini} - ${horaFinP(p)}</small><b>${p.origen} → ${p.destino}</b><small>${p.conductor}</small><span class="chip c-${p.est=="prog"?"off":p.est}">${p.est=="prog"?"Programado":tx[p.est]}</span></div>`).join(""):'<p class="vacio">Sin viajes programados.</p>'}
 $("trips").innerHTML=html}
trips=function(){viajesDia()};
$("tabs").onclick=e=>{const b=e.target.closest("button[data-f]");if(b){selF=b.dataset.f;m=new Date(selF+"T12:00:00");m.setDate(1);cal();viajesDia()}};
$("tabs").onchange=e=>{if(e.target.id=="dsel"&&e.target.value){selF=e.target.value;m=new Date(selF+"T12:00:00");m.setDate(1);cal();viajesDia()}};
$("trips").onclick=e=>{const v=e.target.closest("[data-v]"),d=e.target.closest("[data-d]"),x=e.target.closest("[data-hd]");if(v)detalle(v.dataset.v);if(d)conductor(d.dataset.d);if(x){hf={q:"",c:"",r:"",n:"",f:x.dataset.hd,p:1};ir("Historial")}};
// ---------- detalle de viaje y de conductor ----------
function detalle(id){const v=viajes().find(x=>x.id==id);if(!v)return;const n=nivel(v),it=[...v.eventos.map(e=>({k:e.km,t:`${pad(e.h)}:${pad(e.m||0)}`,h:`<span class="chip c-${e.tipo=="micro"?"danger":e.tipo=="bostezo"?"warn":"off"}">${TIPO[e.tipo]}</span> en el km ${e.km}`})),...v.paradas.map(p=>({k:p.km-.1,t:"",h:`🅿 Parada en <b>${p.lugar}</b> (km ${p.km}) · ${p.min} min`}))].sort((a,b)=>a.k-b.k);
 const mi=v.eventos.filter(e=>e.tipo=="micro").length,rec=mi?`Se registraron ${mi} micro-sueño${mi>1?"s":""}: programar una pausa adicional antes del km ${Math.min(...v.eventos.filter(e=>e.tipo=="micro").map(e=>e.km))-30>0?Math.min(...v.eventos.filter(e=>e.tipo=="micro").map(e=>e.km))-30:"inicial"} y revisar el descanso previo del conductor.`:v.eventos.length?"Alertas leves: reforzar pausas cada 3 horas en esta ruta.":"Viaje sin alertas. Buen cumplimiento de pausas.";
 modal(`${v.origen} → ${v.destino}`,`<p class="sub">${v.real?"Registro real de la app · ":""}${fFecha(v.fecha)} · ${v.conductor}${v.placa!="—"?" · placa "+v.placa:""} · ${v.via}</p><div class="kp k3"><div><b>${v.horaInicio}–${v.horaFin}${v.llegaDiaSig?"+1":""}</b><span>Salida – llegada</span></div><div><b>${fDur(v.duracionMin)}</b><span>Duración total</span></div><div><b>${v.km} km</b><span>Recorrido</span></div><div><b>${fDur(v.conduccionMin)}</b><span>Al volante</span></div><div><b>${v.pausaMin} min</b><span>En pausas (${v.paradas.length})</span></div><div><b class="t-${n}">${puntos(v)} pts</b><span>${v.velProm||"—"} km/h prom.</span></div></div><h4>Línea de tiempo</h4>${it.length?`<ol class="tl">${it.map(i=>`<li><time>${i.t}</time>${i.h}</li>`).join("")}</ol>`:'<p class="vacio">Sin eventos ni paradas registradas.</p>'}<p class="rec"><b>Recomendación:</b> ${rec}</p><div class="fb"><button class="pill" data-drv2="${v.conductor}">Ver conductor</button></div>`,"wd");
 document.querySelector("[data-drv2]").onclick=e=>conductor(e.target.dataset.drv2)}
function conductor(n){const T=viajes().filter(v=>v.conductor==n),d=D.find(x=>x[0]==n),al=T.reduce((a,v)=>a+v.eventos.length,0),pr=T.length?Math.round(T.reduce((a,v)=>a+puntos(v),0)/T.length):0;
 modal(n,`<p class="sub">${d?`${d[1]} → ${d[2]} · <span class="chip c-${d[4]}">${tx[d[4]]}</span>`:"Conductor"}${placaDe(n)?" · placa "+placaDe(n):""}</p><div class="kp k3"><div><b>${T.length}</b><span>Viajes (6 meses)</span></div><div><b>${al}</b><span>Alertas</span></div><div><b>${pr}</b><span>Puntaje medio</span></div></div><h4>Últimos viajes</h4>${T.slice(0,6).map(v=>`<div class="trip" role="button" tabindex="0" data-v="${v.id}"><small>${fFecha(v.fecha)} · ${v.horaInicio}</small><b>${v.origen} → ${v.destino}</b><span class="chip c-${nivel(v)}">${v.eventos.length} alertas · ${puntos(v)} pts</span></div>`).join("")||'<p class="vacio">Aún sin viajes.</p>'}<div class="fb"><button class="pill" id="vh">Ver historial completo</button>${d?'<button class="pill" id="vm">Ubicar en el mapa</button>':""}</div>`,"wd");
 document.querySelector(".md").onclick=e=>{const v=e.target.closest("[data-v]");if(v)detalle(v.dataset.v)};$("vh").onclick=()=>{hf={q:"",c:n,r:"",n:"",f:"",p:1};ir("Historial")};if($("vm"))$("vm").onclick=()=>{cerrar();ver("Inicio");sel=null;pick(n)}}
document.addEventListener("click",e=>{const r=e.target.closest("#ct tr");if(r&&r.querySelector("b"))conductor(r.querySelector("b").textContent);const v=e.target.closest("#hb tr[data-v]");if(v)detalle(v.dataset.v)});
// ---------- 4) Vista Historial de viajes ----------
let hf={q:"",c:"",r:"",n:"",f:"",p:1};const PP=15;
function filtrados(){const q=norm(hf.q);return viajes().filter(v=>(!hf.c||v.conductor==hf.c)&&(!hf.r||v.origen+">"+v.destino==hf.r)&&(!hf.n||nivel(v)==hf.n)&&(!hf.f||v.fecha==hf.f)&&(!q||norm(v.conductor+" "+v.origen+" "+v.destino+" "+v.placa+" "+v.fecha).includes(q)))}
V["Historial"]=()=>`<h1>Historial de viajes</h1><div class="tb"><input id="hq" placeholder="Buscar conductor, ruta o placa" value="${esc(hf.q)}"><select id="hc"><option value="">Todos los conductores</option>${[...new Set(viajes().map(v=>v.conductor))].map(c=>`<option ${c==hf.c?"selected":""}>${c}</option>`).join("")}</select><select id="hr"><option value="">Todas las rutas</option>${Object.keys(H.RT).map(r=>`<option value="${r}" ${r==hf.r?"selected":""}>${r.replace(">"," → ")}</option>`).join("")}</select><select id="hn">${[["","Todos los niveles"],["ok","Seguro"],["warn","Precaución"],["danger","Alerta"]].map(o=>`<option value="${o[0]}" ${o[0]==hf.n?"selected":""}>${o[1]}</option>`).join("")}</select><input type="date" id="hd" value="${hf.f}" title="Fecha exacta"><button class="pill" id="hx">Limpiar</button><button class="pill" id="hcsv">⬇ CSV</button></div><div class="kp k4" id="hk"></div><div class="card" style="margin-top:14px"><div class="tbl"><table><thead><tr><th>Fecha</th><th>Conductor</th><th>Ruta</th><th>Horario</th><th>Duración</th><th>Alertas</th><th>Puntaje</th></tr></thead><tbody id="hb"></tbody></table></div><p class="vacio" id="hv" hidden>Ningún viaje coincide con los filtros.</p><div style="text-align:center;margin-top:12px"><button class="pill" id="hmas">Mostrar más</button></div></div>`;
function pintaH(){const L=filtrados(),al=L.reduce((a,v)=>a+v.eventos.length,0);
 const k=[[L.length,"Viajes"],[al,"Alertas"],[L.length?Math.round(L.reduce((a,v)=>a+puntos(v),0)/L.length):"—","Puntaje medio"],[Math.round(L.reduce((a,v)=>a+v.km,0)).toLocaleString("es-PE")+" km","Recorridos"]];
 $("hk").innerHTML=k.map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join("");
 $("hb").innerHTML=L.slice(0,hf.p*PP).map(v=>`<tr data-v="${v.id}" tabindex="0"><td>${fFecha(v.fecha)}</td><td><b>${v.conductor}</b>${v.real?' <span class="chip c-ok">App</span>':""}</td><td>${v.origen} → ${v.destino}</td><td>${v.horaInicio}–${v.horaFin}${v.llegaDiaSig?"+1":""}</td><td>${fDur(v.duracionMin)}</td><td>${v.eventos.length}</td><td><span class="chip c-${nivel(v)}">${puntos(v)} pts</span></td></tr>`).join("");
 $("hv").hidden=!!L.length;$("hmas").hidden=L.length<=hf.p*PP}
function bindH(){pintaH();const g=(id,k)=>$(id).oninput=$(id).onchange=e=>{hf[k]=e.target.value;hf.p=1;pintaH()};g("hq","q");g("hc","c");g("hr","r");g("hn","n");g("hd","f");
 $("hx").onclick=()=>{hf={q:"",c:"",r:"",n:"",f:"",p:1};ver("Historial")};$("hmas").onclick=()=>{hf.p++;pintaH()};
 $("hcsv").onclick=()=>csv([["Fecha","Conductor","Placa","Origen","Destino","Salida","Llegada","Duracion_min","Km","Alertas","Micro-suenos","Bostezos","Distracciones","Puntaje"],...filtrados().map(v=>{const c=t=>v.eventos.filter(e=>e.tipo==t).length;return[v.fecha,v.conductor,v.placa,v.origen,v.destino,v.horaInicio,v.horaFin,v.duracionMin,v.km,v.eventos.length,c("micro"),c("bostezo"),c("distraccion"),puntos(v)]})],"historial-viajes-buho.csv")}
function csv(f,n){const b=new Blob(["\uFEFF"+f.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(",")).join("\n")],{type:"text/csv;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove();toast("Archivo descargado: "+n)}
// ---------- post-render de vistas existentes ----------
const _ver=ver;ver=function(v){const prev=cur;_ver(v);badge();
 if(v=="Historial")bindH();
 if(v=="Inicio"){cal();viajesDia()}
 if(v=="Reportes"){const c=$("vx").querySelector(".card:last-child");c.insertAdjacentHTML("beforeend",'<button class="pill" id="rcsv" style="margin:16px 0 0 8px">⬇ Descargar CSV de alertas</button>');$("rcsv").onclick=()=>csv([["Tipo","Titulo","Conductor","Detalle","Cuando","Atendida"],...A.map(a=>[a[0],a[1],a[2],a[3],a[4],a[5]?"Sí":"No"])],"alertas-buho.csv")}
 if(v=="Alertas")$("vx").querySelectorAll("[data-i]").forEach(b=>{const o=b.onclick;b.onclick=()=>{o();badge()}});
 if(v=="Configuración"){const N=J("buho_notif",{0:1,1:1,2:1}),c=$("vx").querySelector(".card");c.querySelectorAll("input[type=checkbox]").forEach((k,i)=>{k.checked=!!N[i];k.onchange=()=>{N[i]=+k.checked;S("buho_notif",N);toast("Preferencia guardada")}});
  c.insertAdjacentHTML("beforeend",`<h2 style="margin-top:22px">Apariencia</h2><select id="tsel" style="margin-top:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:8px;padding:9px 12px;font:inherit"><option value="claro">Modo claro</option><option value="oscuro">Modo oscuro</option></select>`);$("tsel").value=esOscuro()?"oscuro":"claro";$("tsel").onchange=e=>{if((e.target.value=="oscuro")!=esOscuro())$("tema").click()}}
};
new MutationObserver(()=>{if($("tsel"))$("tsel").value=esOscuro()?"oscuro":"claro"}).observe(document.documentElement,{attributes:true});
// ---------- 5) Cabecera: campana, cuenta, correo, soporte, manual ----------
const leidas=()=>J("buho_notif_leidas",[]),abiertas=()=>A.map((a,i)=>[a,i]).filter(x=>!x[0][5]);
function badge(){const n=abiertas().filter(x=>!leidas().includes(x[1])).length;$("nb").textContent=n;$("nb").hidden=!n;document.querySelectorAll("#nav button").forEach(b=>{if(b.textContent.trim()=="Alertas"){const d=b.querySelector(".bd");if(d)d.style.display=abiertas().length?"":"none"}})}
$("bell").onclick=()=>{const p=pop($("bell"),"","pn");if(!p)return;const L=abiertas(),lec=leidas();p.innerHTML=`<div class="ph"><b>Notificaciones</b><button id="mk">Marcar leídas</button></div>${L.length?L.map(x=>`<div class="ni ${lec.includes(x[1])?"":"nu"}" role="button" tabindex="0" data-go="Alertas"><span class="chip c-${x[0][0]}">${tx[x[0][0]]}</span><b>${x[0][1]} · ${x[0][2]}</b><small>${x[0][3]} · ${x[0][4]}</small></div>`).join(""):'<p class="vacio">Sin alertas pendientes 🦉</p>'}<a class="vm" role="button" tabindex="0" data-go="Alertas">Ver todas las alertas</a>`;
 $("mk").onclick=()=>{S("buho_notif_leidas",L.map(x=>x[1]));badge();p.remove();toast("Notificaciones marcadas como leídas")}};
$("usr").onclick=()=>{const ses=J("buho_admin_sesion",{}),p=pop($("usr"),"","pu");if(!p)return;p.innerHTML=`<div class="ph"><div><b>${esc($("emp-nombre").textContent)}</b><br><small>${esc(ses.correo||"empresa@correo.com")}</small></div></div><button class="mi" id="u1">✎ Editar datos de empresa</button><button class="mi" data-go="Configuración">⚙ Configuración</button><button class="mi" id="u2">✉ Mensajes</button><button class="mi" onclick="salir()">⏻ Cerrar sesión</button>`;
 $("u1").onclick=()=>{const b=modal("Datos de empresa",`<label class="lb">Nombre de la empresa<input id="en" value="${esc($("emp-nombre").textContent)}"></label><label class="lb">Correo<input id="ec" type="email" value="${esc(ses.correo||"")}"></label><p class="err" id="ee"></p><div class="fb"><button class="pill" id="eg">Guardar</button></div>`);$("eg").onclick=()=>{const n=$("en").value.trim(),c=$("ec").value.trim();if(n.length<2)return $("ee").textContent="Escribe el nombre de la empresa.";if(c&&!/^\S+@\S+\.\S+$/.test(c))return $("ee").textContent="Correo no válido.";setEmpresa(n);S("buho_admin_sesion",{nombre:n,correo:c});cerrar();toast("Datos actualizados")}};$("u2").onclick=()=>{cerrar();window.BuhoAyuda?BuhoAyuda.abrir("mensajeria"):correo()}};
const MAILS=[["Reporte semanal listo","BÚHO","El resumen semanal de alertas de tu flota ya está disponible en Reportes."],["Alerta crítica sin revisar","Sistema BÚHO","Luis Quispe registró somnolencia alta en la ruta Lima → Chiclayo. Revisa la sección Alertas."],["Actualización del manual","Soporte BÚHO","Añadimos una guía sobre umbrales de somnolencia y pausas obligatorias."]];
function correo(){
 let tab="in",q="";
 const b=modal("Mensajería BÚHO",`<div class="tabs2"><button class="on" data-t="in">Recibidos</button><button data-t="out">Enviados</button><button data-t="new" class="pill">+ Nuevo mensaje</button></div>
 <div class="msg-tools"><input id="msearch" type="search" placeholder="Buscar mensajes…" aria-label="Buscar mensajes"><span id="mcount" class="sub"></span></div><div id="mb2"></div>`,"wd");
 const rd=J("buho_mail_leidos",[]);
 const render=()=>{
   const c=$("mb2"); b.querySelectorAll(".tabs2 button").forEach(x=>x.classList.toggle("on",x.dataset.t==tab));
   const nq=norm(q);
   if(tab=="in"){
     const rows=MAILS.map((x,i)=>({x,i})).filter(o=>!nq||norm(o.x.join(" ")).includes(nq));
     $("mcount").textContent=rows.length+" mensaje"+(rows.length==1?"":"s");
     c.innerHTML=rows.length?rows.map(o=>`<details class="ml ${rd.includes(o.i)?"":"nu"}" data-i="${o.i}"><summary><b>${esc(o.x[0])}</b><small>${esc(o.x[1])}</small></summary><p>${esc(o.x[2])}</p><div class="msg-actions"><button class="pill" data-read="${o.i}">${rd.includes(o.i)?"Marcar no leído":"Marcar leído"}</button></div></details>`).join(""):'<p class="vacio">No se encontraron mensajes.</p>';
   }else if(tab=="out"){
     const o=J("buho_mail_env",[]),rows=o.map((x,i)=>({x,i})).filter(v=>!nq||norm([v.x.a,v.x.p,v.x.m].join(" ")).includes(nq));
     $("mcount").textContent=rows.length+" mensaje"+(rows.length==1?"":"s");
     c.innerHTML=rows.length?rows.map(v=>`<details class="ml"><summary><b>${esc(v.x.a)}</b><small>Para: ${esc(v.x.p)} · ${esc(v.x.f)}</small></summary><p>${esc(v.x.m)}</p><div class="msg-actions"><button class="pill" data-del="${v.i}">Eliminar</button></div></details>`).join(""):'<p class="vacio">No has enviado mensajes.</p>';
   }else{
     $("mcount").textContent="Mensaje nuevo";
     c.innerHTML=`<label class="lb">Para<select id="mp"><option>Todos los conductores</option>${D.map(d=>`<option>${esc(d[0])}</option>`).join("")}</select></label><label class="lb">Asunto<input id="ma" maxlength="80"></label><label class="lb">Mensaje<textarea id="mm" rows="6" maxlength="500"></textarea></label><div class="msg-compose"><span id="mchars">0/500</span><button class="pill" type="button" data-template="alerta">Plantilla: alerta</button><button class="pill" type="button" data-template="descanso">Plantilla: descanso</button></div><p class="err" id="me"></p><div class="fb"><button class="pill" id="ms">Enviar mensaje</button></div>`;
     $("mm").oninput=()=>{$("mchars").textContent=$("mm").value.length+"/500"};
     b.querySelectorAll("[data-template]").forEach(x=>x.onclick=()=>{if(x.dataset.template=="alerta"){$("ma").value="Seguimiento de alerta";$("mm").value="Se ha registrado una alerta de seguridad. Por favor, comuníquese con el conductor y confirme que se encuentre en un lugar seguro."}else{$("ma").value="Recordatorio de descanso";$("mm").value="Recuerda realizar una pausa de descanso antes de continuar una jornada prolongada de conducción."}$("mm").dispatchEvent(new Event("input"))});
     $("ms").onclick=()=>{const a=$("ma").value.trim(),mm=$("mm").value.trim();if(!a||!mm)return $("me").textContent="Completa asunto y mensaje.";const o=J("buho_mail_env",[]);o.unshift({a,m:mm,p:$("mp").value,f:new Date().toLocaleString("es-PE")});S("buho_mail_env",o.slice(0,30));toast("Mensaje enviado correctamente");tab="out";render()};
   }
 };
 b.querySelector("#msearch").oninput=e=>{q=e.target.value;render()};
 b.onclick=e=>{
   const t=e.target.closest("[data-t]");if(t){tab=t.dataset.t;q="";b.querySelector("#msearch").value="";render();return}
   const r=e.target.closest("[data-read]");if(r){const i=+r.dataset.read;if(rd.includes(i))rd.splice(rd.indexOf(i),1);else rd.push(i);S("buho_mail_leidos",rd);render();return}
   const d=e.target.closest("[data-del]");if(d){const o=J("buho_mail_env",[]);o.splice(+d.dataset.del,1);S("buho_mail_env",o);render();toast("Mensaje eliminado");return}
 };
 b.addEventListener("toggle",e=>{const i=+e.target.dataset.i;if(e.target.open&&Number.isInteger(i)&&!rd.includes(i)){rd.push(i);S("buho_mail_leidos",rd);e.target.classList.remove("nu")}},true);
 render();
}
const FAQ=[
["¿Cómo se calcula el nivel de somnolencia?","Se combinan micro-sueños, bostezos y distracciones detectados por la cámara. Los umbrales de precaución y alerta se ajustan en Configuración."],
["¿Qué hago ante una alerta crítica?","Contacta al conductor, pide que se detenga en un lugar seguro y marca la alerta como atendida en Alertas."],
["¿Dónde veo viajes anteriores?","En Historial, con filtros por conductor, ruta, nivel y fecha. También puedes elegir un día en el calendario."],
["¿Puedo exportar los datos?","Sí: Historial y Reportes tienen opciones de descarga de datos."],
["¿Cómo cambio el tamaño de letra o contraste?","Abre Accesibilidad desde la cabecera y guarda tus preferencias. Se conservarán en este dispositivo."],
["¿Cómo contacto a soporte?","Usa este formulario para registrar un ticket. Guarda el número de ticket para consultar su estado."]
];
document.querySelector('[data-act=correo]').onclick=correo;
document.querySelector('[data-act=soporte]').onclick=()=>{
 const tk=J("buho_tickets",[]);
 modal("Centro de soporte",`<div class="support-top"><p class="sub">Encuentra una respuesta rápida o registra una consulta. BÚHO guardará el ticket en este dispositivo.</p><input id="sq" class="bq2" placeholder="Buscar en preguntas frecuentes…" aria-label="Buscar preguntas frecuentes"></div>
 <div id="faqbox">${FAQ.map(f=>`<details class="ml"><summary><b>${esc(f[0])}</b></summary><p>${esc(f[1])}</p></details>`).join("")}</div>
 <h4>Registrar una consulta</h4><label class="lb">Asunto<input id="sa" maxlength="80"></label><label class="lb">Describe el problema<textarea id="sm" rows="4" maxlength="600"></textarea></label><div class="msg-compose"><span id="schars">0/600</span></div><p class="err" id="se"></p><div class="fb"><button class="pill" id="ss">Crear ticket</button></div>
 ${tk.length?`<h4>Mis tickets</h4><div id="ticket-list">${tk.slice(0,8).map(t=>`<div class="trip"><b>#${esc(t.id)}</b> · ${esc(t.a)}<small>${esc(t.f)} · ${esc(t.estado||"En revisión")}</small></div>`).join("")}</div>`:"" }
 <p class="sub">Soporte BÚHO · Lun–Sáb 8:00–20:00</p>`,"wd");
 $("sq").oninput=e=>{const q=norm(e.target.value);b= document.querySelector(".md .mb"); b.querySelectorAll("#faqbox details").forEach(d=>d.style.display=!q||norm(d.textContent).includes(q)?"":"none")};
 $("sm").oninput=()=>{$("schars").textContent=$("sm").value.length+"/600"};
 $("ss").onclick=()=>{const a=$("sa").value.trim(),mm=$("sm").value.trim();if(!a||!mm)return $("se").textContent="Completa asunto y descripción.";const id="BH-"+(1000+Math.floor(Math.random()*9000)),t=J("buho_tickets",[]);t.unshift({id,a,descripcion:mm,f:new Date().toLocaleString("es-PE"),estado:"En revisión"});S("buho_tickets",t);cerrar();toast("Ticket creado · #"+id)};
};
const MAN=[
["Primeros pasos","Inicia sesión con el correo de tu empresa. Inicio resume la flota, viajes, calendario y alertas."],
["Flota en vivo","Cada punto del mapa representa un conductor. Verde: seguro · Ámbar: precaución · Rojo: alerta · Gris: sin monitoreo."],
["Conductores","Busca por nombre, ruta, placa o estado. Abre un conductor para revisar sus datos y viajes."],
["Mensajería","En Correo puedes consultar mensajes recibidos, revisar enviados, buscar por texto y redactar mensajes a todos los conductores o a uno específico."],
["Calendario y viajes","Elige un día del calendario para revisar los viajes programados y sus resultados."],
["Historial de viajes","Filtra por conductor, ruta, nivel o fecha y consulta la línea de tiempo de eventos."],
["Alertas y umbrales","Marca alertas como atendidas y revisa los umbrales de somnolencia desde Configuración."],
["Soporte","Abre Soporte para consultar preguntas frecuentes o crear un ticket con el problema y su descripción."],
["Accesibilidad","Desde el botón Accesibilidad puedes cambiar tamaño de texto, contraste, animaciones, subrayado de enlaces y foco visible. Las preferencias se guardan localmente."],
["Privacidad y datos","Las preferencias y datos de esta demo se almacenan localmente en el navegador. Puedes limpiar los datos desde las opciones correspondientes."]
];
document.querySelector('[data-act=manual]').onclick=()=>{
 modal("Manual de usuario",`<input id="mq" placeholder="Buscar en el manual…" class="bq2" aria-label="Buscar en el manual">${MAN.map((x,i)=>`<details class="ml" ${i?"":"open"}><summary><b>${i+1}. ${esc(x[0])}</b></summary><p>${esc(x[1])}</p></details>`).join("")}`,"wd");
 $("mq").oninput=e=>{const q=norm(e.target.value);document.querySelectorAll(".md details").forEach(d=>{const h=!q||norm(d.textContent).includes(q);d.style.display=h?"":"none";if(q&&h)d.open=true})}
};
// ---------- 6) Asistente BÚHO ----------
$("chat").onclick=()=>{const p=pop($("chat"),"","pc");if(!p)return;p.style.top="auto";p.style.bottom="94px";p.innerHTML=`<div class="ph"><b>🦉 Asistente BÚHO</b></div><div id="cm" class="cm"></div><div class="chf" id="cq">${["¿Quién está en alerta?","Viajes de hoy","Resumen de la flota"].map(t=>`<button>${t}</button>`).join("")}</div><form id="cf"><input id="ci" placeholder="Pregúntame sobre tu flota…" autocomplete="off"><button class="pill">Enviar</button></form>`;
 const say=(t,me)=>{$("cm").insertAdjacentHTML("beforeend",`<div class="b ${me?"me":""}">${t}</div>`);$("cm").scrollTop=1e9};say("¡Hola! Puedo contarte el estado de tu flota, los viajes de hoy o buscar a un conductor.");
 const resp=q=>{q=norm(q);const d=D.find(x=>q.includes(norm(x[0]).split(" ")[0])&&q.includes(norm(x[0]).split(" ")[1]||"")||q.includes(norm(x[0])));
  if(d)return`<b>${d[0]}</b>: ${tx[d[4]]}, ruta ${d[1]} → ${d[2]}, ${d[6]} h al volante y somnolencia ${d[5]}%. <a data-cd="${d[0]}">Ver viajes</a>`;
  if(/alert|riesgo|peligr|somnol/.test(q)){const L=D.filter(x=>x[4]=="danger"||x[4]=="warn");return L.length?"Requieren atención: "+L.map(x=>`<b>${x[0]}</b> (${tx[x[4]]}, ${x[5]}%)`).join(", ")+".":"Toda la flota está en estado seguro."}
  if(/hoy|viaje|program/.test(q)){const P=prog(hoyISO());return"Hoy hay "+P.length+" viajes: "+P.map(p=>`${p.conductor} (${p.origen}→${p.destino}, ${p.ini})`).join("; ")+"."}
  if(/resumen|flota|estado/.test(q))return`${D.length} conductores: ${n("ok")} seguros, ${n("warn")} en precaución, ${n("danger")} en alerta y ${n("off")} sin monitoreo. ${abiertas().length} alertas abiertas.`;
  if(/hora|cansan|volante/.test(q)){const t=[...D].sort((a,b)=>b[6]-a[6]).slice(0,3);return"Más horas al volante: "+t.map(x=>`${x[0]} (${x[6]} h)`).join(", ")+"."}
  if(/oscuro|claro|tema/.test(q)){$("tema").click();return"Listo, cambié el tema."}
  return"Puedo ayudarte con: alertas, viajes de hoy, resumen de la flota, horas al volante o el nombre de un conductor."};
 const envia=t=>{if(!t.trim())return;say(esc(t),1);setTimeout(()=>say(resp(t)),350)};
 $("cf").onsubmit=e=>{e.preventDefault();envia($("ci").value);$("ci").value=""};$("cq").onclick=e=>{if(e.target.tagName=="BUTTON")envia(e.target.textContent)};$("cm").onclick=e=>{const a=e.target.closest("[data-cd]");if(a)conductor(a.dataset.cd)};$("ci").focus()};
// ---------- 5.5) Accesibilidad del dashboard ----------
const A11Y_KEY="buho_dashboard_accesibilidad";
const A11Y_DEFAULT={font:"normal",contrast:false,motion:false,links:false,focus:true};
function a11y(){return {...A11Y_DEFAULT,...J(A11Y_KEY,{})}}
function aplicarA11y(){
 const a=a11y(),r=document.documentElement;
 r.dataset.a11yFont=a.font;
 r.dataset.a11yContrast=a.contrast?"on":"off";
 r.dataset.a11yMotion=a.motion?"on":"off";
 r.dataset.a11yLinks=a.links?"on":"off";
 r.dataset.a11yFocus=a.focus?"on":"off";
}
function accesibilidad(){
 const a=a11y();
 const b=modal("Accesibilidad",`<p class="sub">Personaliza la visualización del dashboard para trabajar con mayor comodidad.</p>
 <div class="a11y-grid">
 <label class="lb">Tamaño de texto<select id="af"><option value="normal">Normal</option><option value="large">Grande</option><option value="xlarge">Extra grande</option></select></label>
 <label class="a11y-check"><input id="ac" type="checkbox"> Alto contraste</label>
 <label class="a11y-check"><input id="am" type="checkbox"> Reducir animaciones</label>
 <label class="a11y-check"><input id="al" type="checkbox"> Subrayar enlaces</label>
 <label class="a11y-check"><input id="ak" type="checkbox"> Foco visible reforzado</label>
 </div>
 <p class="sub">Los cambios se guardan en este dispositivo y se aplican también al volver a abrir el dashboard.</p>
 <div class="fb"><button class="pill" id="ar">Restablecer</button><button class="pill" id="ag">Guardar preferencias</button></div>`,"wd");
 $("af").value=a.font;$("ac").checked=a.contrast;$("am").checked=a.motion;$("al").checked=a.links;$("ak").checked=a.focus;
 $("ag").onclick=()=>{S(A11Y_KEY,{font:$("af").value,contrast:$("ac").checked,motion:$("am").checked,links:$("al").checked,focus:$("ak").checked});aplicarA11y();cerrar();toast("Preferencias de accesibilidad guardadas")};
 $("ar").onclick=()=>{S(A11Y_KEY,A11Y_DEFAULT);aplicarA11y();$("af").value="normal";$("ac").checked=false;$("am").checked=false;$("al").checked=false;$("ak").checked=true;toast("Accesibilidad restablecida")};
}
aplicarA11y();
bA.onclick=()=>{window.BuhoA11y?BuhoA11y.abrir():accesibilidad()};

// ---------- textos dinámicos ----------
(function(){const h=hoyD(),fin=new Date(h.getFullYear(),h.getMonth()+1,0).getDate(),ant=MES[(h.getMonth()+11)%12];$("nt2").textContent="Hasta el "+fin+" de "+MES[h.getMonth()];$("nt3").textContent="Disponible desde el 1 de "+MES[h.getMonth()];document.querySelector(".sl:nth-child(3) p").textContent="Descarga el resumen de alertas de somnolencia de "+ant+"."})();
badge();cal();viajesDia();
})();
