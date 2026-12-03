/* ==========================================================================
   BÚHO · Centro de ayuda: Mensajería inteligente + Soporte + Manual
   Funciona en el dashboard (rol "admin") y en la app web / móvil ("conductor").
   Todo se guarda en localStorage (misma ruta de origen => el dashboard y la app
   del conductor comparten el buzón cuando se abren en el mismo navegador).
   "Inteligente" = reglas locales (clasificación, prioridad, respuestas sugeridas,
   mejora de redacción, dictado por voz y asistente). No usa servidores ni IA externa.
   API: window.BuhoAyuda.abrir("mensajeria" | "soporte" | "manual")
   ========================================================================== */
(function () {
  "use strict";
  var ROL = window.BUHO_ROL || (/\/dashboard(\/|$)/.test(location.pathname) ? "admin" : "conductor");
  var CFG = window.BUHO_AYUDA_CFG || {};
  var VERSION = "BÚHO web v5.0";

  /* ----------------------------- utilidades ----------------------------- */
  var J = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } };
  var S = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var norm = function (s) { return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
  var uid = function (p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  var qs = function (el, s) { return el.querySelector(s); };
  var qsa = function (el, s) { return [].slice.call(el.querySelectorAll(s)); };
  function hace(ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return "ahora"; if (m < 60) return "hace " + m + " min";
    var h = Math.round(m / 60); if (h < 24) return "hace " + h + " h";
    var d = Math.round(h / 24); return d == 1 ? "ayer" : "hace " + d + " días";
  }
  function fechaLarga(ts) { try { return new Date(ts).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return new Date(ts).toString(); } }
  function toast(t) {
    var e = document.getElementById("bh-toast");
    if (!e) { e = document.createElement("div"); e.id = "bh-toast"; e.setAttribute("role", "status"); e.setAttribute("aria-live", "polite"); document.body.appendChild(e); }
    e.textContent = t; e.className = "show"; clearTimeout(toast.t); toast.t = setTimeout(function () { e.className = ""; }, 3000);
  }
  function usuario() {
    if (ROL === "admin") { var s = J("buho_admin_sesion", {}); return s.nombre || (document.getElementById("emp-nombre") || {}).textContent || "Transportes Andes"; }
    try { return localStorage.getItem("buho_usuario") || "Conductor BÚHO"; } catch (e) { return "Conductor BÚHO"; }
  }
  function conductores() {
    if (window.BUHO_CONDUCTORES && window.BUHO_CONDUCTORES.length) return window.BUHO_CONDUCTORES;
    return CFG.conductores || [];
  }
  var TODOS = "Todos los conductores", CENTRAL = "Central de flota";

  /* ------------------- clasificación / prioridad (reglas) ------------------- */
  var CATS = {
    emergencia: { t: "Emergencia", ic: "🚨", pri: "alta" },
    somnolencia: { t: "Somnolencia", ic: "😴", pri: "alta" },
    descanso: { t: "Descanso", ic: "☕", pri: "media" },
    ruta: { t: "Ruta", ic: "🛣️", pri: "media" },
    mantenimiento: { t: "Mantenimiento", ic: "🔧", pri: "media" },
    administrativo: { t: "Administrativo", ic: "📄", pri: "normal" },
    general: { t: "General", ic: "💬", pri: "normal" }
  };
  var REGLAS = [
    ["emergencia", /emergenc|accident|choque|volcad|herid|auxilio|incendio|asalto|robo|urgente|socorro/],
    ["somnolencia", /somnol|dormi|sueno|cansanc|fatiga|bostez|microsuen|micro-suen|cabece|pestan/],
    ["descanso", /descans|pausa|detent|detener|parar|parada|reposo/],
    ["ruta", /ruta|desvi|trafico|carretera|peaje|huaico|derrumbe|bloqueo|llegada|retraso|eta\b|neblina|ubicacion/],
    ["mantenimiento", /mantenim|llanta|neumatic|aceite|motor|freno|falla|averia|bateria|combustible/],
    ["administrativo", /document|licencia|planilla|pago|horario|turno|contrato|reporte|factura|vacacion/]
  ];
  function clasificar(texto) {
    var t = norm(texto);
    for (var i = 0; i < REGLAS.length; i++) if (REGLAS[i][1].test(t)) return { cat: REGLAS[i][0], pri: CATS[REGLAS[i][0]].pri };
    return { cat: "general", pri: "normal" };
  }
  var RESP = {
    conductor: {
      emergencia: ["Recibido. Me detengo en un lugar seguro.", "Necesito ayuda, comparte mi ubicación con la central.", "Todo bajo control, gracias."],
      somnolencia: ["Me detengo en el próximo punto seguro.", "Ya descansé, continúo la ruta.", "Necesito relevo de conductor."],
      descanso: ["Pausa iniciada ahora.", "Haré la pausa en 20 minutos.", "Recibido, gracias."],
      ruta: ["Entendido, sigo la ruta indicada.", "Hay tráfico, llegaré con retraso.", "Confirmo mi hora estimada de llegada."],
      mantenimiento: ["Tomo nota, lo reviso en la próxima parada.", "Necesito asistencia mecánica.", "Ya está resuelto."],
      administrativo: ["Recibido, lo envío hoy.", "¿Me confirmas el plazo, por favor?", "Gracias, lo reviso."],
      general: ["Recibido, gracias.", "Entendido.", "Te respondo en breve."]
    },
    admin: {
      emergencia: ["Enviando apoyo. Mantén la calma y no te muevas.", "Llama al 105 o 106 si hay heridos.", "Confírmame tu ubicación exacta."],
      somnolencia: ["Detente en un lugar seguro y descansa 20 minutos.", "Coordino un relevo contigo.", "Gracias por avisar, reporta cuando reanudes."],
      descanso: ["Aprobado, toma tu pausa.", "Recuerda la pausa cada 4 horas.", "Gracias por avisar."],
      ruta: ["Ruta alternativa enviada.", "Gracias, actualizo la hora de llegada.", "Mantente atento al tráfico."],
      mantenimiento: ["Programo la revisión mecánica.", "Envío asistencia a tu ubicación.", "Gracias, quedó registrado."],
      administrativo: ["Recibido, lo gestiono hoy.", "Te confirmo el plazo mañana.", "Gracias por el envío."],
      general: ["Recibido, gracias.", "Entendido.", "Lo reviso y te respondo."]
    }
  };
  function sugerencias(cat) { return (RESP[ROL] && RESP[ROL][cat]) || RESP[ROL].general; }

  var PLANTILLAS = ROL === "admin" ? [
    ["Seguimiento de alerta", "Se registró una alerta de seguridad. Por favor confirma que estás en un lugar seguro y reporta tu estado."],
    ["Recordatorio de descanso", "Recuerda realizar una pausa de 20 minutos cada 4 horas de conducción."],
    ["Cambio de ruta", "Hay una incidencia en la ruta. Te enviaré una alternativa; confirma al recibirla."],
    ["Entrega de reporte", "Por favor envía tu reporte de viaje al finalizar la jornada."]
  ] : [
    ["Aviso de pausa", "Inicié una pausa de descanso en un lugar seguro."],
    ["Retraso en ruta", "Hay tráfico en la ruta, llegaré con retraso. Te confirmo la nueva hora estimada."],
    ["Solicito relevo", "Siento cansancio y solicito relevo de conductor en el próximo punto seguro."],
    ["Falla mecánica", "Tengo una falla mecánica y necesito asistencia en mi ubicación."]
  ];

  function mejorar(t) {
    t = String(t || "").replace(/\s+/g, " ").trim();
    if (!t) return t;
    var letras = t.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, "");
    if (letras.length > 8 && letras === letras.toUpperCase()) t = t.toLowerCase();
    var AB = { q: "que", xq: "porque", pq: "porque", porq: "porque", tb: "también", tmb: "también", x: "por", d: "de", k: "que", pa: "para", ahi: "ahí", info: "información", dnd: "dónde", cdo: "cuándo", ok: "de acuerdo", ntp: "no te preocupes", xfa: "por favor", pf: "por favor", grax: "gracias", gracs: "gracias" };
    t = t.replace(/\b([A-Za-zÁÉÍÓÚñÑáéíóú]{1,5})\b/g, function (m, w) { var k = norm(w); return AB.hasOwnProperty(k) ? AB[k] : m; });
    t = t.replace(/\s+([,.;:!?])/g, "$1").replace(/([,.;:!?])(?=[^\s\d,.;:!?)"'])/g, "$1 ");
    t = t.replace(/(^|[.!?]\s+)([a-záéíóúñ])/g, function (m, a, b) { return a + b.toUpperCase(); });
    t = t.replace(/([!?.])\1{2,}/g, "$1");
    if (!/[.!?]$/.test(t)) t += ".";
    return t;
  }

  /* ----------------------------- almacén chat ----------------------------- */
  var KC = "buho_chat_v2";
  function migrar() {
    if (ROL !== "admin" || localStorage.getItem("buho_chat_migrado")) return;
    var viejos = J("buho_mail_env", []), n = J(KC, []);
    viejos.slice().reverse().forEach(function (x, i) {
      var c = clasificar(x.a + " " + x.m);
      n.push({ id: "mig" + i + Date.now().toString(36), de: "admin", deNombre: usuario(), para: x.p || TODOS, asunto: x.a, texto: x.m, ts: Date.now() - (i + 1) * 3600e3, cat: c.cat, pri: c.pri });
    });
    S(KC, n); try { localStorage.setItem("buho_chat_migrado", "1"); } catch (e) {}
  }
  migrar();
  function chat() { return J(KC, []); }
  function guardarMsg(m) { var c = chat(); c.push(m); if (c.length > 300) c = c.slice(-300); S(KC, c); }
  var kLeidos = function () { return "buho_chat_leidos_" + ROL; };
  var kBorr = function () { return "buho_chat_borrados_" + ROL; };

  function viajesLocales() { return J("buho_viajes", []); }
  function virtuales() {
    var base = Date.now(), L = [];
    if (ROL === "admin") {
      L.push({ id: "sys-a1", de: "sistema", deNombre: "BÚHO", para: "admin", asunto: "Reporte semanal listo", texto: "El resumen semanal de alertas de tu flota ya está disponible en Reportes.", ts: base - 6 * 3600e3 });
      L.push({ id: "sys-a2", de: "sistema", deNombre: "Sistema BÚHO", para: "admin", asunto: "Alerta crítica sin revisar", texto: "Luis Quispe registró somnolencia alta en la ruta Lima → Chiclayo. Revisa la sección Alertas.", ts: base - 4 * 60e3 });
      L.push({ id: "sys-a3", de: "sistema", deNombre: "Soporte BÚHO", para: "admin", asunto: "Actualización del manual", texto: "Añadimos una guía sobre umbrales de somnolencia, pausas obligatorias y mensajería inteligente.", ts: base - 26 * 3600e3 });
    } else {
      var v = viajesLocales(), al = v.reduce(function (a, x) { return a + ((x.eventos || []).length); }, 0);
      L.push({ id: "sys-c1", de: "sistema", deNombre: "BÚHO", para: "conductor", asunto: "¡Bienvenido a BÚHO!", texto: "Inicia el monitoreo antes de salir de ruta. Si sientes sueño, detente en un lugar seguro: ninguna entrega vale más que tu vida.", ts: base - 2 * 86400e3 });
      L.push({ id: "sys-c2", de: "sistema", deNombre: "BÚHO", para: "conductor", asunto: "Tu resumen de seguridad", texto: v.length ? "Has registrado " + v.length + " viaje(s) con " + al + " evento(s) de fatiga o distracción. " + (al > 3 ? "Considera pausas más frecuentes." : "¡Buen trabajo, sigue así!") : "Aún no registras viajes. Cuando termines tu primer monitoreo verás aquí tu resumen.", ts: base - 3600e3 });
      L.push({ id: "sys-c3", de: "sistema", deNombre: "Central de flota", para: "conductor", asunto: "Recordatorio de pausa", texto: "Pausa obligatoria de 20 minutos cada 4 horas en rutas de más de 6 horas.", ts: base - 5 * 3600e3, cat: "descanso", pri: "media" });
    }
    L.forEach(function (m) { if (!m.cat) { var c = clasificar(m.asunto + " " + m.texto); m.cat = c.cat; m.pri = c.pri; } });
    return L;
  }
  function paraMi(m) {
    if (ROL === "admin") return m.de === "conductor" || (m.de === "sistema" && m.para === "admin") || (m.de === "sistema" && m.para === "admin");
    return (m.de === "admin" && (m.para === TODOS || norm(m.para) === norm(usuario()))) || (m.de === "sistema" && (m.para === "conductor" || norm(m.para) === norm(usuario())));
  }
  function recibidos() {
    var bor = J(kBorr(), []);
    return virtuales().concat(chat().filter(paraMi)).filter(function (m) { return bor.indexOf(m.id) < 0; }).sort(function (a, b) { return b.ts - a.ts; });
  }
  function enviados() { return chat().filter(function (m) { return m.de === ROL; }).sort(function (a, b) { return b.ts - a.ts; }); }
  function noLeidos() { var l = J(kLeidos(), []); return recibidos().filter(function (m) { return l.indexOf(m.id) < 0; }).length; }

  /* ------------------------------ soporte ------------------------------ */
  var FAQ_COMUN = [
    ["Cuenta", "¿Cómo cambio el tamaño de letra, el contraste o activo la lectura en voz alta?", "Pulsa el botón ♿ (o Alt + A). Allí eliges tamaño de texto, alto contraste, fuente legible, espaciado, subrayado de enlaces, foco reforzado y lectura en voz alta. Se guarda en tu dispositivo."],
    ["Cuenta", "¿Dónde se guardan mis datos?", "En el almacenamiento local de tu navegador. No se envían a servidores. Si limpias los datos del navegador, se pierden; puedes exportarlos desde Perfil → Datos y privacidad."],
    ["Mensajería", "¿Cómo funcionan las respuestas sugeridas?", "BÚHO analiza el texto con reglas locales (palabras clave) para detectar categoría y prioridad, y propone respuestas rápidas. Siempre puedes editarlas antes de enviar."],
    ["Mensajería", "¿Por qué no recibo respuestas de otras personas?", "Esta versión funciona sin servidor: el buzón se comparte solo entre el dashboard y la app abiertos en el mismo navegador/dispositivo. La mensajería entre dispositivos requiere el backend de la versión final."],
    ["Soporte", "¿Cómo reporto un problema?", "En la pestaña Soporte → «Crear ticket». Marca «Adjuntar diagnóstico» para incluir datos técnicos útiles. El ticket queda guardado en este dispositivo."]
  ];
  var FAQ_ROL = ROL === "admin" ? [
    ["Flota", "¿Cómo se calcula el nivel de somnolencia?", "Se combinan micro-sueños, bostezos y distracciones detectados por la cámara. Los umbrales de precaución y alerta se ajustan en Configuración."],
    ["Flota", "¿Qué hago ante una alerta crítica?", "Contacta al conductor (puedes usar una plantilla en Mensajería), pide que se detenga en un lugar seguro y marca la alerta como atendida en Alertas."],
    ["Flota", "¿Dónde veo viajes anteriores?", "En Historial, con filtros por conductor, ruta, nivel y fecha. También puedes elegir un día en el calendario."],
    ["Flota", "¿Puedo exportar los datos?", "Sí: Historial y Reportes incluyen descarga de datos en CSV."]
  ] : [
    ["Monitoreo", "La cámara no se activa. ¿Qué hago?", "Revisa que concediste permiso de cámara al sitio (candado junto a la dirección → Permisos), que ninguna otra app la use y que abres BÚHO por https. Luego recarga la página."],
    ["Monitoreo", "¿El video se envía a la nube?", "No. La detección de ojos (EAR) y bostezos (MAR) ocurre en tu dispositivo; no se sube video."],
    ["Monitoreo", "Las alertas saltan demasiado (o muy poco).", "Ajusta la sensibilidad en Perfil → Sensibilidad de alertas y vuelve a calibrar con buena iluminación frontal."],
    ["Ruta", "El mapa no carga.", "Los mapas necesitan conexión a internet. Verifica tu señal; la app mostrará un respaldo básico sin conexión."],
    ["Emergencia", "¿Qué hago si sufro o veo un accidente?", "Detente en un lugar seguro y llama: Policía 105 · Bomberos 116 · SAMU 106. Después informa a tu central desde Mensajería."]
  ];
  var FAQ = FAQ_ROL.concat(FAQ_COMUN);

  function tickets() { return J("buho_tickets", []).filter(function (t) { return !t.rol || t.rol === ROL; }); }
  function guardarTickets(list) { var otros = J("buho_tickets", []).filter(function (t) { return t.rol && t.rol !== ROL; }); S("buho_tickets", list.concat(otros).slice(0, 80)); }

  function diagnostico() {
    var n = navigator, a = (window.BuhoA11y && BuhoA11y.estado) ? BuhoA11y.estado() : {}, tam = 0;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); tam += k.length + (localStorage.getItem(k) || "").length; } } catch (e) {}
    var L = [
      "Versión: " + VERSION, "Rol: " + ROL, "Fecha: " + new Date().toLocaleString("es-PE"),
      "Conexión: " + (n.onLine ? "en línea" : "sin conexión"),
      "Navegador: " + (n.userAgent || "?"), "Idioma: " + (n.language || "?"),
      "Pantalla: " + screen.width + "×" + screen.height + " · ventana " + innerWidth + "×" + innerHeight + " · zoom/DPR " + (window.devicePixelRatio || 1),
      "Tema: " + (document.documentElement.getAttribute("data-theme") || document.documentElement.getAttribute("data-tema") || "automático"),
      "Cámara disponible: " + (n.mediaDevices && n.mediaDevices.getUserMedia ? "sí" : "no"),
      "Geolocalización: " + (n.geolocation ? "sí" : "no"),
      "Voz (lectura): " + (("speechSynthesis" in window) ? "sí" : "no") + " · Dictado: " + ((window.SpeechRecognition || window.webkitSpeechRecognition) ? "sí" : "no"),
      "Service Worker: " + (("serviceWorker" in n) ? (n.serviceWorker.controller ? "activo" : "soportado") : "no soportado"),
      "Contexto seguro (https): " + (window.isSecureContext ? "sí" : "no"),
      "Almacenamiento local usado: " + (tam / 1024).toFixed(1) + " KB",
      "Accesibilidad: texto " + (a.tam || "normal") + ", contraste " + (a.con ? "sí" : "no") + ", movimiento reducido " + (a.mov ? "sí" : "no")
    ];
    return L.join("\n");
  }

  /* ------------------------------- manual ------------------------------- */
  var MAN_COMUN = [
    ["mensajeria", "Mensajería inteligente", ["Abre Mensajería desde el botón del Centro de ayuda.", "Recibidos: filtra por No leídos, Prioridad alta o categoría, y busca por texto.", "Cada mensaje muestra categoría y prioridad detectadas, y respuestas rápidas sugeridas.", "Nuevo: elige destinatario, usa una plantilla o dicta con el micrófono. El asistente detecta urgencias y puede «Mejorar redacción».", "Escucha cualquier mensaje con «Leer en voz alta».", "Nota: sin servidor, el buzón se comparte solo entre apps abiertas en el mismo navegador."]],
    ["soporte", "Soporte y tickets", ["Busca primero en las preguntas frecuentes y filtra por tema.", "Si no resuelve tu duda, crea un ticket con categoría y prioridad.", "Adjunta el diagnóstico técnico para acelerar la atención.", "Consulta el seguimiento de tus tickets, añade notas y márcalos como resueltos.", "Los tickets se guardan en este dispositivo (versión sin servidor)."]],
    ["accesibilidad", "Accesibilidad", ["Botón ♿ o atajo Alt + A en cualquier pantalla, incluido el inicio de sesión.", "Texto normal, grande, extra o máximo; alto contraste; fuente legible; espaciado ampliado; cursor grande.", "Reducir animaciones, subrayar enlaces y foco de teclado reforzado.", "Lectura en voz alta de la pantalla o del texto seleccionado.", "Enlace «Saltar al contenido» disponible al pulsar Tab."]],
    ["privacidad", "Privacidad y datos", ["Todo se almacena localmente en tu navegador.", "El video de la cámara se procesa en el dispositivo y no se sube.", "Puedes exportar, importar o borrar tus datos desde las opciones de datos y privacidad."]]
  ];
  var MAN_ROL = ROL === "admin" ? [
    ["inicio", "Primeros pasos", ["Inicia sesión con el correo de tu empresa.", "Inicio resume la flota, viajes, calendario y alertas.", "Cambia entre tema claro y oscuro con el botón de la cabecera."]],
    ["flota", "Flota en vivo", ["Cada punto del mapa es un conductor.", "Verde: seguro · Ámbar: precaución · Rojo: alerta · Gris: sin monitoreo."]],
    ["conductores", "Conductores", ["Busca por nombre, ruta, placa o estado.", "Abre un conductor para revisar datos y viajes."]],
    ["alertas", "Alertas y umbrales", ["Marca alertas como atendidas.", "Ajusta los umbrales de somnolencia en Configuración.", "Ante una alerta crítica usa la plantilla «Seguimiento de alerta» en Mensajería."]],
    ["historial", "Historial y reportes", ["Filtra por conductor, ruta, nivel o fecha.", "Descarga datos en CSV."]]
  ] : [
    ["inicio", "Primeros pasos", ["Inicia sesión o regístrate con tu correo.", "Desde Inicio ves tu resumen, el mapa y accesos rápidos."]],
    ["monitoreo", "Monitoreo en cabina", ["Pulsa Iniciar monitoreo y concede el permiso de cámara.", "Coloca el dispositivo de frente, con buena luz.", "BÚHO detecta ojos cerrados (EAR) y bostezos (MAR) sin enviar video a la nube.", "Las alertas escalan de aviso suave a tono acústico o voz calmada."]],
    ["rutas", "Rutas y mapa", ["Elige tu ruta y visualiza el trazado por carretera.", "Requiere conexión para cargar el mapa."]],
    ["historial", "Historial de viajes", ["Consulta tus viajes, eventos y puntaje de seguridad.", "Filtra por fecha y revisa la línea de tiempo."]],
    ["perfil", "Perfil y emergencias", ["Cambia tu foto, guarda tu contacto de emergencia y ajusta la sensibilidad.", "Emergencias en Perú: Policía 105 · Bomberos 116 · SAMU 106."]]
  ];
  var MANUAL = MAN_ROL.concat(MAN_COMUN);

  /* ------------------------------- estilos ------------------------------- */
  var CSS = [
    '.bh-ov{position:fixed;inset:0;z-index:2147483300;background:rgba(10,12,30,.6);display:flex;align-items:center;justify-content:center;padding:12px}',
    '.bh-md{--bh-p:#26275f;--bh-p2:#eef0fb;background:var(--card,#fff);color:var(--ink,#15161a);width:min(760px,100%);height:min(720px,calc(100vh - 24px));height:min(720px,calc(100dvh - 24px));border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.5);font-family:"Segoe UI",system-ui,sans-serif;font-size:1rem;line-height:1.45}',
    'html[data-theme="dark"] .bh-md,html[data-tema="oscuro"] .bh-md{--bh-p:#4a52d6;--bh-p2:#232842}',
    '.bh-md *{box-sizing:border-box}',
    '.bh-hd{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line,#dde1e8)}',
    '.bh-hd h2{font-size:1.1rem;margin:0;flex:1}',
    '.bh-x{border:1px solid var(--line,#dde1e8);background:transparent;color:inherit;border-radius:10px;width:40px;height:40px;font-size:1.1rem;cursor:pointer}',
    '.bh-tabs{display:flex;gap:6px;padding:8px 12px;border-bottom:1px solid var(--line,#dde1e8);overflow-x:auto}',
    '.bh-tab,.bh-chip,.bh-b{font:inherit;cursor:pointer;border-radius:999px;border:1.5px solid var(--bh-p);background:transparent;color:var(--ink,#15161a);padding:8px 14px;font-weight:700;min-height:40px;white-space:nowrap}',
    '.bh-tab[aria-selected="true"],.bh-chip[aria-pressed="true"],.bh-b.p{background:var(--bh-p);color:#fff}',
    '.bh-chip{padding:5px 11px;min-height:32px;font-size:.85rem;border-color:var(--line,#cfd3de)}',
    '.bh-b.d{border-color:#cf2d2d;color:#cf2d2d}.bh-b.s{padding:5px 11px;min-height:34px;font-size:.85rem}',
    '.bh-bd{flex:1;overflow:auto;padding:12px 14px}',
    '.bh-bg{display:inline-block;min-width:20px;padding:0 6px;border-radius:10px;background:#cf2d2d;color:#fff;font-size:.72rem;line-height:20px;text-align:center;margin-left:6px}',
    '.bh-in,.bh-md input[type=search],.bh-md input[type=text],.bh-md select,.bh-md textarea{width:100%;font:inherit;color:inherit;background:var(--field,var(--soft,#f2f4f8));border:1.5px solid var(--line,#dde1e8);border-radius:12px;padding:10px 12px;min-height:44px}',
    '.bh-md textarea{resize:vertical}',
    '.bh-lb{display:block;font-weight:700;font-size:.88rem;margin:10px 0 4px}',
    '.bh-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}',
    '.bh-it{border:1.5px solid var(--line,#dde1e8);border-radius:12px;padding:10px 12px;margin:8px 0;background:var(--card,#fff)}',
    '.bh-it.nu{border-left:5px solid var(--bh-p)}.bh-it.hi{border-color:#cf2d2d}',
    '.bh-it>summary{cursor:pointer;list-style:none;display:flex;flex-direction:column;gap:2px}',
    '.bh-it>summary::-webkit-details-marker{display:none}',
    '.bh-it small,.bh-s{color:var(--muted,#5b6070);font-size:.82rem}',
    '.bh-tag{display:inline-block;font-size:.72rem;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--bh-p2);color:var(--ink,#15161a);margin-right:4px}',
    '.bh-tag.alta{background:#fde4e4;color:#a80000}.bh-tag.media{background:#fdf3d8;color:#7a5200}',
    '.bh-box{background:var(--bh-p2);border-radius:12px;padding:10px 12px;margin:8px 0;font-size:.92rem}',
    '.bh-box.w{background:#fdf3d8;color:#5b3e00}.bh-box.e{background:#fde4e4;color:#7a0000}',
    '.bh-err{color:#cf2d2d;font-weight:700;min-height:1.2em;margin:6px 0}',
    '.bh-pre{white-space:pre-wrap;font:.8rem/1.4 ui-monospace,Menlo,Consolas,monospace;background:var(--field,#f2f4f8);border:1px solid var(--line,#dde1e8);border-radius:10px;padding:10px;max-height:220px;overflow:auto}',
    '.bh-chat{display:flex;flex-direction:column;gap:8px;min-height:180px}',
    '.bh-bub{max-width:88%;padding:9px 12px;border-radius:14px;background:var(--bh-p2);align-self:flex-start;font-size:.95rem}',
    '.bh-bub.me{background:var(--bh-p);color:#fff;align-self:flex-end}',
    '.bh-bar{height:8px;background:var(--line,#dde1e8);border-radius:6px;overflow:hidden}.bh-bar i{display:block;height:100%;background:#1a8a4a}',
    '.bh-toc{display:flex;gap:6px;flex-wrap:wrap}',
    '.bh-md mark{background:#ffe27a;color:#000;border-radius:3px;padding:0 2px}',
    '.bh-md ol{margin:6px 0 6px 1.3em;padding:0}.bh-md li{margin:4px 0}',
    '.bh-md a{color:var(--bh-p);font-weight:700}',
    '#bh-toast{position:fixed;left:50%;bottom:90px;transform:translate(-50%,20px);background:#15161a;color:#fff;padding:11px 18px;border-radius:12px;z-index:2147483640;opacity:0;pointer-events:none;transition:.2s;max-width:88vw;font:600 .92rem system-ui,sans-serif}',
    '#bh-toast.show{opacity:1;transform:translate(-50%,0)}',
    '.bh-fab{left:var(--bh-fab-l,12px)!important;bottom:calc(var(--bh-fab-b,12px) + env(safe-area-inset-bottom,0px))!important}',
    '.bh-fab.alt{bottom:calc(var(--bh-fab-b,12px) + 58px + env(safe-area-inset-bottom,0px))!important;background:#1a8a4a}',
    '.bh-fab.alt .bh-bg{position:absolute;top:-4px;right:-4px;margin:0}',
    '.bh-fab{position:fixed}',
    'html[data-bh-side=\"right\"] .bh-fab{left:auto!important;right:var(--bh-fab-r,12px)!important}',
    'html[data-bh-contrast="on"] .bh-md{border:3px solid var(--line)}',
    'html[data-bh-contrast="on"] .bh-md .bh-tab[aria-selected="true"],html[data-bh-contrast="on"] .bh-md .bh-chip[aria-pressed="true"],html[data-bh-contrast="on"] .bh-md .bh-b.p{background:var(--ink);color:var(--bg)}',
    'html[data-bh-contrast="on"] .bh-md .bh-tag,html[data-bh-contrast="on"] .bh-md .bh-box,html[data-bh-contrast="on"] .bh-md .bh-bub{background:var(--card);border:2px solid var(--line);color:var(--ink)}',
    'html[data-bh-contrast="on"] .bh-md .bh-bub.me{background:var(--ink);color:var(--bg)}',
    '@media (max-width:560px){.bh-ov{padding:0}.bh-md{width:100%;height:100%;height:100dvh;border-radius:0}}'
  ].join("\n");
  function estilos() {
    if (document.getElementById("bh-ayuda-css")) return;
    var s = document.createElement("style"); s.id = "bh-ayuda-css"; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ----------------------------- ventana principal ----------------------------- */
  var ov = null, previo = null, tab = "mensajeria";
  var est = { sub: "in", filtro: "todos", cat: "", q: "", faqCat: "", faqQ: "", manQ: "", reconoc: null };

  function cerrar() {
    if (!ov) return;
    try { if (est.reconoc) est.reconoc.stop(); } catch (e) {}
    if (window.BuhoA11y) BuhoA11y.detener();
    ov.remove(); ov = null; document.removeEventListener("keydown", teclas, true);
    actualizarInsignias();
    if (previo && previo.focus) { try { previo.focus(); } catch (e) {} }
  }
  function teclas(e) {
    if (!ov) return;
    if (e.key === "Escape") { e.stopPropagation(); cerrar(); return; }
    if (e.key !== "Tab") return;
    var f = qsa(ov, "button,input,select,textarea,summary,a[href]").filter(function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  function abrir(t) {
    if (t) tab = t;
    if (ov) { pintar(); return; }
    estilos(); previo = document.activeElement;
    ov = document.createElement("div"); ov.className = "bh-ov";
    ov.innerHTML = '<div class="bh-md" role="dialog" aria-modal="true" aria-labelledby="bh-ttl"><div class="bh-hd"><span aria-hidden="true" style="font-size:1.4rem">🦉</span><h2 id="bh-ttl">Centro de ayuda BÚHO</h2><button type="button" class="bh-x" aria-label="Cerrar">✕</button></div><div class="bh-tabs" role="tablist" aria-label="Secciones"></div><div class="bh-bd" id="bh-bd" tabindex="-1"></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener("click", clic); ov.addEventListener("input", entrada); ov.addEventListener("change", entrada);
    ov.addEventListener("toggle", abrirDetalle, true);
    document.addEventListener("keydown", teclas, true);
    pintar();
    var t1 = qs(ov, '.bh-tab[aria-selected="true"]'); if (t1) t1.focus();
  }

  function pintarTabs() {
    var n = noLeidos();
    var T = [["mensajeria", "✉ Mensajería" + (n ? '<span class="bh-bg" aria-label="' + n + ' sin leer">' + n + '</span>' : "")], ["soporte", "🎧 Soporte"], ["manual", "📖 Manual"]];
    qs(ov, ".bh-tabs").innerHTML = T.map(function (x) { return '<button type="button" role="tab" class="bh-tab" data-tab="' + x[0] + '" aria-selected="' + (tab === x[0]) + '">' + x[1] + '</button>'; }).join("");
  }
  function pintar() {
    pintarTabs();
    var b = qs(ov, "#bh-bd");
    var scroll = b.scrollTop;
    if (tab === "mensajeria") b.innerHTML = vMensajeria();
    else if (tab === "soporte") b.innerHTML = vSoporte();
    else b.innerHTML = vManual();
    if (tab === "mensajeria" && est.sub === "new") enlazarRedactor();
    if (tab === "mensajeria" && est.sub === "bot") enlazarBot();
    b.scrollTop = est.keepScroll ? scroll : 0; est.keepScroll = false;
  }

  /* --------- Mensajería: vistas --------- */
  function vMensajeria() {
    var n = noLeidos();
    var S_ = [["in", "Recibidos" + (n ? " (" + n + ")" : "")], ["out", "Enviados"], ["new", "+ Nuevo"], ["bot", "🦉 Asistente"]];
    var h = '<div class="bh-row" role="group" aria-label="Bandejas">' + S_.map(function (x) { return '<button type="button" class="bh-b' + (est.sub === x[0] ? " p" : "") + '" data-sub="' + x[0] + '" aria-pressed="' + (est.sub === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div>';
    if (est.sub === "in" || est.sub === "out") {
      var L = est.sub === "in" ? recibidos() : enviados(), lei = J(kLeidos(), []);
      var nq = norm(est.q);
      if (est.sub === "in") {
        if (est.filtro === "nl") L = L.filter(function (m) { return lei.indexOf(m.id) < 0; });
        if (est.filtro === "alta") L = L.filter(function (m) { return m.pri === "alta"; });
      }
      if (est.cat) L = L.filter(function (m) { return m.cat === est.cat; });
      if (nq) L = L.filter(function (m) { return norm([m.asunto, m.texto, m.deNombre, m.para].join(" ")).indexOf(nq) >= 0; });
      h += '<div class="bh-row"><input type="search" id="bh-q" placeholder="Buscar mensajes…" aria-label="Buscar mensajes" value="' + esc(est.q) + '" style="flex:1 1 200px">' +
        (est.sub === "in" ? '<button type="button" class="bh-b s" data-act="marcar-todo">Marcar todo leído</button>' : "") + '</div>';
      if (est.sub === "in") {
        h += '<div class="bh-row" role="group" aria-label="Filtros">' + [["todos", "Todos"], ["nl", "No leídos"], ["alta", "Prioridad alta"]].map(function (f) { return '<button type="button" class="bh-chip" data-filtro="' + f[0] + '" aria-pressed="' + (est.filtro === f[0]) + '">' + f[1] + '</button>'; }).join("") + '</div>';
      }
      h += '<div class="bh-row" role="group" aria-label="Categorías"><button type="button" class="bh-chip" data-cat="" aria-pressed="' + (!est.cat) + '">Todas</button>' + Object.keys(CATS).map(function (k) { return '<button type="button" class="bh-chip" data-cat="' + k + '" aria-pressed="' + (est.cat === k) + '">' + CATS[k].ic + " " + CATS[k].t + '</button>'; }).join("") + '</div>';
      h += '<p class="bh-s" aria-live="polite">' + L.length + " mensaje" + (L.length === 1 ? "" : "s") + '</p>';
      h += L.length ? L.map(function (m) { return itemMsg(m, lei); }).join("") : '<p class="bh-s">No hay mensajes con estos filtros.</p>';
    } else if (est.sub === "new") h += vRedactar();
    else h += vBot();
    return h;
  }
  function itemMsg(m, lei) {
    var rec = est.sub === "in", nuevo = rec && lei.indexOf(m.id) < 0, c = CATS[m.cat] || CATS.general;
    var quien = rec ? "De: " + m.deNombre : "Para: " + m.para;
    var sug = rec ? sugerencias(m.cat).map(function (r, i) { return '<button type="button" class="bh-chip" data-resp="' + esc(m.id) + '|' + i + '">' + esc(r) + '</button>'; }).join("") : "";
    return '<details class="bh-it ' + (nuevo ? "nu " : "") + (m.pri === "alta" ? "hi" : "") + '" data-id="' + esc(m.id) + '"><summary><span><span class="bh-tag ' + m.pri + '">' + c.ic + " " + c.t + '</span>' + (m.pri === "alta" ? '<span class="bh-tag alta">Prioridad alta</span>' : "") + '<b>' + esc(m.asunto) + '</b>' + (nuevo ? ' <span class="bh-tag">Nuevo</span>' : "") + '</span><small>' + esc(quien) + " · " + hace(m.ts) + '</small></summary>' +
      '<p style="margin:8px 0">' + esc(m.texto) + '</p><small>' + fechaLarga(m.ts) + '</small>' +
      (sug ? '<div class="bh-lb">Respuestas sugeridas</div><div class="bh-row">' + sug + '</div>' : "") +
      '<div class="bh-row">' + (rec ? '<button type="button" class="bh-b s" data-leido="' + esc(m.id) + '">' + (nuevo ? "Marcar leído" : "Marcar no leído") + '</button><button type="button" class="bh-b s" data-resp-libre="' + esc(m.id) + '">Responder…</button>' : "") +
      (window.BuhoA11y && BuhoA11y.vozDisponible() ? '<button type="button" class="bh-b s" data-leer="' + esc(m.id) + '">🔊 Leer en voz alta</button>' : "") +
      '<button type="button" class="bh-b s d" data-borrar="' + esc(m.id) + '">Eliminar</button></div></details>';
  }
  function buscarMsg(id) { var t = recibidos().concat(enviados()); for (var i = 0; i < t.length; i++) if (t[i].id === id) return t[i]; return null; }

  function vRedactar() {
    var dest = ROL === "admin" ? [TODOS].concat(conductores()) : [CENTRAL];
    return '<label class="bh-lb" for="bh-para">Para</label><select id="bh-para">' + dest.map(function (d) { return '<option' + (est.para === d ? " selected" : "") + '>' + esc(d) + '</option>'; }).join("") + '</select>' +
      '<label class="bh-lb" for="bh-asu">Asunto</label><input type="text" id="bh-asu" maxlength="80" value="' + esc(est.asu || "") + '">' +
      '<label class="bh-lb" for="bh-txt">Mensaje</label><textarea id="bh-txt" rows="5" maxlength="500">' + esc(est.txt || "") + '</textarea>' +
      '<div class="bh-row"><span class="bh-s" id="bh-cnt">0/500</span><span style="flex:1"></span><button type="button" class="bh-b s" data-act="mejorar">✨ Mejorar redacción</button>' + (window.SpeechRecognition || window.webkitSpeechRecognition ? '<button type="button" class="bh-b s" id="bh-dic" data-act="dictar" aria-pressed="false">🎤 Dictar</button>' : "") + '</div>' +
      '<div id="bh-an" aria-live="polite"></div>' +
      '<div class="bh-lb">Plantillas rápidas</div><div class="bh-row">' + PLANTILLAS.map(function (p, i) { return '<button type="button" class="bh-chip" data-plan="' + i + '">' + esc(p[0]) + '</button>'; }).join("") + '</div>' +
      '<div class="bh-err" id="bh-err" role="alert"></div><div class="bh-row"><button type="button" class="bh-b p" data-act="enviar">Enviar mensaje</button></div>';
  }
  function analisis() {
    var t = qs(ov, "#bh-txt"), a = qs(ov, "#bh-asu"), box = qs(ov, "#bh-an"); if (!t || !box) return;
    qs(ov, "#bh-cnt").textContent = t.value.length + "/500";
    var txt = (a.value + " " + t.value).trim();
    if (txt.length < 4) { box.innerHTML = ""; return; }
    var c = clasificar(txt), C = CATS[c.cat], h = '<div class="bh-box">🧠 Detectado: <span class="bh-tag ' + c.pri + '">' + C.ic + " " + C.t + '</span> · Prioridad <b>' + c.pri + '</b></div>';
    if (c.cat === "emergencia") h += '<div class="bh-box e"><b>¿Es una emergencia?</b> Llama primero: Policía <a href="tel:105">105</a> · Bomberos <a href="tel:116">116</a> · SAMU <a href="tel:106">106</a>. Este mensaje no reemplaza una llamada de emergencia.</div>';
    if (c.cat === "somnolencia" && ROL === "conductor") h += '<div class="bh-box w">Si sientes sueño al volante, detente en un lugar seguro antes de escribir.</div>';
    var letras = t.value.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, ""); if (letras.length > 12 && letras === letras.toUpperCase()) h += '<div class="bh-box w">Escribes todo en MAYÚSCULAS; «Mejorar redacción» lo corrige.</div>';
    if (t.value.length > 440) h += '<div class="bh-box w">Te acercas al límite de 500 caracteres.</div>';
    box.innerHTML = h;
  }
  function enlazarRedactor() { analisis(); }
  function entrada(e) {
    if (!ov) return;
    var i = e.target;
    if (i.id === "bh-q") { est.q = i.value; est.keepScroll = true; var p = i.selectionStart; pintar(); var n = qs(ov, "#bh-q"); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch (x) {} } return; }
    if (i.id === "bh-txt" || i.id === "bh-asu") { est.txt = (qs(ov, "#bh-txt") || {}).value; est.asu = (qs(ov, "#bh-asu") || {}).value; analisis(); return; }
    if (i.id === "bh-para") { est.para = i.value; return; }
    if (i.id === "bh-sq") { est.faqQ = i.value; est.keepScroll = true; var p2 = i.selectionStart; pintar(); var n2 = qs(ov, "#bh-sq"); if (n2) { n2.focus(); try { n2.setSelectionRange(p2, p2); } catch (x) {} } return; }
    if (i.id === "bh-mq") { est.manQ = i.value; var p3 = i.selectionStart; pintar(); var n3 = qs(ov, "#bh-mq"); if (n3) { n3.focus(); try { n3.setSelectionRange(p3, p3); } catch (x) {} } return; }
    if (i.id === "bh-vel2") return;
  }
  function abrirDetalle(e) {
    if (!ov) return;
    var d = e.target; if (!d.matches || !d.matches("details.bh-it[data-id]") || !d.open || est.sub !== "in") return;
    var lei = J(kLeidos(), []), id = d.dataset.id;
    if (lei.indexOf(id) < 0) { lei.push(id); S(kLeidos(), lei); d.classList.remove("nu"); pintarTabs(); actualizarInsignias(); }
  }

  function enviar(para, asunto, texto, extra) {
    var c = clasificar(asunto + " " + texto);
    var m = { id: uid("m"), de: ROL, deNombre: usuario(), para: para, asunto: asunto, texto: texto, ts: Date.now(), cat: c.cat, pri: c.pri };
    for (var k in extra) m[k] = extra[k];
    guardarMsg(m);
    if (ROL === "admin") { var o = J("buho_mail_env", []); o.unshift({ a: asunto, m: texto, p: para, f: new Date().toLocaleString("es-PE") }); S("buho_mail_env", o.slice(0, 30)); }
    return m;
  }

  /* --------- Asistente BÚHO (reglas) --------- */
  var bot = [];
  function vBot() {
    if (!bot.length) bot.push({ me: false, t: ROL === "admin" ? "Hola, soy el asistente de mensajería. Puedo resumir tu buzón, mostrar urgencias y ayudarte a redactar." : "Hola, soy tu asistente BÚHO. Puedo resumir tus viajes, darte consejos de descanso y llevarte a Mensajería, Soporte o Accesibilidad." });
    var chips = ROL === "admin" ? ["Resumen del buzón", "¿Hay urgencias?", "Ayuda para redactar"] : ["Resumen de mis viajes", "Consejos de descanso", "Tengo sueño", "Números de emergencia"];
    return '<div class="bh-chat" id="bh-chat" aria-live="polite">' + bot.map(function (b) { return '<div class="bh-bub ' + (b.me ? "me" : "") + '">' + (b.me ? esc(b.t) : b.t) + '</div>'; }).join("") + '</div>' +
      '<div class="bh-row">' + chips.map(function (c) { return '<button type="button" class="bh-chip" data-bot="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div>' +
      '<div class="bh-row"><input type="text" id="bh-bi" placeholder="Escribe tu pregunta…" aria-label="Pregunta al asistente" style="flex:1 1 220px"><button type="button" class="bh-b p" data-act="bot-enviar">Enviar</button></div>';
  }
  function enlazarBot() { var c = qs(ov, "#bh-chat"); if (c) c.scrollTop = 1e9; var i = qs(ov, "#bh-bi"); if (i) i.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); botDecir(i.value); } }; }
  function botResponde(q) {
    var t = norm(q);
    if (/sueno|cansad|dormi|bostez|somnol|fatiga/.test(t)) return "<b>Detente.</b> Busca un lugar seguro (berma amplia, grifo o paradero), apaga el motor y descansa al menos 20 minutos. Una siesta corta y algo de agua ayudan; el café tarda ~20 min en hacer efecto. " + (ROL === "conductor" ? "¿Quieres avisar a tu central? Usa la plantilla «Solicito relevo» en <a href='#' data-ir='new'>Nuevo mensaje</a>." : "");
    if (/emergenc|accident|choque|auxilio|ayuda urgente|911|105|106|116/.test(t)) return "Emergencias en Perú: Policía <a href='tel:105'>105</a> · Bomberos <a href='tel:116'>116</a> · SAMU (ambulancia) <a href='tel:106'>106</a>. Detente en un lugar seguro y enciende las luces de emergencia.";
    if (/resumen.*viaje|mis viajes|viajes|historial/.test(t) && ROL === "conductor") {
      var v = viajesLocales(); if (!v.length) return "Aún no hay viajes guardados en este dispositivo. Inicia un monitoreo y finalízalo para ver tu resumen aquí.";
      var al = v.reduce(function (a, x) { return a + ((x.eventos || []).length); }, 0), min = v.reduce(function (a, x) { return a + (x.duracionMin || 0); }, 0);
      return "Tienes <b>" + v.length + "</b> viaje(s) guardados, <b>" + Math.round(min / 60 * 10) / 10 + " h</b> al volante y <b>" + al + "</b> evento(s) de fatiga o distracción. " + (al > v.length * 2 ? "Considera pausas más frecuentes." : "Vas bien: mantén tus pausas.");
    }
    if (/descans|consejo|pausa/.test(t)) return "Consejos: pausa de 20 min cada 4 h, duerme 7–8 h antes de rutas largas, evita comidas pesadas, mantén la cabina ventilada y no conduzcas entre 2 y 5 a. m. si puedes evitarlo.";
    if (/resumen.*buz|buzon|mensaje|urgenc|prioridad/.test(t)) {
      var r = recibidos(), nl = noLeidos(), ur = r.filter(function (m) { return m.pri === "alta"; });
      return "Tienes <b>" + r.length + "</b> mensajes (<b>" + nl + "</b> sin leer). " + (ur.length ? "Urgentes: " + ur.slice(0, 3).map(function (m) { return "«" + esc(m.asunto) + "» (" + esc(m.deNombre) + ")"; }).join(", ") + "." : "No hay mensajes de prioridad alta.");
    }
    if (/redact|escrib|plantilla/.test(t)) return "Ve a <a href='#' data-ir='new'>Nuevo mensaje</a>: elige una plantilla, usa «Mejorar redacción» y, si hay urgencia, el asistente te lo advertirá.";
    if (/accesib|letra|contraste|voz/.test(t)) return "Abre las opciones de accesibilidad con <a href='#' data-ir='a11y'>este enlace</a> o con Alt + A.";
    if (/soporte|problema|error|falla|ticket/.test(t)) return "Puedo llevarte a <a href='#' data-ir='soporte'>Soporte</a> para buscar en preguntas frecuentes o crear un ticket.";
    if (/manual|como|guia|ayuda/.test(t)) return "Revisa el <a href='#' data-ir='manual'>Manual</a>; tiene buscador y lectura en voz alta.";
    return "Puedo ayudarte con: " + (ROL === "admin" ? "resumen del buzón, urgencias, redacción" : "resumen de viajes, consejos de descanso, emergencias") + ", accesibilidad, soporte o el manual.";
  }
  function botDecir(q) {
    q = String(q || "").trim(); if (!q) return;
    bot.push({ me: true, t: q }); bot.push({ me: false, t: botResponde(q) }); pintar();
    var i = qs(ov, "#bh-bi"); if (i) i.focus();
  }

  /* --------- Soporte --------- */
  function vSoporte() {
    var nq = norm(est.faqQ), cats = ["Todas"].concat(FAQ.map(function (f) { return f[0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
    var votos = J("buho_faq_votos", {});
    var L = FAQ.map(function (f, i) { return { f: f, i: i }; }).filter(function (o) { return (!est.faqCat || est.faqCat === "Todas" || o.f[0] === est.faqCat) && (!nq || norm(o.f.join(" ")).indexOf(nq) >= 0); });
    var T = tickets();
    var h = '<div class="bh-box">¿Emergencia en carretera? Policía <a href="tel:105">105</a> · Bomberos <a href="tel:116">116</a> · SAMU <a href="tel:106">106</a></div>' +
      '<input type="search" id="bh-sq" placeholder="Buscar en preguntas frecuentes…" aria-label="Buscar preguntas frecuentes" value="' + esc(est.faqQ) + '">' +
      '<div class="bh-row" role="group" aria-label="Temas">' + cats.map(function (c) { return '<button type="button" class="bh-chip" data-faqcat="' + c + '" aria-pressed="' + ((est.faqCat || "Todas") === c) + '">' + c + '</button>'; }).join("") + '</div>' +
      '<p class="bh-s" aria-live="polite">' + L.length + ' resultado' + (L.length === 1 ? "" : "s") + '</p>' +
      (L.length ? L.map(function (o) { var v = votos[o.i]; return '<details class="bh-it"' + (nq && L.length < 4 ? " open" : "") + '><summary><b>' + esc(o.f[1]) + '</b><small>' + esc(o.f[0]) + '</small></summary><p style="margin:8px 0">' + esc(o.f[2]) + '</p><div class="bh-row"><span class="bh-s">¿Te ayudó?</span><button type="button" class="bh-b s" data-voto="' + o.i + '|1" aria-pressed="' + (v === 1) + '">👍 Sí</button><button type="button" class="bh-b s" data-voto="' + o.i + '|-1" aria-pressed="' + (v === -1) + '">👎 No</button></div></details>'; }).join("") :
        '<div class="bh-box w">No encontramos coincidencias. <button type="button" class="bh-b s p" data-act="ticket-desde-busqueda">Crear ticket con esta consulta</button></div>');
    h += '<h3 style="margin:16px 0 4px;font-size:1rem">Crear un ticket</h3>' +
      '<div class="bh-row"><div style="flex:1 1 180px"><label class="bh-lb" for="bh-tc">Categoría</label><select id="bh-tc"><option>Monitoreo / cámara</option><option>Mapa y rutas</option><option>Mensajería</option><option>Cuenta y acceso</option><option>Accesibilidad</option><option>Sugerencia</option><option>Otro</option></select></div>' +
      '<div style="flex:1 1 140px"><label class="bh-lb" for="bh-tp">Prioridad</label><select id="bh-tp"><option>Normal</option><option>Alta</option><option>Baja</option></select></div></div>' +
      '<label class="bh-lb" for="bh-ta">Asunto</label><input type="text" id="bh-ta" maxlength="80" value="' + esc(est.tAsu || "") + '">' +
      '<label class="bh-lb" for="bh-td">Describe el problema</label><textarea id="bh-td" rows="4" maxlength="600">' + esc(est.tDes || "") + '</textarea>' +
      '<label class="bh-row" style="cursor:pointer"><input type="checkbox" id="bh-tg" checked style="width:22px;height:22px"> <span>Adjuntar diagnóstico técnico del dispositivo</span></label>' +
      '<div class="bh-err" id="bh-terr" role="alert"></div><div class="bh-row"><button type="button" class="bh-b p" data-act="ticket">Crear ticket</button><button type="button" class="bh-b" data-act="diag">Ver diagnóstico</button></div><div id="bh-diag"></div>';
    h += '<h3 style="margin:16px 0 4px;font-size:1rem">Mis tickets' + (T.length ? " (" + T.length + ")" : "") + '</h3><p class="bh-s">Guardados en este dispositivo (versión sin servidor): sirven de bitácora y se pueden adjuntar a un reporte real.</p>';
    h += T.length ? T.slice(0, 20).map(function (t) {
      var res = t.estado === "Resuelto";
      return '<details class="bh-it"><summary><span><span class="bh-tag ' + (t.pri === "Alta" ? "alta" : "") + '">' + esc(t.estado || "Abierto") + '</span><b>#' + esc(t.id) + " · " + esc(t.a) + '</b></span><small>' + esc(t.cat || "General") + " · Prioridad " + esc(t.pri || "Normal") + " · " + esc(t.f) + '</small></summary>' +
        '<p style="margin:8px 0">' + esc(t.descripcion || "") + '</p>' + (t.notas && t.notas.length ? '<div class="bh-lb">Seguimiento</div><ol>' + t.notas.map(function (n) { return '<li>' + esc(n.t) + ' <small>(' + esc(n.f) + ')</small></li>'; }).join("") + '</ol>' : "") +
        '<label class="bh-lb" for="bh-n-' + esc(t.id) + '">Añadir nota</label><input type="text" id="bh-n-' + esc(t.id) + '" maxlength="200"><div class="bh-row"><button type="button" class="bh-b s" data-nota="' + esc(t.id) + '">Guardar nota</button><button type="button" class="bh-b s" data-estado="' + esc(t.id) + '">' + (res ? "Reabrir" : "Marcar resuelto") + '</button><button type="button" class="bh-b s" data-copiar-t="' + esc(t.id) + '">Copiar</button><button type="button" class="bh-b s d" data-borrar-t="' + esc(t.id) + '">Eliminar</button></div></details>';
    }).join("") : '<p class="bh-s">Aún no tienes tickets.</p>';
    return h + '<p class="bh-s" style="margin-top:12px">Soporte BÚHO · Lun–Sáb 8:00–20:00</p>';
  }

  /* --------- Manual --------- */
  function vManual() {
    var leidas = J("buho_manual_leidos_" + ROL, []), nq = norm(est.manQ);
    var L = MANUAL.filter(function (s) { return !nq || norm(s[1] + " " + s[2].join(" ")).indexOf(nq) >= 0; });
    var pct = Math.round(leidas.filter(function (id) { return MANUAL.some(function (s) { return s[0] === id; }); }).length / MANUAL.length * 100);
    var mk = function (t) { if (!nq) return esc(t); var i = norm(t).indexOf(nq); return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + nq.length)) + "</mark>" + esc(t.slice(i + nq.length)); };
    var h = '<input type="search" id="bh-mq" placeholder="Buscar en el manual…" aria-label="Buscar en el manual" value="' + esc(est.manQ) + '">' +
      '<div class="bh-row"><div style="flex:1 1 200px"><div class="bh-s">Progreso de lectura: ' + pct + '%</div><div class="bh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div></div><button type="button" class="bh-b s" data-act="man-txt">⬇ Descargar manual</button></div>' +
      '<div class="bh-toc" role="navigation" aria-label="Índice">' + MANUAL.map(function (s, i) { return '<button type="button" class="bh-chip" data-toc="' + s[0] + '">' + (i + 1) + ". " + esc(s[1]) + '</button>'; }).join("") + '</div>' +
      '<p class="bh-s" aria-live="polite">' + L.length + ' sección' + (L.length === 1 ? "" : "es") + '</p>';
    h += L.length ? L.map(function (s) {
      var i = MANUAL.indexOf(s), l = leidas.indexOf(s[0]) >= 0;
      return '<details class="bh-it" id="bh-man-' + s[0] + '"' + (nq || i === 0 ? " open" : "") + '><summary><b>' + (i + 1) + ". " + mk(s[1]) + (l ? " ✓" : "") + '</b></summary><ol>' + s[2].map(function (p) { return '<li>' + mk(p) + '</li>'; }).join("") + '</ol><div class="bh-row"><button type="button" class="bh-b s" data-mleido="' + s[0] + '">' + (l ? "Marcar como no leída" : "Marcar como leída") + '</button>' +
        (window.BuhoA11y && BuhoA11y.vozDisponible() ? '<button type="button" class="bh-b s" data-mleer="' + s[0] + '">🔊 Leer en voz alta</button>' : "") +
        (s[0] === "accesibilidad" ? '<button type="button" class="bh-b s p" data-ir="a11y">Abrir accesibilidad</button>' : "") + (s[0] === "mensajeria" ? '<button type="button" class="bh-b s p" data-ir="mensajeria">Ir a Mensajería</button>' : "") + (s[0] === "soporte" ? '<button type="button" class="bh-b s p" data-ir="soporte">Ir a Soporte</button>' : "") + '</div></details>';
    }).join("") : '<div class="bh-box w">Sin resultados para tu búsqueda.</div>';
    return h;
  }

  /* ------------------------------- clics ------------------------------- */
  function descargar(nombre, texto) {
    try { var b = new Blob([texto], { type: "text/plain;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); return true; } catch (e) { return false; }
  }
  function copiar(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return false; });
    return new Promise(function (r) { var x = document.createElement("textarea"); x.value = t; document.body.appendChild(x); x.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} x.remove(); r(ok); });
  }
  function clic(e) {
    if (!ov) return;
    var t = e.target;
    if (t === ov) { cerrar(); return; }
    var b = t.closest("button,a[data-ir]"); if (!b || !ov.contains(b)) return;
    if (b.matches(".bh-x")) { cerrar(); return; }
    if (b.dataset.tab) { tab = b.dataset.tab; pintar(); return; }
    if (b.dataset.sub) { est.sub = b.dataset.sub; est.q = ""; pintar(); return; }
    if (b.dataset.filtro) { est.filtro = b.dataset.filtro; pintar(); return; }
    if (b.dataset.cat !== undefined && b.hasAttribute("data-cat")) { est.cat = b.dataset.cat; pintar(); return; }
    if (b.dataset.faqcat) { est.faqCat = b.dataset.faqcat; pintar(); return; }
    if (b.dataset.toc) { var d = qs(ov, "#bh-man-" + b.dataset.toc); if (d) { d.open = true; d.scrollIntoView({ block: "start" }); var s = d.querySelector("summary"); if (s) s.focus(); } else { est.manQ = ""; pintar(); } return; }
    if (b.dataset.ir) { e.preventDefault(); var ir = b.dataset.ir; if (ir === "a11y") { if (window.BuhoA11y) BuhoA11y.abrir(); } else if (ir === "new") { tab = "mensajeria"; est.sub = "new"; pintar(); } else { tab = ir; pintar(); } return; }
    if (b.dataset.plan) { var p = PLANTILLAS[+b.dataset.plan]; est.asu = p[0]; est.txt = p[1]; pintar(); return; }
    if (b.dataset.bot) { botDecir(b.dataset.bot); return; }
    if (b.dataset.leido) { var lei = J(kLeidos(), []), id = b.dataset.leido, i = lei.indexOf(id); if (i < 0) lei.push(id); else lei.splice(i, 1); S(kLeidos(), lei); est.keepScroll = true; pintar(); actualizarInsignias(); return; }
    if (b.dataset.borrar) {
      var m = buscarMsg(b.dataset.borrar); if (!m) return;
      if (m.de === ROL) { S(KC, chat().filter(function (x) { return x.id !== m.id; })); if (ROL === "admin") { var o = J("buho_mail_env", []).filter(function (x) { return !(x.a === m.asunto && x.m === m.texto); }); S("buho_mail_env", o); } }
      else { var bo = J(kBorr(), []); bo.push(m.id); S(kBorr(), bo); }
      est.keepScroll = true; pintar(); toast("Mensaje eliminado"); actualizarInsignias(); return;
    }
    if (b.dataset.resp) { var pr = b.dataset.resp.split("|"), mm = buscarMsg(pr[0]); if (!mm) return; var txt = sugerencias(mm.cat)[+pr[1]]; responderA(mm, txt); return; }
    if (b.dataset.respLibre) { var m2 = buscarMsg(b.dataset.respLibre); if (!m2) return; est.sub = "new"; est.asu = "Re: " + m2.asunto; est.txt = ""; est.para = ROL === "admin" ? (m2.de === "conductor" ? m2.deNombre : TODOS) : CENTRAL; pintar(); return; }
    if (b.dataset.leer) { var m3 = buscarMsg(b.dataset.leer); if (m3 && window.BuhoA11y) { BuhoA11y.hablar(m3.asunto + ". " + m3.texto); } return; }
    if (b.dataset.voto) { var v = b.dataset.voto.split("|"), vt = J("buho_faq_votos", {}); vt[v[0]] = vt[v[0]] === +v[1] ? 0 : +v[1]; S("buho_faq_votos", vt); est.keepScroll = true; var abiertos = qsa(ov, "details[open]").length; pintar(); toast(vt[v[0]] === 1 ? "¡Gracias por tu opinión!" : vt[v[0]] === -1 ? "Gracias; crea un ticket si necesitas ayuda." : "Voto retirado"); return; }
    if (b.dataset.mleido) { var ml = J("buho_manual_leidos_" + ROL, []), k = ml.indexOf(b.dataset.mleido); if (k < 0) ml.push(b.dataset.mleido); else ml.splice(k, 1); S("buho_manual_leidos_" + ROL, ml); est.keepScroll = true; pintar(); return; }
    if (b.dataset.mleer) { var sec = MANUAL.filter(function (s) { return s[0] === b.dataset.mleer; })[0]; if (sec && window.BuhoA11y) BuhoA11y.hablar(sec[1] + ". " + sec[2].join(". ")); return; }
    if (b.dataset.nota) { var inp = qs(ov, "#bh-n-" + b.dataset.nota); if (!inp || !inp.value.trim()) { toast("Escribe una nota"); return; } var T = J("buho_tickets", []); T.forEach(function (x) { if (x.id === b.dataset.nota) { (x.notas = x.notas || []).push({ t: inp.value.trim(), f: new Date().toLocaleString("es-PE") }); } }); S("buho_tickets", T); est.keepScroll = true; pintar(); toast("Nota guardada"); return; }
    if (b.dataset.estado) { var T2 = J("buho_tickets", []); T2.forEach(function (x) { if (x.id === b.dataset.estado) x.estado = x.estado === "Resuelto" ? "Abierto" : "Resuelto"; }); S("buho_tickets", T2); est.keepScroll = true; pintar(); return; }
    if (b.dataset.copiarT) { var tk = J("buho_tickets", []).filter(function (x) { return x.id === b.dataset.copiarT; })[0]; if (tk) copiar("Ticket #" + tk.id + " · " + tk.a + "\nCategoría: " + tk.cat + " · Prioridad: " + tk.pri + "\n" + tk.descripcion + (tk.diag ? "\n\n--- Diagnóstico ---\n" + tk.diag : "")).then(function (ok) { toast(ok ? "Ticket copiado" : "No se pudo copiar"); }); return; }
    if (b.dataset.borrarT) { S("buho_tickets", J("buho_tickets", []).filter(function (x) { return x.id !== b.dataset.borrarT; })); est.keepScroll = true; pintar(); toast("Ticket eliminado"); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === "marcar-todo") { S(kLeidos(), recibidos().map(function (m) { return m.id; })); pintar(); actualizarInsignias(); toast("Todo marcado como leído"); }
    else if (a === "mejorar") { var tx = qs(ov, "#bh-txt"); if (!tx.value.trim()) { toast("Escribe algo primero"); return; } tx.value = mejorar(tx.value); est.txt = tx.value; var as = qs(ov, "#bh-asu"); if (as.value) { as.value = mejorar(as.value).replace(/\.$/, ""); est.asu = as.value; } analisis(); toast("Redacción mejorada"); }
    else if (a === "dictar") dictar(b);
    else if (a === "enviar") {
      var asu = (qs(ov, "#bh-asu").value || "").trim(), tx2 = (qs(ov, "#bh-txt").value || "").trim(), para = qs(ov, "#bh-para").value, er = qs(ov, "#bh-err");
      if (!asu || !tx2) { er.textContent = "Completa el asunto y el mensaje."; (!asu ? qs(ov, "#bh-asu") : qs(ov, "#bh-txt")).focus(); return; }
      var msg = enviar(para, asu, tx2, {});
      est.asu = est.txt = ""; est.sub = "out"; pintar(); toast("Mensaje enviado" + (msg.pri === "alta" ? " · marcado como prioridad alta" : ""));
      if (ROL === "conductor") setTimeout(function () { guardarMsg({ id: uid("a"), de: "sistema", deNombre: "Central de flota (respuesta automática)", para: usuario(), asunto: "Re: " + asu, texto: msg.pri === "alta" ? "Recibimos tu mensaje con prioridad alta. Si es una emergencia llama al 105 (Policía), 116 (Bomberos) o 106 (SAMU). Un operador lo revisará." : "Recibimos tu mensaje. Un operador lo revisará en breve.", ts: Date.now(), cat: msg.cat, pri: msg.pri, auto: true }); pintarTabs && ov && pintarTabs(); actualizarInsignias(); }, 2500);
    }
    else if (a === "bot-enviar") { var bi = qs(ov, "#bh-bi"); botDecir(bi.value); }
    else if (a === "diag") { var dg = qs(ov, "#bh-diag"); dg.innerHTML = '<div class="bh-pre" tabindex="0">' + esc(diagnostico()) + '</div><div class="bh-row"><button type="button" class="bh-b s" data-act="diag-copiar">Copiar</button><button type="button" class="bh-b s" data-act="diag-bajar">Descargar .txt</button></div>'; }
    else if (a === "diag-copiar") copiar(diagnostico()).then(function (ok) { toast(ok ? "Diagnóstico copiado" : "No se pudo copiar"); });
    else if (a === "diag-bajar") { toast(descargar("diagnostico-buho.txt", diagnostico()) ? "Diagnóstico descargado" : "No se pudo descargar"); }
    else if (a === "ticket-desde-busqueda") { est.tAsu = est.faqQ; est.faqQ = ""; est.faqCat = ""; pintar(); var ta = qs(ov, "#bh-ta"); if (ta) ta.focus(); }
    else if (a === "ticket") {
      var as2 = qs(ov, "#bh-ta").value.trim(), de = qs(ov, "#bh-td").value.trim(), te = qs(ov, "#bh-terr");
      if (!as2 || de.length < 10) { te.textContent = !as2 ? "Escribe el asunto." : "Describe el problema con al menos 10 caracteres."; return; }
      var id2 = "BH-" + (1000 + Math.floor(Math.random() * 9000)), all = J("buho_tickets", []);
      all.unshift({ id: id2, rol: ROL, a: as2, descripcion: de, cat: qs(ov, "#bh-tc").value, pri: qs(ov, "#bh-tp").value, f: new Date().toLocaleString("es-PE"), estado: "Abierto", diag: qs(ov, "#bh-tg").checked ? diagnostico() : "", notas: [] });
      S("buho_tickets", all.slice(0, 80)); est.tAsu = est.tDes = ""; pintar(); toast("Ticket creado · #" + id2);
    }
    else if (a === "man-txt") { var tt = "MANUAL DE USUARIO BÚHO (" + (ROL === "admin" ? "Panel de empresa" : "Conductor") + ")\n\n" + MANUAL.map(function (s, i) { return (i + 1) + ". " + s[1] + "\n" + s[2].map(function (p) { return "  - " + p; }).join("\n"); }).join("\n\n"); toast(descargar("manual-buho.txt", tt) ? "Manual descargado" : "No se pudo descargar"); }
  }
  function responderA(m, texto) {
    var para = ROL === "admin" ? (m.de === "conductor" ? m.deNombre : TODOS) : CENTRAL;
    enviar(para, "Re: " + m.asunto, texto, {});
    est.sub = "out"; pintar(); toast("Respuesta enviada");
  }
  function dictar(btn) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
    if (est.reconoc) { try { est.reconoc.stop(); } catch (e) {} est.reconoc = null; btn.setAttribute("aria-pressed", "false"); btn.textContent = "🎤 Dictar"; return; }
    var r = new SR(); r.lang = "es-PE"; r.interimResults = false; r.continuous = true; est.reconoc = r;
    r.onresult = function (ev) { var tx = qs(ov, "#bh-txt"); if (!tx) return; for (var i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) tx.value = (tx.value + " " + ev.results[i][0].transcript).trim(); est.txt = tx.value; analisis(); };
    r.onerror = function (ev) { toast(ev.error === "not-allowed" ? "Permite el micrófono para dictar." : "No se pudo dictar (" + ev.error + ")."); est.reconoc = null; var bb = qs(ov || document, "#bh-dic"); if (bb) { bb.setAttribute("aria-pressed", "false"); bb.textContent = "🎤 Dictar"; } };
    r.onend = function () { est.reconoc = null; var bb = ov && qs(ov, "#bh-dic"); if (bb) { bb.setAttribute("aria-pressed", "false"); bb.textContent = "🎤 Dictar"; } };
    try { r.start(); btn.setAttribute("aria-pressed", "true"); btn.textContent = "■ Detener dictado"; } catch (e) { est.reconoc = null; toast("No se pudo iniciar el dictado."); }
  }

  /* --------------------- insignias y botones de acceso --------------------- */
  function actualizarInsignias() {
    var n = noLeidos();
    var fab = document.querySelector('.bh-fab[data-bh="ayuda"]');
    if (fab) { var b = fab.querySelector(".bh-bg"); if (n) { if (!b) { b = document.createElement("span"); b.className = "bh-bg"; fab.appendChild(b); } b.textContent = n; } else if (b) b.remove(); fab.setAttribute("aria-label", "Abrir Centro de ayuda" + (n ? " (" + n + " mensajes sin leer)" : "")); }
    var hb = document.querySelector("[data-act=correo]");
    if (hb) { var s = hb.querySelector(".bh-bg"); if (n) { if (!s) { s = document.createElement("span"); s.className = "bh-bg"; hb.appendChild(s); } s.textContent = n; } else if (s) s.remove(); }
  }
  function montar() {
    estilos();
    if (ROL === "admin") {
      [["correo", "mensajeria"], ["soporte", "soporte"], ["manual", "manual"]].forEach(function (p) {
        var el = document.querySelector("[data-act=" + p[0] + "]");
        if (el) { el.onclick = function (e) { e.preventDefault(); abrir(p[1]); }; el.setAttribute("aria-haspopup", "dialog"); }
      });
    } else if (!document.querySelector('.bh-fab[data-bh="ayuda"]')) {
      var f = document.createElement("button");
      f.type = "button"; f.className = "bh-fab alt"; f.setAttribute("data-bh", "ayuda"); f.setAttribute("aria-haspopup", "dialog"); f.title = "Centro de ayuda";
      f.setAttribute("aria-label", "Abrir Centro de ayuda"); f.innerHTML = '<span aria-hidden="true">💬</span>';
      f.addEventListener("click", function () { abrir(); });
      document.body.appendChild(f);
    }
    actualizarInsignias();
    window.addEventListener("storage", function (e) { if (e.key === KC) { actualizarInsignias(); if (ov && tab === "mensajeria" && (est.sub === "in" || est.sub === "out")) { est.keepScroll = true; pintar(); } } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();

  window.BuhoAyuda = { abrir: abrir, cerrar: cerrar, noLeidos: noLeidos, clasificar: clasificar, mejorar: mejorar, diagnostico: diagnostico };
})();
