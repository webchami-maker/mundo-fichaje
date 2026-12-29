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
function tarjeta(m) {
  const credito = m.foto_fuente
    ? `<a href="${esc(m.foto_fuente)}" target="_blank" rel="noopener noreferrer">Foto: ${esc(m.foto_autor)} · ${esc(m.foto_licencia)} · Wikimedia Commons</a>`
    : `Ilustración de Mundo Fichaje`;
  return `<article class="tarjeta">
    <figure class="foto-jugador">
      <img src="${esc((window.IMG_DATA||{})[m.foto]||m.foto)}" alt="${esc(m.jugador)}" loading="lazy">
      <figcaption>${credito}</figcaption>
    </figure>
    <div class="fila-etiquetas">
      <span class="etiqueta ${claseEstado(m.estado)}">${esc(m.estado)}</span>
      <span class="etiqueta etiqueta-liga">${esc(m.liga)}</span>
      <span class="fecha">${esc(fechaBonita(m.fecha))}</span>
    </div>
    <h3>${esc(m.jugador)}</h3>
    <p class="ruta"><span class="desde">${esc(m.desde)}</span><span class="flecha">➜</span><span class="hacia">${esc(m.hacia)}</span></p>
    <p class="tipo">${esc(m.tipo)}</p>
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
