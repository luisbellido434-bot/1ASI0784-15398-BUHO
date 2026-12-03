// -------------- MONITOREO IA COPILOTO vs MODO NORMAL --------------
(function () {
  if (pagina !== "monitoreo") return;

  const VISTAS = ["v-consent", "v-cal", "v-mon", "v-alerta", "v-resumen"];
  let vistaActual = "v-consent";

  const visorCam = $("visor-cam");
  const slotCal = $("slot-visor-cal");
  const appMain = document.querySelector("main.app");
  const video = $("video-cal");
  const canvasMalla = $("canvas-malla");
  const ctxMalla = canvasMalla ? canvasMalla.getContext("2d") : null;

  function actualizarPosicionVisor(idVista) {
    if (!visorCam) return;
    if (idVista === "v-cal") {
      visorCam.hidden = false;
      visorCam.classList.remove("pip", "expandido", "alerta-borde");
      visorCam.style.left = "";
      visorCam.style.top = "";
      visorCam.style.right = "";
      visorCam.style.bottom = "";
      if (slotCal && visorCam.parentElement !== slotCal) {
        slotCal.appendChild(visorCam);
      }
    } else if (idVista === "v-mon" || idVista === "v-alerta") {
      visorCam.hidden = false;
      if (appMain && visorCam.parentElement !== appMain) {
        appMain.appendChild(visorCam);
      }
      visorCam.classList.add("pip");
      visorCam.classList.toggle("alerta-borde", idVista === "v-alerta");
    } else {
      visorCam.hidden = true;
      visorCam.classList.remove("pip", "expandido", "alerta-borde");
    }
  }

  const vista = (id) => {
    vistaActual = id;
    VISTAS.forEach((v) => {
      const el = $(v);
      if (el) el.hidden = v !== id;
    });
    document.body.dataset.vista = id;
    actualizarPosicionVisor(id);
    window.scrollTo(0, 0);
  };

  if ($("btn-pip-zoom")) {
    $("btn-pip-zoom").addEventListener("click", (e) => {
      e.stopPropagation();
      const exp = visorCam.classList.toggle("expandido");
      e.currentTarget.textContent = exp ? "⤡" : "⤢";
    });
  }

  (function habilitarArrastrePip() {
    let arrastrando = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
    visorCam.addEventListener("pointerdown", (e) => {
      if (!visorCam.classList.contains("pip") || e.target.closest("button")) return;
      arrastrando = true;
      const rect = visorCam.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      visorCam.style.left = origLeft + "px";
      visorCam.style.top = origTop + "px";
      visorCam.style.right = "auto";
      visorCam.style.bottom = "auto";
      visorCam.setPointerCapture(e.pointerId);
    });
    visorCam.addEventListener("pointermove", (e) => {
      if (!arrastrando) return;
      const maxX = window.innerWidth - visorCam.offsetWidth - 8;
      const maxY = window.innerHeight - visorCam.offsetHeight - 8;
      visorCam.style.left = Math.max(8, Math.min(maxX, origLeft + (e.clientX - startX))) + "px";
      visorCam.style.top = Math.max(8, Math.min(maxY, origTop + (e.clientY - startY))) + "px";
    });
    const soltar = () => { arrastrando = false; };
    visorCam.addEventListener("pointerup", soltar);
    visorCam.addEventListener("pointercancel", soltar);
  })();

  const ruta = leerJSON("buho_rutaElegida", null);
  let modoIA = leer("buho_modoConduccion") !== "normal"; // "ia" por defecto, "normal" si eligió normal
  const origen = ruta ? ruta.origen : "Ubicación actual";
  const destino = ruta ? ruta.destino : "Ruta libre";
  const poiData = (ruta && ruta.poi) ? ruta.poi : POI_GENERICO;
  let categoriaPoiActual = "restaurantes";

  function aplicarModoConduccionUI() {
    const etiquetaModo = modoIA ? "🤖 Copiloto IA" : "🚗 Modo Normal";
    const etiquetaRuta = (ruta ? origen + " → " + destino : "Trayecto libre") + " · " + etiquetaModo;
    if ($("ruta-mon")) $("ruta-mon").textContent = etiquetaRuta;
    if ($("ruta-cal")) $("ruta-cal").textContent = etiquetaRuta;
    if ($("tag-modo-viaje")) {
      $("tag-modo-viaje").textContent = etiquetaModo;
      $("tag-modo-viaje").className = modoIA ? "tag tag-navy" : "tag";
    }
    if ($("panel-copiloto-ia")) $("panel-copiloto-ia").hidden = !modoIA;
    if ($("panel-modo-normal")) $("panel-modo-normal").hidden = modoIA;
    if ($("txt-sens-activa")) {
      const nombresSens = { alta: "Alta", media: "Media", baja: "Baja" };
      $("txt-sens-activa").textContent = modoIA
        ? "Sensibilidad: " + nombresSens[sensPref] + " · PERCLOS + Copiloto IA activos"
        : "Sensibilidad: " + nombresSens[sensPref] + " · Vigilancia básica";
    }
  }

  function pintarRecomendacionesPOI(cat) {
    categoriaPoiActual = cat;
    const lista = poiData[cat] || POI_GENERICO[cat] || [];
    const cont = $("lista-poi-ia");
    if (!cont) return;
    cont.innerHTML = lista.map((item) => `
      <div class="poi-item">
        <div style="min-width:0">
          <strong>${item.nombre}</strong>
          <small>${item.detalle}</small>
        </div>
        <a href="https://www.openstreetmap.org/search?query=${item.query}" target="_blank" class="tag tag-navy" style="text-decoration:none; flex:none">Ir ↗</a>
      </div>`).join("");
  }

  if ($("tabs-copiloto")) {
    $("tabs-copiloto").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-poi]");
      if (!btn) return;
      document.querySelectorAll("#tabs-copiloto button").forEach((b) =>
        b.classList.toggle("activo", b === btn)
      );
      pintarRecomendacionesPOI(btn.dataset.poi);
    });
  }

  if ($("btn-voz-recomendar")) {
    $("btn-voz-recomendar").addEventListener("click", () => {
      const lista = poiData[categoriaPoiActual] || [];
      if (!lista.length) return;
      const top = lista[0];
      const msg = `Recomendación de ruta: ${top.nombre}. ${top.detalle}.`;
      hablar(msg);
      aviso("🤖 " + top.nombre);
    });
  }

  if ($("btn-activar-ia-en-vivo")) {
    $("btn-activar-ia-en-vivo").addEventListener("click", () => {
      modoIA = true;
      guardar("buho_modoConduccion", "ia");
      aplicarModoConduccionUI();
      pintarRecomendacionesPOI(categoriaPoiActual);
      hablar("Copiloto inteligente activado. Te asistiré con paradas, restaurantes y hospedajes en ruta.");
      aviso("🤖 Copiloto IA activado.");
    });
  }

  let sensPref = leer("buho_sensibilidad") || "media";
  if (modoIA && ruta && ruta.riesgo === "alto" && sensPref === "media") {
    sensPref = "alta";
  }
  const MICRO_MS = sensPref === "alta" ? 1000 : sensPref === "baja" ? 2000 : 1500;
  const tipoAlertaPref = leer("buho_tipoAlerta") || "voz";
  const volumenPref = Math.max(0.2, Math.min(1, Number(leer("buho_volumen") || 70) / 100));

  aplicarModoConduccionUI();
  pintarRecomendacionesPOI("restaurantes");

  let stream = null, faceLandmarker = null, rafId = null;
  let ses = null, alertaActual = null, pausado = false;
  let tickId, geoWatchId, beepId, sosTimerId, audioCtx, wakeLock;
  let mediaRecorder = null, chunksVideo = [], urlVideoGrabado = null;
  let recognition = null, vozActiva = false;

  const canvasLuz = document.createElement("canvas");
  canvasLuz.width = 64; canvasLuz.height = 48;
  const ctxLuz = canvasLuz.getContext("2d", { willReadFrequently: true });

  const EAR_UMBRAL = 0.21;
  const PERCLOS_UMBRAL_OJO = 0.23;
  const DESVIO_MS = 3000;
  const CABECEO_MS = 1800;
  const MAR_UMBRAL = 0.60;
  const BOSTEZO_MS = 2000;
  const ROSTRO_PERDIDO_MS = 12000;

  let pitchBase = null;
  let tOjosCerrados = 0, tDesvio = 0, tCabeceo = 0, tBostezo = 0, tSinRostro = 0;
  let bostezoContado = false, avisoSinRostroDado = false, avisoDescanso2hDado = false;
  let bostezosRecientes = [];
  let historialOjos60s = [];
  let ultimoAvisoPerclos = 0;

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function calcularEAR(lm) {
    const ear = (i) => (dist(lm[i[1]], lm[i[5]]) + dist(lm[i[2]], lm[i[4]])) / (2 * dist(lm[i[0]], lm[i[3]]));
    const izq = ear([33, 160, 158, 133, 153, 144]);
    const der = ear([362, 385, 387, 263, 373, 380]);
    return (izq + der) / 2;
  }
  function calcularMAR(lm) {
    return dist(lm[13], lm[14]) / dist(lm[78], lm[308]);
  }
  function cabezaDesviada(lm) {
    const dIzq = dist(lm[1], lm[234]);
    const dDer = dist(lm[1], lm[454]);
    const ratio = dIzq / (dIzq + dDer);
    return ratio < 0.28 || ratio > 0.72;
  }
  function calcularPitchRatio(lm) {
    const dFrente = dist(lm[10], lm[1]);
    const dMenton = dist(lm[1], lm[152]);
    return dFrente / (dFrente + dMenton + 0.0001);
  }
  function medirBrillo() {
    if (!video || video.readyState < 2) return 0;
    ctxLuz.drawImage(video, 0, 0, 64, 48);
    const d = ctxLuz.getImageData(0, 0, 64, 48).data;
    let suma = 0;
    for (let i = 0; i < d.length; i += 4) suma += (d[i] + d[i + 1] + d[i + 2]) / 3;
    return suma / (64 * 48);
  }

  function dibujarMalla(lm, estadoColor) {
    if (!ctxMalla || !canvasMalla || !video.videoWidth) return;
    if (canvasMalla.width !== video.videoWidth || canvasMalla.height !== video.videoHeight) {
      canvasMalla.width = video.videoWidth;
      canvasMalla.height = video.videoHeight;
    }
    ctxMalla.clearRect(0, 0, canvasMalla.width, canvasMalla.height);
    if (!lm) return;

    const w = canvasMalla.width, h = canvasMalla.height;
    ctxMalla.strokeStyle = estadoColor;
    ctxMalla.lineWidth = 2.2;

    const trazarLoop = (indices) => {
      ctxMalla.beginPath();
      indices.forEach((idx, k) => {
        const pt = lm[idx];
        if (!pt) return;
        const x = pt.x * w, y = pt.y * h;
        if (k === 0) ctxMalla.moveTo(x, y);
        else ctxMalla.lineTo(x, y);
      });
      ctxMalla.closePath();
      ctxMalla.stroke();
    };

    trazarLoop([33, 160, 158, 133, 153, 144]);
    trazarLoop([362, 385, 387, 263, 373, 380]);
    if (modoIA) trazarLoop([78, 13, 308, 14]);
  }

  function hablar(texto) {
    if (tipoAlertaPref === "tono") return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = "es-PE";
      u.volume = volumenPref;
      u.rate = 1.04;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  function beep(urgente, maxVol) {
    if (!audioCtx) return;
    try {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = urgente ? "sawtooth" : "square";
      o.frequency.value = urgente ? 980 : 840;
      g.gain.value = maxVol ? 0.95 : Math.min(0.85, volumenPref * 0.65);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + (urgente ? 0.42 : 0.28));
    } catch (e) {}
  }

  function alternarVozManosLibres() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      aviso("Tu navegador no soporta comandos de voz manos libres.");
      return;
    }
    if (vozActiva) {
      vozActiva = false;
      try { recognition && recognition.stop(); } catch (e) {}
      $("btn-voz-cmd").textContent = "🎙️ Voz";
      aviso("Comandos de voz desactivados.");
      return;
    }
    recognition = new SR();
    recognition.lang = "es-PE";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const ultimo = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
      if (ultimo.includes("despierto") || ultimo.includes("listo") || ultimo.includes("alerta")) {
        if (alertaActual) cerrarAlerta();
      } else if (ultimo.includes("restaurante") || ultimo.includes("comer")) {
        pintarRecomendacionesPOI("restaurantes");
        if ($("btn-voz-recomendar")) $("btn-voz-recomendar").click();
      } else if (ultimo.includes("hotel") || ultimo.includes("hospedaje") || ultimo.includes("dormir")) {
        pintarRecomendacionesPOI("hospedajes");
        if ($("btn-voz-recomendar")) $("btn-voz-recomendar").click();
      } else if (ultimo.includes("grifo") || ultimo.includes("combustible") || ultimo.includes("gasolina")) {
        pintarRecomendacionesPOI("grifos");
        if ($("btn-voz-recomendar")) $("btn-voz-recomendar").click();
      } else if (ultimo.includes("pausar") || ultimo.includes("pausa")) {
        if (!pausado && $("btn-pausar")) $("btn-pausar").click();
      } else if (ultimo.includes("reanudar") || ultimo.includes("continuar")) {
        if (pausado && $("btn-pausar")) $("btn-pausar").click();
      } else if (ultimo.includes("finalizar") || ultimo.includes("terminar")) {
        if ($("btn-finalizar")) $("btn-finalizar").click();
      }
    };
    recognition.onend = () => {
      if (vozActiva) {
        try { recognition.start(); } catch (e) {}
      }
    };
    try {
      recognition.start();
      vozActiva = true;
      $("btn-voz-cmd").textContent = "🎙️ Activa";
      aviso("Voz activa: di 'Restaurante', 'Hotel', 'Grifo' o 'Estoy despierto'.");
    } catch (e) {}
  }

  if ($("btn-voz-cmd")) {
    $("btn-voz-cmd").addEventListener("click", alternarVozManosLibres);
  }

  async function cargarModelo() {
    if (faceLandmarker) return true;
    try {
      $("estado-cam").textContent = "Cargando detector facial…";
      const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14");
      const fileset = await vision.FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      faceLandmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numFaces: 1
      });
      return true;
    } catch (e) {
      $("estado-cam").textContent = "Sin conexión para cargar detector facial.";
      return false;
    }
  }

  function iniciarGrabacion() {
    if (leer("buho_grabarVideo") === "0" || !stream || typeof MediaRecorder === "undefined") return;
    try {
      chunksVideo = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunksVideo.push(e.data); };
      mediaRecorder.onstop = () => {
        if (chunksVideo.length > 0) {
          const blob = new Blob(chunksVideo, { type: "video/webm" });
          urlVideoGrabado = URL.createObjectURL(blob);
          if ($("caja-descarga-video") && $("link-descargar-video")) {
            $("link-descargar-video").href = urlVideoGrabado;
            $("caja-descarga-video").hidden = false;
          }
        }
      };
      mediaRecorder.start(1000);
    } catch (e) {}
  }

  function detenerGrabacion() {
    try {
      if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    } catch (e) {}
  }

  async function iniciarCamara() {
    vista("v-cal");
    $("err-permiso").hidden = true;
    $("btn-iniciar-ruta").disabled = true;
    $("chk-cam").className = "";
    $("chk-rostro").className = "";
    $("chk-luz").className = "";

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      video.srcObject = stream;
      await video.play();
      $("chk-cam").className = "ok";
      const okModelo = await cargarModelo();
      if (okModelo) bucleVision();
    } catch (e) {
      $("chk-cam").className = "mal";
      $("estado-cam").textContent = "Permiso de cámara denegado";
      $("err-permiso").hidden = false;
    }
  }

  function detenerCamara() {
    cancelAnimationFrame(rafId);
    detenerGrabacion();
    vozActiva = false;
    try { recognition && recognition.stop(); } catch (e) {}
    if (geoWatchId !== undefined && navigator.geolocation) {
      navigator.geolocation.clearWatch(geoWatchId);
    }
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    if (video) video.srcObject = null;
  }

  let ultimoVideoTime = -1;
  function bucleVision() {
    rafId = requestAnimationFrame(bucleVision);
    if (!faceLandmarker || !video || video.readyState < 2) return;
    if (video.currentTime === ultimoVideoTime) return;
    ultimoVideoTime = video.currentTime;

    const ahora = performance.now();
    const res = faceLandmarker.detectForVideo(video, ahora);
    const lm = res.faceLandmarks && res.faceLandmarks[0];
    const brillo = medirBrillo();

    const pocaLuz = modoIA && brillo < 45;
    video.classList.toggle("vision-nocturna", pocaLuz);
    if ($("tag-nocturno")) $("tag-nocturno").hidden = !pocaLuz;

    if (vistaActual === "v-cal") {
      const luzOk = brillo >= 30;
      const rostroOk = !!lm;
      if (rostroOk) pitchBase = calcularPitchRatio(lm);
      dibujarMalla(lm, rostroOk && luzOk ? "#22c55e" : "#f59e0b");
      $("chk-rostro").className = rostroOk ? "ok" : "mal";
      $("chk-luz").className = luzOk ? "ok" : "mal";
      $("guia-cal").classList.toggle("ok", rostroOk && luzOk);
      $("estado-cam").textContent = !rostroOk
        ? "Rostro no detectado, ajusta el encuadre"
        : !luzOk ? "Cabina demasiado oscura" : "Encuadre óptimo · Listo";
      $("btn-iniciar-ruta").disabled = !(rostroOk && luzOk);
      return;
    }

    if (vistaActual !== "v-mon" && vistaActual !== "v-alerta") return;

    if (pausado) {
      dibujarMalla(lm, "#94a3b8");
      $("estado-cam").textContent = "En pausa";
      return;
    }

    if (!lm) {
      dibujarMalla(null, "#ef4444");
      $("banner-rostro").hidden = false;
      $("m-ear").textContent = "—";
      $("m-pitch").textContent = "—";
      $("estado-cam").textContent = "Sin rostro";
      if (!tSinRostro) tSinRostro = ahora;
      if (ahora - tSinRostro >= ROSTRO_PERDIDO_MS && !avisoSinRostroDado) {
        avisoSinRostroDado = true;
        hablar("Cámara desalineada. No veo tu rostro.");
      }
      return;
    }

    $("banner-rostro").hidden = true;
    tSinRostro = 0;
    avisoSinRostroDado = false;

    const ear = calcularEAR(lm);
    const mar = calcularMAR(lm);
    const desviado = cabezaDesviada(lm);
    const pitchActual = calcularPitchRatio(lm);
    if (!pitchBase) pitchBase = pitchActual;
    const cabeceando = modoIA && ((pitchActual - pitchBase) > 0.085);

    const tsNow = Date.now();
    historialOjos60s.push({ t: tsNow, cerrado: ear < PERCLOS_UMBRAL_OJO ? 1 : 0 });
    historialOjos60s = historialOjos60s.filter((x) => tsNow - x.t <= 60000);
    const cerradosCount = historialOjos60s.reduce((acc, x) => acc + x.cerrado, 0);
    const perclosPct = historialOjos60s.length > 15 ? Math.round((cerradosCount / historialOjos60s.length) * 100) : 0;

    $("m-ear").textContent = ear.toFixed(2);
    $("m-perclos").textContent = modoIA ? (perclosPct + "%") : "N/A";
    $("m-pitch").textContent = !modoIA ? "Básico" : (cabeceando ? "Inclinado" : "Normal");

    const colorIA = (ear < EAR_UMBRAL || cabeceando) ? "#ef4444" : (desviado || (modoIA && mar > MAR_UMBRAL)) ? "#f59e0b" : "#22c55e";
    dibujarMalla(lm, colorIA);
    $("estado-cam").textContent = ear < EAR_UMBRAL
      ? "Ojos cerrados"
      : cabeceando ? "Cabeceo detectado"
      : desviado ? "Mirada desviada"
      : "Atento · EAR " + ear.toFixed(2);

    if (alertaActual && !alertaActual.simulada) {
      if (alertaActual.tipo === "micro" && ear >= EAR_UMBRAL) cerrarAlerta();
      if (alertaActual.tipo === "cabeceo" && !cabeceando) cerrarAlerta();
      if (alertaActual.tipo === "distraccion" && !desviado) cerrarAlerta();
      return;
    }

    // 1. Detección de microsueño (Activo en Modo IA y Modo Normal)
    if (ear < EAR_UMBRAL) {
      if (!tOjosCerrados) tOjosCerrados = ahora;
      if (ahora - tOjosCerrados >= MICRO_MS) {
        tOjosCerrados = 0;
        disparar("micro", false);
        return;
      }
    } else {
      tOjosCerrados = 0;
    }

    // Funciones exclusivas del Modo Copiloto IA
    if (modoIA) {
      if (cabeceando) {
        if (!tCabeceo) tCabeceo = ahora;
        if (ahora - tCabeceo >= CABECEO_MS) {
          tCabeceo = 0;
          disparar("cabeceo", false);
          return;
        }
      } else {
        tCabeceo = 0;
      }

      if (perclosPct >= 18 && tsNow - ultimoAvisoPerclos > 45000) {
        ultimoAvisoPerclos = tsNow;
        const rest = (poiData.restaurantes && poiData.restaurantes[0]) ? poiData.restaurantes[0].nombre : "un paradero cercano";
        hablar(`Fatiga ocular detectada. Copiloto IA te recomienda hacer una pausa en ${rest}.`);
        aviso(`🤖 PERCLOS ${perclosPct}%: pausa recomendada en ${rest}`);
      }

      if (mar > MAR_UMBRAL) {
        if (!tBostezo) tBostezo = ahora;
        if (ahora - tBostezo >= BOSTEZO_MS && !bostezoContado) {
          bostezoContado = true;
          ses.eventos.push({ t: Date.now(), tipo: "bostezo" });
          actualizarFatiga();
          const hace5Min = Date.now() - 5 * 60000;
          bostezosRecientes = bostezosRecientes.filter((t) => t >= hace5Min);
          bostezosRecientes.push(Date.now());
          if (bostezosRecientes.length >= 3) {
            bostezosRecientes = [];
            hablar("Detecté varios bostezos. Revisa los restaurantes o grifos recomendados en pantalla.");
            aviso("🤖 3 bostezos: revisa paradas cercanas.");
          }
        }
      } else {
        tBostezo = 0;
        bostezoContado = false;
      }
    }

    // Distracción lateral
    if (desviado) {
      if (!tDesvio) tDesvio = ahora;
      if (ahora - tDesvio >= DESVIO_MS) {
        tDesvio = 0;
        disparar("distraccion", false);
        return;
      }
    } else {
      tDesvio = 0;
    }
  }

  function iniciarTelemetriaGPS() {
    if (!navigator.geolocation) return;
    geoWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        const sp = pos.coords && typeof pos.coords.speed === "number" && pos.coords.speed >= 0
          ? Math.round(pos.coords.speed * 3.6)
          : 0;
        $("m-vel").textContent = sp;
        $("al-vel").textContent = sp;
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 2000 }
    );
  }

  async function iniciarSesion() {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    ses = { inicio: Date.now(), eventos: [] };
    alertaActual = null;
    pausado = false;
    guardarJSON("buho_rutaActual", { origen, destino, inicio: ses.inicio });
    guardar("buho_calibracion", String(ses.inicio));
    try { wakeLock = await navigator.wakeLock.request("screen"); } catch (e) {}

    vista("v-mon");
    iniciarGrabacion();
    iniciarTelemetriaGPS();

    if (modoIA && ruta && ruta.poi && ruta.poi.restaurantes && ruta.poi.restaurantes[0]) {
      hablar(`Copiloto IA iniciado hacia ${destino}. Primera parada sugerida: ${ruta.poi.restaurantes[0].nombre}.`);
    }

    clearInterval(tickId);
    tickId = setInterval(() => {
      if (pausado) return;
      const s = Math.floor((Date.now() - ses.inicio) / 1000);
      $("m-tiempo").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");

      if (modoIA && s >= 7200 && !avisoDescanso2hDado) {
        avisoDescanso2hDado = true;
        hablar("Llevas dos horas de conducción continua. Te recomendamos descansar en uno de los hospedajes o grifos cercanos.");
      }
    }, 500);

    actualizarFatiga();
  }

  const viajeTemp = () => ({ eventos: ses.eventos.map((e) => ({ h: new Date(e.t).getHours(), tipo: e.tipo })) });

  function actualizarFatiga() {
    const n = indiceFatiga(viajeTemp());
    $("barra-in").style.width = Math.max(n, 4) + "%";
    $("barra-in").style.background = n < 30 ? "var(--ok)" : n < 60 ? "var(--warn)" : "var(--danger)";
    $("barra").setAttribute("aria-valuenow", n);
    $("nivel-txt").textContent = n < 30 ? "Baja (" + n + "%)" : n < 60 ? "Moderada (" + n + "%)" : "Alta (" + n + "%)";
    $("m-alertas").textContent = ses.eventos.length;
    if (modoIA && n >= 50) {
      pintarRecomendacionesPOI("hospedajes");
      document.querySelectorAll("#tabs-copiloto button").forEach((b) =>
        b.classList.toggle("activo", b.dataset.poi === "hospedajes")
      );
    }
  }

  const TEXTOS = {
    micro: { t: "¡MANTENTE ALERTA!", s: "Cierre prolongado de ojos detectado", v: "Atención. Busca un lugar seguro para detenerte y descansar." },
    cabeceo: { t: "¡CABECEO DETECTADO!", s: "Inclinación vertical de cabeza por sueño", v: "Alerta de cabeceo. Detente en un lugar seguro inmediatamente." },
    distraccion: { t: "MIRA AL FRENTE", s: "Mirada sostenida fuera de la vía", v: "Atención al frente. Mantén tu mirada en la vía." },
  };

  function disparar(tipo, simulada) {
    if (alertaActual) return;
    if (!audioCtx) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
    alertaActual = { tipo, inicio: Date.now(), simulada: !!simulada };
    const x = TEXTOS[tipo] || TEXTOS.micro;
    $("al-titulo").textContent = x.t;
    $("al-sub").textContent = x.s;
    $("al-voz").textContent = "“" + x.v + "”";
    $("al-badge-sos").textContent = "Alerta inmediata";
    vista("v-alerta");

    let escMax = false;
    beep(true, false);
    clearInterval(beepId);
    beepId = setInterval(() => beep(true, escMax), 1000);
    if (navigator.vibrate) navigator.vibrate([350, 150, 350]);
    hablar(x.v);

    let segRestantes = 10;
    if ($("al-countdown")) $("al-countdown").textContent = `Escalado SOS automático en ${segRestantes} s si no respondes…`;
    clearInterval(sosTimerId);
    sosTimerId = setInterval(() => {
      segRestantes--;
      if (segRestantes > 0) {
        if ($("al-countdown")) $("al-countdown").textContent = `Escalado SOS automático en ${segRestantes} s si no respondes…`;
      } else {
        clearInterval(sosTimerId);
        escMax = true;
        $("al-badge-sos").textContent = "🚨 PROTOCOLO SOS ACTIVADO";
        if ($("al-countdown")) $("al-countdown").textContent = "Alarma máxima activa · Ubicación GPS lista para contacto de emergencia";
        hablar("Emergencia. Conductor sin respuesta. Detenga el vehículo.");
        if (simulada) setTimeout(cerrarAlerta, 2500);
      }
    }, 1000);
  }

  function cerrarAlerta() {
    if (!alertaActual) return;
    clearInterval(beepId);
    clearInterval(sosTimerId);
    try { speechSynthesis.cancel(); } catch (e) {}
    ses.eventos.push({ t: Date.now(), tipo: alertaActual.tipo });
    alertaActual = null;
    vista("v-mon");
    actualizarFatiga();
  }

  if ($("btn-pausar")) {
    $("btn-pausar").addEventListener("click", (e) => {
      pausado = !pausado;
      e.currentTarget.textContent = pausado ? "▶ Reanudar" : "⏸ Pausar";
      $("ind-cam-activa").textContent = pausado ? "⏸ Pausa" : "● En vivo";
      $("ind-cam-activa").className = pausado ? "tag tag-aviso" : "tag tag-ok";
      aviso(pausado ? "Detección pausada. La cámara sigue activa." : "Detección reanudada.");
    });
  }

  if ($("btn-captura")) {
    $("btn-captura").addEventListener("click", () => {
      if (!video || video.readyState < 2) return;
      const snap = document.createElement("canvas");
      snap.width = video.videoWidth || 640;
      snap.height = video.videoHeight || 480;
      const sctx = snap.getContext("2d");
      sctx.translate(snap.width, 0);
      sctx.scale(-1, 1);
      sctx.drawImage(video, 0, 0, snap.width, snap.height);
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.fillStyle = "rgba(10,14,24,0.78)";
      sctx.fillRect(10, snap.height - 38, snap.width - 20, 28);
      sctx.fillStyle = "#fff";
      sctx.font = "bold 12px sans-serif";
      sctx.fillText(`BÚHO · ${new Date().toLocaleString("es-PE")} · EAR ${$("m-ear").textContent}`, 16, snap.height - 19);
      const a = document.createElement("a");
      a.href = snap.toDataURL("image/jpeg", 0.9);
      a.download = "buho-evidencia-" + Date.now() + ".jpg";
      a.click();
      aviso("Evidencia fotográfica descargada.");
    });
  }

  if ($("btn-confirmar-alerta")) {
    $("btn-confirmar-alerta").addEventListener("click", cerrarAlerta);
  }

  $("chk-consent").addEventListener("change", (e) => {
    $("btn-consent-ok").disabled = !e.target.checked;
  });
  $("btn-consent-ok").addEventListener("click", () => {
    guardar("buho_consent", "1");
    iniciarCamara();
  });
  $("btn-reintentar-cam").addEventListener("click", iniciarCamara);
  $("btn-iniciar-ruta").addEventListener("click", iniciarSesion);
  $("btn-probar").addEventListener("click", () => disparar("micro", true));

  $("btn-finalizar").addEventListener("click", () => {
    clearInterval(tickId);
    clearInterval(beepId);
    clearInterval(sosTimerId);
    detenerCamara();
    try { wakeLock && wakeLock.release(); } catch (e) {}
    const fin = Date.now(), f = new Date(ses.inicio), dos = (n) => String(n).padStart(2, "0");
    const viaje = {
      id: String(ses.inicio),
      origen,
      destino,
      modo: modoIA ? "IA" : "Normal",
      fecha: f.getFullYear() + "-" + dos(f.getMonth() + 1) + "-" + dos(f.getDate()),
      horaInicio: dos(f.getHours()) + ":" + dos(f.getMinutes()),
      duracionMin: Math.max(1, Math.round((fin - ses.inicio) / 60000)),
      eventos: viajeTemp().eventos,
      muestra: false,
    };
    guardarViaje(viaje);
    quitar("buho_rutaActual");
    const c = conteos(viaje);
    const score = Math.max(0, 100 - indiceFatiga(viaje));
    $("res-sub").textContent = usuario + " · " + origen + " → " + destino + " (" + viaje.modo + ")";
    $("r-tiempo").textContent = fmtDuracion(viaje.duracionMin);
    $("r-total").textContent = viaje.eventos.length;
    $("r-micro").textContent = c.micro;
    $("r-bost").textContent = c.bostezo;
    $("r-dis").textContent = c.distraccion;
    if ($("r-seguridad")) $("r-seguridad").textContent = "Índice de conducción segura: " + score + " / 100";
    vista("v-resumen");
  });

  window.addEventListener("beforeunload", detenerCamara);

  if (leer("buho_consent") === "1") {
    iniciarCamara();
  } else {
    vista("v-consent");
  }
})();
