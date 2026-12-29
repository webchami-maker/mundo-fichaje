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
// Sin foto libre: composición gráfica propia de partido entre el club de
// origen (izquierda) y el de destino (derecha), del cuello hacia abajo y sin
// caras: dos torsos/piernas con equipaciones de colores genéricos de ambos
// clubes —sin escudos ni parecido facial— disputando el balón en el centro.
// Escena de estadio (grada, focos, césped), apellido protagonista, chip con el
// dato de la operación y banda origen -> destino sobre la SVG. Cada jugador
// tiene su disputa según su operación; el trazo discontinuo marca lo no
// cerrado (cesión/rumor) y el oficial lleva confeti.
let uidComposicion = 0;
const ESCENAS = {
  // Cesión: el destino protege el balón con la suela, el origen llega a robar.
  "Thiago Pitarch": {
    chip: "CESIÓN HASTA JUNIO", motivo: "pase", balon: [236, 178, 15],
    origen: { brazoA: [[132, 36], [108, 66], [116, 96]], brazoB: [[212, 38], [234, 62], [226, 92]],
              piernaA: [[156, 130], [146, 162], [150, 192]], piernaB: [[190, 130], [214, 154], [226, 176]] },
    destino: { brazoA: [[256, 38], [234, 64], [242, 94]], brazoB: [[336, 36], [360, 66], [352, 96]],
               piernaA: [[282, 130], [262, 152], [246, 170]], piernaB: [[314, 130], [322, 162], [318, 192]] },
  },
  // Banda izquierda: sprint hombro con hombro pegados a la línea.
  "Germán Valera": {
    chip: "BANDA IZQUIERDA", motivo: "sprint", balon: [252, 176, 15],
    origen: { brazoA: [[132, 36], [104, 58], [114, 86]], brazoB: [[212, 38], [236, 56], [228, 84]],
              piernaA: [[156, 130], [128, 150], [104, 146]], piernaB: [[190, 130], [218, 148], [234, 172]] },
    destino: { brazoA: [[256, 38], [232, 58], [242, 86]], brazoB: [[336, 36], [362, 56], [352, 84]],
               piernaA: [[282, 130], [258, 154], [244, 176]], piernaB: [[314, 130], [338, 152], [342, 182]] },
  },
  // Extremo oficial: regate cruzando la pierna ante el defensor.
  "Ilyes Hamache": {
    chip: "OFICIAL · HASTA 2032", motivo: "regate", balon: [236, 178, 15],
    origen: { brazoA: [[132, 36], [106, 68], [114, 98]], brazoB: [[212, 38], [236, 66], [228, 96]],
              piernaA: [[156, 130], [140, 162], [138, 192]], piernaB: [[190, 130], [206, 160], [214, 188]] },
    destino: { brazoA: [[256, 38], [232, 66], [240, 94]], brazoB: [[336, 36], [362, 64], [354, 94]],
               piernaA: [[282, 130], [258, 158], [278, 184]], piernaB: [[314, 130], [326, 162], [322, 192]] },
  },
  // Delantero: volea disputada, el defensor mete la pierna a bloquear.
  "Roberto Fernández": {
    chip: "CLÁUSULA: 35 M€", motivo: "remate", balon: [234, 82, 16],
    origen: { brazoA: [[132, 36], [104, 60], [110, 92]], brazoB: [[212, 38], [232, 58], [224, 88]],
              piernaA: [[156, 130], [148, 162], [152, 192]], piernaB: [[190, 128], [214, 110], [222, 94]] },
    destino: { brazoA: [[256, 38], [234, 62], [242, 92]], brazoB: [[336, 36], [362, 60], [354, 92]],
               piernaA: [[282, 128], [258, 114], [248, 96]], piernaB: [[314, 130], [324, 162], [320, 192]] },
  },
  // Central cedido: salto y despeje disputado a la altura del pecho.
  "Dominik Prpić": {
    chip: "CESIÓN · OPCIÓN 7 M€", motivo: "despeje", balon: [234, 64, 16],
    origen: { brazoA: [[132, 36], [104, 56], [108, 88]], brazoB: [[212, 38], [230, 60], [222, 90]],
              piernaA: [[156, 130], [140, 156], [150, 182]], piernaB: [[190, 130], [206, 154], [200, 180]] },
    destino: { brazoA: [[256, 38], [238, 60], [246, 90]], brazoB: [[336, 36], [362, 56], [356, 88]],
               piernaA: [[282, 130], [266, 154], [272, 180]], piernaB: [[314, 130], [330, 154], [324, 180]] },
  },
};
const ESCENA_GENERICA = ESCENAS["Thiago Pitarch"];
function composicionSinFoto(m) {
  const uid = "cmp" + (++uidComposicion);
  const o = parseClubes(m.desde).partes[0], d = parseClubes(m.hacia).partes[0];
  const e = ESCENAS[m.jugador] || { ...ESCENA_GENERICA, chip: String(m.tipo || "").toUpperCase() };
  const apellido = m.jugador.trim().split(/\s+/).slice(-1)[0].toUpperCase();
  const iniciales = m.jugador.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const tamApellido = Math.max(30, Math.min(48, Math.round(270 / apellido.length)));
  const colorEstado = { "Oficial": "#19c37d", "Muy cerca": "#ffb300" }[m.estado] || "#7ea2ff";
  const pts = (a) => a.map((p) => p.join(",")).join(" ");
  const tramo = (a, desde, hasta) => {
    const seg = []; let total = 0;
    for (let i = 1; i < a.length; i++) { const l = Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); seg.push(l); total += l; }
    const en = (f) => {
      let queda = f * total;
      for (let i = 1; i < a.length; i++) {
        if (queda <= seg[i - 1] || i === a.length - 1) {
          const t = seg[i - 1] ? Math.min(1, queda / seg[i - 1]) : 0;
          return [a[i - 1][0] + (a[i][0] - a[i - 1][0]) * t, a[i - 1][1] + (a[i][1] - a[i - 1][1]) * t];
        }
        queda -= seg[i - 1];
      }
      return a[a.length - 1];
    };
    return pts([en(desde), ...a.filter((_, i) => {
      const f = seg.slice(0, i).reduce((s, l) => s + l, 0) / total;
      return f > desde && f < hasta;
    }), en(hasta)]);
  };
  const miembro = (a, ancho, color) =>
    `<polyline points="${pts(a)}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const [bx, by, br] = e.balon;
  // Figura del cuello hacia abajo: cuello y hombros entran por arriba del
  // encuadre, sin cabeza ni cara. cx = centro del torso.
  const figura = (cx, kit, pose, etiqueta, esDestino) => {
    const inc = esDestino ? -9 : 9;
    const torso = `${cx - 45 + inc},32 ${cx - 30 + inc},15 ${cx + 30 + inc},15 ${cx + 45 + inc},32 ${cx + 35},104 ${cx - 35},104`;
    const pantalon = `${cx - 36},100 ${cx + 36},100 ${cx + 38},134 ${cx + 9},134 ${cx},117 ${cx - 9},134 ${cx - 38},134`;
    const colorPantalon = ["#ffffff", "#febe10", "#f5a300", "#f6eb61", "#ffe667"].includes(kit.c2) ? "#17172a" : kit.c2;
    const silueta = `<g transform="translate(4,0)" opacity=".45">
        ${miembro(pose.brazoA, 16, kit.c1)}${miembro(pose.brazoB, 16, kit.c1)}
        ${miembro(pose.piernaA, 18, kit.c1)}${miembro(pose.piernaB, 18, kit.c1)}
        <polygon points="${torso}" fill="${kit.c1}" stroke="${kit.c1}" stroke-width="10" stroke-linejoin="round"/>
        <polygon points="${pantalon}" fill="${kit.c1}" stroke="${kit.c1}" stroke-width="8" stroke-linejoin="round"/>
      </g>`;
    return `${silueta}<g class="silueta">
      ${miembro(pose.brazoA, 16, "#101018")}${miembro(pose.brazoB, 16, "#101018")}
      ${miembro(pose.piernaA, 18, "#101018")}${miembro(pose.piernaB, 18, "#101018")}
      <polyline points="${tramo(pose.piernaA, .6, 1)}" fill="none" stroke="${kit.c1}" stroke-width="15" stroke-linecap="round"/>
      <polyline points="${tramo(pose.piernaB, .6, 1)}" fill="none" stroke="${kit.c1}" stroke-width="15" stroke-linecap="round"/>
      <polygon points="${pantalon}" fill="${colorPantalon}" stroke="#101018" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="${torso}" fill="${kit.rayas ? `url(#${uid}-kit-${esDestino ? "d" : "o"})` : kit.c1}" stroke="#101018" stroke-width="4" stroke-linejoin="round"/>
      ${kit.rayas ? "" : `<polygon points="${cx - 40},66 ${cx + 40},50 ${cx + 40},62 ${cx - 40},78" fill="${kit.c2}" opacity=".9"/>`}
      <polygon points="${cx - 9 + inc},0 ${cx + 9 + inc},0 ${cx + 11 + inc},18 ${cx - 11 + inc},18" fill="#101018"/>
      <path d="M${cx - 15 + inc},15 L${cx + inc},31 L${cx + 15 + inc},15 L${cx + 8 + inc},15 L${cx + inc},24 L${cx - 8 + inc},15 Z" fill="${kit.c2}"/>
      <polyline points="${tramo(pose.brazoA, 0, .22)}" fill="none" stroke="${kit.c1}" stroke-width="19" stroke-linecap="round"/>
      <polyline points="${tramo(pose.brazoB, 0, .22)}" fill="none" stroke="${kit.c1}" stroke-width="19" stroke-linecap="round"/>
      <rect x="${cx - 17 + inc / 2}" y="38" width="34" height="22" rx="6" fill="rgba(5,5,10,.38)"/>
      <text x="${cx + inc / 2}" y="54" text-anchor="middle" class="dorsal" fill="#ffffff">${esc(etiqueta)}</text>
      ${[pose.piernaA, pose.piernaB].map((p) => {
        const [fx, fy] = p[p.length - 1];
        return `<ellipse cx="${fx + 4}" cy="${fy + 3}" rx="11" ry="5" fill="#050508"/>`;
      }).join("")}
    </g>`;
  };
  const motivos = {
    pase: `<path d="M${bx - 12},${by - 12} Q168,92 104,84" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
      <circle cx="92" cy="84" r="13" fill="none" stroke="${colorEstado}" stroke-width="3"/>
      <circle cx="92" cy="84" r="4" fill="${colorEstado}"/>`,
    sprint: `<g stroke="#ffffff" stroke-linecap="round" opacity=".6">
      <line x1="24" y1="58" x2="104" y2="58" stroke-width="5"/><line x1="14" y1="84" x2="112" y2="84" stroke-width="4"/>
      <line x1="34" y1="110" x2="108" y2="110" stroke-width="5"/></g>
      <line x1="16" y1="198" x2="384" y2="160" stroke="#ffffff" stroke-opacity=".5" stroke-width="3"/>`,
    regate: `<polyline points="266,184 294,164 314,184 344,168" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" stroke-linejoin="round"/>
      <g>${[[52, 40, "#19c37d"], [92, 28, "#ffffff"], [356, 34, "#19c37d"], [374, 66, "#ffffff"], [40, 76, "#ffe667"], [366, 108, "#ffe667"]]
        .map(([x, y, c], i) => i % 2
          ? `<circle cx="${x}" cy="${y}" r="3.5" fill="${c}" opacity=".9"/>`
          : `<rect x="${x}" y="${y}" width="9" height="4" rx="1" fill="${c}" opacity=".9" transform="rotate(${i * 37} ${x} ${y})"/>`).join("")}</g>`,
    remate: `<path d="M${bx + 18},${by + 14} Q${bx + 44},${by + 10} ${bx + 62},${by - 4}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>
      <g stroke="#ffffff" stroke-opacity=".85" stroke-width="4" stroke-linecap="round">
      <line x1="378" y1="40" x2="378" y2="168"/><line x1="378" y1="40" x2="400" y2="40"/></g>
      <g stroke="#ffffff" stroke-opacity=".22" stroke-width="1.5">
      <line x1="378" y1="66" x2="400" y2="66"/><line x1="378" y1="94" x2="400" y2="94"/>
      <line x1="378" y1="122" x2="400" y2="122"/><line x1="378" y1="150" x2="400" y2="150"/></g>`,
    despeje: `<path d="M296,14 L356,38 L356,112 Q356,168 296,190 Q236,168 236,112 L236,38 Z" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="4" stroke-linejoin="round"/>
      <g stroke="${colorEstado}" stroke-width="3.5" stroke-linecap="round" opacity=".9">
      <line x1="${bx - 30}" y1="${by - 18}" x2="${bx - 42}" y2="${by - 28}"/>
      <line x1="${bx + 30}" y1="${by - 18}" x2="${bx + 42}" y2="${by - 28}"/>
      <line x1="${bx}" y1="${by - 26}" x2="${bx}" y2="${by - 40}"/></g>`,
  };
  const patronKit = (kit, sufijo) => kit.rayas
    ? `<pattern id="${uid}-kit-${sufijo}" width="16" height="10" patternUnits="userSpaceOnUse">
        <rect width="8" height="10" fill="${kit.c1}"/><rect x="8" width="8" height="10" fill="${kit.c2}"/>
      </pattern>` : "";
  return `<svg class="composicion" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Composición gráfica de partido: ${esc(m.desde)} contra ${esc(m.hacia)} disputando el balón, sin caras">
    <defs>
      <linearGradient id="${uid}-cielo" x1="0" y1="0" x2="1" y2="0.7">
        <stop offset="0" stop-color="${o.c1}"/><stop offset=".52" stop-color="#101018"/><stop offset="1" stop-color="${d.c1}"/>
      </linearGradient>
      <linearGradient id="${uid}-cesped" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#175c36"/><stop offset="1" stop-color="#081f13"/>
      </linearGradient>
      <radialGradient id="${uid}-brillo">
        <stop offset="0" stop-color="#ffffff" stop-opacity=".5"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
      <pattern id="${uid}-grada" width="11" height="9" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.7" fill="#ffffff" opacity=".26"/><circle cx="8.5" cy="7" r="1.7" fill="#ffffff" opacity=".15"/>
      </pattern>
      ${patronKit(o, "o")}${patronKit(d, "d")}
    </defs>
    <rect width="400" height="162" fill="url(#${uid}-cielo)"/>
    <rect width="400" height="162" fill="#0b0b0f" opacity=".42"/>
    <polygon points="252,0 400,0 400,162 176,162" fill="${d.c1}" opacity=".16"/>
    <polygon points="0,0 118,0 58,162 0,162" fill="${o.c1}" opacity=".18"/>
    <ellipse cx="362" cy="32" rx="52" ry="34" fill="url(#${uid}-brillo)"/>
    <g>${[-14, 0, 14].map((dx) => [-7, 7].map((dy) =>
      `<circle cx="${362 + dx}" cy="${32 + dy}" r="4.5" fill="#ffffff" opacity=".95"/>`).join("")).join("")}</g>
    <rect x="0" y="102" width="400" height="48" fill="#0d0d16" opacity=".48"/>
    <rect x="0" y="102" width="400" height="48" fill="url(#${uid}-grada)"/>
    <line x1="0" y1="102" x2="400" y2="102" stroke="#ffffff" stroke-opacity=".4" stroke-width="2.5"/>
    <text x="54" y="198" class="apellido-fondo" font-size="${tamApellido}" transform="rotate(-90 54 198)">${esc(apellido)}</text>
    <rect x="0" y="150" width="400" height="13" fill="#0b0b0f" opacity=".88"/>
    <rect x="0" y="150" width="200" height="3" fill="${o.c1}"/><rect x="200" y="150" width="200" height="3" fill="${d.c1}"/>
    <rect x="0" y="163" width="400" height="97" fill="url(#${uid}-cesped)"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => i % 2 ? "" :
      `<polygon points="${i * 67},260 ${i * 67 + 67},260 ${200 + (i - 2) * 34},163 ${200 + (i - 3) * 34},163" fill="#ffffff" opacity=".045"/>`).join("")}
    <ellipse cx="200" cy="212" rx="128" ry="20" fill="none" stroke="#ffffff" stroke-opacity=".32" stroke-width="2.5"/>
    <line x1="0" y1="163" x2="400" y2="163" stroke="#ffffff" stroke-opacity=".45" stroke-width="2"/>
    ${motivos[e.motivo] || ""}
    <ellipse cx="172" cy="198" rx="72" ry="9" fill="#000000" opacity=".42"/>
    <ellipse cx="296" cy="198" rx="72" ry="9" fill="#000000" opacity=".42"/>
    ${figura(172, o, e.origen, o.ini, false)}
    ${figura(296, d, e.destino, iniciales, true)}
    <circle cx="${bx}" cy="${by}" r="${br + 9}" fill="#ffffff" opacity=".16"/>
    <circle cx="${bx}" cy="${by}" r="${br + 2}" fill="#ffffff" stroke="#101018" stroke-width="3"/>
    <polygon points="${bx},${by - (br + 2) * .45} ${bx + (br + 2) * .43},${by - (br + 2) * .14} ${bx + (br + 2) * .27},${by + (br + 2) * .37} ${bx - (br + 2) * .27},${by + (br + 2) * .37} ${bx - (br + 2) * .43},${by - (br + 2) * .14}" fill="#101018"/>
    <g>
      <rect x="14" y="122" width="${46 + e.chip.length * 8.7}" height="25" rx="12.5" fill="rgba(5,5,10,.78)" stroke="${colorEstado}" stroke-width="2"/>
      <circle cx="29" cy="134.5" r="4.5" fill="${colorEstado}"/>
      <text x="40" y="139" class="chip-op">${esc(e.chip)}</text>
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
  // Publicidad nativa Adsterra: hueco fijo en index.html entre la primera
  // rejilla (6 tarjetas) y el resto; no se recrea al filtrar para no duplicar
  // el contenedor ni recargar el script.
  $("rejilla").innerHTML = visibles.slice(0, 6).map(tarjeta).join("");
  $("rejillaResto").innerHTML = visibles.slice(6).map(tarjeta).join("");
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
