// ===== BÚHO · Panel de empresa =====
const I={Inicio:"M3 11l9-8 9 8v10H3z","Flota en vivo":"M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z",Conductores:"M16 9a4 4 0 10-8 0 4 4 0 008 0 M4 21c0-4 4-6 8-6s8 2 8 6",Rutas:"M6 3v12 M18 3v6c0 6-12 3-12 9",Alertas:"M6 16V11a6 6 0 0112 0v5l2 2H4z M10 21h4",Reportes:"M6 3h9l4 4v14H6z M9 12h7 M9 16h7",Configuración:"M12 3v3 M12 18v3 M3 12h3 M18 12h3 M12 9a3 3 0 100 6 3 3 0 000-6"};
document.getElementById("nav").innerHTML=Object.keys(I).map((k,i)=>`<button class="${i?"":"on"}"><svg viewBox="0 0 24 24"><path d="${I[k]}"/></svg><span class="t">${k}</span>${k=="Alertas"||k=="Flota en vivo"?'<span class="bd"></span>':""}</button>`).join("");
const C={Lima:[135,190],Chiclayo:[88,45],Ica:[168,275],Ayacucho:[225,225],Callao:[128,186]};
const R=[["Lima","Chiclayo"],["Lima","Ica"],["Lima","Ayacucho"],["Ayacucho","Callao"]];
const D=[["Luis Quispe","Lima","Chiclayo",.55,"danger",82,9.5,"06:00"],["Marco Ríos","Lima","Ica",.5,"warn",55,5.2,"08:30"],["Rosa Huamán","Lima","Ayacucho",.7,"warn",48,8,"04:15"],["Carlos Vega","Ayacucho","Callao",.9,"ok",12,6,"05:00"],["Elena Soto","Lima","Chiclayo",.2,"ok",18,2.5,"10:00"],["Jorge Paz","Lima","Ica",.8,"ok",22,3.8,"09:00"],["Ana Cruz","Lima","Ayacucho",.3,"ok",15,3,"11:30"],["Pedro Lara","Lima","Ica",0,"off",0,0,"14:00"]];
const col={ok:"var(--ok)",warn:"var(--warn)",danger:"var(--danger)",off:"#8a8fa8"},tx={ok:"Seguro",warn:"Precaución",danger:"Alerta",off:"Sin monitoreo"};
const $=i=>document.getElementById(i);
document.getElementById("rutas").innerHTML=R.map(r=>`<line x1="${C[r[0]][0]}" y1="${C[r[0]][1]}" x2="${C[r[1]][0]}" y2="${C[r[1]][1]}"/>`).join("");
$("ciud").innerHTML=["Chiclayo","Lima","Ica","Ayacucho"].map(c=>`<circle cx="${C[c][0]}" cy="${C[c][1]}" r="3" fill="#26275f"/><text x="${C[c][0]+7}" y="${C[c][1]+4}">${c}</text>`).join("");
let sel=null;

// ===== Mapa real de la flota: Leaflet + CARTO Basemaps (API key) / OpenStreetMap + OSRM =====
const COORDS_PERU={Lima:[-12.0464,-77.0428],Chiclayo:[-6.7714,-79.8409],Ica:[-14.0678,-75.7286],Ayacucho:[-13.1631,-74.2236],Callao:[-12.0566,-77.1181]};
const HEXC={ok:"#1a8a4a",warn:"#c98a00",danger:"#cf2d2d",off:"#64748b"};
const CARTO_API_KEY="cb1_5k3q_1_202e5d18ceb699cadbc440ac",TILE_CLARO="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=cb1_5k3q_1_202e5d18ceb699cadbc440ac",TILE_OSCURO="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=cb1_5k3q_1_202e5d18ceb699cadbc440ac",TILE_OSM="https://tile.openstreetmap.org/{z}/{x}/{y}.png",TILE_ATTR='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';
let fleetMap=null,fleetLayer=null,fleetBase=null,fleetFase=0,fleetErr=0,fleetRoutes={},fleetMk={};
const esOscuro=()=>{const r=document.documentElement;return r.dataset.theme=="dark"||(!r.dataset.theme&&matchMedia("(prefers-color-scheme:dark)").matches)};
const hav=(a,b)=>{const r=Math.PI/180,x=(b[0]-a[0])*r,y=(b[1]-a[1])*r,h=Math.sin(x/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(y/2)**2;return 12742*Math.asin(Math.sqrt(h))};
function alongRoute(pts,f){if(!pts||pts.length<2)return null;const ac=[0];for(let i=1;i<pts.length;i++)ac.push(ac[i-1]+hav(pts[i-1],pts[i]));const t=ac[ac.length-1]*Math.max(0,Math.min(1,f));let i=1;while(i<ac.length-1&&ac[i]<t)i++;const g=(t-ac[i-1])/((ac[i]-ac[i-1])||1);return[pts[i-1][0]+(pts[i][0]-pts[i-1][0])*g,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*g]}
function fleetFallbackSVG(){const b=$("fleet-map");if(b)b.hidden=true;const v=$("fleet-svg");if(v)v.removeAttribute("hidden");if(fleetMap){const m=fleetMap;fleetMap=null;try{m.stop();m.off()}catch(e){}setTimeout(()=>{try{m.remove()}catch(e){}},400)}}
function fleetTiles(url,o){if(fleetBase)fleetMap.removeLayer(fleetBase);fleetErr=0;fleetBase=L.tileLayer(url,Object.assign({maxZoom:18,attribution:TILE_ATTR},o||{}));
 fleetBase.on("tileerror",()=>{if(!fleetMap||++fleetErr<4)return;if(fleetFase==0){fleetFase=1;fleetTiles(TILE_OSM)}else fleetFallbackSVG()});fleetBase.addTo(fleetMap)}
async function fleetLoadRoute(a,b){const k=a+">"+b;if(fleetRoutes[k])return fleetRoutes[k];
 let cache={};try{cache=JSON.parse(localStorage.getItem("buho_flota_rutas")||"{}")}catch(e){}
 if(cache[k]){return fleetRoutes[k]=cache[k]}
 const A=COORDS_PERU[a],B=COORDS_PERU[b];let pts=[A,B];
 try{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);
  const r=await fetch("https://router.project-osrm.org/route/v1/driving/"+A[1]+","+A[0]+";"+B[1]+","+B[0]+"?overview=simplified&geometries=geojson",{signal:c.signal});clearTimeout(t);
  const j=await r.json(),g=j.routes&&j.routes[0]&&j.routes[0].geometry.coordinates;if(g&&g.length>1){pts=g.map(p=>[p[1],p[0]]);cache[k]=pts;try{localStorage.setItem("buho_flota_rutas",JSON.stringify(cache))}catch(e){}}}catch(e){}
 return fleetRoutes[k]=pts}
function initFleetMap(){const box=$("fleet-map");if(!box||fleetMap)return;
 if(typeof L==="undefined"){fleetFallbackSVG();return}
 try{fleetMap=L.map(box,{zoomControl:true,minZoom:4}).setView([-11.2,-76.8],6);
  fleetTiles(esOscuro()?TILE_OSCURO:TILE_CLARO,{subdomains:"abcd"});
  fleetLayer=L.layerGroup().addTo(fleetMap);
  ["Lima","Chiclayo","Ica","Ayacucho"].forEach(c=>L.circleMarker(COORDS_PERU[c],{radius:5,color:"#fff",weight:2,fillColor:"#26275f",fillOpacity:1}).bindTooltip(c,{permanent:true,direction:"right",offset:[6,0],className:"fcity"}).addTo(fleetLayer));
  R.forEach(async r=>{const pts=await fleetLoadRoute(r[0],r[1]);if(!fleetMap)return;L.polyline(pts,{color:esOscuro()?"#7e88ff":"#26275f",weight:4,opacity:.55,dashArray:pts.length>2?null:"6 6"}).addTo(fleetLayer);fleetMarkers()});
  fleetMarkers()}catch(e){fleetFallbackSVG()}}
function fleetMarkers(){if(!fleetMap)return;
 D.forEach(d=>{const pts=fleetRoutes[d[1]+">"+d[2]]||[COORDS_PERU[d[1]],COORDS_PERU[d[2]]],pos=alongRoute(pts,d[3]);if(!pos)return;
  const icon=L.divIcon({className:"",html:'<span class="fpin'+(sel==d[0]?" sel":"")+'" style="background:'+HEXC[d[4]]+'"></span>',iconSize:[18,18],iconAnchor:[9,9]});
  const pop="<strong>"+d[0]+"</strong><br>"+d[1]+" → "+d[2]+"<br>Estado: <b>"+tx[d[4]]+"</b> · Somnolencia "+d[5]+"%";
  let m=fleetMk[d[0]];if(!m){m=fleetMk[d[0]]=L.marker(pos,{icon}).addTo(fleetMap).bindPopup(pop);m.on("click",()=>{if(sel!=d[0])pick(d[0])})}else{m.setLatLng(pos);m.setIcon(icon);m.setPopupContent(pop)}});
 setTimeout(()=>fleetMap&&fleetMap.invalidateSize(),60)}
function fleetTheme(){if(!fleetMap)return;fleetFase=0;fleetTiles(esOscuro()?TILE_OSCURO:TILE_CLARO,{subdomains:"abcd"})}
function draw(){
 $("pts").innerHTML=D.map(d=>{const a=C[d[1]],b=C[d[2]],x=a[0]+(b[0]-a[0])*d[3],y=a[1]+(b[1]-a[1])*d[3],s=sel==d[0];return`<g onclick="pick('${d[0]}')" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${s?13:9}" fill="${col[d[4]]}" opacity=".25"/><circle cx="${x}" cy="${y}" r="5" fill="${col[d[4]]}" stroke="#fff" stroke-width="1.5"/>${s?`<text x="${x+10}" y="${y-10}" font-size="11" font-weight="700" fill="var(--ink)">${d[0]}</text>`:""}</g>`}).join("");
 $("acc").innerHTML=D.map(d=>`<div class="acc ${sel==d[0]?"open":""}"><button onclick="pick('${d[0]}')">${d[0]}<b>${sel==d[0]?"−":"+"}</b></button><div><span class="chip c-${d[4]}">${tx[d[4]]}</span><br>${d[1]} → ${d[2]} · ${d[6]} h al volante · somnolencia ${d[5]}%</div></div>`).join("");
 fleetMarkers()
}
function pick(n){sel=sel==n?null:n;draw();const m=fleetMk[n];if(sel==n&&m)m.openPopup()}draw();initFleetMap();
function trips(k){$("trips").innerHTML=D.filter((d,i)=>k?i%2:!(i%2)||d[3]>0&&!k).slice(0,4).map(d=>`<div class="trip"><small>${d[7]} - ${String(parseInt(d[7])+2).padStart(2,"0")}:59</small><b>${d[1]} → ${d[2]}</b><small>${d[0]}</small><span class="chip c-${d[4]}">${tx[d[4]]}</span></div>`).join("")}
trips(0);
(function(){const dn=["domingo","lunes","martes","miércoles","jueves","viernes","sábado"],f=x=>String(x.getDate()).padStart(2,"0")+"/"+String(x.getMonth()+1).padStart(2,"0"),h=new Date(),m=new Date(Date.now()+864e5),b=$("tabs").children;b[0].textContent="Hoy "+dn[h.getDay()]+" "+f(h);b[1].textContent="Mañana "+dn[m.getDay()]+" "+f(m)})();
$("tabs").onclick=e=>{const d=e.target.dataset.d;if(d==null)return;[...$("tabs").children].forEach(b=>b.classList.toggle("on",b==e.target));trips(+d)};
const n=k=>D.filter(d=>d[4]==k).length;
function kps(){$("kp").innerHTML=[[D.length-n("off")+"/"+D.length,"En ruta"],[7,"Alertas hoy"],[n("ok"),"Seguros"],[D.filter(d=>d[3]>0).length,"Viajes en curso"]].map(k=>`<div><b>${k[0]}</b><span>${k[1]}</span></div>`).join("")}kps();
$("hrs").innerHTML=[["6h",1],["9h",2],["12h",1],["15h",3],["18h",4],["21h",6],["0h",8],["3h",9]].map(h=>`<div style="height:${h[1]*10}%"><span>${h[0]}</span></div>`).join("");
let si=0;const sl=[...document.querySelectorAll(".sl")],dt=[...document.querySelectorAll(".dots i")];
function go(s){si=(si+s+3)%3;sl.forEach((e,i)=>e.classList.toggle("on",i==si));dt.forEach((e,i)=>e.classList.toggle("on",i==si))}go(0);setInterval(()=>go(1),5000);
let t0=Date.now();setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);$("ses").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")},1000);
let m=new Date();m.setDate(1);const hoy=new Date(),ev=[3,7,12,18,25,26,30];
function cal(){const M=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];$("mes").textContent=M[m.getMonth()]+" - "+m.getFullYear();
 const off=(m.getDay()+6)%7,dim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();let h=["Lu","Ma","Mi","Ju","Vi","Sá","Do"].map(x=>`<b>${x}</b>`).join("")+"<span></span>".repeat(off);
 for(let d=1;d<=dim;d++){const t=d==hoy.getDate()&&m.getMonth()==hoy.getMonth()&&m.getFullYear()==hoy.getFullYear();h+=`<span class="in${t?" hoy":""}${ev.includes(d)?" ev":""}">${d}</span>`}$("cg").innerHTML=h}
function mv(s){m.setMonth(m.getMonth()+s);cal()}cal();
$("vg").onclick=()=>{$("grid").classList.remove("one");$("vg").classList.add("on");$("vl").classList.remove("on")};
$("vl").onclick=()=>{$("grid").classList.add("one");$("vl").classList.add("on");$("vg").classList.remove("on")};
$("tema").onclick=()=>{const d=esOscuro();document.documentElement.dataset.theme=d?"light":"dark";try{localStorage.setItem("buho_tema",d?"claro":"oscuro")}catch(e){}fleetTheme()};

const A=[["danger","Somnolencia alta","Luis Quispe","Lima → Chiclayo, km 412","Hace 4 min",0],["warn","Distracción","Marco Ríos","Lima → Ica, km 150","Hace 18 min",0],["warn","8 h continuas","Rosa Huamán","Lima → Ayacucho","Hace 35 min",0],["ok","Viaje finalizado","Carlos Vega","Ayacucho → Callao","Hace 1 h",1]];
const RT=[["Lima","Chiclayo",770,"11 h","alto"],["Lima","Ica",305,"4 h 20 min","medio"],["Lima","Ayacucho",570,"9 h 30 min","alto"],["Ayacucho","Callao",580,"9 h 30 min","alto"]];
let U={w:40,d:70},filt="todos",q="",cur="Inicio";const mc=$("pts").closest(".card"),chip=e=>`<span class="chip c-${e}">${tx[e]}</span>`,km=d=>Math.round((RT.find(r=>r[0]==d[1]&&r[1]==d[2])||[0,0,0])[2]*d[3]);
function reco(){D.forEach(d=>{if(d[4]!="off")d[4]=d[5]>=U.d?"danger":d[5]>=U.w?"warn":"ok"})}
const V={
"Flota en vivo":()=>`<h1>Flota en vivo</h1><div class="card" style="margin-top:20px"><div class="tbl"><table><thead><tr><th>Conductor</th><th>Ruta</th><th>Avance</th><th>Velocidad</th><th>Estado</th></tr></thead><tbody>${D.map(d=>`<tr><td><b>${d[0]}</b></td><td>${d[1]} → ${d[2]}</td><td>km ${km(d)}</td><td>${d[3]?60+Math.round(d[3]*40)+" km/h":"—"}</td><td>${chip(d[4])}</td></tr>`).join("")}</tbody></table></div></div>`,
"Conductores":()=>`<h1>Conductores</h1><div class="tb"><input id="q" placeholder="Buscar conductor" value="${q}"><select id="sf">${["todos","ok","warn","danger","off"].map(x=>`<option value="${x}" ${x==filt?"selected":""}>${x=="todos"?"Todos los estados":tx[x]}</option>`).join("")}</select><button class="pill" id="add">+ Agregar conductor</button></div><div id="af" class="card" style="display:none;margin-bottom:14px"><div class="tb" style="margin:0"><input id="nn" placeholder="Nombre completo"><select id="nr">${RT.map((r,i)=>`<option value="${i}">${r[0]} → ${r[1]}</option>`).join("")}</select><button class="pill" id="sv">Guardar</button></div></div><div class="card"><div class="tbl"><table><thead><tr><th>Conductor</th><th>Ruta</th><th>Estado</th><th>Somnolencia</th><th>Horas</th></tr></thead><tbody id="ct"></tbody></table></div></div>`,
"Rutas":()=>`<h1>Rutas</h1><div class="grid">${RT.map(r=>{const k=D.filter(d=>d[1]==r[0]&&d[2]==r[1]);return`<div class="card"><h2>${r[0]} → ${r[1]}</h2><div class="kp" style="margin-top:14px"><div><b>${r[2]} km</b><span>Distancia</span></div><div><b>${r[3]}</b><span>Duración</span></div><div><b>${k.length}</b><span>Conductores asignados</span></div><div><b>${k.filter(d=>d[3]>0).length}</b><span>En ruta ahora</span></div></div><p style="margin-top:12px">Riesgo de fatiga: <span class="chip c-${r[4]=="alto"?"danger":"warn"}">${r[4]}</span></p></div>`}).join("")}</div>`,
"Alertas":()=>`<h1>Alertas</h1><div class="card">${A.map((a,i)=>`<div class="trip" style="display:flex;justify-content:space-between;gap:12px;align-items:center;opacity:${a[5]?.55:1}"><div><b>${a[1]} · ${a[2]}</b><small>${a[3]} · ${a[4]}</small></div><div>${chip(a[0])} <button class="pill" data-i="${i}">${a[5]?"Reabrir":"Marcar atendida"}</button></div></div>`).join("")}</div>`,
"Reportes":()=>`<h1>Reportes</h1><div class="grid"><div class="card"><h2>Alertas por mes</h2><div class="bars" style="margin-top:14px">${[["Jun",12],["Jul",18],["Ago",9],["Sep",14],["Oct",21],["Nov",7]].map(m=>`<div style="height:${m[1]*4}%"><span>${m[0]}</span></div>`).join("")}</div></div><div class="card"><h2>Resumen del mes</h2><div class="kp" style="margin-top:14px"><div><b>${D.length}</b><span>Conductores</span></div><div><b>${A.filter(a=>!a[5]).length}</b><span>Alertas abiertas</span></div><div><b>${Math.round(D.reduce((t,d)=>t+d[6],0))} h</b><span>Horas al volante</span></div><div><b>${n("danger")}</b><span>En alerta ahora</span></div></div><button class="pill" style="margin-top:16px" onclick="print()">Imprimir / guardar PDF</button></div></div>`,
"Configuración":()=>`<h1>Configuración</h1><div class="card" style="max-width:560px"><h2>Umbrales de somnolencia</h2><p style="margin:14px 0 4px">Precaución desde <b id="vw">${U.w}</b>%</p><input type="range" id="rw" min="10" max="80" value="${U.w}" style="width:100%"><p style="margin:12px 0 4px">Alerta desde <b id="vd">${U.d}</b>%</p><input type="range" id="rd" min="40" max="95" value="${U.d}" style="width:100%"><p style="color:var(--muted);font-size:13px;margin-top:10px">Los estados de los conductores se recalculan al mover los controles.</p><h2 style="margin-top:22px">Notificaciones</h2>${["Alertas críticas","Resumen diario","Conductor sin monitoreo"].map(t=>`<label style="display:flex;gap:10px;margin:10px 0"><input type="checkbox" checked>${t}</label>`).join("")}</div>`};
function rc(){$("ct").innerHTML=D.filter(d=>(filt=="todos"||d[4]==filt)&&d[0].toLowerCase().includes(q.toLowerCase())).map(d=>`<tr><td><b>${d[0]}</b></td><td>${d[1]} → ${d[2]}</td><td>${chip(d[4])}</td><td><div class="bar"><i style="width:${d[5]}%;background:${col[d[4]]}"></i></div></td><td>${d[6]} h</td></tr>`).join("")}
function ver(v){cur=v;const i=v=="Inicio",x=$("vx");$("v-inicio").style.display=i?"":"none";x.style.display=i?"none":"block";
 document.querySelectorAll("#nav button").forEach(b=>b.classList.toggle("on",b.textContent.trim()==v));
 if(i){$("grid").insertBefore(mc,$("grid").children[2]);kps();draw();return}
 x.innerHTML=V[v]();
 if(v=="Flota en vivo"){x.insertBefore(mc,x.children[1]);draw()}
 if(v=="Conductores"){rc();$("q").oninput=e=>{q=e.target.value;rc()};$("sf").onchange=e=>{filt=e.target.value;rc()};$("add").onclick=()=>{const a=$("af");a.style.display=a.style.display=="none"?"block":"none"};$("sv").onclick=()=>{const nm=$("nn").value.trim();if(!nm)return;const r=RT[$("nr").value];D.push([nm,r[0],r[1],0,"off",0,0,"--:--"]);$("nn").value="";rc();draw()}}
 if(v=="Alertas")x.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{A[b.dataset.i][5]^=1;ver("Alertas")});
 if(v=="Configuración"){$("rw").oninput=e=>{U.w=Math.min(+e.target.value,U.d-1);$("vw").textContent=U.w;reco();draw()};$("rd").oninput=e=>{U.d=Math.max(+e.target.value,U.w+1);$("vd").textContent=U.d;reco();draw()}}}
document.querySelectorAll("#nav button").forEach(b=>b.onclick=()=>ver(b.textContent.trim()));
setInterval(()=>{if($("login").style.display!="none")return;D.forEach(d=>{if(d[3]>0&&d[3]<.98)d[3]=+(d[3]+.004).toFixed(3)});draw();if(cur=="Flota en vivo"){const t=$("vx").querySelector("tbody");if(t)t.outerHTML=V[cur]().match(/<tbody>[\s\S]*<\/tbody>/)[0]}},3000);
function ok(){$("login").style.display="none";t0=Date.now();ver("Inicio");setTimeout(()=>fleetMap&&fleetMap.invalidateSize(),80)}
function setEmpresa(n){if(!n)return;$("hola-nombre").textContent=n;$("emp-nombre").textContent=n}
function entrar(){const e=$("em").value.trim();if(!/^\S+@\S+\.\S+$/.test(e)){$("er").style.color="var(--danger)";$("er").textContent="Ingresa un correo válido.";return}if($("pw").value.length<4){$("er").style.color="var(--danger)";$("er").textContent="La contraseña debe tener al menos 4 caracteres.";return}$("er").textContent="";
 try{const prev=JSON.parse(localStorage.getItem("buho_admin_sesion")||"{}");localStorage.setItem("buho_admin_sesion",JSON.stringify({nombre:prev.nombre||e.split("@")[0],correo:e}));setEmpresa(prev.nombre)}catch(x){}ok()}
function olv(){$("er").style.color="var(--ok)";$("er").textContent="Te enviamos un enlace para restablecer tu contraseña (demo)."}
function salir(){try{localStorage.removeItem("buho_admin_sesion")}catch(e){}$("login").style.display="flex";$("pw").value=""}
// Datos del registro de la landing + entrada directa desde el portal
(function(){let reg={},ses=null;try{reg=JSON.parse(localStorage.getItem("buho_registro_demo")||"{}")}catch(e){}try{ses=JSON.parse(localStorage.getItem("buho_admin_sesion")||"null")}catch(e){}
 if(reg.correo)$("em").value=reg.correo;
 if(ses&&ses.nombre)setEmpresa(ses.nombre);
 if(ses&&ses.correo&&!$("em").value)$("em").value=ses.correo})();
