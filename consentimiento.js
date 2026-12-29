/* Consentimiento de cookies + publicidad Adsterra.
   Regla: ningún script de Adsterra (bauval.org) se inyecta hasta que el
   visitante acepta. Sin elección o con rechazo, la web funciona igual y
   no se carga publicidad. La elección se guarda en localStorage y puede
   cambiarse desde el botón «Configurar cookies» del pie. Sin librerías. */
(function () {
  "use strict";

  var CLAVE = "mf-consentimiento-cookies";
  var ACEPTADO = "aceptado";
  var RECHAZADO = "rechazado";
  var publicidadCargada = false;
  var banner = null;
  var botonAceptar = null;

  function leerEleccion() {
    try {
      var valor = window.localStorage.getItem(CLAVE);
      return valor === ACEPTADO || valor === RECHAZADO ? valor : null;
    } catch (e) {
      return null;
    }
  }

  function guardarEleccion(valor) {
    try {
      window.localStorage.setItem(CLAVE, valor);
    } catch (e) {
      /* Sin almacenamiento disponible, la elección vale para esta visita. */
    }
  }

  /* --- Publicidad: solo se llama tras aceptar --- */

  function cargarNativo() {
    var hueco = document.querySelector("[data-adsterra-nativo]");
    if (!hueco || document.getElementById("container-bc51cbdde17d040599f9ba45cf5f8e8a")) {
      return 0;
    }
    var contenedor = document.createElement("div");
    contenedor.id = "container-bc51cbdde17d040599f9ba45cf5f8e8a";
    hueco.appendChild(contenedor);
    var script = document.createElement("script");
    script.async = true;
    script.setAttribute("fetchpriority", "high");
    script.setAttribute("data-cfasync", "false");
    script.src = "https://bauval.org/21/bc51cbdde17d040599f9ba45cf5f8e8a";
    hueco.appendChild(script);
    return 1;
  }

  function cargarBanners() {
    /* Un solo tamaño por hueco según el ancho inicial (728x90 si cabe,
       320x50 en móvil). Cada banner va en un iframe srcdoc aislado, así
       atOptions nunca es global ni choca entre cabecera y pie. */
    var ANCHO = { key: "131eb0c3741bc911df95198387ed6a70", width: 728, height: 90, src: "https://bauval.org/22/131eb0c3741bc911df95198387ed6a70" };
    var MOVIL = { key: "2706e0aab79213d5a0964adceef26282", width: 320, height: 50, src: "https://bauval.org/22/2706e0aab79213d5a0964adceef26282" };
    var cfg = window.matchMedia("(min-width: 768px)").matches ? ANCHO : MOVIL;
    var inyectados = 0;
    document.querySelectorAll("[data-adsterra-banner]").forEach(function (hueco) {
      if (hueco.querySelector("iframe")) {
        return;
      }
      var f = document.createElement("iframe");
      f.width = cfg.width;
      f.height = cfg.height;
      f.title = "Publicidad";
      f.setAttribute("scrolling", "no");
      f.style.cssText = "border:0;display:block;margin:0 auto;max-width:100%;overflow:hidden";
      f.srcdoc = "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}</style></head><body>"
        + "<script>atOptions = { 'key' : '" + cfg.key + "', 'format' : 'iframe', 'height' : " + cfg.height + ", 'width' : " + cfg.width + ", 'params' : {} };<\/script>"
        + "<script src=\"" + cfg.src + "\"><\/script>"
        + "</body></html>";
      hueco.appendChild(f);
      inyectados += 1;
    });
    return inyectados;
  }

  function cargarPublicidad() {
    if (publicidadCargada) {
      return;
    }
    if (cargarNativo() + cargarBanners() > 0) {
      publicidadCargada = true;
    }
  }

  /* --- Banner de consentimiento --- */

  function ocultarBanner() {
    if (banner) {
      banner.hidden = true;
    }
  }

  function crearBanner() {
    banner = document.createElement("div");
    banner.className = "consentimiento-cookies";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Consentimiento de cookies");
    banner.setAttribute("aria-describedby", "consentimiento-texto");

    var texto = document.createElement("p");
    texto.id = "consentimiento-texto";
    texto.appendChild(document.createTextNode(
      "Usamos cookies de terceros de Adsterra para mostrar publicidad. " +
      "Solo se cargan si aceptas; si rechazas, puedes seguir leyendo igual. " +
      "Más información en la "
    ));
    var enlace = document.createElement("a");
    enlace.href = "cookies.html";
    enlace.textContent = "política de cookies";
    texto.appendChild(enlace);
    texto.appendChild(document.createTextNode("."));
    banner.appendChild(texto);

    var botones = document.createElement("div");
    botones.className = "consentimiento-botones";

    botonAceptar = document.createElement("button");
    botonAceptar.type = "button";
    botonAceptar.className = "consentimiento-aceptar";
    botonAceptar.textContent = "Aceptar";
    botonAceptar.addEventListener("click", function () {
      guardarEleccion(ACEPTADO);
      ocultarBanner();
      cargarPublicidad();
    });

    var botonRechazar = document.createElement("button");
    botonRechazar.type = "button";
    botonRechazar.className = "consentimiento-rechazar";
    botonRechazar.textContent = "Rechazar";
    botonRechazar.addEventListener("click", function () {
      guardarEleccion(RECHAZADO);
      ocultarBanner();
      if (publicidadCargada) {
        /* Ya se había aceptado en esta visita: recargar deja la página
           sin ningún script publicitario cargado. */
        window.location.reload();
      }
    });

    botones.appendChild(botonAceptar);
    botones.appendChild(botonRechazar);
    banner.appendChild(botones);
    document.body.appendChild(banner);
  }

  function mostrarBanner(enfocar) {
    if (!banner) {
      crearBanner();
    }
    banner.hidden = false;
    if (enfocar && botonAceptar) {
      botonAceptar.focus();
    }
  }

  document.querySelectorAll("[data-abrir-consentimiento]").forEach(function (boton) {
    boton.addEventListener("click", function () {
      mostrarBanner(true);
    });
  });

  var eleccion = leerEleccion();
  if (eleccion === ACEPTADO) {
    cargarPublicidad();
  } else if (eleccion === null) {
    mostrarBanner(false);
  }
  /* Con RECHAZADO no se muestra el banner ni se carga publicidad. */
})();
