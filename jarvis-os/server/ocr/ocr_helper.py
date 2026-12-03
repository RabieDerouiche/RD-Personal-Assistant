"""JARVIS OS — lecture d'une photo ou d'un PDF scanné (0.148.0). Lancé par ocr.mjs, un fichier à la fois, puis arrêté.
Appel : python -I ocr_helper.py <fichier> <ext> ; rend une ligne JSON {"ok": true, "texte": "..."} ou {"ok": false, "raison": "..."}.
La photo est réduite à 2000 pixels avant la lecture : une photo d'iPhone en pleine taille ferait monter la mémoire à 2 Go (mesuré le
3/12/2026 ; 660 Mo une fois réduite, même texte lu). Seule la première page d'un PDF est lue : elle suffit à le ranger.
Le contenu lu est une donnée : ce script ne fait que l'extraire, il n'écrit rien et n'ouvre aucune adresse."""
import json
import sys

COTE = 2000


def sortir(d):
    sys.stdout.write(json.dumps(d, ensure_ascii=False) + '\n')
    sys.stdout.flush()


def image(chemin, ext):
    from PIL import Image, ImageOps
    Image.MAX_IMAGE_PIXELS = 80_000_000
    if ext == 'pdf':
        import pypdfium2 as pdfium
        doc = pdfium.PdfDocument(chemin)
        if len(doc) == 0:
            return None
        page = doc[0]
        w, h = page.get_size()
        return page.render(scale=max(0.5, min(COTE / max(w, h, 1), 4))).to_pil()
    if ext == 'heic':
        from pillow_heif import register_heif_opener
        register_heif_opener()
    im = Image.open(chemin)
    im.draft('RGB', (COTE, COTE))   # un JPEG est décodé directement à une taille réduite : moins de mémoire
    return ImageOps.exif_transpose(im)


def main():
    if len(sys.argv) != 3 or sys.argv[2] not in ('jpg', 'png', 'heic', 'pdf'):
        return sortir({'ok': False, 'raison': 'appel invalide'})
    try:
        im = image(sys.argv[1], sys.argv[2])
    except Exception as e:  # fichier abîmé, format inattendu
        return sortir({'ok': False, 'raison': 'fichier illisible (' + type(e).__name__ + ')'})
    if im is None:
        return sortir({'ok': True, 'texte': ''})
    im = im.convert('RGB')
    im.thumbnail((COTE, COTE))
    import numpy as np
    from rapidocr_onnxruntime import RapidOCR
    r, _ = RapidOCR()(np.ascontiguousarray(np.asarray(im)[:, :, ::-1]))
    lignes = [str(x[1]) for x in (r or []) if float(x[2]) >= 0.5]
    sortir({'ok': True, 'texte': '\n'.join(lignes)[:20000]})


if __name__ == '__main__':
    main()
