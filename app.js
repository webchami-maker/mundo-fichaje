"use strict";
const $ = (id) => document.getElementById(id);
let movimientos = [];

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function claseEstado(e) {
  return "estado-" + e.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
}
function fechaBonita(iso) {
  const d = new Date(iso + "T12:00:00");
  return isNaN(d) ? iso : d.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}
function cuentaAtras(mercado) {
  const ahora = new Date(), abre = new Date(mercado.apertura), cierra = new Date(mercado.cierre);
  const dias = (h) => Math.ceil((h - ahora) / 86400000);
  if (ahora < abre) return `El mercado de LaLiga abre en <b>${dias(abre)} días</b> · cierra el 2 de febrero a las 23:59`;
  if (ahora <= cierra) return `Mercado abierto · quedan <b>${dias(cierra)} días</b> para el cierre (2 de febrero, 23:59)`;
  return "Mercado de invierno cerrado. Nos vemos en verano.";
}
function rellenarFiltro(id, valores) {
  const sel = $(id);
  [...new Set(valores)].sort().forEach((v) => {
    const o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o);
  });
}
// --- Gráfico de traspaso: círculo genérico con iniciales y color aproximado
// del club (sin escudos ni logotipos oficiales). [iniciales, color1, color2, texto, rayas]
const CLUBES = {
  "Villarreal": ["VIL", "#ffe667", "#005187", "#00335c"], "Valencia": ["VAL", "#ffffff", "#f5a300", "#111111"],
  "Real Madrid": ["RM", "#ffffff", "#febe10", "#1a2a6b"], "Racing de Santander": ["RAC", "#009444", "#ffffff", "#ffffff", 1],
  "Elche": ["ELC", "#007a3d", "#ffffff", "#ffffff", 1], "Atlético de Madrid": ["ATM", "#cb3524", "#ffffff", "#ffffff", 1],
  "Al Hilal": ["HIL", "#1c4fd6", "#ffffff", "#ffffff"], "Manchester United": ["MUN", "#da291c", "#fbe122", "#ffffff"],
  "Juventus": ["JUV", "#111111", "#ffffff", "#ffffff", 1], "Arsenal": ["ARS", "#ef0107", "#ffffff", "#ffffff"],
  "Chelsea": ["CHE", "#034694", "#ffffff", "#ffffff"], "Liverpool": ["LIV", "#c8102e", "#f6eb61", "#ffffff"],
  "Roma": ["ROM", "#8e1f2f", "#f0bc42", "#ffffff"], "Cambuur": ["CAM", "#ffd200", "#0057a8", "#00335c", 1],
  "Córdoba": ["COR", "#007a3d", "#ffffff", "#ffffff", 1], "Athletic Club": ["ATH", "#ee2523", "#ffffff", "#ffffff", 1],
  "Bolonia": ["BOL", "#a21c26", "#1b2a6b", "#ffffff", 1], "Espanyol": ["ESP", "#007fc8", "#ffffff", "#ffffff", 1],
  "Everton": ["EVE", "#003399", "#ffffff", "#ffffff"], "Milan": ["MIL", "#fb090b", "#111111", "#ffffff", 1],
  "Aston Villa": ["AVL", "#670e36", "#95bfe5", "#ffffff"], "Bayern Múnich": ["BAY", "#dc052d", "#ffffff", "#ffffff"],
  "Lorient": ["LOR", "#f26522", "#111111", "#ffffff"], "Angers": ["ANG", "#111111", "#ffffff", "#ffffff", 1],
  "Oporto": ["POR", "#00428c", "#ffffff", "#ffffff", 1], "Levante": ["LEV", "#0057a8", "#c8102e", "#ffffff", 1],
  "Fenerbahçe": ["FEN", "#ffed00", "#002d72", "#002d72", 1], "Manchester City": ["MCI", "#6cabdd", "#ffffff", "#0a2a4a"],
  "River Plate": ["RIV", "#ffffff", "#e30613", "#111111"], "Osasuna": ["OSA", "#d21034", "#0a1e46", "#ffffff"],
  "Stade de Reims": ["REI", "#e2001a", "#ffffff", "#ffffff"], "Málaga": ["MAL", "#6cabdd", "#ffffff", "#0a2a4a", 1],
  "Tottenham": ["TOT", "#ffffff", "#132257", "#132257"], "Trabzonspor": ["TRA", "#6f1423", "#4db8e8", "#ffffff", 1],
  "Barcelona": ["BAR", "#a50044", "#004d98", "#ffffff", 1], "Sevilla": ["SEV", "#ffffff", "#f43333", "#c8102e"],
  "Real Sociedad": ["RSO", "#0067b1", "#ffffff", "#ffffff", 1], "Real Betis": ["BET", "#00954c", "#ffffff", "#ffffff", 1],
  "Getafe": ["GET", "#005999", "#ffffff", "#ffffff"], "Celta": ["CEL", "#8ac3ee", "#ffffff", "#0a2a4a"],
  "Girona": ["GIR", "#cd2534", "#ffffff", "#ffffff", 1], "Mallorca": ["MLL", "#e20613", "#111111", "#ffffff"],
  "Rayo Vallecano": ["RAY", "#ffffff", "#e30613", "#111111"], "Alavés": ["ALA", "#0057a8", "#ffffff", "#ffffff", 1],
  "Las Palmas": ["LPA", "#ffe600", "#0057a8", "#00335c"], "Leganés": ["LEG", "#0057a8", "#ffffff", "#ffffff", 1],
  "Valladolid": ["VLL", "#7b2d8b", "#ffffff", "#ffffff", 1], "Granada": ["GRA", "#c8102e", "#ffffff", "#ffffff", 1],
  "Cádiz": ["CAD", "#ffe600", "#0057a8", "#00335c"], "Almería": ["ALM", "#e30613", "#ffffff", "#ffffff", 1],
  "Paris Saint-Germain": ["PSG", "#004170", "#da291c", "#ffffff"], "Inter": ["INT", "#0068a8", "#111111", "#ffffff", 1],
  "Napoli": ["NAP", "#12a0d7", "#ffffff", "#ffffff"], "Borussia Dortmund": ["BVB", "#fde100", "#111111", "#111111"],
  "Newcastle": ["NEW", "#111111", "#ffffff", "#ffffff", 1], "West Ham": ["WHU", "#7a263a", "#1bb1e7", "#ffffff"],
  "Benfica": ["BEN", "#e30613", "#ffffff", "#ffffff"], "Sporting CP": ["SCP", "#008057", "#ffffff", "#ffffff", 1],
};
const PALETA = [["#334155", "#94a3b8"], ["#7c2d12", "#fb923c"], ["#14532d", "#4ade80"], ["#1e3a8a", "#60a5fa"], ["#581c87", "#c084fc"], ["#831843", "#f472b6"]];
function datosClub(nombre) {
  if (CLUBES[nombre]) { const [ini, c1, c2, fg, rayas] = CLUBES[nombre]; return { nombre, ini, c1, c2, fg, rayas: !!rayas }; }
  const ini = nombre.replace(/^(Real|Club|Deportivo|Atlético|Athletic)\s+/i, "").split(/\s+/).slice(0, 3).map((p) => p[0]).join("").toUpperCase();
  let h = 0; for (const ch of nombre) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const [c1, c2] = PALETA[h % PALETA.length];
  return { nombre, ini: ini || "?", c1, c2, fg: "#ffffff", rayas: false };
}
// "Roma (cedido en el Bolonia)" -> {partes:[Roma], nota:"cedido en el Bolonia"}
// "Chelsea, Liverpool o Roma"  -> {partes:[Chelsea, Liverpool, Roma]}
function parseClubes(texto) {
  let nota = "";
  const limpio = String(texto).replace(/\(([^)]+)\)/, (_, n) => { nota = n; return ""; }).trim();
  const partes = limpio.split(/\s*,\s*|\s+o\s+/).map((s) => s.trim()).filter(Boolean).map(datosClub);
  return { partes: partes.length ? partes : [datosClub(limpio || "?")], nota };
}
function circuloClub(c, mini) {
  const fondo = c.rayas
    ? `repeating-linear-gradient(90deg,${c.c1} 0 7px,${c.c2} 7px 14px)`
    : `linear-gradient(135deg,${c.c1} 58%,${c.c2} 58%)`;
  return `<span class="circulo-club${mini ? " circulo-mini" : ""}" style="background:${fondo};color:${c.fg}" title="${esc(c.nombre)}" aria-hidden="true"><span>${esc(c.ini)}</span></span>`;
}
function ladoRuta(clubes, clase) {
  const mini = clubes.partes.length > 1;
  const nombres = clubes.partes.map((c) => c.nombre).join(" / ");
  return `<div class="lado-ruta ${clase}">
    <span class="circulos">${clubes.partes.map((c) => circuloClub(c, mini)).join("")}</span>
    <span class="nombre-club">${esc(nombres)}${clubes.nota ? `<small>${esc(clubes.nota)}</small>` : ""}</span>
  </div>`;
}
function bandaRuta(m, grande) {
  return `<div class="banda-ruta ${claseEstado(m.estado)}${grande ? " banda-grande" : ""}" aria-label="De ${esc(m.desde)} a ${esc(m.hacia)}">
    ${ladoRuta(parseClubes(m.desde), "lado-desde")}
    <span class="flecha-ruta" aria-hidden="true"><i>›</i><i>›</i><i>›</i></span>
    ${ladoRuta(parseClubes(m.hacia), "lado-hacia")}
  </div>`;
}
// Encuadre de cada foto (object-position) para que se vea la acción y la cara.
const ENCUADRE = {
  "alejandro-garnacho.jpg": "50% 12%", "alexander-sorloth.jpg": "50% 18%", "alvaro-carreras.jpg": "50% 18%",
  "amad-diallo.jpg": "50% 14%", "artem-dovbyk.jpg": "55% 22%", "eder-garcia.jpg": "45% 32%",
  "endrick.jpg": "50% 18%", "formose-mendy.jpg": "50% 18%", "ilias-akhomach.jpg": "50% 26%",
  "kenan-yildiz.jpg": "50% 14%", "marcus-rashford.jpg": "50% 14%", "mauro-arambarri.jpg": "50% 28%",
  "ollie-watkins.jpg": "50% 14%", "rayan-ait-nouri.jpg": "50% 32%", "richarlison.jpg": "58% 30%",
  "sergio-akieme.jpg": "50% 22%",
};
// Sin foto libre: composición gráfica propia (silueta genérica en acción, sin
// parecido facial) con los colores de origen y destino y el apellido de fondo.
let uidComposicion = 0;
function composicionSinFoto(m) {
  const idGradiente = "grad-" + (++uidComposicion);
  const o = parseClubes(m.desde).partes[0], d = parseClubes(m.hacia).partes[0];
  const apellido = m.jugador.trim().split(/\s+/).slice(-1)[0].toUpperCase();
  const iniciales = m.jugador.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return `<svg class="composicion" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Composición gráfica de ${esc(m.jugador)}">
    <defs><linearGradient id="${idGradiente}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${o.c1}"/><stop offset=".52" stop-color="#101018"/><stop offset="1" stop-color="${d.c1}"/>
    </linearGradient></defs>
    <rect width="400" height="260" fill="url(#${idGradiente})"/>
    <rect width="400" height="260" fill="#0b0b0f" opacity=".45"/>
    <polygon points="238,0 400,0 400,260 150,260" fill="#ffffff" opacity=".07"/>
    <text x="200" y="118" text-anchor="middle" class="apellido-fondo">${esc(apellido)}</text>
    <ellipse cx="205" cy="232" rx="150" ry="16" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="2"/>
    <line x1="0" y1="232" x2="400" y2="232" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/>
    <g stroke="#0b0b0f" stroke-linecap="round" fill="none" class="silueta">
      <path d="M196 96 L160 118" stroke-width="13"/><path d="M198 96 L236 108" stroke-width="13"/>
      <path d="M190 132 L176 176 L170 216" stroke-width="15"/><path d="M190 132 L230 154 L266 140" stroke-width="15"/>
    </g>
    <path d="M182 78 L214 82 L222 110 L204 114 L200 138 L180 136 L176 110 L162 100 Z" fill="${d.c1}" stroke="#0b0b0f" stroke-width="4" stroke-linejoin="round"/>
    <text x="195" y="116" text-anchor="middle" class="dorsal" fill="${d.fg}">${esc(iniciales)}</text>
    <circle cx="206" cy="60" r="16" fill="#0b0b0f"/>
    <circle cx="292" cy="152" r="15" fill="#ffffff" stroke="#0b0b0f" stroke-width="3"/>
    <polygon points="292,144 299,149 296,157 288,157 285,149" fill="#0b0b0f"/>
    <g stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round">
      <line x1="96" y1="96" x2="140" y2="96"/><line x1="82" y1="122" x2="138" y2="122"/><line x1="104" y1="148" x2="142" y2="148"/>
    </g>
  </svg>`;
}
function tarjeta(m) {
  const sinFoto = m.foto_licencia === "Ilustración propia" || !m.foto_fuente;
  const credito = sinFoto
    ? `Composición gráfica de Mundo Fichaje (sin foto libre disponible)`
    : `<a href="${esc(m.foto_fuente)}" target="_blank" rel="noopener noreferrer">Foto: ${esc(m.foto_autor)} · ${esc(m.foto_licencia)} · Wikimedia Commons</a>`;
  const archivo = String(m.foto || "").split("/").pop();
  const cabecera = sinFoto ? composicionSinFoto(m)
    : `<img src="${esc((window.IMG_DATA || {})[m.foto] || m.foto)}" alt="${esc(m.jugador)} en un partido" loading="lazy" style="object-position:${ENCUADRE[archivo] || "50% 18%"}">`;
  return `<article class="tarjeta ${claseEstado(m.estado)}">
    <figure class="cabecera-tarjeta">
      ${cabecera}
      <div class="velo"></div>
      <div class="fila-etiquetas">
        <span class="etiqueta ${claseEstado(m.estado)}">${esc(m.estado)}</span>
        <span class="etiqueta etiqueta-liga">${esc(m.liga)}</span>
        <span class="etiqueta etiqueta-tipo">${esc(m.tipo)}</span>
        <span class="fecha">${esc(fechaBonita(m.fecha))}</span>
      </div>
      <h3>${esc(m.jugador)}</h3>
      ${bandaRuta(m, sinFoto)}
    </figure>
    <figcaption class="credito">${credito}</figcaption>
    <p class="detalle">${esc(m.detalle)}</p>
    <p class="fuente">Fuente: ${esc(m.fuente)} · <a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">Leer la noticia</a></p>
  </article>`;
}
function pintar() {
  const q = $("buscador").value.trim().toLowerCase();
  const estado = $("filtroEstado").value, liga = $("filtroLiga").value, tipo = $("filtroTipo").value;
  const visibles = movimientos.filter((m) =>
    (!estado || m.estado === estado) && (!liga || m.liga === liga) && (!tipo || m.tipo === tipo) &&
    (!q || `${m.jugador} ${m.desde} ${m.hacia}`.toLowerCase().includes(q)));
  // HUECO PUBLICITARIO entre tarjetas (desactivado): al activar AdSense,
  // sustituir el contenido de .slot-publicidad por el código del anuncio.
  $("rejilla").innerHTML = visibles.map((m, i) =>
    tarjeta(m) + ((i + 1) % 6 === 0 && i + 1 < visibles.length
      ? `<aside class="slot-publicidad" aria-label="Espacio publicitario"><span>Publicidad</span><!-- Pegar aquí el código del anuncio de AdSense (entre tarjetas) --></aside>`
      : "")).join("");
  $("sinResultados").hidden = visibles.length > 0;
}
async function cargar() {
  try {
    const r = await fetch("data/movimientos.json?v=" + Date.now());
    if (!r.ok) throw new Error("HTTP " + r.status);
    const datos = await r.json();
    movimientos = (datos.movimientos || []).slice().sort((a, b) => b.fecha.localeCompare(a.fecha));
    $("cuentaAtras").innerHTML = cuentaAtras(datos.mercado);
    const n = (e) => movimientos.filter((m) => m.estado === e).length;
    $("resumen").innerHTML = [
      [movimientos.length, "Movimientos"], [n("Oficial"), "Oficiales"],
      [n("Muy cerca"), "Muy cerca"], [n("Rumor"), "Rumores"],
    ].map(([c, r]) => `<div><div class="cifra">${c}</div><div class="rotulo">${r}</div></div>`).join("");
    $("cintaTexto").innerHTML = movimientos.slice(0, 10)
      .map((m) => `<span><b>${esc(m.estado.toUpperCase())}</b> ${esc(m.jugador)}: ${esc(m.desde)} ➜ ${esc(m.hacia)}</span>`).join("");
    const act = new Date(datos.actualizado);
    $("actualizado").textContent = "Última actualización: " +
      act.toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) +
      " · " + datos.mercado.nota;
    rellenarFiltro("filtroEstado", movimientos.map((m) => m.estado));
    rellenarFiltro("filtroLiga", movimientos.map((m) => m.liga));
    rellenarFiltro("filtroTipo", movimientos.map((m) => m.tipo));
    pintar();
  } catch (e) {
    $("error").hidden = false;
    $("error").textContent = "No se han podido cargar los movimientos. Recarga la página en unos minutos; si sigue fallando, avisa a Mundo Fichaje.";
    $("cuentaAtras").textContent = "Mercado de invierno 2027";
  }
}
["buscador", "filtroEstado", "filtroLiga", "filtroTipo"].forEach((id) =>
  $(id).addEventListener("input", pintar));
cargar();
