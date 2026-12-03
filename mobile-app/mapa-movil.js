// ===== BÚHO móvil · mapa real =====
// Leaflet + CARTO Basemaps (con API key) + OpenStreetMap (respaldo) + OSRM.
// Respaldo automático: si Leaflet o los mosaicos fallan, se muestra el mapa SVG esquemático (mapaSVG).
(function () {
  const CARTO_API_KEY = "cb1_5k3q_1_202e5d18ceb699cadbc440ac";
  const TILES_CLARO = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=cb1_5k3q_1_202e5d18ceb699cadbc440ac";
  const TILES_OSCURO = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=cb1_5k3q_1_202e5d18ceb699cadbc440ac";
  const TILES_OSM = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';
  const OSRM = "https://router.project-osrm.org/route/v1/driving/";

  function coordsDeRuta(r) {
    const n = String((r && r.coords) || "").match(/-?\d+(?:\.\d+)?/g);
    if (!n || n.length < 4) return null;
    const v = n.map(Number);
    return { o: [v[0], v[1]], d: [v[2], v[3]] };
  }

  window.renderizarMapaMovil = function (contenedor, ruta) {
    if (!contenedor) return;
    const respaldo = (txt) => { contenedor.classList.remove("mapa-real"); contenedor.innerHTML = mapaSVG(txt || (ruta ? ruta.origen + " → " + ruta.destino : "Lima · Ruta lista")); };
    if (typeof L === "undefined") return respaldo();

    contenedor.classList.add("mapa-real");
    contenedor.innerHTML = '<div class="mapa-leaflet"></div><button type="button" class="mapa-gps-btn">Mi GPS</button><span class="mapa-badge mapa-badge-real">Cargando mapa…</span>';
    const badge = contenedor.querySelector(".mapa-badge");
    const oscuro = document.documentElement.dataset.theme === "dark";

    let mapa;
    try { mapa = L.map(contenedor.querySelector(".mapa-leaflet"), { zoomControl: true, minZoom: 4 }).setView([-12.0464, -77.0428], 11); }
    catch (e) { return respaldo(); }

    // Mosaicos: CARTO → OSM → SVG
    let capa = null, fase = 0, errores = 0, caido = false;
    const poner = (url, o) => {
      if (capa) mapa.removeLayer(capa);
      errores = 0;
      capa = L.tileLayer(url, Object.assign({ maxZoom: 18, attribution: ATTR }, o || {}));
      capa.on("tileerror", () => {
        if (caido || ++errores < 4) return;
        if (fase === 0) { fase = 1; poner(TILES_OSM); }
        else { caido = true; try { mapa.stop(); capa.off(); mapa.off(); } catch (e) {} setTimeout(() => { try { mapa.remove(); } catch (e) {} respaldo(); }, 400); }
      });
      capa.addTo(mapa);
    };
    poner(oscuro ? TILES_OSCURO : TILES_CLARO, { subdomains: "abcd" });

    const pin = (clase) => L.divIcon({ className: "", html: '<span class="mapa-pin ' + clase + '"></span>', iconSize: [16, 16], iconAnchor: [8, 8] });
    let yo = null;

    // Ruta elegida (carretera real por OSRM)
    const c = coordsDeRuta(ruta);
    if (c) {
      L.marker(c.o, { icon: pin("pin-o") }).addTo(mapa).bindTooltip(ruta.origen);
      L.marker(c.d, { icon: pin("pin-d") }).addTo(mapa).bindTooltip(ruta.destino);
      const recta = L.polyline([c.o, c.d], { color: oscuro ? "#7e88ff" : "#26275f", weight: 4, dashArray: "8 8" }).addTo(mapa);
      mapa.fitBounds(recta.getBounds(), { padding: [28, 28] });
      badge.textContent = ruta.origen + " → " + ruta.destino;
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 10000);
      fetch(OSRM + c.o[1] + "," + c.o[0] + ";" + c.d[1] + "," + c.d[0] + "?overview=simplified&geometries=geojson", { signal: ctrl.signal })
        .then((r) => r.json())
        .then((j) => {
          clearTimeout(t);
          const g = j.routes && j.routes[0] && j.routes[0].geometry.coordinates;
          if (caido || !g || g.length < 2) return;
          recta.setLatLngs(g.map((p) => [p[1], p[0]])).setStyle({ dashArray: null, weight: 5 });
          if (!yo && !caido) mapa.fitBounds(recta.getBounds(), { padding: [28, 28] });
        })
        .catch(() => {});
    } else {
      badge.textContent = "Lima · Ruta lista";
    }

    // GPS del dispositivo
    function ubicar(centrar) {
      if (!navigator.geolocation) { badge.textContent = "GPS no disponible"; return; }
      badge.textContent = "Ubicando GPS…";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (caido) return;
          const ll = [pos.coords.latitude, pos.coords.longitude];
          if (yo) yo.setLatLng(ll); else yo = L.marker(ll, { icon: pin("pin-yo") }).addTo(mapa).bindTooltip("Tú");
          if (centrar && !caido) mapa.setView(ll, 13);
          badge.textContent = "GPS activo · " + ll[0].toFixed(4) + ", " + ll[1].toFixed(4);
        },
        () => { badge.textContent = ruta ? ruta.origen + " → " + ruta.destino : "GPS sin permiso · Lima"; },
        { timeout: 8000, enableHighAccuracy: true }
      );
    }
    contenedor.querySelector(".mapa-gps-btn").addEventListener("click", () => ubicar(true));
    ubicar(!c);
    setTimeout(() => { if (!caido) mapa.invalidateSize(); }, 120);
  };
})();
