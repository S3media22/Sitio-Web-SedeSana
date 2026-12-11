/* SedeSana · Emisora virtual — reproducción en orden aleatorio
 * Fuentes (en orden de prioridad):
 *   1) Google Drive (si defines apiKey)   2) Carpeta interna assets/musica/playlist.json
 */
(function () {
  'use strict';

  var CONFIG = {
    nombre: 'Radio SedeSana',
    manifiestoLocal: 'assets/musica/playlist.json',
    // Lista manual: estos MP3 (carpeta assets/musica/) suenan al pulsar «Reproducir emisora».
    pistas: [
      { archivo: 'Track01.mp3', titulo: 'Pista 01' },
      { archivo: 'Track02.mp3', titulo: 'Pista 02' },
      { archivo: 'Track03.mp3', titulo: 'Pista 03' },
      { archivo: 'Track04.mp3', titulo: 'Pista 04' },
      { archivo: 'Track05.mp3', titulo: 'Pista 05' },
      { archivo: 'Track06.mp3', titulo: 'Pista 06' },
      { archivo: 'Track07.mp3', titulo: 'Pista 07' },
      { archivo: 'Track08.mp3', titulo: 'Pista 08' },
      { archivo: 'Track09.mp3', titulo: 'Pista 09' },
      { archivo: 'Track10.mp3', titulo: 'Pista 10' }
    ],
    carpetaLocal: 'assets/musica/',
    drive: {
      folderId: '16nwF4lT-GtE2rbzUqajPDP0qcAj39Yvs',
      apiKey: '' // <- pega aquí tu API key de Google (Drive API v3). Vacío = usa carpeta interna.
    }
  };

  var $ = function (id) { return document.getElementById(id); };
  var radio = $('radio'), btn = $('radioPlay'), estado = $('radioEstado'),
      nombre = $('radioNombre'), vol = $('radioVol');
  if (!radio || !btn) return;

  var audio = new Audio();
  audio.preload = 'none';
  nombre.textContent = CONFIG.nombre;

  var pistas = [], cola = [], actual = null, cargada = false, erroresSeguidos = 0;

  /* ---------- utilidades ---------- */
  function barajar(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function limpiarTitulo(n) {
    return String(n).replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_]+/g, ' ').replace(/^\d+\s*[-.)]\s*/, '').trim();
  }
  // Extrae el ID de un enlace de Drive (/file/d/ID/..., ?id=ID) o de un ID suelto ("drive:ID")
  function driveId(s) {
    s = String(s || '');
    var m = s.match(/drive\.google\.com\/file\/d\/([\w-]+)/) ||
            s.match(/drive\.google\.com\/.*[?&]id=([\w-]+)/) ||
            s.match(/^drive:([\w-]+)$/);
    return m ? m[1] : null;
  }
  function setEstado(txt) { estado.textContent = txt; }
  function pintar(sonando) {
    radio.classList.toggle('on', sonando);
    radio.classList.toggle('sonando', sonando);
    btn.setAttribute('aria-pressed', sonando ? 'true' : 'false');
    btn.setAttribute('aria-label', sonando ? 'Pausar emisora' : 'Reproducir emisora');
  }

  /* ---------- carga de la lista ---------- */
  function desdeLocal() {
    var AUDIO = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm)$/i;
    function listadoCarpeta() {
      return fetch(CONFIG.carpetaLocal, { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('sin listado'); return r.text(); })
        .then(function (html) {
          var out = [], re = /href="([^"?#]+)"/gi, m;
          while ((m = re.exec(html))) {
            var n = decodeURIComponent(m[1].split('/').pop());
            if (AUDIO.test(n) && out.indexOf(n) < 0) out.push(n);
          }
          if (!out.length) throw new Error('carpeta vacía');
          return out;
        });
    }
    var fuente = (CONFIG.pistas && CONFIG.pistas.length)
      ? Promise.resolve(CONFIG.pistas)
      : fetch(CONFIG.manifiestoLocal, { cache: 'no-cache' })
          .then(function (r) { if (!r.ok) throw new Error('playlist.json no encontrado'); return r.json(); })
          .catch(listadoCarpeta);
    return fuente
      .then(function (lista) {
        return lista.map(function (f, i) {
          var o = typeof f === 'string' ? { archivo: f } : f;
          var ref = o.drive || o.archivo || '';
          var id = driveId(ref);
          if (id) {
            return { titulo: o.titulo || 'Pista ' + (i + 1),
                     url: 'https://drive.google.com/uc?export=download&id=' + id };
          }
          if (/^https:\/\//i.test(ref)) {
            return { titulo: o.titulo || limpiarTitulo(ref.split('/').pop()), url: ref };
          }
          return { titulo: o.titulo || limpiarTitulo(ref), url: CONFIG.carpetaLocal + encodeURIComponent(ref) };
        });
      });
  }

  function desdeDrive() {
    var d = CONFIG.drive, out = [];
    function pagina(token) {
      var q = "'" + d.folderId + "' in parents and mimeType contains 'audio/' and trashed=false";
      var url = 'https://www.googleapis.com/drive/v3/files?pageSize=1000&fields=nextPageToken,files(id,name)' +
        '&q=' + encodeURIComponent(q) + '&key=' + encodeURIComponent(d.apiKey) +
        (token ? '&pageToken=' + encodeURIComponent(token) : '');
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error('Drive respondió ' + r.status);
        return r.json();
      }).then(function (j) {
        (j.files || []).forEach(function (f) {
          out.push({
            titulo: limpiarTitulo(f.name),
            url: 'https://www.googleapis.com/drive/v3/files/' + f.id + '?alt=media&key=' + encodeURIComponent(d.apiKey)
          });
        });
        return j.nextPageToken ? pagina(j.nextPageToken) : out;
      });
    }
    return pagina();
  }

  function cargar() {
    if (cargada) return Promise.resolve();
    setEstado('Cargando…');
    var p = CONFIG.drive.apiKey
      ? desdeDrive().catch(function () { return desdeLocal(); })
      : desdeLocal();
    return p.then(function (l) {
      if (!l.length) throw new Error('Lista vacía');
      pistas = l; cargada = true;
    });
  }

  /* ---------- cola aleatoria (sin repetir hasta agotar la lista) ---------- */
  function siguientePista() {
    if (!cola.length) {
      cola = barajar(pistas);
      // evita que la primera de la nueva ronda sea la que acaba de sonar
      if (actual && cola.length > 1 && cola[0] === actual) cola.push(cola.shift());
    }
    return cola.shift();
  }

  function reproducirSiguiente() {
    actual = siguientePista();
    audio.src = actual.url;
    nombre.textContent = actual.titulo;
    if ('mediaSession' in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: actual.titulo, artist: CONFIG.nombre });
    }
    return audio.play();
  }

  /* ---------- eventos ---------- */
  function fallo(e) {
    console.error('[Radio]', e);
    pintar(false);
    if (location.protocol === 'file:') {
      setEstado('Abre con servidor'); nombre.textContent = 'Usa http://localhost, no doble clic';
    } else if (e && e.name === 'NotAllowedError') {
      setEstado('Toca play de nuevo');
    } else {
      setEstado('Sin música'); nombre.textContent = 'Falta ' + CONFIG.manifiestoLocal;
    }
  }

  function iniciar() {
    if (!audio.paused && audio.src) return Promise.resolve();
    if (actual && audio.src) return audio.play();
    return cargar().then(reproducirSiguiente);
  }

  btn.addEventListener('click', function () {
    if (!audio.paused) { audio.pause(); return; }
    iniciar().catch(fallo);
  });

  // Arranque automático. Si el navegador bloquea el audio sin gesto, espera el primer clic.
  iniciar().catch(function (e) {
    if (!e || e.name !== 'NotAllowedError') { fallo(e); return; }
    setEstado('Toca para escuchar');
    function alInteractuar(ev) {
      var t = ev.target;
      if (t && t.closest && t.closest('#radioPlay')) return;
      document.removeEventListener('pointerdown', alInteractuar, true);
      document.removeEventListener('keydown', alInteractuar, true);
      iniciar().catch(fallo);
    }
    document.addEventListener('pointerdown', alInteractuar, true);
    document.addEventListener('keydown', alInteractuar, true);
  });

  audio.addEventListener('playing', function () { erroresSeguidos = 0; pintar(true); setEstado('En vivo'); });
  audio.addEventListener('pause', function () { pintar(false); setEstado('Pausado'); });
  audio.addEventListener('waiting', function () { setEstado('Cargando…'); });
  audio.addEventListener('ended', function () { reproducirSiguiente().catch(function () {}); });
  audio.addEventListener('error', function () {
    if (!actual) return;
    erroresSeguidos++;
    console.error('[Radio] No se pudo cargar:', audio.src);
    setEstado('Archivo no encontrado');
    if (erroresSeguidos > 5) { setEstado('Error de red'); pintar(false); return; }
    reproducirSiguiente().catch(function () {}); // salta pista dañada
  });

  vol.addEventListener('input', function () {
    audio.volume = parseFloat(vol.value);
    try { localStorage.setItem('sedesana.vol', vol.value); } catch (e) {}
  });
  try {
    var v = localStorage.getItem('sedesana.vol');
    if (v !== null) vol.value = v;
  } catch (e) {}
  audio.volume = parseFloat(vol.value);

  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', function () { audio.play(); });
    navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
    navigator.mediaSession.setActionHandler('nexttrack', function () { reproducirSiguiente().catch(function () {}); });
  }
})();
