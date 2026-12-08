/**
 * SedeSana · app.js
 * -----------------------------------------------------------------------------
 * Lógica de la landing 3D (mesa giratoria con "tazas"), el panel de acceso y el
 * repositorio de carpetas.
 *
 * Estructura:
 *   1. Utilidades y seguridad (esc, retardos)   5. Ficha del módulo activo
 *   2. Ilustraciones y contenido (SC, CARTA)    6. Acceso, video y repositorio
 *   3. Odómetro y medidas                       7. Gestos, cursor y animaciones
 *   4. Scroll suave (Lenis)                     8. Bucle principal (rAF)
 *
 * Seguridad (compatible con la CSP de index.html):
 *   - Sin scripts, estilos ni manejadores de eventos en línea.
 *   - Todo texto dinámico se inserta con esc() o textContent.
 *   - Los retardos de animación se aplican por CSSOM (data-d -> --i).
 *   - El nombre del video se valida con regex (solo .mp4 simple) y se codifica en la URL.
 */
const $ = (s) => document.querySelector(s),
  $$ = (s) => document.querySelectorAll(s);
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches,
  raton = matchMedia("(hover: hover) and (pointer: fine)").matches;
/** Escapa texto para insertarlo en HTML (anti-XSS). */
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
/** Aplica retardos de animación (data-d -> --i) sin atributos style en línea (CSP). */
const retardos = (root) =>
  root.querySelectorAll("[data-d]").forEach((s) => s.style.setProperty("--i", s.dataset.d));
const suave = (t) => t * t * (3 - 2 * t),
  lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// ---------- ilustraciones ----------
const sv = (b) =>
  `<svg viewBox="0 0 300 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${b}</svg>`;
const SC = [
  '<img src="assets/img/foto-01.webp" alt="Plantas medicinales, mortero y tintura sobre una mesa de madera" class="cover op-46-50">',
  '<img src="assets/img/foto-02.webp" alt="Cuatro personas meditando en una terraza de bambú frente a la montaña" class="cover op-50-40">',
  '<img src="assets/img/foto-03.webp" alt="Persona meditando frente a un lago de montaña al amanecer" class="cover op-38-50">',
  '<img src="assets/img/foto-04.webp" alt="Mujer escribiendo en su cuaderno junto a hierbas y té frente a la huerta" class="cover op-38-50">',
  '<img src="assets/img/foto-05.webp" alt="Río entre montañas cubiertas de niebla y vegetación" class="cover op-50-50">',
];
SC.push(
  sv(
    '<rect width="300" height="360" fill="#ffc979"/><circle cx="210" cy="110" r="40" fill="#cb9346"/><path d="M0 260 80 150 150 240 210 180 300 270V360H0z" fill="#916012"/><path d="M0 300Q80 250 150 300T300 290V360H0z" fill="#0b4a08"/>',
  ),
);
SC.push(
  '<img src="assets/img/foto-06.webp" alt="Mesa rústica con frutas, verduras, hierbas y té frente a una huerta de montaña" class="cover op-42-50">',
);
SC.push(
  sv(
    '<rect width="300" height="360" fill="#cb9346"/><circle cx="150" cy="110" r="70" fill="#0b4a08"/><circle cx="105" cy="150" r="45" fill="#14610f"/><circle cx="195" cy="150" r="45" fill="#14610f"/><path d="M138 170h24v90h-24z" fill="#916012"/><path d="M150 255C110 270 90 300 70 340M150 255C190 270 210 300 230 340M150 260V345" stroke="#916012" stroke-width="10" fill="none" stroke-linecap="round"/>',
  ),
);
SC.push(
  sv(
    '<rect width="300" height="360" fill="#ffc979"/><path d="M150 40C260 110 260 250 150 320 40 250 40 110 150 40z" fill="#0b4a08"/><path d="M150 70V330M150 150l50-40M150 200l-50-40M150 250l50-40" stroke="#ffc979" stroke-width="4" fill="none"/>',
  ),
);
/**
 * Taza 01 «Sedesana Web»: mini-sitio de salud y bienestar animado en SVG puro,
 * sobre el mismo fondo verde que la taza de video. Solo usa el logo de la marca;
 * los movimientos viven en css/styles.css (sección 11) y respetan «movimiento reducido».
 */
const WEB_ANIM = `<clipPath id="cw"><rect x="44" y="58" width="112" height="84" rx="8"/></clipPath>
<g transform="translate(100 100) scale(1.12) translate(-100 -100)"><g class="web-screen">
<rect x="44" y="58" width="112" height="84" rx="8" fill="#fff3dc"/>
<g clip-path="url(#cw)">
<g class="web-scroll">
<rect x="48" y="82" width="104" height="52" rx="5" fill="#14610f"/>
<circle cx="134" cy="106" r="15" fill="#0b4a08"/>
<g class="web-leaf"><path d="M134 92c9 5 9 17 0 28-9-11-9-23 0-28z" fill="#ffc979"/><path d="M134 96v22" stroke="#0b4a08" stroke-width="1.4"/></g>
<text class="web-serif web-in" x="56" y="97" font-size="8.5" font-weight="600" fill="#fff3dc">Salud y bienestar</text>
<text class="web-serif web-in d2" x="56" y="108" font-size="9.5" font-style="italic" fill="#ffc979">naturales</text>
<rect class="web-in d3" x="56" y="112.5" width="50" height="2.4" rx="1.2" fill="#fff3dc" fill-opacity=".6"/>
<rect class="web-in d3" x="56" y="117" width="36" height="2.4" rx="1.2" fill="#fff3dc" fill-opacity=".6"/>
<rect class="web-pulse" x="56" y="122" width="32" height="8" rx="4" fill="#ffc979"/>
<text class="web-mono" x="72" y="127.3" text-anchor="middle" font-size="4.4" font-weight="500" fill="#0b4a08">CONÓCENOS</text>
<circle class="web-ripple" cx="72" cy="126" r="5" fill="none" stroke="#fff3dc" stroke-width="1"/>
<text class="web-serif" x="100" y="146" text-anchor="middle" font-size="6.5" font-weight="600" fill="#0b4a08">Cuida tu bienestar</text>
<g fill="#f3d9a4"><rect x="48" y="152" width="32" height="30" rx="3"/><rect x="84" y="152" width="32" height="30" rx="3"/><rect x="120" y="152" width="32" height="30" rx="3"/></g>
<g fill="#14610f"><circle cx="64" cy="163" r="6"/><circle cx="100" cy="163" r="6"/><circle cx="136" cy="163" r="6"/></g>
<g fill="#ffc979">
<path transform="translate(64 163)" d="M0-4C4-2 4 2 0 4-4 2-4-2 0-4z"/>
<path transform="translate(100 163)" d="M0-4C3 0 3.5 1.5 0 4-3.5 1.5-3 0 0-4z"/>
<g transform="translate(136 163)"><path class="web-pulse" d="M0 2.4C-4.4-1-3-4.4 0-2.4 3-4.4 4.4-1 0 2.4z"/></g>
</g>
<g fill="#916012" fill-opacity=".55"><rect x="54" y="172" width="20" height="2.2" rx="1.1"/><rect x="57" y="176" width="14" height="2.2" rx="1.1"/><rect x="90" y="172" width="20" height="2.2" rx="1.1"/><rect x="93" y="176" width="14" height="2.2" rx="1.1"/><rect x="126" y="172" width="20" height="2.2" rx="1.1"/><rect x="129" y="176" width="14" height="2.2" rx="1.1"/></g>
<rect x="48" y="192" width="104" height="28" rx="5" fill="#ffc979"/>
<text class="web-serif" x="56" y="205" font-size="7.5" font-style="italic" fill="#0b4a08">Vida sana, cada día</text>
<rect x="56" y="210" width="44" height="2.4" rx="1.2" fill="#0b4a08" fill-opacity=".5"/>
<circle cx="136" cy="206" r="9" fill="#14610f"/><circle cx="136" cy="206" r="5" fill="none" stroke="#ffc979" stroke-width="1" stroke-dasharray="2 2"/>
<rect x="44" y="226" width="112" height="26" fill="#0b4a08"/>
<clipPath id="cwl"><circle cx="57" cy="238" r="7"/></clipPath><image href="assets/img/logo.webp" x="50" y="231" width="14" height="14" clip-path="url(#cwl)"/>
<text class="web-serif" x="68" y="241" font-size="6" font-style="italic" fill="#fff3dc">SedeSana</text>
<g transform="translate(75 131)"><g class="web-cursor"><path d="M0 0v10l2.6-2.4 2 4.6 2-.9-2-4.5H9z" fill="#fff" stroke="#0b4a08" stroke-width=".8" stroke-linejoin="round"/></g></g>
</g>
<rect x="44" y="58" width="112" height="10" fill="#916012"/>
<circle cx="50" cy="63" r="1.6" fill="#ffc979"/><circle cx="55.5" cy="63" r="1.6" fill="#fff3dc"/><circle cx="61" cy="63" r="1.6" fill="#cb9346"/>
<rect x="67" y="60.4" width="82" height="5.2" rx="2.6" fill="#fff3dc" fill-opacity=".9"/>
<text class="web-mono" x="72" y="64.1" font-size="3.6" fill="#0b4a08">SedeSana · salud natural</text>
<rect x="44" y="68" width="112" height="12" fill="#fff3dc"/>
<path d="M44 80h112" stroke="#e5c78f" stroke-width=".6"/>
<image href="assets/img/logo.webp" x="48" y="69.5" width="9" height="9"/>
<text class="web-serif" x="60" y="76.3" font-size="5.6" font-style="italic" fill="#0b4a08">SedeSana</text>
<g fill="#916012" fill-opacity=".7"><rect x="104" y="73.8" width="10" height="2.4" rx="1.2"/><rect x="117" y="73.8" width="10" height="2.4" rx="1.2"/></g>
<rect x="131" y="72.2" width="20" height="5.6" rx="2.8" fill="#14610f"/><rect x="136" y="74.3" width="10" height="1.8" rx=".9" fill="#fff3dc"/>
</g>
<rect x="44" y="58" width="112" height="84" rx="8" fill="none" stroke="#ffc979" stroke-width="1.2"/>
</g></g>`;
const med = (k) => {
  let m = "";
  if (k == 0) m = WEB_ANIM;
  if (k == 1)
    m = '<circle cx="100" cy="100" r="44" fill="#ffc979"/><path d="M88 78v44l36-22z" fill="#0b4a08"/>';
  if (k == 2)
    m =
      '<path d="M100 72C80 60 60 62 46 68v68c14-6 34-8 54 4z" fill="#ffc979"/><path d="M100 72c20-12 40-10 54-4v68c-14-6-34-8-54 4z" fill="#cb9346"/>';
  return `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="98" fill="#916012"/><circle cx="100" cy="100" r="88" fill="#0b4a08" stroke="#ffc979" stroke-width="2"/><circle cx="100" cy="100" r="74" fill="none" stroke="#cb9346" stroke-dasharray="3 5"/>${m}<circle cx="100" cy="100" r="88" fill="none" stroke="#ffc979" stroke-width="2"/></svg>`;
};
const ING = {
  hoja: (c) =>
    `<svg viewBox="0 0 40 40"><path d="M20 3c14 9 14 25 0 34C6 28 6 12 20 3z" fill="${c}"/><path d="M20 9v26" stroke="#0b4a08" stroke-width="2"/></svg>`,
  semilla: (c) =>
    `<svg viewBox="0 0 40 40"><ellipse cx="20" cy="20" rx="8" ry="14" fill="${c}" transform="rotate(30 20 20)"/></svg>`,
  rodaja: (c) =>
    `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="${c}"/><circle cx="20" cy="20" r="13" fill="none" stroke="#0b4a08" stroke-width="1.5" stroke-dasharray="6 3"/></svg>`,
  flor: (c) =>
    `<svg viewBox="0 0 40 40">${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="20" cy="10" rx="5" ry="9" fill="${c}" transform="rotate(${i * 72} 20 20)"/>`).join("")}<circle cx="20" cy="20" r="4" fill="#0b4a08"/></svg>`,
};
// ---------- contenido ----------
const CARTA = [
  {
    nombre: "Sedesana Web",
    tipo: 0,
    origen: "Módulo 01 · Documentos",
    n: 5,
    unidad: "carpetas",
    notas: ["Fichas guía", "PDF", "Excel", "Enlaces"],
    desc: "Fichas guía en Excel, PDF, presentaciones y enlaces importantes, siempre a la mano.",
    ing: [
      ["hoja", "#ffc979", -1.06, -0.28, 26, -20],
      ["flor", "#cb9346", 1.04, -0.5, 30, 30],
      ["semilla", "#ffc979", 0.86, 0.74, 20, 40],
      ["rodaja", "#cb9346", -0.84, 0.8, 22, 60],
    ],
  },
  {
    nombre: "Preparaciones",
    tipo: 1,
    video: "INTEGRAL, NATURAL Y FRESCO - CANCION SEDESANA.mp4",
    origen: "Módulo 02 · Videos",
    n: 5,
    unidad: "carpetas",
    notas: ["Preparaciones", "Recetas", "Clases", "Niños"],
    desc: "Preparaciones naturales de apoyo, recetas con sabor a salud, clases de la escuela y contenido para niños.",
    ing: [
      ["rodaja", "#ffc979", -1.1, -0.3, 30, -25],
      ["hoja", "#cb9346", 1.06, -0.4, 28, 30],
      ["flor", "#ffc979", 0.8, 0.8, 24, 10],
      ["semilla", "#cb9346", -0.8, 0.84, 20, -40],
    ],
  },
  {
    nombre: "Libros",
    tipo: 2,
    origen: "Módulo 03 · Escuela",
    n: 3,
    unidad: "tomos",
    notas: ["Tomo I y anexos", "Tomo II", "Tomo III"],
    desc: "El libro de la escuela en tres tomos, con sus anexos, para estudiar a tu ritmo.",
    ing: [
      ["flor", "#cb9346", -1.08, -0.36, 28, -20],
      ["hoja", "#ffc979", 1.06, -0.4, 26, 25],
      ["semilla", "#ffc979", 0.9, 0.7, 20, -35],
      ["hoja", "#cb9346", -0.82, 0.82, 26, 40],
    ],
  },
];
const N = CARTA.length;
const RW = [
  ["Naturaleza", "Raíces, hojas y luz del día"],
  ["Paz mental", "Una mente quieta como un lago"],
  ["Meditación", "Cinco minutos para volver a ti"],
  ["Respiración", "Cada hoja respira contigo"],
  ["Raíces", "Lo natural de lo natural"],
];
const REV = [
  "“Aprendimos a preparar jugos que nunca imaginamos”",
  "“Se siente como estar en casa”",
  "“Mis hijos piden las recetas cada semana”",
  "“Una guía que consulto todos los días”",
  "“Motiva sin prometer milagros”",
];
const TREE = [
  {
    n: "Sedesana Web",
    d: "Fichas, PDF, presentaciones, enlaces y Excel",
    c: "#0b4a08",
    k: ["Fichas guías en Excel", "PDF Web", "PWP Web", "Enlaces importantes", "Excel Web"],
  },
  {
    n: "Preparaciones",
    d: "Videos de preparaciones, recetas, clases y niños",
    c: "#916012",
    k: [
      "Preparaciones naturales de apoyo",
      "Recetas con sabor a salud",
      "Clases Escuela Sedesana",
      "Información complementaria y de apoyo",
      "Niños",
    ],
  },
  { n: "Libros", d: "Libro de la escuela", c: "#7a5a14", k: ["Tomo I y anexos", "Tomo II", "Tomo III"] },
];
$("#mq").innerHTML = REV.concat(REV)
  .map((r) => `<span>${esc(r)}</span>`)
  .join("");
$("#fotoSvg").outerHTML = SC[6];
$("#filas").innerHTML = RW.map(
  (r, i) =>
    `<div class="fila" data-i="${i}" tabindex="0"><span class="n mono">${String(i + 1).padStart(2, "0")}</span><div class="mini">${SC[i]}</div><div class="t"><b>${esc(r[0])}</b><small>${esc(r[1])}</small></div></div>`,
).join("");
$("#prod").innerHTML = SC.map((s, i) => `<div data-i="${i}">${s}</div>`).join("");
$("#tilts").innerHTML = [
  ["Tomo I y anexos", 7],
  ["Tomo II", 8],
  ["Tomo III", 5],
]
  .map(
    (c) =>
      `<div class="cv"><div class="art">${SC[c[1]]}</div><div class="ttl">${esc(c[0])}<small class="mono">Libro de la escuela</small></div></div>`,
  )
  .join("");
$("#gigante").innerHTML = [..."sedesana"].map((c, i) => `<span class="l" data-d="${i}">${c}</span>`).join("");
retardos($("#gigante"));
$("#tablero").innerHTML =
  '<svg viewBox="-100 -100 200 200"><path id="anillo" d="M0 -91A91 91 0 1 1 -.01 -91" fill="none"/><text font-size="4.2" letter-spacing="1.3" fill="rgba(255,201,121,.45)" font-family="DM Mono,monospace"><textPath href="#anillo">' +
  " SEDESANA · SEDE SALUDABLE NATURAL · UN SEGUNDO HOGAR ·".repeat(3) +
  "</textPath></text></svg>";
// ---------- odómetro ----------
/** Muestra el número `t` como un odómetro animado (columnas de dígitos 0-9 que se desplazan). @param {HTMLElement} el Contenedor. @param {string} t Texto, p. ej. "05". */
function odometro(el, t) {
  const prev = el.dataset.txt || "";
  if (prev.length !== t.length) {
    el.innerHTML = [...t]
      .map((c, i) =>
        /\d/.test(c)
          ? `<span class="col" data-d="${t.length - i}">${"0123456789"
              .split("")
              .map((d) => `<span>${d}</span>`)
              .join("")}</span>`
          : `<span class="fijo">${c}</span>`,
      )
      .join("");
    retardos(el);
    void el.offsetWidth;
  }
  [...el.children].forEach((c, i) => {
    if (c.classList.contains("col")) c.style.transform = `translateY(${-+t[i] * 1.15}em)`;
  });
  el.dataset.txt = t;
}
// ---------- medidas ----------
const M = {},
  giroMesa = $("#giroMesa"),
  giroTazas = $("#giroTazas"),
  tablero = $("#tablero"),
  foco = $("#foco");
/** Recalcula medidas de la escena (radio de la rueda, tamaño de taza, centro, paso angular) según el viewport. */
function medir() {
  const movil = innerWidth < 760;
  Object.assign(M, { movil, ancho: innerWidth, tramo: innerHeight });
  M.rueda = movil ? innerWidth * 1.3 : Math.min(innerHeight * 0.95, 1000);
  M.taza = movil ? innerWidth * 0.66 : Math.min(innerHeight * 0.54, 580);
  M.cx = movil ? innerWidth * 0.5 : innerWidth * 0.63;
  M.cy = movil ? innerHeight * 0.37 : innerHeight * 0.5;
  M.paso = (2 * Math.asin(Math.min(1, ((movil ? 1.5 : 1.85) * M.taza) / (2 * M.rueda))) * 180) / Math.PI;
  document.documentElement.style.setProperty("--tramo", M.tramo + "px");
  $("#rueda").style.height = (N - 1) * M.tramo + M.tramo * 1.05 + "px";
  for (const g of [giroMesa, giroTazas]) {
    g.style.left = M.cx + "px";
    g.style.top = M.cy + M.rueda + "px";
  }
  const T = M.rueda * 2.75;
  Object.assign(tablero.style, {
    width: T + "px",
    height: T + "px",
    left: -T / 2 + "px",
    top: -T / 2 + "px",
  });
  const F = M.taza * 2.4;
  Object.assign(foco.style, {
    width: F + "px",
    height: F + "px",
    left: M.cx - F / 2 + "px",
    top: M.cy - F / 2 + "px",
  });
  tazas.forEach(colocar);
}
const tazas = CARTA.map((p, k) => {
  const el = document.createElement("div");
  el.className = "taza";
  el.innerHTML = `<div class="sombra"></div><div class="loza">${med(p.tipo)}</div>`;
  const ings = p.ing.map(([t, c, x, y, tam, giro], j) => {
    const d = document.createElement("div");
    d.className = "ing";
    d.innerHTML = ING[t](c);
    el.appendChild(d);
    return { el: d, x, y, tam, giro, lado: j % 2 ? 1 : -1, fase: j * 1.7 + k };
  });
  giroTazas.appendChild(el);
  return { el, loza: el.querySelector(".loza"), sombra: el.querySelector(".sombra"), ings, k };
});
/** Posiciona/rota una taza y sus ingredientes sobre la rueda según las medidas actuales. @param {object} t Taza creada en `tazas`. */
function colocar(t) {
  const P = M.taza,
    a = ((t.k * M.paso - 90) * Math.PI) / 180;
  t.base = `translate(${Math.cos(a) * M.rueda}px,${Math.sin(a) * M.rueda}px) rotate(${t.k * M.paso}deg)`;
  Object.assign(t.loza.style, { width: P + "px", height: P + "px", left: -P / 2 + "px", top: -P / 2 + "px" });
  Object.assign(t.sombra.style, {
    width: P * 0.9 + "px",
    height: P * 0.9 + "px",
    left: -P * 0.45 + "px",
    top: -P * 0.38 + "px",
  });
  t.ings.forEach((i) => {
    i.w = (i.tam / 100) * P;
    i.el.style.width = i.w + "px";
  });
}
CARTA.forEach((p, i) => {
  const b = document.createElement("button");
  b.setAttribute("aria-label", p.nombre);
  b.onclick = () => irA(i);
  $("#puntos").appendChild(b);
});
$("#total").textContent = String(N).padStart(2, "0");
// ---------- scroll suave ----------
history.scrollRestoration = "manual";
scrollTo(0, 0);
const lenis =
  window.Lenis && !quieto ? new Lenis({ lerp: 0.08, wheelMultiplier: 0.85, touchMultiplier: 1.4 }) : null;
const posScroll = () => (lenis ? lenis.scroll : scrollY);
const ir = (y, d = 1.4) =>
  lenis
    ? lenis.scrollTo(y, { duration: d, easing: (t) => 1 - Math.pow(1 - t, 4) })
    : scrollTo({ top: y, behavior: "smooth" });
const irA = (i) => ir(i * M.tramo);
$$('a[href^="#"]').forEach((a) =>
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    e.preventDefault();
    if (id === "#") return ir(0);
    const d = $(id);
    if (d)
      lenis ? lenis.scrollTo(d, { offset: -60, duration: 1.6 }) : d.scrollIntoView({ behavior: "smooth" });
  }),
);
// ---------- ficha ----------
let actual = -1;
/** Pinta la ficha del módulo `i` (nombre por letras, origen, descripción, notas y odómetro) con transición. @param {number} i Índice en CARTA. */
function mostrar(i) {
  const p = CARTA[i],
    nombre = $("#nombre"),
    ficha = $("#ficha");
  $("#num").textContent = String(i + 1).padStart(2, "0");
  $("#barraProg").style.transform = `scaleX(${(i + 1) / N})`;
  [...$("#puntos").children].forEach((b, k) => b.classList.toggle("activo", k === i));
  const pintar = () => {
    let n = 0;
    nombre.innerHTML = p.nombre
      .split(" ")
      .map(
        (w) =>
          `<span class="pal">${[...w].map((ch) => `<span class="l" data-d="${n++}">${esc(ch)}</span>`).join("")}</span>`,
      )
      .join("");
    retardos(nombre);
    nombre.classList.remove("saliendo");
    void nombre.offsetWidth;
    nombre.classList.add("dentro");
    $("#origen").textContent = p.origen;
    $("#desc").textContent = p.desc;
    $("#notas").innerHTML = p.notas.map((x) => `<span class="chip">${esc(x)}</span>`).join("");
    odometro($("#precio"), String(p.n).padStart(2, "0"));
    $("#unidad").textContent = p.unidad;
    $("#ver").hidden = !p.video;
    ficha.classList.remove("cambiando");
  };
  clearTimeout(mostrar.t);
  if (actual < 0) pintar();
  else {
    nombre.classList.remove("dentro");
    nombre.classList.add("saliendo");
    ficha.classList.add("cambiando");
    mostrar.t = setTimeout(pintar, 300);
  }
  actual = i;
}
// ---------- acceso y repositorio ----------
/** Carpeta de videos, relativa a index.html (queda junto a la carpeta del sitio). */
const VIDEO_DIR = "../video/";
/** Solo nombres de archivo .mp4 simples: sin rutas ni caracteres especiales (anti-inyección). */
const ARCHIVO_MP4 = /^[\w ,.\-]+\.mp4$/;
/** Reproduce un video local dentro del visor. @param {string} archivo Nombre del .mp4 en VIDEO_DIR. @returns {boolean} */
function abrirVideo(archivo) {
  if (!ARCHIVO_MP4.test(archivo) || archivo.includes("..")) return false;
  document.dispatchEvent(new Event("sedesana:video")); // pausa la radio
  const v = document.createElement("video");
  v.src = VIDEO_DIR + encodeURIComponent(archivo);
  v.controls = true;
  v.autoplay = true;
  v.playsInline = true;
  v.preload = "metadata";
  v.setAttribute("controlslist", "nodownload");
  v.setAttribute("aria-label", "Video de SedeSana");
  v.addEventListener("error", () => {
    const p = document.createElement("p");
    p.className = "vid-error mono";
    p.textContent = "No se pudo cargar el video. Verifica que exista la carpeta /video junto al sitio.";
    $("#marco").replaceChildren(p);
  });
  $("#marco").replaceChildren(v);
  return true;
}
// DEMO: credenciales en el cliente NO son seguridad real. En producción, valida en el servidor.
const AUTH = { user: "sedesana", pass: "sana2026" },
  MAX_INTENTOS = 5,
  BLOQUEO_MS = 30000;
let fallos = 0,
  bloqueoHasta = 0;
const credencialesValidas = (u, p) => u.trim().toLowerCase() === AUTH.user && p === AUTH.pass;
function bloqueado() {
  const r = bloqueoHasta - Date.now();
  if (r <= 0) return false;
  $("#err").textContent = `Demasiados intentos. Espera ${Math.ceil(r / 1000)} s.`;
  return true;
}
function intentoFallido() {
  if (++fallos >= MAX_INTENTOS) {
    bloqueoHasta = Date.now() + BLOQUEO_MS;
    fallos = 0;
  }
}
let panelOn = false;
/** Abre el panel lateral de acceso, bloquea el scroll y enfoca el campo usuario. */
function abrir() {
  panelOn = true;
  document.body.classList.add("con-panel");
  $("#panel").setAttribute("aria-hidden", "false");
  lenis && lenis.stop();
  setTimeout(() => $("#u").focus(), 500);
}
/** Cierra el panel de acceso y reactiva el scroll. */
function cerrar() {
  if (!panelOn) return;
  panelOn = false;
  document.body.classList.remove("con-panel");
  $("#panel").setAttribute("aria-hidden", "true");
  lenis && lenis.start();
}
$("#cerrar").onclick = cerrar;
$("#velo").onclick = cerrar;
addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    cerrar();
    cerrarVideo();
  }
});
/** Abre el visor de video del módulo activo (si tiene `video` válido). */
function verVideo() {
  const p = CARTA[actual];
  if (!p.video || !abrirVideo(p.video)) return;
  $("#vid").classList.add("on");
  $("#vid").setAttribute("aria-hidden", "false");
  lenis && lenis.stop();
}
/** Cierra el visor de video y pausa y elimina el reproductor. */
function cerrarVideo() {
  if (!$("#vid").classList.contains("on")) return;
  $("#vid").classList.remove("on");
  $("#vid").setAttribute("aria-hidden", "true");
  { const v = $("#marco video"); if (v) v.pause(); $("#marco").replaceChildren(); }
  lenis && lenis.start();
}
$("#ver").onclick = verVideo;
$("#cvid").onclick = cerrarVideo;
$("#vid").onclick = (e) => {
  if (e.target.id === "vid") cerrarVideo();
};
$("#abrirL").onclick = abrir;
$("#abrirL2").onclick = abrir;
$("#pedir").onclick = () => {
  revolver();
  abrir();
};
$("#f").onsubmit = (e) => {
  e.preventDefault();
  if (bloqueado()) return;
  if (credencialesValidas($("#u").value, $("#p").value)) {
    fallos = 0;
    $("#err").textContent = "";
    $("#p").value = "";
    cerrar();
    entrar(true);
    try {
      sessionStorage.setItem("ss", "1");
    } catch (x) {}
  } else {
    intentoFallido();
    $("#err").textContent = "Usuario o contraseña incorrectos. Revísalos e inténtalo de nuevo.";
  }
};
$("#salir").onclick = () => {
  entrar(false);
  try {
    sessionStorage.removeItem("ss");
  } catch (x) {}
};
/** Alterna entre la landing (`a=false`) y el repositorio (`a=true`). @param {boolean} a */
function entrar(a) {
  $("#land").style.display = a ? "none" : "";
  $("#repo").style.display = a ? "block" : "none";
  lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0);
  if (a) nav(-1, -1);
}
const FI =
  '<svg viewBox="0 0 34 28"><path d="M1 4a3 3 0 0 1 3-3h9l4 4h13a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" fill="#cb9346"/><path d="M1 9h32v15a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" fill="#ffc979"/></svg>';
/** Navega el repositorio: `m<0` módulos; `k<0` carpetas del módulo `m`; en otro caso carpeta `k`. @param {number} m Módulo. @param {number} k Carpeta. */
function nav(m, k) {
  const c = $("#crumbs"),
    g = $("#rg"),
    t = $("#rt");
  g.innerHTML = "";
  const cr = '<button data-nav="-1,-1">Inicio</button>';
  if (m < 0) {
    t.textContent = "Módulos";
    c.textContent = "Repositorio";
    TREE.forEach((x, i) => {
      const b = document.createElement("button");
      b.className = "mod";
      b.style.background = x.c;
      b.innerHTML = `<div><h3>${esc(x.n)}</h3><p>${esc(x.d)}</p></div><span class="mono">${x.k.length} carpetas</span>`;
      b.onclick = () => nav(i, -1);
      g.appendChild(b);
    });
    return;
  }
  const X = TREE[m];
  if (k < 0) {
    t.textContent = X.n;
    c.innerHTML = cr + " / " + esc(X.n);
    X.k.forEach((x, i) => {
      const b = document.createElement("button");
      b.className = "fold";
      b.innerHTML = FI + `<span>${esc(x)}</span>`;
      b.onclick = () => nav(m, i);
      g.appendChild(b);
    });
    return;
  }
  t.textContent = X.k[k];
  c.innerHTML = cr + ` / <button data-nav="${m},-1">${esc(X.n)}</button> / ${esc(X.k[k])}`;
  g.innerHTML = `<div class="empty"><b>Esta carpeta aún no tiene documentos.</b><br>Aquí se mostrarán los archivos de «${esc(X.k[k])}» cuando se carguen.</div>`;
}
// Delegación de eventos para las migas de pan (reemplaza onclick en línea)
$("#crumbs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-nav]");
  if (!b) return;
  const [m, k] = b.dataset.nav.split(",").map(Number);
  nav(m, k);
});
// ---------- gestos ----------
const escena = $("#escena"),
  cursor = $("#cursor"),
  etiqueta = $("#etiqueta");
let puntero = { x: -999, y: -999, overUI: false },
  arrastre = null,
  fuera = false,
  arrastreElastico = 0;
const sobreTaza = (x, y) => !fuera && Math.hypot(x - M.cx, y - M.cy) < M.taza * 0.46,
  finEscena = () => (N - 1) * M.tramo;
escena.addEventListener("pointerdown", (e) => {
  if (fuera || panelOn) return;
  arrastre = {
    x0: e.clientX,
    y0: e.clientY,
    f0: posScroll() / M.tramo,
    ult: e.clientX,
    t: performance.now(),
    vel: 0,
    eje: null,
    movio: false,
    id: e.pointerId,
  };
  cursor.classList.add("presion");
});
addEventListener("pointermove", (e) => {
  puntero.x = e.clientX;
  puntero.y = e.clientY;
  if (!arrastre) return;
  const dx = e.clientX - arrastre.x0,
    dy = e.clientY - arrastre.y0;
  if (!arrastre.eje && Math.hypot(dx, dy) > 6) {
    arrastre.eje = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    arrastre.movio = true;
    if (arrastre.eje === "x") {
      escena.setPointerCapture(arrastre.id);
      escena.classList.add("arrastrando");
    }
  }
  if (arrastre.eje !== "x") return;
  const f = clamp(arrastre.f0 - dx / ((M.rueda * Math.PI) / 180) / M.paso, -0.25, N - 0.75);
  lenis
    ? lenis.scrollTo(clamp(f, 0, N - 1) * M.tramo, { immediate: true, force: true })
    : scrollTo(0, clamp(f, 0, N - 1) * M.tramo);
  arrastreElastico = f < 0 ? f * 0.35 : f > N - 1 ? (f - (N - 1)) * 0.35 : 0;
  const now = performance.now(),
    dt = Math.max(1, now - arrastre.t);
  arrastre.vel = lerp(arrastre.vel, (e.clientX - arrastre.ult) / dt, 0.4);
  arrastre.ult = e.clientX;
  arrastre.t = now;
});
/** Fin del arrastre: ajusta al módulo más cercano con inercia o, si fue un toque sobre la taza, abre video/acceso. @param {PointerEvent} e */
function soltar(e) {
  if (!arrastre) return;
  const a = arrastre;
  arrastre = null;
  escena.classList.remove("arrastrando");
  cursor.classList.remove("presion");
  if (a.eje === "x") {
    const f = posScroll() / M.tramo,
      proy = -(a.vel * 260) / ((M.rueda * Math.PI) / 180) / M.paso;
    arrastreElastico = 0;
    ir(clamp(Math.round(f + proy), 0, N - 1) * M.tramo, 0.9);
  } else if (!a.movio && e.type === "pointerup" && sobreTaza(e.clientX, e.clientY)) {
    revolver();
    CARTA[actual].video ? verVideo() : abrir();
  }
}
addEventListener("pointerup", soltar);
addEventListener("pointercancel", soltar);
let estallido = { x: 0, v: 0 },
  revuelta = 0;
/** Efecto de "remover" la taza (estallido + giro extra). No hace nada con movimiento reducido. */
function revolver() {
  if (quieto) return;
  estallido.v += 9;
  revuelta += 540;
}
if (raton)
  $$("[data-iman]").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.transition = "transform .2s var(--ease-out)";
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.28}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    b.addEventListener("pointerleave", () => {
      b.style.transition = "transform .6s var(--ease-out)";
      b.style.transform = "";
    });
  });
const prod = $("#prod");
let vx = 0,
  vAnt = 0;
if (raton)
  $$(".fila").forEach((f) => {
    f.addEventListener("pointerenter", () => {
      cursor.classList.add("producto");
      prod.querySelectorAll("div").forEach((d) => d.classList.toggle("on", d.dataset.i === f.dataset.i));
    });
    f.addEventListener("pointerleave", () => {
      cursor.classList.remove("producto");
      prod.querySelectorAll("div").forEach((d) => d.classList.remove("on"));
    });
  });
// tilt 3D de portadas
if (!quieto)
  $$(".cv").forEach((c) => {
    c.addEventListener("mousemove", (e) => {
      const r = c.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height;
      c.style.transform = `rotateY(${(x - 0.5) * 26}deg) rotateX(${(0.5 - y) * 26}deg) scale(1.04)`;
      c.style.setProperty("--gx", x * 100 + "%");
      c.style.setProperty("--gy", y * 100 + "%");
    });
    c.addEventListener("mouseleave", () => (c.style.transform = ""));
  });
const obs = new IntersectionObserver(
  (es) =>
    es.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("visto");
      obs.unobserve(en.target);
      en.target.querySelectorAll("[data-hasta]").forEach((b) => {
        const fin = +b.dataset.hasta,
          t0 = performance.now();
        const paso = (t) => {
          const k = Math.min(1, (t - t0) / 1500);
          b.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
      });
    }),
  { threshold: 0.2 },
);
$$(".sube,.foto,.gigante").forEach((s) => obs.observe(s));
// ---------- bucle ----------
let fVis = 0,
  antes = performance.now(),
  giroCafe = 0,
  inclX = 0,
  inclY = 0,
  cx = 0,
  cy = 0,
  apertura = 0;
const cabecera = $("header"),
  pista = $("#pista");
/** Bucle de animación (requestAnimationFrame): scroll, rotación de mesa, tazas, ingredientes, cursor y cabecera. @param {number} ahora Marca de tiempo. */
function bucle(ahora) {
  lenis && lenis.raf(ahora);
  const dt = Math.min(0.05, (ahora - antes) / 1000);
  antes = ahora;
  if (!$("#land").offsetParent && $("#land").style.display === "none") {
    requestAnimationFrame(bucle);
    return;
  }
  const y = posScroll(),
    fObj = clamp(y / M.tramo, 0, N - 1) + arrastreElastico;
  fVis =
    quieto || (arrastre && arrastre.eje === "x") ? fObj : fVis + (fObj - fVis) * (1 - Math.exp(-dt * 3.2));
  const f = fVis,
    i = Math.round(clamp(fVis, 0, N - 1));
  if (i !== actual) mostrar(i);
  apertura = lerp(apertura, panelOn && !fuera ? 1 : 0, 1 - Math.exp(-dt * 7));
  const acc = -170 * estallido.x - 13 * estallido.v;
  estallido.v += acc * dt;
  estallido.x += estallido.v * dt;
  const revDelta = revuelta * (1 - Math.exp(-dt * 4));
  revuelta -= revDelta;
  const ang = -f * M.paso,
    ab = suave(Math.min(1, apertura));
  const dx = M.movil ? 0 : -ab * (M.cx - (innerWidth - 470) / 2),
    dy = M.movil ? -ab * (M.cy - innerHeight * 0.2) : 0;
  const g = `translate(${dx}px,${dy}px) rotate(${ang}deg)`;
  giroMesa.style.transform = g;
  giroTazas.style.transform = g;
  foco.style.translate = `${dx}px ${dy}px`;
  giroCafe += quieto ? 0 : dt * 1.5 + revDelta;
  const sobre = raton && !arrastre && !panelOn && sobreTaza(puntero.x, puntero.y);
  cursor.classList.toggle("on", raton && puntero.x > -500 && !puntero.overUI);
  cursor.classList.toggle("etq", raton && !fuera && !panelOn && puntero.y > 70 && !puntero.overUI);
  etiqueta.textContent =
    arrastre && arrastre.eje === "x"
      ? "Girando…"
      : sobre
        ? CARTA[actual] && CARTA[actual].video
          ? "Ver video ▶"
          : "Ingresar ↗"
        : "Arrastra";
  cx = lerp(cx, puntero.x, 0.35);
  cy = lerp(cy, puntero.y, 0.35);
  cursor.style.transform = `translate(${cx}px,${cy}px)`;
  inclX = lerp(inclX, sobre ? ((puntero.y - M.cy) / M.taza) * -18 : 0, 0.08);
  inclY = lerp(inclY, sobre ? ((puntero.x - M.cx) / M.taza) * 18 : 0, 0.08);
  const R = M.taza / 2,
    t = ahora / 1000;
  tazas.forEach((tz) => {
    const c = Math.max(0, 1 - Math.abs(f - tz.k)),
      cs = suave(c),
      activa = tz.k === i,
      abT = activa ? apertura : 0;
    tz.el.style.transform = `${tz.base} rotate(${-(ang + tz.k * M.paso) * 0.88}deg) scale(${0.58 + 0.42 * cs + abT * 0.05})`;
    tz.loza.style.transform = `perspective(1200px) rotateX(${activa ? inclX : 0}deg) rotateY(${activa ? inclY : 0}deg) rotate(${giroCafe * cs}deg)`;
    const boom = activa ? estallido.x : 0;
    tz.ings.forEach((q) => {
      const abre = 0.32 + 0.68 * cs + abT * 0.38 + boom * 0.3,
        flota = quieto ? 0 : Math.sin(t * 1.1 + q.fase) * 6 * cs;
      const x = q.x * R * abre,
        yy = q.y * R * abre - (1 - cs) * 30 + flota,
        giro = q.giro + (1 - cs) * 70 * q.lado + abT * 25 * q.lado + boom * 60 * q.lado;
      q.el.style.transform = `translate(${x - q.w / 2}px,${yy - q.w / 2}px) rotate(${giro}deg) scale(${0.5 + 0.5 * cs + abT * 0.12})`;
      q.el.style.opacity = clamp((c - 0.25) / 0.5, 0, 1);
    });
  });
  const af = y > finEscena() + M.tramo * 0.35;
  if (af !== fuera) {
    fuera = af;
    document.body.classList.toggle("fuera", fuera);
  }
  cabecera.classList.toggle("solida", y > finEscena() + M.tramo * 0.7);
  pista.style.opacity = y > 40 || fuera ? 0 : "";
  if (raton) {
    const vel = cx - vx;
    vx = cx;
    vAnt = lerp(vAnt, vel, 0.2);
    prod.style.transform = `rotate(${clamp(vAnt * 1.2, -14, 14)}deg)`;
  }
  requestAnimationFrame(bucle);
}
["#ficha", "#puntos", "header", "#radio"].forEach((s) => {
  const el = $(s);
  el.addEventListener("pointerenter", () => (puntero.overUI = true));
  el.addEventListener("pointerleave", () => (puntero.overUI = false));
});
medir();
mostrar(0);
requestAnimationFrame(bucle);
addEventListener("resize", () => {
  if (innerWidth !== M.ancho) {
    medir();
    actual = -1;
  }
});
try {
  if (sessionStorage.getItem("ss")) entrar(true);
} catch (x) {}
