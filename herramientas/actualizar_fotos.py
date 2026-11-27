"""Prepara las fotos de los eventos para la web de NortComic.

Uso:  python herramientas/actualizar_fotos.py

1. Copiá las fotos de un evento en  fotos/<id-del-evento>/   (el id es el de datos/eventos.json,
   por ejemplo fotos/nortcomic-2026/). Pueden ser .jpg, .jpeg, .png o .webp, de cualquier tamaño.
2. Corré este script. Para cada carpeta:
   - achica las fotos grandes a 1600 px de lado mayor (JPG calidad 85) y las gira según el EXIF,
   - arma miniaturas de 600 px en fotos/<id>/mini/,
   - anota la lista en el campo "fotos" del evento dentro de datos/eventos.json.
   Si la carpeta no tiene evento en el JSON, avisa y crea uno nuevo para completar a mano.
3. Subí los cambios al repo (git add . / commit / push) y GitHub Pages los publica.

Si querés que una foto vaya primero (es la tapa del álbum), poné su nombre empezando con 00_.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Falta Pillow: pip install pillow")

RAIZ = Path(__file__).resolve().parent.parent
DATOS = RAIZ / "datos" / "eventos.json"
FOTOS = RAIZ / "fotos"
EXT = {".jpg", ".jpeg", ".png", ".webp"}
GRANDE, MINI = 1600, 600


def preparar(origen: Path) -> dict:
    """Deja la foto en JPG de hasta 1600 px y genera la miniatura. Devuelve la entrada del JSON."""
    carpeta = origen.parent
    # nombre seguro para la web (GitHub Pages distingue mayúsculas y no le gustan espacios ni tildes)
    nombre = re.sub(r"[^a-z0-9_-]+", "-", unicodedata.normalize("NFKD", origen.stem)
                    .encode("ascii", "ignore").decode().lower()).strip("-") or "foto"
    destino = carpeta / (nombre + ".jpg")
    mini = carpeta / "mini" / destino.name
    mini.parent.mkdir(exist_ok=True)
    rehacer = origen.name != destino.name

    with Image.open(origen) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        if max(im.size) > GRANDE or rehacer:
            im.thumbnail((GRANDE, GRANDE), Image.LANCZOS)
            temporal = carpeta / (nombre + ".tmp")
            im.save(temporal, "JPEG", quality=85, optimize=True, progressive=True)
        else:
            temporal = None
    if temporal:
        origen.unlink()
        temporal.replace(destino)

    with Image.open(destino) as im:
        if not mini.exists() or mini.stat().st_mtime < destino.stat().st_mtime:
            chica = ImageOps.exif_transpose(im).convert("RGB")
            chica.thumbnail((MINI, MINI), Image.LANCZOS)
            chica.save(mini, "JPEG", quality=80, optimize=True, progressive=True)
            mw, mh = chica.size
        else:
            with Image.open(mini) as m:
                mw, mh = m.size

    rel = lambda p: p.relative_to(RAIZ).as_posix()
    return {"img": rel(destino), "mini": rel(mini), "w": mw, "h": mh}


def main():
    datos = json.loads(DATOS.read_text(encoding="utf-8"))
    por_id = {e["id"]: e for e in datos["eventos"]}
    FOTOS.mkdir(exist_ok=True)

    for carpeta in sorted(p for p in FOTOS.iterdir() if p.is_dir()):
        archivos = sorted(p for p in carpeta.iterdir() if p.is_file() and p.suffix.lower() in EXT)
        if not archivos:
            continue
        ev = por_id.get(carpeta.name)
        if ev is None:
            print(f"! fotos/{carpeta.name}: no hay evento con ese id; lo agrego para completar a mano")
            ev = {"id": carpeta.name, "nombre": carpeta.name.replace("-", " ").title(),
                  "fecha": "2000-01-01", "fecha_texto": "", "ciudad": "Jesús María, Córdoba",
                  "descripcion": "", "afiche": "", "fotos": []}
            datos["eventos"].append(ev)
            por_id[ev["id"]] = ev
        textos = {f["img"]: f.get("texto") for f in ev.get("fotos", []) if f.get("texto")}
        fotos = []
        for a in archivos:
            try:
                entrada = preparar(a)
            except Exception as e:  # una foto rota no frena las demás
                print(f"  x {a.name}: {e}")
                continue
            if entrada["img"] in textos:
                entrada["texto"] = textos[entrada["img"]]
            fotos.append(entrada)
        # sin repetidos (un .png y un .jpg con el mismo nombre terminan en el mismo archivo)
        vistos, unicas = set(), []
        for f in sorted(fotos, key=lambda f: f["img"]):
            if f["img"] not in vistos:
                vistos.add(f["img"])
                unicas.append(f)
        ev["fotos"] = unicas
        print(f"  {carpeta.name}: {len(unicas)} fotos")

    DATOS.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Listo: datos/eventos.json actualizado.")


if __name__ == "__main__":
    main()
