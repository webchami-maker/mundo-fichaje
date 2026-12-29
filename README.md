# Mundo Fichaje — web del mercado

Web estática gratuita del canal **Mundo Fichaje**: rumores, oficiales, altas, bajas y cesiones del mercado de fichajes, cada movimiento con su estado y su fuente. Sin escudos ni logotipos con copyright.

## Archivos

- `index.html` — estructura de la página.
- `styles.css` — diseño rojo/negro del canal, responsive para móvil.
- `app.js` — carga los datos, pinta tarjetas, filtros, buscador, cinta de última hora y cuenta atrás.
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
- Si no hay foto libre usable de ese jugador, generar **tarjeta gráfica propia** con sus iniciales sobre camiseta genérica (sin parecido facial, sin escudos), guardarla como `img/jugadores/<jugador>-ilustracion.jpg` y marcarla `foto_licencia: "Ilustración propia"`, `foto_autor: "Mundo Fichaje"`, `foto_fuente: ""`. Nunca rellenar con foto de prensa.

## Publicidad (preparada, desactivada)

Hay tres huecos listos sin cargar scripts de terceros: cabecera (`.slot-cabecera` en `index.html`), entre tarjetas (cada 6, generado en `app.js`) y pie (`.slot-pie` en `index.html`). Cada hueco lleva un comentario HTML indicando dónde pegar el código de AdSense cuando la cuenta esté aprobada. Antes de activarlo: aviso de consentimiento de cookies y actualizar `privacidad.html` y `cookies.html` (ya creadas y enlazadas en el pie, requisito de AdSense).
