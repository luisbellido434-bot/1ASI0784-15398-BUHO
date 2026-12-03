// ===== BÚHO · Almacenamiento, Tema, Rutas y Recomendaciones IA =====

(function initTema() {
  try {
    let saved = localStorage.getItem("buho_tema");
    if (saved === "oscuro") saved = "dark"; else if (saved === "claro") saved = "light";
    const preferDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const tema = saved || (preferDark ? "dark" : "light");
    document.documentElement.dataset.theme = tema;
  } catch (e) {}
})();

const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const quitar = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
const leerJSON = (k, defecto) => { try { return JSON.parse(localStorage.getItem(k)) ?? defecto; } catch (e) { return defecto; } };
const guardarJSON = (k, v) => guardar(k, JSON.stringify(v));

function obtenerTema() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function aplicarTema(tema) {
  const t = tema === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = t;
  guardar("buho_tema", t);
  document.querySelectorAll("[data-tema-btn]").forEach((btn) => {
    btn.setAttribute("aria-label", t === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
    btn.innerHTML = t === "dark"
      ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
      : '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  });
  const sw = document.getElementById("sw-tema");
  if (sw) sw.classList.toggle("on", t === "dark");
}

function alternarTema() {
  aplicarTema(obtenerTema() === "dark" ? "light" : "dark");
}

// --- Rutas con Recomendaciones Inteligentes (Restaurantes, Hospedajes, Grifos) ---
const RUTAS_BASE = [
  {
    id: "r1",
    origen: "Ayacucho",
    destino: "Callao",
    km: 580,
    duracion: "9 h 30 min",
    riesgo: "alto",
    entorno: "Sierra · Curvas",
    paradas: ["Peaje Huaytará", "Grifo Pisco Km 235", "Peaje Chilca"],
    poi: {
      restaurantes: [
        { nombre: "Restaurante El Mirador de Huaytará", detalle: "Km 118 · Caldos y menú ejecutivo · Estacionamiento amplio", query: "restaurante+huaytara+via+los+libertadores" },
        { nombre: "Paradero Gastronómico San Clemente", detalle: "Km 232 · Comida criolla 24h · Zona iluminada", query: "restaurante+san+clemente+pisco" }
      ],
      hospedajes: [
        { nombre: "Hotel Ruta del Sur Pisco", detalle: "Km 235 · Habitaciones por horas o noche · Cochera vigilada", query: "hotel+san+clemente+pisco" },
        { nombre: "Hospedaje El Descanso Cañete", detalle: "Km 144 Panamericana Sur · Ideal pausa de sueño", query: "hospedaje+canete+panamericana+sur" }
      ],
      grifos: [
        { nombre: "Estación Primax Pisco Km 235", detalle: "Combustible + Minimarket 24h + Baños + Café", query: "grifo+primax+pisco" },
        { nombre: "Grifo Repsol Chilca Km 62", detalle: "Zona de descanso camiones/buses · Aire y agua", query: "grifo+repsol+chilca" }
      ]
    }
  },
  {
    id: "r2",
    origen: "Lima",
    destino: "Ica",
    km: 305,
    duracion: "4 h 20 min",
    riesgo: "bajo",
    entorno: "Costa · Panamericana",
    paradas: ["Boulevard Asia Km 97", "Peaje Chincha"],
    poi: {
      restaurantes: [
        { nombre: "Paradero El Piloto – Chincha", detalle: "Km 198 · Desayunos y almuerzos rápidos · Parqueo", query: "restaurante+chincha+panamericana+sur" },
        { nombre: "Zona Gastronómica Boulevard Asia", detalle: "Km 97.5 · Café, restaurantes y descanso seguro", query: "boulevard+de+asia+restaurantes" }
      ],
      hospedajes: [
        { nombre: "Hotel Hacienda San Juan Ica", detalle: "Ingreso a Ica · Descanso confortable con cochera", query: "hotel+ica+panamericana+sur" },
        { nombre: "Hospedaje Costa Sur Chincha", detalle: "Km 201 · Tarifas para transportistas", query: "hotel+chincha+alta" }
      ],
      grifos: [
        { nombre: "Estación Petroperú / Primax Asia Km 97", detalle: "Tienda Listo 24h · Café espresso para alerta", query: "grifo+primax+asia+km+97" },
        { nombre: "Grifo Pecsa Villacurí Km 275", detalle: "Abierto 24h · Zona amplia de estacionamiento", query: "grifo+villacuri+ica" }
      ]
    }
  },
  {
    id: "r3",
    origen: "Lima",
    destino: "Chiclayo",
    km: 770,
    duracion: "11 h",
    riesgo: "medio",
    entorno: "Costa Norte · Rectas largas",
    paradas: ["Peaje Huacho", "Terminal Chimbote", "Peaje Chicama"],
    poi: {
      restaurantes: [
        { nombre: "Paradero Norteño Huacho", detalle: "Km 148 · Ceviche, menús y café cargado", query: "restaurante+huacho+panamericana+norte" },
        { nombre: "Restaurante El Puerto – Chimbote", detalle: "Km 425 · Atención rápida en ruta", query: "restaurante+chimbote+panamericana+norte" }
      ],
      hospedajes: [
        { nombre: "Hotel Gran Sipán Chiclayo", detalle: "Centro / salida norte · Cochera privada", query: "hotel+chiclayo+cochera" },
        { nombre: "Hospedaje Ruta Norte Trujillo", detalle: "Km 560 · Descanso nocturno seguro", query: "hotel+trujillo+panamericana+norte" }
      ],
      grifos: [
        { nombre: "Grifo Primax Huacho Km 150", detalle: "24 horas · Minimarket + zona de estiramiento", query: "grifo+primax+huacho" },
        { nombre: "Estación Repsol Virú Km 512", detalle: "Combustible, duchas y cafetería 24h", query: "grifo+repsol+viru" }
      ]
    }
  },
  {
    id: "r4",
    origen: "Lima",
    destino: "Ayacucho",
    km: 570,
    duracion: "9 h 30 min",
    riesgo: "alto",
    entorno: "Sierra · Ascenso",
    paradas: ["Peaje Punta Negra", "Paradero San Clemente", "Abra Apacheta"],
    poi: {
      restaurantes: [
        { nombre: "Paradero San Clemente Km 232", detalle: "Antes del ascenso · Comida caliente y mate de coca", query: "restaurante+san+clemente+pisco" },
        { nombre: "Recreo Campestre Rumichaca", detalle: "Tramo sierra · Sopas calientes contra el frío", query: "restaurante+rumichaca+huancavelica" }
      ],
      hospedajes: [
        { nombre: "Hotel Santa Rosa Ayacucho", detalle: "Llegada a Huamanga · Cochera techada", query: "hotel+ayacucho+cochera" },
        { nombre: "Hospedaje Los Libertadores Pisco", detalle: "Km 234 · Ideal antes de subir de noche", query: "hospedaje+san+clemente+pisco" }
      ],
      grifos: [
        { nombre: "Grifo Primax Punta Negra Km 45", detalle: "Último punto grande antes de salir de Lima", query: "grifo+punta+negra+panamericana+sur" },
        { nombre: "Estación San Clemente Km 233", detalle: "Revisión de frenos, aire y abastecimiento", query: "grifo+san+clemente+pisco" }
      ]
    }
  }
];

const POI_GENERICO = {
  restaurantes: [
    { nombre: "Restaurantes y paraderos abiertos ahora", detalle: "Búsqueda GPS en tiempo real cerca de tu unidad", query: "restaurante+abierto+cerca+de+mi" },
    { nombre: "Cafeterías y menús en carretera", detalle: "Ideal para pausa activa de 15 minutos", query: "cafeteria+o+restaurante+en+carretera" }
  ],
  hospedajes: [
    { nombre: "Hospedajes y hoteles con cochera cercanos", detalle: "Pausa de sueño segura en tu ubicación actual", query: "hotel+o+hospedaje+con+cochera+cerca" },
    { nombre: "Alojamientos 24 horas en ruta", detalle: "Descanso inmediato si la fatiga es alta", query: "hospedaje+24+horas+cerca" }
  ],
  grifos: [
    { nombre: "Grifos y estaciones de servicio 24h", detalle: "Combustible, baños y minimarket cercano", query: "grifo+estacion+de+servicio+24+horas" },
    { nombre: "Peajes y zonas seguras de estacionamiento", detalle: "Punto iluminado para detenerte", query: "estacion+de+servicio+primax+o+repsol" }
  ]
};

function obtenerRutas() {
  const custom = leerJSON("buho_rutasCustom", []);
  return [...custom, ...RUTAS_BASE];
}

function agregarRutaCustom(ruta) {
  const custom = leerJSON("buho_rutasCustom", []);
  custom.unshift({
    ...ruta,
    id: "c_" + Date.now(),
    custom: true,
    entorno: ruta.riesgo === "alto" ? "Sierra / Nocturna" : "Carretera Interprovincial",
    paradas: ["Estación Km 80", "Peaje Intermedio"],
    poi: POI_GENERICO
  });
  guardarJSON("buho_rutasCustom", custom);
}

function eliminarRutaCustom(id) {
  const custom = leerJSON("buho_rutasCustom", []).filter((r) => r.id !== id);
  guardarJSON("buho_rutasCustom", custom);
}

// --- Datos referenciales ---
const ev = (h, tipo) => ({ h, tipo });
const MUESTRA = [
  { id: "m1", origen: "Lima",     destino: "Chiclayo", fecha: "2026-11-17", horaInicio: "06:30", duracionMin: 540, eventos: [ev(8,"bostezo"), ev(9,"bostezo"), ev(11,"micro"), ev(14,"micro"), ev(14,"distraccion")] },
  { id: "m2", origen: "Lima",     destino: "Ayacucho", fecha: "2026-11-12", horaInicio: "07:00", duracionMin: 480, eventos: [ev(10,"bostezo"), ev(13,"micro"), ev(14,"bostezo")] },
  { id: "m3", origen: "Ayacucho", destino: "Callao",   fecha: "2026-11-05", horaInicio: "05:30", duracionMin: 600, eventos: [ev(7,"bostezo"), ev(9,"micro"), ev(12,"distraccion"), ev(14,"micro"), ev(15,"bostezo")] },
  { id: "m4", origen: "Lima",     destino: "Ica",      fecha: "2026-10-21", horaInicio: "14:00", duracionMin: 260, eventos: [ev(15,"micro"), ev(16,"bostezo")] },
].map((v) => ({ ...v, muestra: true }));

function todosLosViajes() {
  const reales = leerJSON("buho_viajes", []);
  const incluirMuestra = leer("buho_incluirMuestra") !== "0";
  const lista = incluirMuestra ? [...reales, ...MUESTRA] : [...reales];
  return lista.sort((a, b) => (b.fecha + b.horaInicio).localeCompare(a.fecha + a.horaInicio));
}

function guardarViaje(v) {
  const reales = leerJSON("buho_viajes", []);
  reales.unshift(v);
  guardarJSON("buho_viajes", reales.slice(0, 100));
}

function conteos(v) {
  const c = { micro: 0, bostezo: 0, distraccion: 0 };
  (v.eventos || []).forEach((e) => {
    if (e.tipo === "cabeceo") c.micro++;
    else if (c[e.tipo] !== undefined) c[e.tipo]++;
  });
  return c;
}

function indiceFatiga(v) {
  const c = conteos(v);
  return Math.min(100, c.micro * 30 + c.bostezo * 12 + c.distraccion * 8);
}

function nivelIdx(v) {
  if (!v) return 0;
  const n = indiceFatiga(v);
  return n < 30 ? 0 : n < 60 ? 1 : 2;
}

function fmtDuracion(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? h + " h" + (m ? " " + m + " min" : "") : m + " min";
}

function fmtFecha(iso) {
  const t = new Date(iso + "T12:00:00").toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short" });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const perfil = () => leerJSON("buho_perfil", {});

function mapaSVG(coordsTexto) {
  return '<svg viewBox="0 0 380 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<g stroke="var(--map-road)" stroke-width="8"><path d="M0 40h380M0 105h380M70 0v150M190 0v150M300 0v150"/></g>' +
    '<path d="M70 105H190V40H300" fill="none" stroke="var(--navy)" stroke-width="4" stroke-dasharray="8 6"/>' +
    '<circle cx="70" cy="105" r="7" fill="var(--ok)"/><circle cx="300" cy="40" r="7" fill="var(--danger)"/></svg>' +
    (coordsTexto ? `<span class="mapa-badge">${coordsTexto}</span>` : "");
}
