// ===== BÚHO · Historial de viajes realista (generado de forma determinista) =====
// Mismo archivo en dashboard/ y demo/: ambos muestran los mismos viajes para el mismo conductor.
(function (g) {
  const RT = {
    "Lima>Chiclayo": { km: 770, via: "PE-1N Panam. Norte", p: [["Huacho", 148], ["Barranca", 193], ["Casma", 370], ["Chimbote", 420], ["Trujillo", 560], ["Pacasmayo", 650]] },
    "Lima>Ica": { km: 305, via: "PE-1S Panam. Sur", p: [["Cañete", 144], ["Chincha", 200], ["Pisco", 235]] },
    "Lima>Ayacucho": { km: 570, via: "PE-22 / PE-3S", p: [["Chosica", 40], ["San Mateo", 96], ["La Oroya", 176], ["Jauja", 260], ["Huancayo", 310], ["Izcuchaca", 420]] },
    "Ayacucho>Callao": { km: 580, via: "PE-3S / PE-22", p: [["Izcuchaca", 150], ["Huancayo", 260], ["Jauja", 310], ["La Oroya", 395], ["San Mateo", 475], ["Chosica", 530]] },
  };
  const FLOTA = [
    ["Luis Quispe", "Lima>Chiclayo", "06:00", .16, "BQT-482"], ["Marco Ríos", "Lima>Ica", "08:30", .1, "AWM-305"],
    ["Rosa Huamán", "Lima>Ayacucho", "04:15", .12, "CKD-771"], ["Carlos Vega", "Ayacucho>Callao", "05:00", .06, "BHP-218"],
    ["Elena Soto", "Lima>Chiclayo", "10:00", .05, "DLF-640"], ["Jorge Paz", "Lima>Ica", "09:00", .05, "AGV-912"],
    ["Ana Cruz", "Lima>Ayacucho", "11:30", .04, "CRT-153"], ["Pedro Lara", "Lima>Ica", "14:00", .08, "BMN-807"],
  ];
  const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const hm = (min) => pad(Math.floor(min / 60) % 24) + ":" + pad(min % 60);

  function viaje(conductor, placa, ruta, fecha, ini, prop) {
    const [o, d] = ruta.split(">"), R = RT[ruta], r = rng(hash(conductor + fecha + ruta));
    const vel = 66 + r() * 14; // km/h de crucero
    const drive = Math.round(R.km / vel * 60), eventos = [], paradas = [];
    let t = 0, rec = 0, s = 0, km = 0, pi = 0;
    const min0 = +ini.slice(0, 2) * 60 + +ini.slice(3);
    while (km < R.km) {
      const paso = Math.min(10, (R.km - km) / vel * 60); // minutos de conducción de este paso
      km += vel * paso / 60; t += paso; s += paso; rec += paso;
      const hr = Math.floor((min0 + t) / 60) % 24;
      const circ = (hr >= 2 && hr <= 5) ? 2 : (hr >= 13 && hr <= 15) ? 1.7 : hr >= 22 || hr < 2 ? 1.4 : .7;
      if (r() < prop * (.3 + s / 150) * circ * .55 && s > 40) {
        const x = r(), tipo = s > 190 && x < .4 ? "micro" : x < .38 ? "micro" : x < .75 ? "bostezo" : "distraccion";
        eventos.push({ h: hr, m: Math.floor((min0 + t) % 60), tipo, km: Math.round(km) });
      }
      const sig = R.p[pi];
      if (sig && km >= sig[1]) {
        pi++;
        if (s > 150 || r() < .35) { const dur = 15 + Math.round(r() * 20); paradas.push({ lugar: sig[0], km: sig[1], min: dur }); t += dur; s = 0; }
      }
    }
    const pausa = paradas.reduce((a, p) => a + p.min, 0), dur = Math.round(t);
    return { id: "v" + hash(conductor + fecha + ruta).toString(36), conductor, placa, origen: o, destino: d, fecha, horaInicio: ini, horaFin: hm(min0 + dur),
      llegaDiaSig: min0 + dur >= 1440, duracionMin: dur, conduccionMin: dur - pausa, pausaMin: pausa, km: R.km, via: R.via, velProm: Math.round(R.km / ((dur - pausa) / 60)), paradas, eventos };
  }

  // Viajes pasados de un conductor (cada 2-5 días durante ~6 meses, hasta ayer)
  function deConductor(nombre) {
    const f = FLOTA.find((x) => x[0] === nombre) || FLOTA[hash(nombre) % FLOTA.length], r = rng(hash("cal" + nombre)), out = [];
    const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
    for (let d = new Date(hoy.getTime() - 180 * 864e5); d < hoy; d = new Date(d.getTime() + (2 + Math.floor(r() * 4)) * 864e5)) {
      const keys = Object.keys(RT), ruta = r() < .75 ? f[1] : keys[Math.floor(r() * keys.length)];
      const ini = hm(Math.round((+f[2].slice(0, 2) * 60 + +f[2].slice(3) + (r() * 90 - 30)) / 5) * 5);
      out.push(viaje(nombre, f[4], ruta, iso(d), ini, f[3]));
    }
    return out;
  }
  function todos() { return FLOTA.flatMap((f) => deConductor(f[0])).sort((a, b) => (b.fecha + b.horaInicio).localeCompare(a.fecha + a.horaInicio)); }

  g.BUHO_HIST = { RT, FLOTA, deConductor, todos, iso, hm, hash, rng };
})(window);
