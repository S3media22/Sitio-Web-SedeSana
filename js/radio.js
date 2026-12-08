/**
 * SedeSana · radio.js — barra de emisora virtual
 * -----------------------------------------------------------------------------
 * Para usarla solo hay que enlazar la emisora: cambia `EMISORA.url` por la URL
 * del stream (Icecast/Shoutcast/HLS-nativo, p. ej. https://servidor:8000/stream).
 * Empieza a sonar en cuanto el visitante pulsa el botón de reproducir.
 *
 * Notas:
 *  - La página y el stream deben usar HTTPS (el navegador bloquea http en https).
 *  - La CSP de index.html permite media de cualquier https (`media-src 'self' https:`);
 *    para ajustarla, sustituye `https:` por el dominio de tu emisora.
 *  - Si el servidor del stream no envía CORS no pasa nada: solo se reproduce, no se analiza.
 */
(() => {
  /** ===== CONFIGURACIÓN: lo único que hay que editar ===== */
  const EMISORA = {
    nombre: "Radio SedeSana",
    url: "", // ← pega aquí el enlace del stream
  };

  const CLAVE_VOL = "sedesana.radio.vol";
  const $id = (id) => document.getElementById(id);
  const raiz = $id("radio");
  if (!raiz) return;
  const btn = $id("radioPlay"),
    estado = $id("radioEstado"),
    nombre = $id("radioNombre"),
    vol = $id("radioVol");

  /** Acepta solo http(s) (http únicamente si la página también es http). Evita javascript:, data:, etc. */
  function urlSegura(u) {
    try {
      const x = new URL(u, location.href);
      const ok = x.protocol === "https:" || (x.protocol === "http:" && location.protocol === "http:");
      return ok ? x.href : null;
    } catch {
      return null;
    }
  }

  const src = urlSegura(EMISORA.url);
  const audio = new Audio();
  audio.preload = "none";
  let activo = false; // el usuario quiere que suene

  nombre.textContent = EMISORA.nombre;

  /** Actualiza el texto de estado; `error` lo resalta. */
  function ver(txt, error = false) {
    estado.textContent = txt;
    raiz.classList.toggle("error", error);
  }
  /** Refleja visualmente (y para lectores de pantalla) si está sonando. */
  function pintar(on) {
    raiz.classList.toggle("sonando", on);
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? "Pausar emisora" : "Reproducir emisora");
  }
  /** Corta la conexión por completo: en directo no se debe reanudar con audio viejo. */
  function detener(msg = "En vivo", error = false) {
    activo = false;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    pintar(false);
    ver(msg, error);
  }
  /** Conecta con el stream; debe llamarse desde un clic (política de autoplay). */
  async function reproducir() {
    if (!src) return ver("Falta la URL de la emisora", true);
    activo = true;
    ver("Conectando…");
    audio.src = src;
    try {
      await audio.play();
    } catch (e) {
      if (activo && e.name !== "AbortError") detener("Sin señal · toca para reintentar", true);
    }
  }

  btn.addEventListener("click", () => (activo ? detener() : reproducir()));
  audio.addEventListener("playing", () => {
    pintar(true);
    ver("Al aire");
  });
  audio.addEventListener("waiting", () => activo && ver("Conectando…"));
  audio.addEventListener("error", () => activo && detener("Sin señal · toca para reintentar", true));

  // Volumen (se recuerda entre visitas)
  let v = 0.8;
  try {
    const g = parseFloat(localStorage.getItem(CLAVE_VOL));
    if (g >= 0 && g <= 1) v = g;
  } catch {}
  vol.value = String(v);
  audio.volume = v;
  vol.addEventListener("input", () => {
    audio.volume = +vol.value;
    try {
      localStorage.setItem(CLAVE_VOL, vol.value);
    } catch {}
  });

  // Si arranca un video de la web, la radio se pausa para no mezclar audios
  document.addEventListener("sedesana:video", () => activo && detener());

  // Controles del sistema (pantalla de bloqueo, teclas multimedia)
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: EMISORA.nombre, artist: "En vivo" });
    navigator.mediaSession.setActionHandler("play", reproducir);
    navigator.mediaSession.setActionHandler("pause", () => detener());
  }
})();
