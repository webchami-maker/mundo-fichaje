#!/usr/bin/env python3
"""Valida data/movimientos.json antes de publicar.

Procedimiento de actualización (lo ejecuta Muse por cron, mañana y tarde):
1. Buscar novedades del mercado (oficiales, muy cerca, rumores) en medios
   deportivos y anuncios de clubes.
2. Reescribir data/movimientos.json manteniendo el formato y actualizando
   el campo "actualizado". Cada movimiento con fuente y URL verificadas.
3. Ejecutar este script: si pasa, subir el cambio a GitHub (rama main) y
   GitHub Pages republica la web automáticamente.
"""
import json
import sys
from pathlib import Path

RUTA = Path(__file__).parent / "data" / "movimientos.json"
ESTADOS = {"Oficial", "Muy cerca", "Rumor"}
TIPOS = {"Fichaje", "Cesión", "Salida", "Renovación"}
CAMPOS = ["jugador", "desde", "hacia", "tipo", "estado", "liga",
          "fecha", "detalle", "fuente", "url",
          "foto", "foto_autor", "foto_licencia"]


def main() -> int:
    datos = json.loads(RUTA.read_text(encoding="utf-8"))
    errores = []
    if not datos.get("actualizado"):
        errores.append("Falta el campo 'actualizado'")
    movimientos = datos.get("movimientos", [])
    if not movimientos:
        errores.append("No hay movimientos")
    for i, m in enumerate(movimientos):
        for campo in CAMPOS:
            if not str(m.get(campo, "")).strip():
                errores.append(f"Movimiento {i} ({m.get('jugador', '?')}): falta '{campo}'")
        if m.get("estado") not in ESTADOS:
            errores.append(f"Movimiento {i}: estado no válido '{m.get('estado')}'")
        if m.get("tipo") not in TIPOS:
            errores.append(f"Movimiento {i}: tipo no válido '{m.get('tipo')}'")
        if not str(m.get("url", "")).startswith("http"):
            errores.append(f"Movimiento {i}: URL no válida")
        # Foto real con licencia libre de Commons. En dípticos origen/destino,
        # foto_fuente y foto_fuente2 enlazan las fichas de ambas fotografías.
        lic = str(m.get("foto_licencia", ""))
        if lic.startswith(("CC0", "CC BY")) and "NC" not in lic and "ND" not in lic:
            if not str(m.get("foto_fuente", "")).startswith("https://commons.wikimedia.org/"):
                errores.append(f"Movimiento {i}: falta ficha de Commons en foto_fuente")
            if m.get("foto_fuente2") and not str(m["foto_fuente2"]).startswith("https://commons.wikimedia.org/"):
                errores.append(f"Movimiento {i}: foto_fuente2 no es una ficha de Commons")
        else:
            errores.append(f"Movimiento {i}: licencia de foto no permitida '{lic}'")
        if m.get("foto") and not (RUTA.parent.parent / m["foto"]).exists():
            errores.append(f"Movimiento {i}: no existe el archivo {m['foto']}")
    if errores:
        print("JSON NO válido:")
        print("\n".join("- " + e for e in errores))
        return 1
    from collections import Counter
    print(f"JSON válido: {len(movimientos)} movimientos "
          f"{dict(Counter(m['estado'] for m in movimientos))}, "
          f"actualizado {datos['actualizado']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
