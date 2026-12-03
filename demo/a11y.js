/* ==========================================================================
   BÚHO · Accesibilidad unificada (login, app web, app móvil y dashboard)
   - Se aplica antes del primer pintado (script en <head>) para evitar saltos.
   - Preferencias en localStorage. Las 3 claves históricas se mantienen
     (buho_tamanoTexto / buho_altoContraste / buho_reducirMovimiento).
   - API pública: window.BuhoA11y.{abrir, cerrar, aplicar, leerPantalla, detener}
   ========================================================================== */
(function () {
  "use strict";
  var K = {
    tam: "buho_tamanoTexto", con: "buho_altoContraste", mov: "buho_reducirMovimiento",
    enl: "buho_subrayarEnlaces", foc: "buho_focoReforzado", esp: "buho_espaciadoTexto",
    fue: "buho_fuenteLegible", cur: "buho_cursorGrande", vel: "buho_velocidadVoz"
  };
  var LEGADO_DASH = "buho_dashboard_accesibilidad";
  var root = document.documentElement;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* ---- migración única desde la clave JSON del dashboard antiguo ---- */
  (function migrar() {
    var raw = get(LEGADO_DASH);
    if (!raw || get("buho_a11y_migrado")) return;
    try {
      var a = JSON.parse(raw);
      if (a.font === "large") set(K.tam, "grande");
      if (a.font === "xlarge") set(K.tam, "extra");
      if (a.contrast) set(K.con, "1");
      if (a.motion) set(K.mov, "1");
      if (a.links) set(K.enl, "1");
      if (a.focus === false) set(K.foc, "0");
    } catch (e) {}
    set("buho_a11y_migrado", "1");
  })();

  function leer() {
    var osMov = false;
    try { osMov = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var mov = get(K.mov);
    return {
      tam: get(K.tam) || "normal",
      con: get(K.con) === "1",
      mov: mov === null ? osMov : mov === "1",
      enl: get(K.enl) === "1",
      foc: get(K.foc) !== "0",
      esp: get(K.esp) === "1",
      fue: get(K.fue) === "1",
      cur: get(K.cur) === "1",
      vel: parseFloat(get(K.vel)) || 1
    };
  }

  function aplicar() {
    var a = leer();
    root.setAttribute("data-bh-size", a.tam);
    root.setAttribute("data-bh-contrast", a.con ? "on" : "off");
    root.setAttribute("data-bh-motion", a.mov ? "on" : "off");
    root.setAttribute("data-bh-links", a.enl ? "on" : "off");
    root.setAttribute("data-bh-focus", a.foc ? "on" : "off");
    root.setAttribute("data-bh-spacing", a.esp ? "on" : "off");
    root.setAttribute("data-bh-font", a.fue ? "on" : "off");
    root.setAttribute("data-bh-cursor", a.cur ? "on" : "off");
    return a;
  }
  aplicar();

  /* ------------------------------ CSS ------------------------------ */
  var CSS = [
    /* Tamaño de texto: escala el rem de todo el sitio */
    'html[data-bh-size="grande"]{font-size:118%}',
    'html[data-bh-size="extra"]{font-size:135%}',
    'html[data-bh-size="maximo"]{font-size:155%}',
    /* Alto contraste (claro): tokens para las tres apps */
    ':root[data-bh-contrast="on"][data-bh-contrast="on"][data-bh-contrast="on"]{' +
      '--ink:#000;--muted:#1a1a1a;--bg:#fff;--card:#fff;--surface:#fff;--card-alt:#fff;--soft:#fff;--field:#fff;' +
      '--nav-bg:#fff;--modal-bg:#fff;--line:#000;--acc:#0a0a8a;--navy:#0a0a8a;--navy-btn:#0a0a8a;--navy-soft:#e6e6ff;--accent:#006b2d;' +
      '--ok:#006b2d;--warn:#8a5a00;--danger:#a80000;--ok-bg:#fff;--warn-bg:#fff;--danger-bg:#fff;--ok-soft:#fff;--warn-soft:#fff;--danger-soft:#fff;' +
      'color-scheme:light}',
    /* Alto contraste (oscuro) */
    ':root[data-bh-contrast="on"][data-bh-contrast="on"][data-bh-contrast="on"][data-theme="dark"],' +
    ':root[data-bh-contrast="on"][data-bh-contrast="on"][data-bh-contrast="on"][data-tema="oscuro"]{' +
      '--ink:#fff;--muted:#f0f0f0;--bg:#000;--card:#000;--surface:#000;--card-alt:#000;--soft:#000;--field:#000;' +
      '--nav-bg:#000;--modal-bg:#000;--line:#fff;--acc:#9ecbff;--navy:#9ecbff;--navy-btn:#1d3a8a;--navy-soft:#0b1a3d;--accent:#5dff9a;' +
      '--ok:#5dff9a;--warn:#ffd24a;--danger:#ff7b7b;--ok-bg:#000;--warn-bg:#000;--danger-bg:#000;--ok-soft:#000;--warn-soft:#000;--danger-soft:#000;' +
      'color-scheme:dark}',
    'html[data-bh-contrast="on"] body{background-image:none!important;background-color:var(--bg)!important;color:var(--ink)}',
    'html[data-bh-contrast="on"] #login,html[data-bh-contrast="on"] body[data-pagina="login"]{background-image:none!important;background-color:var(--bg)!important}',
    'html[data-bh-contrast="on"] .login-hero,html[data-bh-contrast="on"] .lr{background-image:none!important;background-color:#0a0a8a!important;color:#fff!important}',
    'html[data-bh-contrast="on"] *{text-shadow:none!important}',
    'html[data-bh-contrast="on"] :where(input,select,textarea){border:2px solid var(--line)!important;background:var(--card)!important;color:var(--ink)!important}',
    'html[data-bh-contrast="on"] :where(.card,.tarjeta,.md,.modal,header,aside,.item,.trip,details){border:2px solid var(--line)!important}',
    'html[data-bh-contrast="on"] :where(button,.btn,.pill):not(.btn-primario):not(.pri){border:2px solid var(--line)}',
    'html[data-bh-contrast="on"] :where(p,small,span,label,li){opacity:1}',
    /* Reducir movimiento */
    'html[data-bh-motion="on"] *,html[data-bh-motion="on"] *::before,html[data-bh-motion="on"] *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;animation-delay:0s!important;transition-duration:.001ms!important;transition-delay:0s!important;scroll-behavior:auto!important}',
    'html[data-bh-motion="on"] video[autoplay]{display:none}',
    /* Subrayar enlaces */
    'html[data-bh-links="on"] a,html[data-bh-links="on"] [role="link"],html[data-bh-links="on"] .more,html[data-bh-links="on"] .enlace{text-decoration:underline!important;text-underline-offset:3px;text-decoration-thickness:2px}',
    /* Foco reforzado */
    'html[data-bh-focus="on"] :focus-visible{outline:4px solid #ffbf00!important;outline-offset:3px!important;box-shadow:0 0 0 7px #000!important;border-radius:4px}',
    /* Espaciado de texto (WCAG 1.4.12) */
    'html[data-bh-spacing="on"] body,html[data-bh-spacing="on"] body *{line-height:1.7!important;letter-spacing:.05em!important;word-spacing:.16em!important}',
    'html[data-bh-spacing="on"] p{margin-bottom:.8em}',
    /* Fuente legible */
    'html[data-bh-font="on"] body,html[data-bh-font="on"] body *:not(svg):not(svg *){font-family:"Atkinson Hyperlegible",Verdana,Tahoma,"Trebuchet MS",sans-serif!important}',
    /* Cursor grande */
    'html[data-bh-cursor="on"],html[data-bh-cursor="on"] *{cursor:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'40\' height=\'40\' viewBox=\'0 0 24 24\'><path d=\'M4 2l16 9-7 2-3 7z\' fill=\'black\' stroke=\'white\' stroke-width=\'1.5\'/></svg>") 4 2,auto!important}',
    /* Enlace "saltar al contenido" */
    '.bh-skip{position:fixed;left:8px;top:-60px;z-index:2147483647;background:#000;color:#fff;padding:12px 18px;border-radius:8px;font:700 16px system-ui,sans-serif;text-decoration:none;transition:top .15s}',
    '.bh-skip:focus{top:8px}',
    '.bh-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    /* Botón flotante */
    '.bh-fab{position:fixed;z-index:2147483000;left:var(--bh-fab-l,12px);bottom:calc(var(--bh-fab-b,12px) + env(safe-area-inset-bottom,0px));width:48px;height:48px;border-radius:50%;border:3px solid #fff;background:#26275f;color:#fff;font-size:24px;line-height:1;display:grid;place-items:center;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.45);padding:0}',
    'html.bh-top .bh-fab{bottom:auto!important;top:calc(var(--bh-fab-t,12px) + env(safe-area-inset-top,0px))!important}',
    'html.bh-top .bh-fab.alt{top:calc(var(--bh-fab-t,12px) + 58px + env(safe-area-inset-top,0px))!important}',
    'html[data-bh-side=\"right\"] .bh-fab{left:auto!important;right:var(--bh-fab-r,12px)!important}',
    '.bh-fab:hover{background:#3a3c8f}',
    '.bh-fab:focus-visible{outline:4px solid #ffbf00;outline-offset:3px}',
    /* Panel */
    '.bh-a-ov{position:fixed;inset:0;z-index:2147483600;background:rgba(10,12,30,.62);display:flex;align-items:center;justify-content:center;padding:14px}',
    '.bh-a-md{background:#fff;color:#15161a;width:min(520px,100%);max-height:calc(100vh - 28px);max-height:calc(100dvh - 28px);overflow:auto;border-radius:18px;padding:20px 20px 16px;box-shadow:0 24px 70px rgba(0,0,0,.5);font:400 16px/1.45 system-ui,"Segoe UI",sans-serif;font-size:16px!important;letter-spacing:normal!important;word-spacing:normal!important}',
    '.bh-a-md *{font-family:inherit!important;letter-spacing:normal!important;word-spacing:normal!important;line-height:1.45!important;box-sizing:border-box}',
    '.bh-a-md h2{font-size:20px;margin:0 0 4px;display:flex;align-items:center;gap:8px;color:#15161a}',
    '.bh-a-md .s{color:#4b5063;font-size:14px;margin:0 0 12px}',
    '.bh-a-md .g{border:1px solid #cfd3de;border-radius:12px;padding:10px 12px;margin:10px 0}',
    '.bh-a-md .g>b{display:block;font-size:14px;margin-bottom:6px;color:#15161a}',
    '.bh-a-md .seg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}',
    '.bh-a-md .seg button{border:2px solid #cfd3de;background:#fff;color:#15161a;border-radius:10px;padding:8px 4px;cursor:pointer;font-weight:700;min-height:44px}',
    '.bh-a-md .seg button[aria-pressed="true"]{background:#26275f;color:#fff;border-color:#26275f}',
    '.bh-a-md .sw{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 2px;border-top:1px solid #e4e7ee;cursor:pointer;min-height:44px}',
    '.bh-a-md .sw:first-of-type{border-top:0}',
    '.bh-a-md .sw span small{display:block;color:#5a6073;font-size:12.5px}',
    '.bh-a-md input[type=checkbox]{width:24px;height:24px;accent-color:#26275f;flex-shrink:0}',
    '.bh-a-md input[type=range]{width:100%;accent-color:#26275f}',
    '.bh-a-md .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
    '.bh-a-md .row button{flex:1 1 140px;border-radius:10px;padding:11px 12px;font-weight:700;cursor:pointer;min-height:44px;border:2px solid #26275f;background:#fff;color:#26275f}',
    '.bh-a-md .row button.p{background:#26275f;color:#fff}',
    '.bh-a-md .prev{border:1px dashed #9aa0b4;border-radius:10px;padding:10px;margin-top:8px;font-size:1rem}',
    /* Panel oscuro solo con el tema de la app; el dashboard sin tema guardado sigue al sistema (data-bh-follow-os) */
    '@media (prefers-color-scheme:dark){html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md{background:#171c28;color:#f1f4fa}html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md h2,html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md .g>b{color:#f1f4fa}html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md .s,html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md .sw span small{color:#b4bbd0}html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md .g,html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md .sw{border-color:#2f3850}html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md .seg button,html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md .row button{background:#1d2434;color:#f1f4fa;border-color:#3a4562}html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md .seg button[aria-pressed=\"true\"],html[data-bh-follow-os]:not([data-theme=\"light\"]) .bh-a-md .row button.p{background:#4a52d6;color:#fff;border-color:#4a52d6}}',
    'html[data-theme="dark"] .bh-a-md,html[data-tema="oscuro"] .bh-a-md{background:#171c28;color:#f1f4fa}',
    'html[data-theme="dark"] .bh-a-md h2,html[data-tema="oscuro"] .bh-a-md h2,html[data-theme="dark"] .bh-a-md .g>b,html[data-tema="oscuro"] .bh-a-md .g>b{color:#f1f4fa}',
    'html[data-theme="dark"] .bh-a-md .s,html[data-tema="oscuro"] .bh-a-md .s,html[data-theme="dark"] .bh-a-md .sw span small,html[data-tema="oscuro"] .bh-a-md .sw span small{color:#b4bbd0}',
    'html[data-theme="dark"] .bh-a-md .g,html[data-tema="oscuro"] .bh-a-md .g,html[data-theme="dark"] .bh-a-md .sw,html[data-tema="oscuro"] .bh-a-md .sw{border-color:#2f3850}',
    'html[data-theme="dark"] .bh-a-md .seg button,html[data-tema="oscuro"] .bh-a-md .seg button,html[data-theme="dark"] .bh-a-md .row button,html[data-tema="oscuro"] .bh-a-md .row button{background:#1d2434;color:#f1f4fa;border-color:#3a4562}',
    'html[data-theme="dark"] .bh-a-md .seg button[aria-pressed="true"],html[data-tema="oscuro"] .bh-a-md .seg button[aria-pressed="true"],html[data-theme="dark"] .bh-a-md .row button.p,html[data-tema="oscuro"] .bh-a-md .row button.p{background:#4a52d6;color:#fff;border-color:#4a52d6}',
    'html[data-bh-contrast="on"] .bh-a-md{background:var(--card);color:var(--ink);border:3px solid var(--line)}',
    'html[data-bh-contrast="on"] .bh-a-md *{color:var(--ink)}',
    'html[data-bh-contrast="on"] .bh-a-md .seg button,html[data-bh-contrast="on"] .bh-a-md .row button{background:var(--card);border-color:var(--line)}',
    'html[data-bh-contrast="on"] .bh-a-md .seg button[aria-pressed="true"],html[data-bh-contrast="on"] .bh-a-md .row button.p{background:var(--ink);color:var(--bg)!important}',
    'html[data-bh-contrast="on"] .bh-a-md .seg button[aria-pressed="true"] *,html[data-bh-contrast="on"] .bh-a-md .row button.p{color:var(--bg)!important}',
    '@media print{.bh-fab,.bh-skip,.bh-a-ov{display:none!important}}'
  ].join("\n");

  function inyectarCSS() {
    if (document.getElementById("bh-a11y-css")) return;
    var s = document.createElement("style");
    s.id = "bh-a11y-css";
    s.textContent = CSS;
    (document.head || root).appendChild(s);
  }
  inyectarCSS();

  /* ------------------------- lectura en voz alta ------------------------- */
  var hablando = false;
  function vozDisponible() { return "speechSynthesis" in window && "SpeechSynthesisUtterance" in window; }
  function detener() {
    if (vozDisponible()) { try { speechSynthesis.cancel(); } catch (e) {} }
    hablando = false;
  }
  function hablar(texto) {
    if (!vozDisponible()) return false;
    detener();
    texto = String(texto || "").replace(/\s+/g, " ").trim();
    if (!texto) return false;
    var partes = texto.match(/[^.!?\n]{1,220}[.!?]?/g) || [texto];
    var vs = [];
    try { vs = speechSynthesis.getVoices() || []; } catch (e) {}
    var v = vs.filter(function (x) { return /^es/i.test(x.lang); })[0];
    hablando = true;
    partes.forEach(function (p) {
      var u = new SpeechSynthesisUtterance(p);
      u.lang = v ? v.lang : "es-ES"; if (v) u.voice = v;
      u.rate = leer().vel;
      speechSynthesis.speak(u);
    });
    return true;
  }
  function textoDePantalla() {
    var el = document.querySelector("main") || document.getElementById("v-inicio") || document.body;
    var c = el.cloneNode(true);
    c.querySelectorAll("script,style,svg,nav,[aria-hidden='true'],[hidden],.bh-fab,.bh-a-ov,.bh-ov").forEach(function (n) { n.remove(); });
    return (c.innerText || c.textContent || "").slice(0, 6000);
  }
  function leerPantalla() {
    var sel = String(window.getSelection ? window.getSelection() : "").trim();
    return hablar(sel || textoDePantalla());
  }

  /* ----------------------------- anuncios ----------------------------- */
  function anunciar(msg) {
    var l = document.getElementById("bh-live");
    if (!l) {
      l = document.createElement("div");
      l.id = "bh-live"; l.className = "bh-sr"; l.setAttribute("role", "status"); l.setAttribute("aria-live", "polite");
      document.body.appendChild(l);
    }
    l.textContent = ""; setTimeout(function () { l.textContent = msg; }, 30);
  }

  /* ------------------------------ panel ------------------------------ */
  var ov = null, previo = null;
  function cerrar() {
    if (!ov) return;
    ov.remove(); ov = null; detener();
    document.removeEventListener("keydown", teclas, true);
    if (previo && previo.focus) { try { previo.focus(); } catch (e) {} }
  }
  function teclas(e) {
    if (!ov) return;
    if (e.key === "Escape") { e.stopPropagation(); cerrar(); return; }
    if (e.key !== "Tab") return;
    var f = [].slice.call(ov.querySelectorAll("button,input,select,textarea,a[href]")).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }

  function abrir() {
    if (ov) return;
    previo = document.activeElement;
    var a = leer();
    ov = document.createElement("div");
    ov.className = "bh-a-ov";
    ov.innerHTML =
      '<div class="bh-a-md" role="dialog" aria-modal="true" aria-labelledby="bh-a-t">' +
      '<h2 id="bh-a-t"><span aria-hidden="true">♿</span> Accesibilidad</h2>' +
      '<p class="s">Los cambios se aplican al instante y se guardan en este dispositivo.</p>' +
      '<div class="g" role="group" aria-labelledby="bh-g1"><b id="bh-g1">Tamaño del texto</b><div class="seg" data-k="tam">' +
      '<button type="button" data-v="normal">Normal</button><button type="button" data-v="grande">Grande</button><button type="button" data-v="extra">Extra</button><button type="button" data-v="maximo">Máximo</button></div>' +
      '<div class="prev" aria-hidden="true">Vista previa: Viaja con tranquilidad, BÚHO te acompaña.</div></div>' +
      '<div class="g"><b>Visión</b>' +
      sw("con", "Alto contraste", "Colores sólidos y bordes marcados, sin imágenes de fondo.") +
      sw("fue", "Fuente legible", "Tipografía de caracteres bien diferenciados.") +
      sw("esp", "Más espacio entre letras y líneas", "Facilita la lectura prolongada.") +
      sw("cur", "Cursor grande", "Puntero del mouse más visible.") + '</div>' +
      '<div class="g"><b>Movimiento y navegación</b>' +
      sw("mov", "Reducir animaciones", "Desactiva transiciones y movimientos.") +
      sw("enl", "Subrayar enlaces", "Los enlaces se distinguen sin depender del color.") +
      sw("foc", "Foco de teclado reforzado", "Marco amarillo grueso al navegar con Tab.") + '</div>' +
      '<div class="g"><b>Lectura en voz alta</b>' +
      (vozDisponible()
        ? '<label for="bh-vel" style="font-size:13px">Velocidad: <span id="bh-velv">' + a.vel.toFixed(1) + '×</span></label><input id="bh-vel" type="range" min="0.6" max="1.6" step="0.1" value="' + a.vel + '">' +
          '<div class="row"><button type="button" id="bh-leer" class="p">▶ Leer esta pantalla</button><button type="button" id="bh-parar">■ Detener</button></div>' +
          '<p class="s" style="margin:8px 0 0">Tip: selecciona un texto antes de pulsar «Leer» para escuchar solo esa parte.</p>'
        : '<p class="s" style="margin:0">Tu navegador no incluye lectura en voz alta.</p>') + '</div>' +
      '<div class="row"><button type="button" id="bh-reset">Restablecer todo</button><button type="button" id="bh-ok" class="p">Listo</button></div></div>';
    document.body.appendChild(ov);

    function sw(k, t, d) {
      return '<label class="sw"><span>' + t + '<small>' + d + '</small></span><input type="checkbox" data-k="' + k + '" role="switch"></label>';
    }
    function pintar() {
      var c = leer();
      ov.querySelectorAll(".seg button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === c.tam)); });
      ov.querySelectorAll("input[type=checkbox]").forEach(function (i) { i.checked = !!c[i.dataset.k]; });
      var p = ov.querySelector(".prev"); if (p) p.style.fontSize = "1rem";
    }
    pintar();

    ov.addEventListener("click", function (e) {
      if (e.target === ov) { cerrar(); return; }
      var b = e.target.closest(".seg button");
      if (b) { set(K.tam, b.dataset.v); aplicar(); pintar(); anunciar("Tamaño de texto " + b.textContent); return; }
      if (e.target.id === "bh-ok") { cerrar(); return; }
      if (e.target.id === "bh-leer") { leerPantalla(); return; }
      if (e.target.id === "bh-parar") { detener(); return; }
      if (e.target.id === "bh-reset") {
        Object.keys(K).forEach(function (n) { del(K[n]); });
        del(LEGADO_DASH); set("buho_a11y_migrado", "1");
        aplicar(); pintar(); anunciar("Accesibilidad restablecida");
        var v = document.getElementById("bh-vel"); if (v) { v.value = 1; document.getElementById("bh-velv").textContent = "1.0×"; }
      }
    });
    ov.addEventListener("change", function (e) {
      var i = e.target;
      if (i.matches("input[type=checkbox]")) {
        var k = i.dataset.k;
        set(K[k], i.checked ? "1" : "0");
        aplicar(); pintar();
        anunciar(i.parentNode.textContent.split(/\.|Colores|Tipograf|Facilita|Puntero|Desactiva|Los enlaces|Marco/)[0] + (i.checked ? " activado" : " desactivado"));
      }
      if (i.id === "bh-vel") { set(K.vel, i.value); document.getElementById("bh-velv").textContent = parseFloat(i.value).toFixed(1) + "×"; }
    });
    ov.addEventListener("input", function (e) {
      if (e.target.id === "bh-vel") document.getElementById("bh-velv").textContent = parseFloat(e.target.value).toFixed(1) + "×";
    });
    document.addEventListener("keydown", teclas, true);
    var primero = ov.querySelector(".seg button[aria-pressed='true']") || ov.querySelector("button");
    if (primero) primero.focus();
  }

  /* ---------------- botón flotante, saltar contenido, atajo ---------------- */
  function ubicarFab(fab) {
    /* Evita tapar la barra inferior móvil o el menú lateral */
    var off = 12, left = 12;
    try {
      var nav = document.querySelector("nav.nav, .bottom-nav, nav[role='navigation'].nav");
      if (nav) {
        var cs = getComputedStyle(nav), r = nav.getBoundingClientRect();
        if (cs.position === "fixed" && r.width > innerWidth * .6 && r.bottom >= innerHeight - 4) off = Math.ceil(r.height) + 12;
        else if (cs.position === "fixed" && r.left <= 4 && r.height > innerHeight * .5) left = Math.ceil(r.width) + 12;
      }
    } catch (e) {}
    /* En pantallas de inicio de sesión los botones van arriba a la izquierda para no tapar el formulario */
    var lg = document.getElementById("login");
    var enLogin = (document.body && document.body.getAttribute("data-pagina") === "login") || (lg && getComputedStyle(lg).display !== "none");
    root.classList.toggle("bh-top", !!enLogin);
    root.style.setProperty("--bh-fab-b", off + "px");
    root.style.setProperty("--bh-fab-l", left + "px");
    root.style.setProperty("--bh-fab-r", "12px");
  }
  function montar() {
    if (document.querySelector(".bh-fab[data-bh=a11y]") || document.querySelector(".bh-skip")) return;
    if (!root.hasAttribute("data-bh-nofab")) {
      var fab = document.createElement("button");
      fab.type = "button"; fab.className = "bh-fab"; fab.setAttribute("data-bh", "a11y");
      fab.setAttribute("aria-label", "Abrir opciones de accesibilidad (Alt + A)");
      fab.setAttribute("aria-haspopup", "dialog"); fab.title = "Accesibilidad (Alt + A)";
      fab.innerHTML = '<span aria-hidden="true">♿</span>';
      fab.addEventListener("click", abrir);
      document.body.appendChild(fab);
      ubicarFab(fab);
      addEventListener("resize", function () { ubicarFab(fab); });
      setTimeout(function () { ubicarFab(fab); }, 600);
      setInterval(function () { ubicarFab(fab); }, 1500);
    }

    /* Enlace "Saltar al contenido" */
    var destino = document.querySelector("main") || document.getElementById("v-inicio") || document.querySelector(".app");
    if (destino) {
      if (!destino.id) destino.id = "bh-contenido";
      if (!destino.hasAttribute("tabindex")) destino.setAttribute("tabindex", "-1");
      var sk = document.createElement("a");
      sk.className = "bh-skip"; sk.href = "#" + destino.id; sk.textContent = "Saltar al contenido principal";
      sk.addEventListener("click", function (e) { e.preventDefault(); destino.focus({ preventScroll: false }); destino.scrollIntoView(); });
      document.body.insertBefore(sk, document.body.firstChild);
    }
    document.addEventListener("keydown", function (e) {
      if (e.altKey && (e.key === "a" || e.key === "A")) { e.preventDefault(); ov ? cerrar() : abrir(); }
    });
    if (vozDisponible()) { try { speechSynthesis.getVoices(); } catch (e) {} }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();

  addEventListener("storage", function (e) { if (e.key && e.key.indexOf("buho_") === 0) aplicar(); });
  addEventListener("pagehide", detener);

  window.BuhoA11y = { abrir: abrir, cerrar: cerrar, aplicar: aplicar, leerPantalla: leerPantalla, hablar: hablar, detener: detener, vozDisponible: vozDisponible, estado: leer };
})();
