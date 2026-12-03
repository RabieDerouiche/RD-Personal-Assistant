#!/bin/bash
# JARVIS OS — installe l'OCR du serveur (0.148.0 : lire une photo ou un PDF scanné déposé dans Papiers) pour l'utilisateur du service,
# sans droits root : sudo -iu jarvis bash /opt/rd/jarvis-os/server/install/ocr.sh
# RapidOCR (modèles ONNX inclus dans le paquet, gratuit, hors ligne). Environ 500 Mo de disque ; rien ne reste en mémoire entre deux lectures.
# opencv « headless » (sans écran) à la place de celui que RapidOCR demande : celui-là a besoin de libGL, absente d'un serveur sans écran.
# uv : celui déjà installé pour l'écoute (install/ecoute.sh) ; sinon, installé de la même façon que là-bas.
# Idempotent. Défaire : rm -rf ~/ocr (JARVIS revient seul à « À trier » pour les photos).
set -euo pipefail
D="${JARVIS_OCR_DIR:-$HOME/ocr}"
H="$(cd "$(dirname "$0")/.." && pwd)/ocr/ocr_helper.py"
mkdir -p "$D"; rm -f "$D/ok"
export PATH="$HOME/.local/bin:$PATH"
if ! command -v uv >/dev/null; then curl -LsSf https://astral.sh/uv/install.sh | sh; fi
V="$D/venv"
if [ ! -x "$V/bin/python" ]; then rm -rf "$V"; uv venv --python 3.12 "$V"; fi
uv pip install --python "$V/bin/python" --no-deps "rapidocr-onnxruntime==1.2.3"
uv pip install --python "$V/bin/python" "onnxruntime==1.32.0" "opencv-python-headless==5.1.0.95" "numpy<3" "pillow>=11" "pyclipper" "PyYAML" "Shapely" "six" \
  "pypdfium2==5.15.2" "pillow-heif==1.9.0"
uv pip uninstall --python "$V/bin/python" opencv-python >/dev/null 2>&1 || true
# essai : une image inventée avec du texte, lue par le vrai script
T="$D/essai.png"
"$V/bin/python" -I - "$T" <<'PY'
import sys
from PIL import Image, ImageDraw, ImageFont
im = Image.new('RGB', (900, 240), 'white'); d = ImageDraw.Draw(im)
try: f = ImageFont.load_default(size=56)
except TypeError: f = ImageFont.load_default()
d.text((40, 80), 'QUITTANCE DE LOYER', fill='black', font=f); im.save(sys.argv[1])
PY
OUT=$("$V/bin/python" -I "$H" "$T" png 2>&1 || true)
rm -f "$T"
if printf '%s' "$OUT" | grep -q 'QUITTANCE'; then date -u +%FT%TZ > "$D/ok"; echo "OCR prêt : $OUT"; else echo "OCR en échec : $OUT" >&2; exit 1; fi
