# App móvil BÚHO (código fuente del APK)

Esta carpeta es el código web que empaqueta el APK (Capacitor, `appId: pe.buho.app`).
Ya incluye la paleta unificada del ecosistema y el mapa real con Leaflet + CARTO/OpenStreetMap + OSRM (sin API key, sin Google Maps).

> El archivo `apk/BUHO-Copiloto-Digital.apk` de la raíz es tu `oficial.apk` **original, sin tocar**.
> Para que el APK refleje los cambios de esta carpeta hay que reconstruirlo:

```bash
# desde una carpeta con Node.js, Android Studio y el proyecto Capacitor (carpeta android/)
mkdir -p www && cp -r mobile-app/* www/ && rm www/README-APK.md
npx cap sync android
cd android && ./gradlew assembleRelease     # o Build > Generate Signed Bundle / APK en Android Studio
# firma el APK con tu keystore y reemplaza apk/BUHO-Copiloto-Digital.apk
```

Permisos que declara el APK actual: CAMERA, ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION, INTERNET, VIBRATE, WAKE_LOCK.
