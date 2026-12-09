#!/usr/bin/env python3
"""Relit la bande son d'un Short par transcription et la compare au texte dit, phrase par phrase.
    <python avec faster_whisper> ecouter.py <script.json> <dossier contenant voix.wav et minutage.json>
Claude n'entend pas : c'est le seul contrôle du son. N'écrit rien ; une ligne par phrase où un mot dit manque à l'écoute,
puis une ligne de bilan. Un mot qui manque se corrige dans « dit » (pas dans « sous »), puis « ./film.sh <id> voix »."""
import sys, json, subprocess, unicodedata, difflib
import numpy as np
from faster_whisper import WhisperModel

script = json.load(open(sys.argv[1], encoding="utf8"))
m = json.load(open(sys.argv[2] + "/minutage.json", encoding="utf8"))
brut = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[2] + "/voix.wav", "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout
segs, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(np.frombuffer(brut, dtype=np.float32), language="fr", beam_size=5, word_timestamps=True)
norme = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower()) if c.isalnum())
entendus = [((w.start + w.end) / 2, norme(w.word), w.word.strip()) for s in segs for w in s.words if norme(w.word)]
phrases = [p for s in m["scenes"] for p in s["phrases"]]
total, manques = 0, 0
for i, (p, sp) in enumerate(zip(phrases, script["phrases"])):
    dits = [x for x in (norme(w) for w in sp["dit"].replace("'", " ").replace("’", " ").split()) if x]
    la = [e for e in entendus if p["t0"] - 0.15 <= e[0] <= p["t1"] + 0.15]
    sm = difflib.SequenceMatcher(None, dits, [e[1] for e in la], autojunk=False)
    vus = sum(b.size for b in sm.get_matching_blocks())
    total += len(dits); manques += len(dits) - vus
    if vus < len(dits):
        print(f"phrase {i} ({vus}/{len(dits)}) dit : {sp['dit'][:90]}\n           entendu : {' '.join(e[2] for e in la)[:90]}")
print(f"{script['id']} : {total - manques}/{total} mots dits retrouvés à l'écoute ({len(phrases)} phrases)")
