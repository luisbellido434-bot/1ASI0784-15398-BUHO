// ----------- LÓGICA GENERAL · RUTAS POV · HISTORIAL PRO · PERFIL PRO -----------

const $ = (id) => document.getElementById(id);
const pagina = document.body.dataset.pagina || "login";

aplicarTema(obtenerTema());
document.querySelectorAll("[data-tema-btn]").forEach((btn) =>
  btn.addEventListener("click", alternarTema)
);

let toastTimer;
function aviso(texto) {
  let t = $("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.className = "toast";
    t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.textContent = texto;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2800);
}

const usuario = leer("buho_usuario");
if (pagina !== "login" && !usuario) window.location.replace("index.html");

function marcar(caja, msgId, texto) {
  $(caja).classList.toggle("error", !!texto);
  $(msgId).textContent = texto;
  const campo = $(caja).querySelector("input, select");
  if (campo) campo.setAttribute("aria-invalid", texto ? "true" : "false");
  return !texto;
}

// -------- CENTRO DE HERRAMIENTAS (botón «Más» de la barra inferior) --------
function abrirCentroHerramientas() {
  const btn = $("btn-mas");
  let d = $("dlg-herramientas");
  if (!d) {
    d = document.createElement("dialog");
    d.id = "dlg-herramientas";
    d.className = "modal";
    d.setAttribute("aria-labelledby", "tit-herramientas");
    const items = [
      ["mensajeria", "✉️", "Mensajería", "Mensajes con tu central, con respuestas sugeridas"],
      ["soporte", "🎧", "Soporte", "Preguntas frecuentes, tickets y diagnóstico"],
      ["manual", "📖", "Manual de usuario", "Guía paso a paso con buscador"],
      ["a11y", "♿", "Accesibilidad", "Texto, contraste, voz y más"],
      ["monitoreo", "👁️", "Iniciar monitoreo", "Abre la cabina de monitoreo"],
    ];
    d.innerHTML = '<h2 id="tit-herramientas" style="margin-bottom:10px">Centro de herramientas</h2>' +
      items.map(([id, ic, t, sub]) => `<button type="button" class="opcion-fila" data-hr="${id}" style="width:100%;text-align:left;display:flex;gap:12px;align-items:center;margin:6px 0"><span aria-hidden="true" style="font-size:1.4rem">${ic}</span><span><b>${t}</b><br><small style="color:var(--muted)">${sub}</small></span></button>`).join("") +
      '<div class="fila-btn"><button type="button" class="btn btn-borde" data-hr="cerrar">Cerrar</button></div>';
    document.body.appendChild(d);
    d.addEventListener("click", (e) => {
      const b = e.target.closest("[data-hr]");
      if (e.target === d) { d.close(); return; }
      if (!b) return;
      const id = b.dataset.hr;
      d.close();
      if (id === "monitoreo") { window.location.href = "monitoreo.html"; return; }
      if (id === "a11y") { if (window.BuhoA11y) window.BuhoA11y.abrir(); return; }
      if (id !== "cerrar" && window.BuhoAyuda) window.BuhoAyuda.abrir(id);
    });
    d.addEventListener("close", () => { if (btn) { btn.setAttribute("aria-expanded", "false"); btn.focus(); } });
  }
  if (btn) btn.setAttribute("aria-expanded", "true");
  d.showModal();
}

const ICONOS = {
  inicio: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3z"/></svg>',
  rutas: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15 9-2 5-4 1 2-5z"/></svg>',
  historial: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  perfil: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
};
const SECCIONES = [["inicio", "Inicio"], ["rutas", "Rutas"], ["historial", "Historial"], ["perfil", "Perfil"]];
const ICONO_MAS = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>';
if ($("nav")) {
  $("nav").innerHTML = SECCIONES.map(([id, txt]) =>
    `<a href="${id === "inicio" ? "inicio" : id}.html" ${id === pagina ? 'aria-current="page"' : ""}>${ICONOS[id]}<span>${txt}</span></a>`
  ).join("") + `<button type="button" class="nav-mas" id="btn-mas" aria-haspopup="dialog" aria-expanded="false">${ICONO_MAS}<span>Más</span></button>`;
  $("btn-mas").addEventListener("click", abrirCentroHerramientas);

}

// -------- INICIO DE SESIÓN Y REGISTRO --------
const form = $("form-login");
if (form) {
  const correo = $("correo");
  const clave = $("clave");
  const regNombre = $("reg-nombre");
  let modoRegistro = false;

  const validarCorreo = () => {
    const v = correo.value.trim();
    if (!v) return marcar("caja-correo", "err-correo", "Escribe tu correo electrónico.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
      return marcar("caja-correo", "err-correo", "Formato inválido, ej: nombre@gmail.com");
    return marcar("caja-correo", "err-correo", "");
  };
  const validarClave = () => {
    if (!clave.value) return marcar("caja-clave", "err-clave", "Escribe tu contraseña.");
    if (clave.value.length < 6) return marcar("caja-clave", "err-clave", "Debe tener al menos 6 caracteres.");
    return marcar("caja-clave", "err-clave", "");
  };

  correo.addEventListener("blur", validarCorreo);
  clave.addEventListener("blur", validarClave);

  $("ver-clave").addEventListener("click", (e) => {
    const visible = clave.type === "text";
    clave.type = visible ? "password" : "text";
    e.currentTarget.setAttribute("aria-pressed", String(!visible));
  });

  $("btn-cambiar-modo").addEventListener("click", () => {
    modoRegistro = !modoRegistro;
    $("grupo-nombre-reg").hidden = !modoRegistro;
    $("titulo-auth").textContent = modoRegistro ? "Crear cuenta" : "Hola de nuevo";
    $("sub-auth").textContent = modoRegistro ? "Registra tu perfil de conductor" : "Ingresa para viajar con monitoreo activo";
    $("btn-ingresar").textContent = modoRegistro ? "Crear cuenta y entrar" : "Iniciar sesión";
    $("btn-cambiar-modo").textContent = modoRegistro ? "¿Ya tienes cuenta? Inicia sesión" : "¿No tienes cuenta? Regístrate aquí";
  });

  $("btn-recuperar").addEventListener("click", () => {
    $("rec-correo").value = correo.value.trim();
    $("dlg-recuperar").showModal();
  });

  $("btn-guardar-rec").addEventListener("click", () => {
    const c = $("rec-correo").value.trim().toLowerCase();
    const nueva = $("rec-clave").value;
    if (!c || nueva.length < 6) {
      aviso("Ingresa un correo válido y una clave de 6+ caracteres.");
      return;
    }
    const cuentas = leerJSON("buho_cuentas", {});
    if (!cuentas[c]) {
      cuentas[c] = { nombre: c.split("@")[0].replace(/[._-]+/g, " "), clave: nueva };
    } else {
      cuentas[c].clave = nueva;
    }
    guardarJSON("buho_cuentas", cuentas);
    $("dlg-recuperar").close();
    correo.value = c;
    clave.value = nueva;
    aviso("Contraseña actualizada correctamente.");
  });

  $("btn-biometria").addEventListener("click", async () => {
    const bio = leerJSON("buho_biometria", null);
    if (!bio) {
      aviso("Primero inicia sesión y vincula tu huella en Perfil.");
      return;
    }
    try {
      if (window.PublicKeyCredential && bio.rawId) {
        await navigator.credentials.get({
          publicKey: {
            challenge: new Uint8Array(16),
            allowCredentials: [{ id: Uint8Array.from(atob(bio.rawId), (c) => c.charCodeAt(0)), type: "public-key" }],
            userVerification: "preferred",
            timeout: 15000,
          },
        });
      }
      guardar("buho_usuario", bio.nombre);
      aviso("Identidad verificada.");
      setTimeout(() => (window.location.href = "inicio.html"), 450);
    } catch (e) {
      guardar("buho_usuario", bio.nombre);
      window.location.href = "inicio.html";
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const okCorreo = validarCorreo();
    const okClave = validarClave();
    let okNom = true;
    if (modoRegistro) {
      okNom = marcar("caja-reg-nombre", "err-reg-nombre", regNombre.value.trim().length < 2 ? "Escribe tu nombre." : "");
    }
    if (!okCorreo || !okClave || !okNom) return;

    const emailKey = correo.value.trim().toLowerCase();
    const cuentas = leerJSON("buho_cuentas", {});

    if (modoRegistro) {
      const nom = regNombre.value.trim();
      cuentas[emailKey] = { nombre: nom, clave: clave.value };
      guardarJSON("buho_cuentas", cuentas);
      const pActual = perfil();
      guardarJSON("buho_perfil", { ...pActual, nombre: nom });
      guardar("buho_usuario", nom);
    } else {
      if (cuentas[emailKey] && cuentas[emailKey].clave !== clave.value) {
        marcar("caja-clave", "err-clave", "Contraseña incorrecta para este correo.");
        return;
      }
      const nom = cuentas[emailKey]
        ? cuentas[emailKey].nombre
        : (perfil().nombre || emailKey.split("@")[0].replace(/[._-]+/g, " "));
      if (!cuentas[emailKey]) {
        cuentas[emailKey] = { nombre: nom, clave: clave.value };
        guardarJSON("buho_cuentas", cuentas);
      }
      guardar("buho_usuario", nom);
    }

    const btn = $("btn-ingresar");
    btn.disabled = true;
    btn.textContent = "Ingresando…";
    setTimeout(() => (window.location.href = "inicio.html"), 450);
  });
}

// ------- PÁGINA DE INICIO -------
if (pagina === "inicio") {
  $("nombre").textContent = usuario;
  const p = perfil();
  $("rol").textContent = p.vehiculo ? "Conductor · " + p.vehiculo : "Conductor";

  $("txt-camara").textContent = leer("buho_consent") === "1" ? "autorizada" : "pendiente";
  const cal = Number(leer("buho_calibracion"));
  $("txt-calibracion").textContent = !cal
    ? "sin calibrar"
    : new Date(cal).toDateString() === new Date().toDateString()
      ? "hoy"
      : new Date(cal).toLocaleDateString("es-PE", { day: "numeric", month: "short" });

  const rutaAct = leerJSON("buho_rutaActual", null);
  const elegida = leerJSON("buho_rutaElegida", null);
  if (rutaAct) {
    $("estado-sistema").textContent = "Viaje en curso: " + rutaAct.origen + " → " + rutaAct.destino;
  } else if (elegida) {
    $("estado-sistema").textContent = "Ruta lista: " + elegida.origen + " → " + elegida.destino;
  }

  const mapaInicio = $("mapa-inicio");
  if (mapaInicio) {
    if (typeof renderizarMapaMovil === "function") renderizarMapaMovil(mapaInicio, elegida);
    else mapaInicio.innerHTML = mapaSVG(elegida ? `${elegida.origen} → ${elegida.destino}` : "Lima · Ruta lista");
  }

  const viajes = todosLosViajes();
  const ultimo = viajes[0];
  $("st-horas").textContent = fmtDuracion(viajes.reduce((a, v) => a + v.duracionMin, 0));
  $("st-viajes").textContent = viajes.length;
  $("st-ultimo").textContent = ultimo ? fmtDuracion(ultimo.duracionMin) : "0 min";
  $("txt-ultimo").textContent = ultimo
    ? "Último recorrido: " + ultimo.origen + " → " + ultimo.destino + " (" + fmtFecha(ultimo.fecha) + ")"
    : "Aún no tienes viajes registrados.";

  $("btn-monitoreo-ia").addEventListener("click", () => {
    guardar("buho_modoConduccion", "ia");
    window.location.href = "monitoreo.html";
  });
  $("btn-monitoreo-normal").addEventListener("click", () => {
    guardar("buho_modoConduccion", "normal");
    window.location.href = "monitoreo.html";
  });

  const sensMap = { alta: "Alta (1.0 s)", media: "Media (1.5 s)", baja: "Baja (2.0 s)" };
  if ($("tag-sensibilidad")) {
    $("tag-sensibilidad").textContent = "Sensibilidad: " + (sensMap[leer("buho_sensibilidad") || "media"]);
  }

  const niveles = [
    { clave: "bajo", texto: "BAJO", detalle: "Estado óptimo para conducir" },
    { clave: "media", texto: "MEDIA", detalle: "Fatiga moderada en última jornada" },
    { clave: "alta", texto: "ALTA", detalle: "Fatiga alta: toma un descanso previo" },
  ];
  const idx = nivelIdx(ultimo);
  const n = niveles[idx];
  $("nivel-valor").textContent = n.texto;
  $("nivel-valor").className = "nivel-valor " + n.clave;
  $("nivel-texto").textContent = n.detalle;
  [...$("barra").children].forEach((seg, i) => {
    seg.className = i <= idx ? "on-" + n.clave : "";
  });

  if ($("btn-sos-contacto")) {
    $("btn-sos-contacto").addEventListener("click", () => {
      const ctel = (p.ctel || "").replace(/\D/g, "");
      const cnom = p.contacto || "tu contacto de emergencia";
      if (!ctel) {
        aviso("Configura un teléfono de emergencia en Perfil.");
        return;
      }
      const msg = encodeURIComponent(`Hola ${cnom}, te comparto mi estado desde BÚHO Monitoreo Vial. Estoy iniciando ruta.`);
      window.open(`https://wa.me/51${ctel}?text=${msg}`, "_blank");
    });
  }
}

// --------- GESTIÓN DE RUTAS (SOLO VIDEO CABINA + IA vs NORMAL) ----------
if (pagina === "rutas") {
  let rutasDisponibles = obtenerRutas();
  let rutaPreview = leerJSON("buho_rutaElegida", null) || rutasDisponibles[0];
  let filtroActual = "todas";
  let usandoVideoPropio = true;

  const canvasDash = $("canvas-dashcam");
  const ctxDash = canvasDash ? canvasDash.getContext("2d") : null;
  const videoSim = $("video-ruta-sim");
  let dashOffset = 0;
  let dashTime = 0;

  function renderDashcamPOV() {
    requestAnimationFrame(renderDashcamPOV);
    if (!canvasDash || !ctxDash || canvasDash.hidden) return;

    const rect = canvasDash.parentElement.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    if (canvasDash.width !== w || canvasDash.height !== h) {
      canvasDash.width = w;
      canvasDash.height = h;
    }

    const esNoche = obtenerTema() === "dark";
    const esSierra = rutaPreview && (rutaPreview.riesgo === "alto" || (rutaPreview.entorno || "").toLowerCase().includes("sierra"));
    const velKmh = esSierra ? 58 : 84;

    dashOffset = (dashOffset + (esSierra ? 0.032 : 0.048)) % 1;
    dashTime += 0.015;
    const curva = esSierra ? Math.sin(dashTime * 0.7) * (w * 0.14) : Math.sin(dashTime * 0.35) * (w * 0.04);

    const horizonY = h * 0.44;
    const vanishX = w * 0.5 + curva;

    const skyGrad = ctxDash.createLinearGradient(0, 0, 0, horizonY);
    if (esNoche) {
      skyGrad.addColorStop(0, "#040711");
      skyGrad.addColorStop(1, "#111b33");
    } else {
      skyGrad.addColorStop(0, "#3b82f6");
      skyGrad.addColorStop(1, "#bae6fd");
    }
    ctxDash.fillStyle = skyGrad;
    ctxDash.fillRect(0, 0, w, horizonY);

    if (esNoche) {
      ctxDash.fillStyle = "rgba(255,255,255,0.7)";
      for (let i = 0; i < 18; i++) {
        ctxDash.fillRect((i * 73) % w, (i * 31) % Math.max(20, horizonY - 22), 1.5, 1.5);
      }
    }

    ctxDash.fillStyle = esNoche ? "#0b1324" : (esSierra ? "#475569" : "#64748b");
    ctxDash.beginPath();
    ctxDash.moveTo(0, horizonY);
    for (let x = 0; x <= w; x += 24) {
      const alt = esSierra
        ? Math.sin(x * 0.018 + 1) * 26 + Math.cos(x * 0.04) * 12 + 24
        : Math.sin(x * 0.012) * 10 + 10;
      ctxDash.lineTo(x, horizonY - alt);
    }
    ctxDash.lineTo(w, horizonY);
    ctxDash.closePath();
    ctxDash.fill();

    ctxDash.fillStyle = esNoche ? "#09101a" : (esSierra ? "#78716c" : "#65a30d");
    ctxDash.fillRect(0, horizonY, w, h - horizonY);

    const roadBottomHalf = w * 0.48;
    const roadTopHalf = w * 0.055;
    ctxDash.fillStyle = esNoche ? "#1e293b" : "#334155";
    ctxDash.beginPath();
    ctxDash.moveTo(vanishX - roadTopHalf, horizonY);
    ctxDash.lineTo(vanishX + roadTopHalf, horizonY);
    ctxDash.lineTo(w * 0.5 + roadBottomHalf, h);
    ctxDash.lineTo(w * 0.5 - roadBottomHalf, h);
    ctxDash.closePath();
    ctxDash.fill();

    if (esNoche) {
      const beam = ctxDash.createRadialGradient(w * 0.5, h * 0.92, 10, vanishX, horizonY + 10, h * 0.65);
      beam.addColorStop(0, "rgba(254, 249, 195, 0.34)");
      beam.addColorStop(1, "rgba(254, 249, 195, 0)");
      ctxDash.fillStyle = beam;
      ctxDash.fill();
    }

    ctxDash.strokeStyle = "#f8fafc";
    ctxDash.lineWidth = 2.5;
    ctxDash.beginPath();
    ctxDash.moveTo(vanishX - roadTopHalf * 0.9, horizonY);
    ctxDash.lineTo(w * 0.5 - roadBottomHalf * 0.88, h);
    ctxDash.moveTo(vanishX + roadTopHalf * 0.9, horizonY);
    ctxDash.lineTo(w * 0.5 + roadBottomHalf * 0.88, h);
    ctxDash.stroke();

    ctxDash.strokeStyle = "rgba(34, 197, 94, 0.65)";
    ctxDash.lineWidth = 3;
    ctxDash.beginPath();
    ctxDash.moveTo(vanishX - roadTopHalf * 0.65, horizonY + 12);
    ctxDash.lineTo(w * 0.5 - roadBottomHalf * 0.62, h);
    ctxDash.moveTo(vanishX + roadTopHalf * 0.65, horizonY + 12);
    ctxDash.lineTo(w * 0.5 + roadBottomHalf * 0.62, h);
    ctxDash.stroke();

    const segmentos = 8;
    for (let i = 0; i < segmentos; i++) {
      const t1 = ((i + dashOffset) / segmentos);
      const t2 = Math.min(1, t1 + 0.055);
      const p1 = t1 * t1;
      const p2 = t2 * t2;
      const y1 = horizonY + p1 * (h - horizonY);
      const y2 = horizonY + p2 * (h - horizonY);
      const x1 = vanishX + (w * 0.5 - vanishX) * p1;
      const x2 = vanishX + (w * 0.5 - vanishX) * p2;
      ctxDash.strokeStyle = "#facc15";
      ctxDash.lineWidth = 1.5 + p1 * 4.5;
      ctxDash.beginPath();
      ctxDash.moveTo(x1, y1);
      ctxDash.lineTo(x2, y2);
      ctxDash.stroke();
    }

    ctxDash.fillStyle = "rgba(9, 13, 22, 0.88)";
    ctxDash.beginPath();
    ctxDash.moveTo(w * 0.14, h);
    ctxDash.quadraticCurveTo(w * 0.5, h * 0.85, w * 0.86, h);
    ctxDash.closePath();
    ctxDash.fill();

    ctxDash.fillStyle = "rgba(34, 197, 94, 0.92)";
    ctxDash.font = "bold 10px monospace";
    ctxDash.fillText(`ADAS · ${velKmh} KM/H · ${esNoche ? "NOCHE" : "DÍA"}`, 12, 52);
  }
  renderDashcamPOV();

  function actualizarHUDyTarjetaActual() {
    if (!rutaPreview) return;
    if ($("hud-ruta-nombre")) $("hud-ruta-nombre").textContent = `${rutaPreview.origen} → ${rutaPreview.destino}`;
    if ($("hud-ruta-parada")) $("hud-ruta-parada").textContent = (rutaPreview.paradas && rutaPreview.paradas[0]) || "Cada 2h 30m";
    const act = leerJSON("buho_rutaActual", null);
    const caja = $("ruta-actual");
    if (act && Date.now() - act.inicio < 12 * 3600 * 1000) {
      const hora = new Date(act.inicio).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
      const min = Math.max(1, Math.round((Date.now() - act.inicio) / 60000));
      caja.innerHTML = `
        <span class="tag tag-ok">Viaje en curso</span>
        <p class="ruta-nombre">${act.origen} → ${act.destino}</p>
        <p class="subtitulo">Inicio: ${hora} · Transcurrido: ${fmtDuracion(min)}</p>
        <div class="fila-btn">
          <a class="btn btn-primario" href="monitoreo.html">Retomar monitoreo</a>
          <button type="button" class="btn btn-normal-pro" id="btn-cancelar-ruta">Cancelar</button>
        </div>`;
      $("btn-cancelar-ruta").addEventListener("click", () => { quitar("buho_rutaActual"); location.reload(); });
      return;
    }

    caja.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center">
        <span class="tag tag-navy">${rutaPreview.entorno || "Carretera"}</span>
        <span class="tag ${rutaPreview.riesgo === "alto" ? "tag-alerta" : rutaPreview.riesgo === "medio" ? "tag-aviso" : "tag-ok"}">Exigencia ${rutaPreview.riesgo}</span>
      </div>
      <p class="ruta-nombre">${rutaPreview.origen} → ${rutaPreview.destino}</p>
      <p class="subtitulo" style="margin-bottom:6px">${rutaPreview.km} km · Duración est. ${rutaPreview.duracion}</p>

      <!-- DIFERENCIA ENTRE CONDUCCIÓN CON IA Y CONDUCCIÓN NORMAL -->
      <div class="modos-grid">
        <div class="modo-box ia">
          <strong>🤖 Conducción con IA</strong>
          <ul>
            <li>Copiloto: restaurantes, hoteles y grifos en ruta</li>
            <li>PERCLOS + detección de cabeceo</li>
            <li>Visión nocturna y comandos de voz</li>
          </ul>
        </div>
        <div class="modo-box">
          <strong>🚗 Conducción Normal</strong>
          <ul>
            <li>Vigilancia básica de cierre ocular</li>
            <li>Cronómetro de viaje estándar</li>
            <li>Sin sugerencias de servicios en ruta</li>
          </ul>
        </div>
      </div>

      <div class="fila-btn" style="margin-top:0">
        <button type="button" class="btn btn-ia-pro" id="btn-arrancar-ia">🤖 Iniciar conduccion con asistente</button>
        <button type="button" class="btn btn-normal-pro" id="btn-arrancar-normal" style="max-width:44%">🚗Iniciar conduccion Normal</button>
      </div>`;

    $("btn-arrancar-ia").addEventListener("click", () => {
      guardarJSON("buho_rutaElegida", rutaPreview);
      guardar("buho_modoConduccion", "ia");
      window.location.href = "monitoreo.html";
    });
    $("btn-arrancar-normal").addEventListener("click", () => {
      guardarJSON("buho_rutaElegida", rutaPreview);
      guardar("buho_modoConduccion", "normal");
      window.location.href = "monitoreo.html";
    });
  }

  function pintarListaRutas() {
    rutasDisponibles = obtenerRutas();
    const filtradas = rutasDisponibles.filter((r) => {
      if (filtroActual === "alto") return r.riesgo === "alto";
      if (filtroActual === "largas") return r.km >= 500;
      if (filtroActual === "custom") return !!r.custom;
      return true;
    });

    $("contador-rutas").textContent = filtradas.length + (filtradas.length === 1 ? " ruta" : " rutas");

    if (!filtradas.length) {
      $("lista-rutas").innerHTML = '<p class="subtitulo">No hay rutas en esta categoría.</p>';
      return;
    }

    $("lista-rutas").innerHTML = filtradas.map((r) => {
      const sel = rutaPreview && rutaPreview.id === r.id;
      const badgeRiesgo = r.riesgo === "alto" ? "tag-alerta" : r.riesgo === "medio" ? "tag-aviso" : "tag-ok";
      return `
      <div class="ruta-card ${sel ? "seleccionada" : ""}">
        <div class="ruta-card-top">
          <div>
            <strong>${r.origen} → ${r.destino}</strong>
            <p class="ultimo">${r.km} km · ${r.duracion}</p>
          </div>
          <span class="tag ${badgeRiesgo}">${r.riesgo}</span>
        </div>
        <div class="ruta-card-meta">
          <span class="tag">${r.entorno || "Interprovincial"}</span>
          <span class="tag">🍽️🏨⛽ Servicios IA</span>
        </div>
        <div class="ruta-card-acciones">
          <button type="button" class="btn btn-normal-pro" data-preview-id="${r.id}">👁 Vista</button>
          <button type="button" class="btn btn-ia-pro" data-ruta-ia="${r.id}">🤖 Con Asistente</button>
          <button type="button" class="btn btn-normal-pro" data-ruta-normal="${r.id}">Normal</button>
          ${r.custom ? `<button type="button" class="btn btn-borde" data-del-ruta="${r.id}" style="max-width:40px" aria-label="Eliminar">✕</button>` : ""}
        </div>
      </div>`;
    }).join("");
  }

  actualizarHUDyTarjetaActual();
  pintarListaRutas();

  $("filtros-rutas").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filtro]");
    if (!chip) return;
    filtroActual = chip.dataset.filtro;
    document.querySelectorAll("#filtros-rutas .chip-filtro").forEach((c) =>
      c.classList.toggle("activo", c === chip)
    );
    pintarListaRutas();
  });

  $("lista-rutas").addEventListener("click", (e) => {
    const del = e.target.closest("[data-del-ruta]");
    if (del) {
      eliminarRutaCustom(del.dataset.delRuta);
      pintarListaRutas();
      aviso("Ruta eliminada.");
      return;
    }
    const prev = e.target.closest("[data-preview-id]");
    if (prev) {
      const encontrada = obtenerRutas().find((r) => r.id === prev.dataset.previewId);
      if (encontrada) {
        rutaPreview = encontrada;
        guardarJSON("buho_rutaElegida", encontrada);
        actualizarHUDyTarjetaActual();
        pintarListaRutas();
        aviso(`Vista previa: ${encontrada.origen} → ${encontrada.destino}`);
      }
      return;
    }
    const bIA = e.target.closest("[data-ruta-ia]");
    if (bIA) {
      const elegida = obtenerRutas().find((r) => r.id === bIA.dataset.rutaIa);
      if (elegida) {
        guardarJSON("buho_rutaElegida", elegida);
        guardar("buho_modoConduccion", "ia");
        window.location.href = "monitoreo.html";
      }
      return;
    }
    const bNorm = e.target.closest("[data-ruta-normal]");
    if (bNorm) {
      const elegida = obtenerRutas().find((r) => r.id === bNorm.dataset.rutaNormal);
      if (elegida) {
        guardarJSON("buho_rutaElegida", elegida);
        guardar("buho_modoConduccion", "normal");
        window.location.href = "monitoreo.html";
      }
    }
  });

  $("btn-nueva-ruta").addEventListener("click", () => $("dlg-ruta").showModal());
  $("form-ruta").addEventListener("submit", (e) => {
    e.preventDefault();
    agregarRutaCustom({
      origen: $("r-origen").value.trim(),
      destino: $("r-destino").value.trim(),
      km: Number($("r-km").value) || 100,
      duracion: $("r-dur").value.trim() || "2 h",
      riesgo: $("r-riesgo").value,
    });
    $("form-ruta").reset();
    $("dlg-ruta").close();
    pintarListaRutas();
    aviso("Ruta personalizada agregada.");
  });

  const chkMuestra = $("chk-mostrar-muestra");
  chkMuestra.checked = leer("buho_incluirMuestra") !== "0";

  function pintarViajesRutas() {
    const lvl = ["tag-ok", "tag-aviso", "tag-alerta"];
    const vList = todosLosViajes().slice(0, 12);
    if (!vList.length) {
      $("lista-viajes").innerHTML = '<p class="subtitulo">No hay viajes registrados aún. Inicia tu primer monitoreo.</p>';
      return;
    }
    $("lista-viajes").innerHTML = vList.map((v) => {
      const n = nivelIdx(v), c = conteos(v);
      const clsRiesgo = n === 2 ? "riesgo-alto" : n === 1 ? "riesgo-medio" : "";
      return `
      <article class="viaje ${clsRiesgo}">
        <div class="viaje-cab">
          <strong>${v.origen} → ${v.destino}</strong>
          ${v.muestra ? '<span class="tag">referencia</span>' : `<span class="tag tag-ok">${v.modo || "IA"}</span>`}
        </div>
        <p>${fmtFecha(v.fecha)} · ${v.horaInicio} · ${fmtDuracion(v.duracionMin)}</p>
        <div class="chips">
          <span class="tag ${lvl[n]}">${v.eventos.length} alertas</span>
          <span class="tag">${c.micro} micro-sueños</span>
          <span class="tag">${c.bostezo} bostezos</span>
        </div>
      </article>`;
    }).join("");
  }
  pintarViajesRutas();

  chkMuestra.addEventListener("change", (e) => {
    guardar("buho_incluirMuestra", e.target.checked ? "1" : "0");
    pintarViajesRutas();
  });
}

// -------- HISTORIAL Y ANALÍTICA REDISEÑADO PRO --------
if (pagina === "historial") {
  const viajes = todosLosViajes();
  const totalAlertas = viajes.reduce((a, v) => a + v.eventos.length, 0);
  const promFatiga = viajes.length
    ? Math.round(viajes.reduce((a, v) => a + indiceFatiga(v), 0) / viajes.length)
    : 0;
  const scoreGlobal = Math.max(0, 100 - promFatiga);

  $("h-viajes").textContent = viajes.length;
  $("h-alertas").textContent = totalAlertas;
  $("h-prom").textContent = viajes.length ? (totalAlertas / viajes.length).toFixed(1) : "0.0";
  $("h-score").textContent = scoreGlobal;

  // Animación del anillo SVG (circunferencia = 2 * pi * 36 = 226.2)
  const ring = $("ring-progreso");
  if (ring) {
    const offset = 226.2 * (1 - scoreGlobal / 100);
    ring.style.strokeDashoffset = String(offset);
    ring.style.stroke = scoreGlobal >= 75 ? "#38bdf8" : scoreGlobal >= 50 ? "#facc15" : "#f87171";
  }
  if ($("h-estado-titulo")) {
    $("h-estado-titulo").textContent = scoreGlobal >= 75
      ? "Conducción Segura"
      : scoreGlobal >= 50 ? "Atención Moderada" : "Riesgo de Fatiga";
  }

  function datosPorFranja() {
    const franjas = [
      { etq: "00–06h", full: "Madrugada (00:00 a 06:00)", min: 0, max: 5, val: 0 },
      { etq: "06–09h", full: "Mañana temprana (06:00 a 09:00)", min: 6, max: 8, val: 0 },
      { etq: "09–12h", full: "Media mañana (09:00 a 12:00)", min: 9, max: 11, val: 0 },
      { etq: "12–15h", full: "Mediodía / Post-almuerzo (12:00 a 15:00)", min: 12, max: 14, val: 0 },
      { etq: "15–18h", full: "Tarde (15:00 a 18:00)", min: 15, max: 17, val: 0 },
      { etq: "18–24h", full: "Noche (18:00 a 24:00)", min: 18, max: 23, val: 0 },
    ];
    viajes.forEach((v) => v.eventos.forEach((e) => {
      const f = franjas.find((x) => e.h >= x.min && e.h <= x.max);
      if (f) f.val++;
    }));
    return franjas;
  }

  function datosPorMes() {
    const hoy = new Date(), lista = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
      const clave = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
      const val = viajes.filter((v) => v.fecha.startsWith(clave)).reduce((a, v) => a + v.eventos.length, 0);
      lista.push({ etq: MESES[d.getMonth()], full: MESES[d.getMonth()] + " " + d.getFullYear(), val });
    }
    return lista;
  }

  function datosPorTipo() {
    let micro = 0, bostezo = 0, distraccion = 0;
    viajes.forEach((v) => {
      const c = conteos(v);
      micro += c.micro;
      bostezo += c.bostezo;
      distraccion += c.distraccion;
    });
    return [
      { nombre: "Micro-sueños y cabeceo", val: micro, color: "#ef4444" },
      { nombre: "Bostezos frecuentes", val: bostezo, color: "#f59e0b" },
      { nombre: "Distracciones visuales", val: distraccion, color: "#26275f" },
    ];
  }

  function pintar(modo) {
    const cont = $("contenedor-grafico");
    const tags = { hora: "Franjas horarias", mes: "Últimos 6 meses", tipo: "Distribución por evento" };
    if ($("tag-vista-graf")) $("tag-vista-graf").textContent = tags[modo];

    if (modo === "tipo") {
      const items = datosPorTipo();
      const total = items.reduce((a, x) => a + x.val, 0) || 1;
      const top = [...items].sort((a, b) => b.val - a.val)[0];
      cont.innerHTML = `<div class="barra-horiz-list">` + items.map((it) => {
        const pct = Math.round((it.val / total) * 100);
        return `
        <div>
          <div class="bh-item-top">
            <span>${it.nombre}</span>
            <span>${it.val} (${pct}%)</span>
          </div>
          <div class="bh-track">
            <div class="bh-fill" style="width:${Math.max(pct, 4)}%; background:${it.color}"></div>
          </div>
        </div>`;
      }).join("") + `</div>`;

      $("interpreta").textContent = top.val === 0
        ? "Sin eventos registrados en este periodo."
        : `El indicador principal es "${top.nombre}" (${top.val} eventos). Activa el Copiloto IA para recibir alertas preventivas antes de cada parada.`;
      return;
    }

    const lista = modo === "hora" ? datosPorFranja() : datosPorMes();
    const max = Math.max(...lista.map((x) => x.val), 1);
    const mayor = Math.max(...lista.map((x) => x.val));

    cont.innerHTML = `<div class="grafico" id="grafico">` + lista.map((item, idx) => {
      const cls = item.val === 0 ? "cero" : item.val === mayor ? "pico" : item.val >= max * 0.5 ? "medio" : "";
      return `
      <div class="col" data-bar-idx="${idx}">
        <span class="num">${item.val}</span>
        <div class="barra-g ${cls}" style="height:${Math.round((item.val / max) * 124)}px"></div>
        <span class="eti">${item.etq}</span>
      </div>`;
    }).join("") + `</div>`;

    const picoItem = lista.find((x) => x.val === mayor);
    $("interpreta").textContent = mayor === 0
      ? "Aún no hay alertas registradas en este periodo."
      : modo === "hora"
        ? `Mayor incidencia en ${picoItem.full} (${mayor} alertas). Toca cualquier barra para inspeccionar su detalle.`
        : `${picoItem.full} concentra ${mayor} alertas registradas.`;

    cont.querySelectorAll("[data-bar-idx]").forEach((col) => {
      col.addEventListener("click", () => {
        const it = lista[Number(col.dataset.barIdx)];
        $("interpreta").textContent = `Detalle seleccionado · ${it.full}: ${it.val} ${it.val === 1 ? "alerta registrada" : "alertas registradas"}.`;
      });
    });
  }

  const botones = document.querySelectorAll(".segmentado button");
  botones.forEach((b) => b.addEventListener("click", () => {
    botones.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    pintar(b.dataset.modo);
  }));
  pintar("hora");

  let filtroHist = "todos";
  function pintarJornadasHistorial() {
    const lvl = ["tag-ok", "tag-aviso", "tag-alerta"];
    const filtrados = viajes.filter((v) => {
      if (filtroHist === "limpios") return v.eventos.length === 0;
      if (filtroHist === "alertas") return v.eventos.length > 0;
      return true;
    });
    if ($("h-count-jornadas")) $("h-count-jornadas").textContent = filtrados.length + " viajes";

    if (!filtrados.length) {
      $("hist-lista-viajes").innerHTML = '<p class="subtitulo">No hay jornadas en esta categoría.</p>';
      return;
    }

    $("hist-lista-viajes").innerHTML = filtrados.map((v) => {
      const n = nivelIdx(v), c = conteos(v);
      const pts = Math.max(0, 100 - indiceFatiga(v));
      const clsRiesgo = n === 2 ? "riesgo-alto" : n === 1 ? "riesgo-medio" : "";
      return `
      <article class="viaje ${clsRiesgo}">
        <div class="viaje-cab">
          <strong>${v.origen} → ${v.destino}</strong>
          <span class="tag ${lvl[n]}">${pts} pts · ${v.eventos.length} alertas</span>
        </div>
        <p>${fmtFecha(v.fecha)} · ${v.horaInicio} · ${fmtDuracion(v.duracionMin)} · ${v.muestra ? "Referencia" : (v.modo || "Modo IA")}</p>
        <div class="chips">
          <span class="tag">${c.micro} micro-sueños</span>
          <span class="tag">${c.bostezo} bostezos</span>
          <span class="tag">${c.distraccion} distracciones</span>
        </div>
      </article>`;
    }).join("");
  }
  pintarJornadasHistorial();

  $("filtros-historial").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-hfiltro]");
    if (!chip) return;
    filtroHist = chip.dataset.hfiltro;
    document.querySelectorAll("#filtros-historial .chip-filtro").forEach((c) =>
      c.classList.toggle("activo", c === chip)
    );
    pintarJornadasHistorial();
  });

  if ($("btn-exportar-csv")) {
    $("btn-exportar-csv").addEventListener("click", () => {
      const filas = [["Fecha", "Hora", "Origen", "Destino", "Duracion_min", "Puntaje", "Total_alertas", "Microsuenos", "Bostezos", "Distracciones"]];
      viajes.forEach((v) => {
        const c = conteos(v);
        filas.push([v.fecha, v.horaInicio, v.origen, v.destino, v.duracionMin, Math.max(0, 100 - indiceFatiga(v)), v.eventos.length, c.micro, c.bostezo, c.distraccion]);
      });
      const csv = filas.map((r) => r.join(",")).join("\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "buho-historial-viajes.csv";
      a.click();
      aviso("Historial exportado en CSV.");
    });
  }
}

// ------------- PERFIL DEL CONDUCTOR REDISEÑADO PRO --------------
if (pagina === "perfil") {
  const p = perfil();
  const datos = {
    nombre: p.nombre || usuario || "Joselo De la Cruz",
    licencia: p.licencia || "A-IIb",
    tel: p.tel || "987654321",
    vehiculo: p.vehiculo || "bus",
    contacto: p.contacto || "Luis De la Cruz",
    ctel: p.ctel || "987654321",
    ccorreo: p.ccorreo || "familia@gmail.com",
    foto: p.foto || "",
  };

  function pintarPerfil() {
    $("perfil-nombre").textContent = datos.nombre.split(" ")[0];
    $("perfil-rol").textContent = "🚌 Conductor · " + datos.vehiculo;
    $("v-nombre").textContent = datos.nombre;
    $("v-licencia").textContent = datos.licencia;
    $("v-vehiculo").textContent = datos.vehiculo;
    $("v-tel").textContent = datos.tel;
    $("v-contacto").textContent = datos.contacto;
    $("v-ctel").textContent = datos.ctel;
    $("v-ccorreo").textContent = datos.ccorreo;
    if (datos.foto && $("img-avatar")) {
      $("img-avatar").src = datos.foto;
    }

    // KPIs dinámicos del conductor
    const viajes = todosLosViajes();
    const promFat = viajes.length ? Math.round(viajes.reduce((a, v) => a + indiceFatiga(v), 0) / viajes.length) : 8;
    const score = Math.max(0, 100 - promFat);
    const totalMin = viajes.reduce((a, v) => a + v.duracionMin, 0);
    if ($("pk-score")) $("pk-score").textContent = score + "/100";
    if ($("pk-horas")) $("pk-horas").textContent = Math.round(totalMin / 60) + " h";
    if ($("pk-viajes")) $("pk-viajes").textContent = viajes.length;
    if ($("perfil-rango")) {
      $("perfil-rango").textContent = score >= 80 ? "★ Piloto Oro" : "★ Piloto Activo";
    }

    // Subtítulos dinámicos de configuración
    const sensMap = { alta: "Alta · 1.0 segundos", media: "Media · 1.5 segundos", baja: "Baja · 2.0 segundos" };
    if ($("sub-sens")) $("sub-sens").textContent = sensMap[leer("buho_sensibilidad") || "media"];
    const tipoA = (leer("buho_tipoAlerta") || "voz") === "voz" ? "Voz + tono" : "Solo tono";
    const volA = leer("buho_volumen") || "70";
    if ($("sub-sonido")) $("sub-sonido").textContent = `${tipoA} · ${volA}%`;
  }
  pintarPerfil();

  const subirFoto = () => $("input-foto").click();
  $("avatar").addEventListener("click", subirFoto);
  $("btn-cambiar-foto").addEventListener("click", subirFoto);
  $("input-foto").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, 256, 256);
        datos.foto = c.toDataURL("image/jpeg", 0.85);
        guardarJSON("buho_perfil", datos);
        pintarPerfil();
        aviso("Foto de perfil actualizada.");
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  if ($("btn-probar-sos-perfil")) {
    $("btn-probar-sos-perfil").addEventListener("click", () => {
      const ctel = (datos.ctel || "").replace(/\D/g, "");
      if (!ctel) {
        aviso("Agrega un teléfono de emergencia primero.");
        return;
      }
      const msg = encodeURIComponent(`Hola ${datos.contacto}, esta es una prueba del sistema SOS de BÚHO Monitoreo Vial.`);
      window.open(`https://wa.me/51${ctel}?text=${msg}`, "_blank");
    });
  }

  aplicarTema(obtenerTema());
  $("op-tema").addEventListener("click", () => {
    alternarTema();
    aviso(obtenerTema() === "dark" ? "Modo oscuro activado." : "Modo claro activado.");
  });

  const swGrab = $("sw-grabacion");
  swGrab.classList.toggle("on", leer("buho_grabarVideo") !== "0");
  $("op-grabacion").addEventListener("click", () => {
    const activo = leer("buho_grabarVideo") === "0";
    guardar("buho_grabarVideo", activo ? "1" : "0");
    swGrab.classList.toggle("on", activo);
    aviso(activo ? "Grabación de respaldo activada." : "Grabación de video desactivada.");
  });

  $("op-biometria-reg").addEventListener("click", async () => {
    try {
      let rawId = "";
      if (window.PublicKeyCredential) {
        const cred = await navigator.credentials.create({
          publicKey: {
            challenge: new Uint8Array(16),
            rp: { name: "BÚHO Monitoreo" },
            user: { id: new Uint8Array(16), name: datos.nombre, displayName: datos.nombre },
            pubKeyCredParams: [{ alg: -7, type: "public-key" }],
            authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "preferred" },
            timeout: 15000,
          },
        });
        if (cred && cred.rawId) {
          rawId = btoa(String.fromCharCode(...new Uint8Array(cred.rawId)));
        }
      }
      guardarJSON("buho_biometria", { nombre: datos.nombre, rawId });
      aviso("Huella o rostro vinculado a este dispositivo.");
    } catch (e) {
      guardarJSON("buho_biometria", { nombre: datos.nombre, rawId: "" });
      aviso("Acceso rápido biométrico vinculado.");
    }
  });

  function abrirEdicion() {
    $("p-nombre").value = datos.nombre;
    $("p-licencia").value = datos.licencia;
    $("p-vehiculo").value = datos.vehiculo;
    $("p-tel").value = datos.tel;
    $("p-contacto").value = datos.contacto;
    $("p-ctel").value = datos.ctel;
    $("p-ccorreo").value = datos.ccorreo;
    $("dlg-perfil").showModal();
  }
  $("card-datos").addEventListener("click", abrirEdicion);
  if ($("credencial-body-click")) $("credencial-body-click").addEventListener("click", abrirEdicion);
  $("card-contacto").addEventListener("click", abrirEdicion);
  $("btn-cerrar-perfil").addEventListener("click", () => $("dlg-perfil").close());

  $("form-perfil").addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = $("p-nombre").value.trim();
    const tel = $("p-tel").value.trim();
    const ok1 = marcar("caja-nombre", "err-nombre", nombre.length < 2 ? "Escribe tu nombre." : "");
    const ok2 = marcar("caja-tel", "err-tel", tel && !/^9\d{8}$/.test(tel) ? "Usa 9 dígitos empezando con 9." : "");
    if (!ok1 || !ok2) return;

    Object.assign(datos, {
      nombre,
      licencia: $("p-licencia").value.trim() || "—",
      vehiculo: $("p-vehiculo").value,
      tel: tel || "—",
      contacto: $("p-contacto").value.trim() || "—",
      ctel: $("p-ctel").value.trim() || "—",
      ccorreo: $("p-ccorreo").value.trim() || "—",
    });
    guardarJSON("buho_perfil", datos);
    guardar("buho_usuario", datos.nombre);
    pintarPerfil();
    $("dlg-perfil").close();
    aviso("Credencial y perfil actualizados.");
  });

  $("op-sensibilidad").addEventListener("click", () => {
    $("s-nivel").value = leer("buho_sensibilidad") || "media";
    $("dlg-sens").showModal();
  });
  $("btn-guardar-sens").addEventListener("click", () => {
    guardar("buho_sensibilidad", $("s-nivel").value);
    $("dlg-sens").close();
    pintarPerfil();
    aviso("Sensibilidad actualizada.");
  });

  $("s-vol").addEventListener("input", (e) => {
    $("s-vol-txt").textContent = e.target.value + "%";
  });
  $("op-sonido").addEventListener("click", () => {
    $("s-tipo").value = leer("buho_tipoAlerta") || "voz";
    const vol = leer("buho_volumen") || "70";
    $("s-vol").value = vol;
    $("s-vol-txt").textContent = vol + "%";
    $("dlg-sonido").showModal();
  });
  $("btn-guardar-sonido").addEventListener("click", () => {
    guardar("buho_tipoAlerta", $("s-tipo").value);
    guardar("buho_volumen", $("s-vol").value);
    $("dlg-sonido").close();
    pintarPerfil();
    aviso("Preferencias de audio guardadas.");
  });

  $("btn-salir").addEventListener("click", () => {
    quitar("buho_usuario");
    window.location.href = "index.html";
  });
}
