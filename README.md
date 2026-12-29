# Mundo Fichaje — web del mercado

Web estática gratuita del canal **Mundo Fichaje**: rumores, oficiales, altas, bajas y cesiones del mercado de fichajes, cada movimiento con su estado y su fuente. Sin escudos ni logotipos con copyright.

## Archivos

- `index.html` — estructura de la página.
- `styles.css` — diseño rojo/negro del canal, responsive para móvil.
- `app.js` — carga los datos, pinta tarjetas, filtros, buscador, cinta de última hora y cuenta atrás.
- `consentimiento.js` — banner de consentimiento de cookies y carga de la publicidad: ningún script de Adsterra se inyecta hasta que el visitante acepta (elección en `localStorage`, cambiable desde «Configurar cookies» en el pie).
- `data/movimientos.json` — **los datos**. Es el único archivo que cambia en cada actualización.
- `actualizar_datos.py` — validador del JSON antes de publicar.

## Cómo se actualiza (automático)

La actualización la hace **Muse por cron** (mañana y tarde): busca las novedades del mercado, verifica cada movimiento en su fuente y reescribe `data/movimientos.json` con el mismo formato, actualizando el campo `actualizado`. Después valida con `python3 actualizar_datos.py` y sube el cambio al repositorio; GitHub Pages republica solo en 1-2 minutos. Jose no tiene que tocar nada.

Reglas de datos:

- `estado` solo puede ser `Oficial` (anunciado por un club), `Muy cerca` (acuerdo cerrado a falta de reconocimiento/anuncio) o `Rumor` (publicado por un medio).
- Cada movimiento lleva `jugador`, `desde`, `hacia`, `tipo` (Fichaje, Cesión, Salida, Renovación), `liga`, `fecha` (AAAA-MM-DD), `detalle`, `fuente` y `url` de la noticia.
- Nada de inventar: si no hay fuente enlazable, no entra.

## Desplegar en GitHub Pages (gratis)

1. Crear un repositorio público en GitHub, por ejemplo `mundo-fichaje`.
2. Subir todo el contenido de esta carpeta a la raíz del repositorio (rama `main`).
3. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / (root)** y guardar.
4. En 1-2 minutos la web estará en `https://<usuario>.github.io/mundo-fichaje/`.
5. Cada actualización del JSON que se suba a `main` se publica sola. El `?v=timestamp` de `app.js` evita que el navegador sirva datos viejos de caché.

## Probar en local

```bash
cd mundo-fichaje-web
python3 -m http.server 8000
# abrir http://localhost:8000
```

## Fotos de jugadores (regla obligatoria)

Cada noticia lleva la foto del jugador del que se habla. Regla para todas las actualizaciones automáticas:

- Solo fotos con **licencia libre verificable en Wikimedia Commons**: CC0, CC BY o CC BY-SA (cualquier versión). Nada NC, nada ND, nada de fotos de prensa, clubes, agencias o redes sociales, aunque salgan en Google Imágenes.
- Verificar identidad y licencia vía API de Commons (`imageinfo` + `extmetadata`: `LicenseShortName` y `Artist`) antes de descargar. Descargar a `img/jugadores/<jugador>.jpg` (máx. 640 px de ancho).
- En el JSON, cada movimiento lleva `foto`, `foto_autor`, `foto_licencia` y `foto_fuente` (URL de la ficha en Commons). La tarjeta muestra el crédito pequeño enlazado a la ficha.
- Si no hay foto libre usable de ese jugador, marcarla `foto_licencia: "Ilustración propia"`, `foto_autor: "Mundo Fichaje"`, `foto_fuente: ""`. La web dibuja entonces una **composición gráfica propia en SVG** (imagen de partido entre club de origen y club de destino, del cuello hacia abajo y sin caras: dos torsos/piernas con equipaciones de colores genéricos de ambos clubes, sin escudos ni parecido facial, disputando el balón en un estadio; apellido protagonista, chip con el dato de la operación y banda origen → destino). Cada jugador sin foto tiene su disputa en `ESCENAS` de `app.js` según su operación (proteger el balón en la cesión, sprint por banda, regate oficial con confeti, volea de rumor, despeje…); al añadir un movimiento nuevo sin foto libre, crear su escena ahí en vez de reutilizar la genérica. Nunca rellenar con foto de prensa.
- Preferir siempre foto **en partido/acción** frente a retrato de acto oficial o rueda de prensa, si existe en Commons con licencia libre e identidad clara. Al cambiar una foto, actualizar `foto_autor`, `foto_licencia` y `foto_fuente`, y regenerar `img-data.js` (base64 de las fotos con licencia; las composiciones SVG no van incrustadas).
- Cada tarjeta muestra la banda de traspaso: círculo genérico con iniciales y color aproximado del club de origen → flecha → círculo y nombre del destino (verde oficial, ámbar muy cerca, azul/gris rumor). Sin escudos oficiales. Los clubes nuevos se añaden al mapa `CLUBES` de `app.js`; si no están, se genera un color automático.

## Publicidad (Adsterra, activa)

Tres huecos marcados «Publicidad»: cabecera y pie con banner responsive (728x90 en pantallas anchas, 320x50 en móvil; carga condicional por ancho e iframes `srcdoc` aislados para que `atOptions` no choque entre huecos) y banner nativo una sola vez entre las 6 primeras tarjetas y el resto (`app.js` pinta dos rejillas para no recrearlo al filtrar). **Consentimiento previo obligatorio:** ningún script de Adsterra está en el HTML ni se carga al abrir la web; `consentimiento.js` muestra un banner discreto abajo (Aceptar / Rechazar, enlace a `cookies.html`), guarda la elección en `localStorage` (`mf-consentimiento-cookies`) y solo inyecta el nativo y los banners si el visitante acepta. Si rechaza, no se carga publicidad y la web funciona igual. La elección se puede cambiar con «Configurar cookies» en el pie (pasar de aceptar a rechazar recarga la página sin anuncios). `privacidad.html` y `cookies.html` informan de ello.
