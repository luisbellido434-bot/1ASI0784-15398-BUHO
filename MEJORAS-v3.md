# BÚHO v3 — funcionalidades adicionales

Se incorporaron mejoras de funcionalidad, accesibilidad y personalización:

1. Foto de perfil
   - Cambiar foto desde el dispositivo.
   - Redimensionamiento automático para reducir el almacenamiento.
   - Restablecer foto predeterminada.
   - Persistencia local.

2. Acciones para contacto de emergencia
   - Botón para llamar al contacto guardado.
   - Compartir/copiar los datos del contacto.

3. Accesibilidad
   - Tamaño de texto normal, grande y extra grande.
   - Alto contraste.
   - Reducción de animaciones.
   - Preferencias persistentes y aplicadas en las distintas pantallas.

4. Datos y privacidad
   - Exportar datos locales de BÚHO a JSON.
   - Importar una copia de datos compatible.
   - Restablecer preferencias sin borrar el perfil ni el historial.
   - Validación básica del formato de importación.

5. Compatibilidad
   - Mantiene la arquitectura existente de BÚHO, PWA y almacenamiento local.
   - No requiere servidor para estas funciones adicionales.


## Funcionalidades adicionales v4
- Centro de soporte con FAQ, búsqueda y creación/consulta local de tickets.
- Manual de usuario ampliado con búsqueda y secciones de mensajería, soporte y accesibilidad.
- Mensajería del dashboard mejorada: búsqueda, mensajes leídos/no leídos, eliminación de enviados, plantillas rápidas y contador de caracteres.
- Accesibilidad completa en el dashboard: tamaño de texto, alto contraste, reducción de movimiento, subrayado de enlaces y foco visible, con persistencia local.


## v5 — fondos reales, autoajuste, accesibilidad total y Centro de ayuda
**Fondos de inicio de sesión (todas las cuentas)**
- Se reemplazaron los degradados por fotografías reales de carretera (fotogramas de `mobile-app/video/video.mp4`) en: panel de empresa (`dashboard/images/bg-login-real*.jpg`, `bg-panel-empresa-real.jpg`), app web del conductor (`demo/images/bg-login-app-real*.jpg`, `bg-login-hero-real.jpg`), app móvil (`mobile-app/images/bg-login-movil-real*.jpg`) y portal (`assets/images/bg-portal-real.jpg`). Hay variante oscura para el modo noche.
- Para usar otras fotos, reemplaza esos archivos conservando el nombre (recomendado: 1920×1080 JPG para escritorio, 900×1600 para móvil).
- Autoajuste: `min-height:100dvh`, `width:100%`, `background-size:cover` + color de respaldo en `html`, de modo que no queden franjas vacías con zoom al 25 %, 50 % o 67 %, ni en pantallas ultra anchas.

**Accesibilidad unificada (`a11y.js`)**
- Botón ♿ flotante (o atajo Alt + A) en TODAS las pantallas, incluido el inicio de sesión; enlace «Saltar al contenido».
- Tamaño de texto (normal/grande/extra/máximo) que escala realmente toda la interfaz (rem), alto contraste real (tokens de color, sin imágenes), fuente legible, espaciado de texto, cursor grande, reducir animaciones (respeta la preferencia del sistema), subrayar enlaces, foco reforzado y lectura en voz alta (pantalla o texto seleccionado, con velocidad).
- Compatible con las claves anteriores (`buho_tamanoTexto`, `buho_altoContraste`, `buho_reducirMovimiento`) y con el diálogo de Perfil; migra la configuración antigua del dashboard.

**Centro de ayuda (`ayuda.js`) — dashboard y app web/móvil**
- Mensajería inteligente: clasificación automática (emergencia, somnolencia, descanso, ruta, mantenimiento, administrativo), prioridad, filtros, búsqueda, respuestas sugeridas, plantillas, «Mejorar redacción», dictado por voz, lectura en voz alta y asistente. El buzón del dashboard y el de la app del conductor se comunican cuando se abren en el mismo navegador (sin servidor). Son reglas locales, no IA externa.
- Soporte: preguntas frecuentes por tema con búsqueda y votos, tickets con categoría/prioridad/notas/estado, diagnóstico técnico copiable o descargable y números de emergencia de Perú (105, 116, 106).
- Manual: índice, búsqueda con resaltado, progreso de lectura, lectura en voz alta y descarga en .txt.

**Correcciones**
- `mobile-app/app.js`: el botón «Más» llamaba a `abrirCentroHerramientas()` sin definirla, lo que detenía el script en Inicio/Rutas/Historial/Perfil. Ahora abre el Centro de herramientas.
- `demo/mapa-real.js`: error al hacer clic cuando el buscador del mapa no existía.
- `portal.html`: `viewBox` inválido en un símbolo SVG.
- Service worker de la app web actualizado (caché v7).

> Los módulos `a11y.js` y `ayuda.js` están copiados en la raíz, `demo/`, `mobile-app/` y `dashboard/` (el APK solo empaqueta `mobile-app/`). Si cambias uno, copia el cambio a las demás carpetas. El APK incluido (`apk/`) es el compilado anterior: hay que regenerarlo para que incluya estos cambios.
