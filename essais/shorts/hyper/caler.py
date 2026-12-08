#!/usr/bin/env python3
"""Cale le temps de chaque mot des sous-titres sur la voix réelle.
    <python avec faster_whisper> caler.py <dossier contenant voix.wav et minutage.json>
voix.mjs répartit les mots d'une phrase au nombre de lettres : c'est faux de plusieurs dixièmes de seconde dès qu'une
virgule fait une pause. Ici la bande son est transcrite avec le temps de chaque mot, les mots du script sont appariés aux
mots entendus, et ceux qui ne s'apparient pas (un mot affiché autrement qu'il n'est dit) sont répartis entre leurs voisins."""
import sys, json, subprocess, unicodedata, difflib
import numpy as np
from faster_whisper import WhisperModel

dossier = sys.argv[1]
chemin = dossier + "/minutage.json"
m = json.load(open(chemin, encoding="utf8"))
brut = subprocess.run(["ffmpeg", "-v", "error", "-i", dossier + "/voix.wav", "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout
segs, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(np.frombuffer(brut, dtype=np.float32), language="fr", beam_size=5, word_timestamps=True)
norme = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower()) if c.isalnum())
entendus = [(w.start, w.end, norme(w.word)) for s in segs for w in s.words if norme(w.word)]

mots = [w for g in m["groupes"] for w in g["mots"]]
phrases = [p for s in m["scenes"] for p in s["phrases"]]
apparies, ecart = 0, []
for p in phrases:
    ici = [w for w in mots if p["t0"] - 1e-6 <= w["t0"] < p["t1"] - 1e-6]
    la = [e for e in entendus if p["t0"] - 0.15 <= (e[0] + e[1]) / 2 <= p["t1"] + 0.15]
    pris = {}
    for b in difflib.SequenceMatcher(None, [norme(w["m"]) for w in ici], [e[2] for e in la], autojunk=False).get_matching_blocks():
        for k in range(b.size):
            pris[b.a + k] = la[b.b + k]
    apparies += len(pris)
    i = 0
    while i < len(ici):
        if i in pris:
            a, b = max(p["t0"], pris[i][0]), min(p["t1"], pris[i][1])
            ecart.append(abs(a - ici[i]["t0"])); ici[i]["t0"], ici[i]["t1"] = a, max(a + 0.04, b); i += 1; continue
        j = i
        while j < len(ici) and j not in pris: j += 1
        debut = ici[i - 1]["t1"] if i else p["t0"]
        fin = max(debut + 0.04 * (j - i), max(p["t0"], pris[j][0]) if j < len(ici) else p["t1"])
        total = sum(len(w["m"]) for w in ici[i:j]) or 1
        c = debut
        for w in ici[i:j]:
            d = (fin - debut) * len(w["m"]) / total
            ecart.append(abs(c - w["t0"])); w["t0"], w["t1"] = c, c + d; c += d
        i = j
    for k in range(1, len(ici)):
        ici[k]["t0"] = max(ici[k]["t0"], ici[k - 1]["t0"] + 0.02)
        ici[k - 1]["t1"] = min(max(ici[k - 1]["t1"], ici[k - 1]["t0"] + 0.02), ici[k]["t0"])
    if ici: ici[-1]["t1"] = p["t1"]
fins = {id(w) for p in phrases for w in [x for x in mots if p["t0"] - 1e-6 <= x["t0"] <= p["t1"]][-1:]}
for g in m["groupes"]:
    g["t0"], g["t1"] = g["mots"][0]["t0"], g["mots"][-1]["t1"] + (0.08 if id(g["mots"][-1]) in fins else 0)
m["cale"] = True
json.dump(m, open(chemin, "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(f"{m['id']} : {apparies}/{len(mots)} mots calés sur la voix ; écart moyen avec la répartition aux lettres {np.mean(ecart):.2f} s, pire {max(ecart):.2f} s")
