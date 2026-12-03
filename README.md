# BÚHO — Tu copiloto digital incansable

Landing Page oficial y **Aplicación Web Progresiva (PWA)** del proyecto **BÚHO**, sistema de detección temprana de somnolencia y distracción en conductores mediante visión artificial en navegador con cámara web convencional y alertas escalonadas.

## Información Académica
- **Universidad:** Universidad Peruana de Ciencias Aplicadas (UPC) — Facultad de Ingeniería
- **Curso:** HCI for UX Design (`1ASI0784`)
- **Ciclo / Sección:** `2026-20` · Sección `15398`
- **Docentes:** Silvia Adelma Campos Benites / Marco Antoni Mendoza Rodríguez
- **Equipo BÚHO:**
  - Anderson Joel Calisaya Mamani (`U20251E654`)
  - Cristian Alberto Condori Chara (`U20251F004`)
  - Luis Felipe Delgado Choñocca (`U20251E611`)
  - Josue Kerip De la Cruz Huaman (`U20251F028`)
  - Luis Elias Bellido Isidro (`U20251G006`)

## Enlaces de Diseño UX/UI (Figma)
- **Wireflow Diagrams:** [Ver en Figma](https://www.figma.com/design/4PU8HNQwsg0uBlPmPsdUYm/Sin-t%C3%ADtulo?node-id=0-1&t=8QtFVVXF7SSsvQpr-1)
- **Prototipo Interactivo:** [Ver en Figma](https://www.figma.com/design/aOCbZjoe7BdxFTgxPzazMA/Prototipo-de-BUHO?node-id=0-1&t=YXYy5a5cdmF1ODlB-1)

## Flujo del ecosistema unificado
```text
Landing (index.html) ── registro ──┬─► Probar demo Web ─► portal.html ─┬─► Conductor      (demo/)
                                   │                                    └─► Administrador  (dashboard/)
                                   └─► Probar App Móvil ─► modal de permisos ─► descarga apk/BUHO-Copiloto-Digital.apk
```
Los datos del registro se guardan en `localStorage` (`buho_registro_demo`) y precargan el login del demo web y del panel de administradores.

## Estructura del Repositorio
```text
├── index.html               # Landing + registro + elección Web / App móvil
├── portal.html              # Selector de perfil web: Conductor / Administrador de flota
├── css/styles.css, css/apk-modal.css
├── js/main.js, js/apk-descarga.js   # registro, flujo y modal de permiso del APK
├── apk/BUHO-Copiloto-Digital.apk    # instalador Android (oficial.apk original)
├── demo/                    # App web del conductor (PWA, Leaflet + OSM/CARTO + OSRM)
├── dashboard/               # Panel web de administradores (mapa real de la flota en Perú)
├── mobile-app/              # Código fuente de la app móvil (Capacitor) unificado
├── assets/, docs/, favicon.ico, .nojekyll
```


## Novedades del panel de empresa y la app web (v3)
- **Dashboard:** botón de modo claro/oscuro (☀/🌙, recuerda tu elección), campana de notificaciones, menú de cuenta, **Correo**, **Soporte**, **Manual** y asistente BÚHO — todos funcionales. Los enlaces "Ver todo", los banners y los indicadores llevan a su sección.
- **Búsqueda de conductores** en *Mis conductores* (nombre, ruta, placa o estado; atajo: tecla `/`).
- **Calendario interactivo:** al elegir un día se muestran sus viajes (pasados con resultado y puntaje; futuros como programados). Puntos rojos = día con alerta crítica.
- **Historial de viajes** (nueva sección del dashboard) y **"Mis viajes"** en la app web: horarios de salida/llegada, paradas, kilómetros, línea de tiempo de eventos y recomendación. Los datos se generan en `historial-datos.js` (idéntico en `dashboard/` y `demo/`), por lo que el mismo conductor ve los mismos viajes en ambos lados. Los viajes reales que guarda la app aparecen también en el dashboard (mismo dominio).

## Mapas (sin API key)
Todo el ecosistema usa Leaflet local + mosaicos CARTO (y OpenStreetMap como segundo intento) + rutas OSRM. Si los mosaicos no cargan, cada módulo cambia solo a un mapa SVG de respaldo. No hay ninguna dependencia de Google Maps.

## Información histórica de la estructura (versión anterior)

```text
├── index.html               # Landing Page principal (punto de entrada GitHub Pages)
├── favicon.ico              # Ícono del sitio
├── .nojekyll                # Desactiva Jekyll en GitHub Pages
├── README.md                # Documentación del proyecto
├── assets/images/           # Recursos gráficos de la Landing Page
├── css/styles.css           # Hoja de estilos de la Landing Page
├── js/main.js               # Interactividad de la Landing Page
├── docs/README.md           # Documentación técnica extendida
└── demo/                    # Aplicación Web Responsive e Instalable (PWA)
    ├── index.html           # Inicio de sesión (diseño dividido en escritorio / móvil)
    ├── inicio.html          # Panel principal del conductor (Dashboard)
    ├── monitoreo.html       # Consentimiento, calibración y monitoreo en vivo con IA
    ├── rutas.html           # Selección de rutas y registro de viajes
    ├── historial.html       # Analítica visual por hora y por mes
    ├── perfil.html          # Perfil, contactos de emergencia y ajustes conectados
    ├── style.css            # Diseño responsive (sidebar en PC / barra inferior en móvil)
    ├── datos.js             # Persistencia local y métricas de fatiga
    ├── app.js               # Lógica de navegación, perfil e instalación PWA
    ├── monitoreo.js         # Motor MediaPipe FaceLandmarker + alertas configurables
    ├── manifest.webmanifest # Manifiesto de aplicación web instalable (PWA)
    ├── sw.js                # Service Worker para soporte offline del shell
    └── images/              # Íconos de aplicación (192x192, 512x512) y recursos UI
```

## Cómo ejecutar e instalar como App (PWA)
1. **En local (VS Code):** Abre la carpeta del proyecto, inicia **Live Server** sobre `index.html` o `demo/index.html` (`http://127.0.0.1:5500`). *(Nota: la cámara y los módulos ES requieren `http://localhost` o `https://`, no `file://`.)*
2. **En GitHub Pages:** Sube el contenido del repositorio a GitHub y activa **Settings → Pages → Deploy from branch (`main` / `/root`)**.
3. **Instalar en formato App:** Al abrir `demo/index.html` en Chrome, Edge o Safari móvil, pulsa **«Instalar aplicación»** (o *Agregar a pantalla de inicio*) para ejecutar BÚHO en ventana independiente como aplicación nativa.


## Ajustes de navegación y herramientas (diciembre 2026)
- Accesibilidad del dashboard reubicada en el menú lateral.
- La app web del conductor incorpora un acceso compacto **Más** en la navegación inferior, que agrupa Mensajería, Manual, Soporte y Asistente BÚHO en un panel único.
- Las consultas y mensajes de demostración se guardan localmente en el navegador.
