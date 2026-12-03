// ===== BÚHO · Descarga del APK con permiso explícito del usuario =====
// Compartido por la landing (index.html) y el portal (portal.html).
// Cualquier elemento con id="btn-abrir-permiso-apk" o [data-abrir-apk] abre el modal.
(function () {
  const base = new URL(".", document.currentScript.src).href;           // .../js/
  const RUTA_APK = new URL("../apk/BUHO-Copiloto-Digital.apk", base).href;
  const NOMBRE_APK = "BUHO-Copiloto-Digital.apk";

  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = new URL("../css/apk-modal.css", base).href;
  document.head.appendChild(css);

  const dlg = document.createElement("dialog");
  dlg.className = "modal-apk";
  dlg.id = "dlg-permiso-apk";
  dlg.setAttribute("aria-labelledby", "t-modal-apk");
  dlg.innerHTML = `
    <div class="modal-apk-cab">
      <span class="modal-apk-tag">Android · APK oficial</span>
      <button type="button" class="modal-apk-cerrar" id="apk-cerrar" aria-label="Cerrar ventana">✕</button>
    </div>
    <h2 id="t-modal-apk">Permiso para descargar BÚHO Móvil</h2>
    <p class="modal-apk-desc">Vas a descargar el instalador de Android <strong>${NOMBRE_APK}</strong> (≈ 10 MB). Antes de continuar, revisa qué permisos usará la aplicación:</p>
    <div class="modal-apk-permisos">
      <h3>Permisos que solicita la app</h3>
      <ul>
        <li><span class="pico">📷</span><span><strong>Cámara:</strong> detecta parpadeo y bostezos en tu dispositivo. El video se procesa localmente y no se sube a servidores.</span></li>
        <li><span class="pico">📍</span><span><strong>Ubicación (GPS):</strong> muestra tu posición y tu ruta en el mapa.</span></li>
        <li><span class="pico">🔔</span><span><strong>Vibración y pantalla activa:</strong> avisos de alerta y evitar que el teléfono se bloquee en ruta.</span></li>
        <li><span class="pico">🌐</span><span><strong>Internet:</strong> solo para cargar el mapa y el cálculo de rutas.</span></li>
      </ul>
    </div>
    <p class="modal-apk-aviso" id="apk-aviso">Al abrir el archivo, Android te pedirá <em>“Permitir desde esta fuente”</em>, porque la app no se instala desde Google Play.</p>
    <label class="modal-apk-check" for="apk-chk">
      <input type="checkbox" id="apk-chk">
      <span>Autorizo la descarga del archivo <strong>.apk</strong> y acepto el uso de cámara y GPS por parte de la app.</span>
    </label>
    <div class="modal-apk-botones">
      <button type="button" class="modal-apk-cancelar" id="apk-cancelar">Cancelar</button>
      <button type="button" class="modal-apk-ok" id="apk-ok" disabled>Autorizar y descargar</button>
    </div>
    <p class="modal-apk-estado" id="apk-estado" aria-live="polite"></p>`;
  document.body.appendChild(dlg);

  const $ = (id) => dlg.querySelector("#" + id);
  const chk = $("apk-chk"), ok = $("apk-ok"), estado = $("apk-estado");

  function abrir() {
    chk.checked = false; ok.disabled = true; estado.textContent = ""; estado.className = "modal-apk-estado";
    if (!/Android/i.test(navigator.userAgent)) {
      $("apk-aviso").innerHTML = "Estás en un equipo que no es Android: puedes descargar el archivo y pasarlo a tu celular (cable, WhatsApp Web o Drive) para instalarlo. Allí Android pedirá <em>“Permitir desde esta fuente”</em>.";
    }
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  const cerrar = () => (dlg.close ? dlg.close() : dlg.removeAttribute("open"));

  document.addEventListener("click", (e) => {
    if (e.target.closest("#btn-abrir-permiso-apk, [data-abrir-apk]")) { e.preventDefault(); abrir(); }
  });
  $("apk-cerrar").addEventListener("click", cerrar);
  $("apk-cancelar").addEventListener("click", cerrar);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) cerrar(); });
  chk.addEventListener("change", () => { ok.disabled = !chk.checked; });

  ok.addEventListener("click", async () => {
    if (!chk.checked) return;
    // Comprobamos que el archivo exista antes de descargar (solo en http/https)
    if (/^https?:$/.test(location.protocol)) {
      try {
        const r = await fetch(RUTA_APK, { method: "HEAD", cache: "no-store" });
        if (!r.ok) throw new Error("404");
      } catch (err) {
        estado.className = "modal-apk-estado error";
        estado.textContent = "No se encontró apk/" + NOMBRE_APK + " en el servidor. Verifica que la carpeta apk/ esté publicada.";
        return;
      }
    }
    try { localStorage.setItem("buho_permiso_apk", new Date().toISOString()); } catch (err) {}
    const a = document.createElement("a");
    a.href = RUTA_APK; a.download = NOMBRE_APK;
    document.body.appendChild(a); a.click(); a.remove();
    estado.className = "modal-apk-estado";
    estado.innerHTML = "✅ <strong>Descarga iniciada.</strong> Abre el archivo en tu Android y acepta <em>“Permitir desde esta fuente”</em> para instalar.";
  });
})();
