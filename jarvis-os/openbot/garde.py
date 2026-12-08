#!/usr/bin/python3 -I
# JARVIS OS 0.161.0 — garde des routines d'OpenBot (docs/openbot.md, « Les bots spécialisés »).
# OpenBot 0.83/0.84 laisse tout agent créer une routine active pour un autre agent, sans carte. Les routines de l'Assistant sont
# lancées par JARVIS (webhooks, 0.158.0). Ce garde lit la base d'OpenBot EN LECTURE SEULE (root, toutes les 10 minutes) et dépose
# un avis (le canal de hermes-relance : /var/lib/hermes-relance-avis, poussé une fois par JARVIS) pour toute routine, routine de
# canal ou flux (workflow) nouveau ou changé depuis le passage d'avant. Il n'écrit rien dans OpenBot, ne supprime rien.
# Ce que la base contient (noms, consignes) est une donnée : seuls des noms assainis et coupés sortent dans l'avis ; jamais une consigne.
import hashlib, json, os, re, sqlite3, sys, time

DB = os.environ.get("OPENBOT_GARDE_DB", "/var/lib/openbot/.config/OpenBot/openbot.db")
ETAT = os.environ.get("OPENBOT_GARDE_DIR", "/var/lib/openbot-garde")
AVIS = os.environ.get("OPENBOT_GARDE_AVIS", "/var/lib/hermes-relance-avis")
# 0.183.0 : le relevé d'usage pour l'écran « Consommation » de JARVIS : des NOMBRES par jour et par agent (appels, tours, jetons, plus
# gros appel), lus dans agent_usage_records, écrits dans un fichier que le service de JARVIS peut lire (root:jarvis 640). Jamais un
# message, jamais une consigne ; le nom d'un agent est assaini et coupé. Une erreur ici n'arrête jamais le garde des routines.
USAGE = os.environ.get("OPENBOT_USAGE_DIR", "/var/lib/openbot-usage")
USAGE_JOURS = 8

# (table, clé, colonnes lues, table de déclenchement planifié, clé de jointure) ; une table absente (autre version d'OpenBot) est sautée
SOURCES = [
    ("projection_agent_routines", "routine_id", ["agent_id", "name", "instruction", "active"], "projection_routine_triggers", "routine_id"),
    ("projection_channel_routines", "routine_id", ["channel_id", "name", "instruction", "active"], "projection_channel_routine_triggers", "routine_id"),
    ("workflows", "workflow_id", ["title", "graph_revision"], None, None),
]


def sain(t, n=50):
    t = re.sub(r"[^\w .,'’()-]", " ", str(t or ""), flags=re.UNICODE)
    t = re.sub(r"\s+", " ", t).strip()
    return (t[: n - 1] + "…") if len(t) > n else t


def empreinte(*parts):
    return hashlib.sha256("\x1f".join(str(p) for p in parts).encode("utf-8")).hexdigest()[:24]


def tables(con):
    return {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")}


def colonnes(con, t):
    return {r[1] for r in con.execute("PRAGMA table_info(%s)" % t)}


def lire():
    if not os.path.isfile(DB):
        raise SystemExit("base d'OpenBot introuvable : " + DB)
    con = sqlite3.connect("file:" + DB + "?mode=ro", uri=True, timeout=10)
    try:
        ts, vu, absentes = tables(con), {}, []
        for t, cle, cols, trig, jk in SOURCES:
            if t not in ts:
                absentes.append(t)
                continue
            have = colonnes(con, t)
            lues = [c for c in cols if c in have]
            planifies = set()
            if trig and trig in ts:
                planifies = {r[0] for r in con.execute("SELECT %s FROM %s" % (jk, trig))}
            for r in con.execute("SELECT %s, %s FROM %s" % (cle, ", ".join(lues), t)):
                d = dict(zip([cle] + lues, r))
                ident = t + ":" + str(d[cle])
                nom = d.get("name") or d.get("title") or str(d[cle])
                qui = d.get("agent_id") or d.get("channel_id") or ""
                vu[ident] = {"nom": sain(nom), "qui": sain(qui, 16), "planifiee": d[cle] in planifies,
                             "empreinte": empreinte(*[d.get(c) for c in lues], d[cle] in planifies)}
        if "workflow_triggers" in ts:   # un déclencheur planifié dans un flux compte comme un changement du flux
            for wid, sched in con.execute("SELECT workflow_id, COALESCE(schedule_json, '') FROM workflow_triggers WHERE kind = 'schedule'"):
                k = "workflows:" + str(wid)
                if k in vu:
                    vu[k]["planifiee"] = True
                    vu[k]["empreinte"] = empreinte(vu[k]["empreinte"], sched)
        return vu, absentes
    finally:
        con.close()


def ecrire(chemin, obj, mode=0o600, groupe=None):
    tmp = chemin + ".tmp"
    try:
        os.unlink(tmp)
    except FileNotFoundError:
        pass
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, mode)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False)
    if groupe is not None:
        try:
            os.chown(tmp, 0, groupe)
        except OSError:
            pass
    os.replace(tmp, chemin)


def groupe_jarvis():
    try:
        import pwd
        return pwd.getpwnam("jarvis").pw_gid
    except (KeyError, ImportError):
        return None


def aviser(changes):
    g = groupe_jarvis()
    os.makedirs(AVIS, mode=0o750, exist_ok=True)
    if os.geteuid() == 0:
        try:
            os.chown(AVIS, 0, g if g is not None else 0)
        except OSError:
            pass
    noms = ", ".join("« %s »%s" % (c["nom"], " (planifiée)" if c["planifiee"] else "") for c in changes[:4]) + (" et %d autre(s)" % (len(changes) - 4) if len(changes) > 4 else "")
    texte = ("Routine nouvelle ou changée dans OpenBot, pas par JARVIS : " + noms + ". Si ce n'est pas toi, ouvre OpenBot, Routines, et supprime-la ; "
             "dis-le à Claude. Tes routines de l'Assistant passent par JARVIS.")
    ecrire(os.path.join(AVIS, "avis-%d-openbot-routine-%s.json" % (int(time.time()), os.urandom(3).hex())),
           {"cle": "openbot-routine", "titre": "OpenBot : routine à vérifier", "texte": texte[:600], "at": int(time.time())}, mode=0o640, groupe=g)


def jour_paris(iso):
    from datetime import datetime, timezone, timedelta
    d = datetime.fromisoformat(str(iso).replace("Z", "+00:00"))
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    try:
        from zoneinfo import ZoneInfo
        return d.astimezone(ZoneInfo("Europe/Paris")).strftime("%Y-%m-%d")
    except Exception:   # sans la base des fuseaux : l'heure d'hiver
        return d.astimezone(timezone(timedelta(hours=1))).strftime("%Y-%m-%d")


def usage():
    """{at, absent, jours: [{jour, agent, modele, appels, tours, entree, cacheLu, cacheEcrit, sortie, plusGros}]} sur USAGE_JOURS jours."""
    from datetime import datetime, timezone, timedelta
    auj = os.environ.get("OPENBOT_USAGE_AUJOURDHUI") or jour_paris(datetime.now(timezone.utc).isoformat())
    debut = (datetime.strptime(auj, "%Y-%m-%d") - timedelta(days=USAGE_JOURS - 1)).strftime("%Y-%m-%d")
    con = sqlite3.connect("file:" + DB + "?mode=ro", uri=True, timeout=10)
    try:
        ts = tables(con)
        if "agent_usage_records" not in ts:
            return {"at": int(time.time()), "absent": True, "jours": []}
        noms = {}
        if "projection_agents" in ts and "agent_json" in colonnes(con, "projection_agents"):
            for aid, aj in con.execute("SELECT agent_id, agent_json FROM projection_agents"):
                try:
                    n = json.loads(aj).get("name")
                except (ValueError, AttributeError):
                    n = None
                if isinstance(n, str) and n.strip():
                    noms[aid] = sain(n, 24)
        nb = lambda v: int(v) if isinstance(v, (int, float)) and not isinstance(v, bool) and 0 <= v < 1e12 else 0
        acc = {}
        limite = (datetime.strptime(debut, "%Y-%m-%d") - timedelta(days=1)).strftime("%Y-%m-%d")   # un jour de marge pour le fuseau
        for aid, tour, modele, quand, tj in con.execute("SELECT agent_id, turn_id, model, occurred_at, tokens_json FROM agent_usage_records WHERE occurred_at >= ?", (limite,)):
            try:
                jour = jour_paris(quand)
            except ValueError:
                continue
            if jour < debut or jour > auj:
                continue
            try:
                t = json.loads(tj)
            except ValueError:
                t = {}
            if not isinstance(t, dict):
                t = {}
            u, cl, cc, o = nb(t.get("uncachedInput")), nb(t.get("cachedInput")), nb(t.get("cacheCreation")), nb(t.get("output"))
            x = acc.setdefault((jour, aid), {"appels": 0, "tours": set(), "entree": 0, "cacheLu": 0, "cacheEcrit": 0, "sortie": 0, "plusGros": 0, "modeles": {}})
            x["appels"] += 1
            x["tours"].add(tour)
            x["entree"] += u
            x["cacheLu"] += cl
            x["cacheEcrit"] += cc
            x["sortie"] += o
            x["plusGros"] = max(x["plusGros"], u + cl + cc)
            x["modeles"][modele] = x["modeles"].get(modele, 0) + 1
        jours = [{"jour": j, "agent": noms.get(aid) or sain(aid, 16) or "agent", "modele": sain(max(x["modeles"], key=x["modeles"].get), 40), "appels": x["appels"], "tours": len(x["tours"]),
                  "entree": x["entree"], "cacheLu": x["cacheLu"], "cacheEcrit": x["cacheEcrit"], "sortie": x["sortie"], "plusGros": x["plusGros"]} for (j, aid), x in sorted(acc.items())]
        return {"at": int(time.time()), "absent": False, "jours": jours}
    finally:
        con.close()


def usage_ecrire():
    try:
        r = usage()
        g = groupe_jarvis()
        os.makedirs(USAGE, mode=0o750, exist_ok=True)
        if os.geteuid() == 0:
            try:
                os.chown(USAGE, 0, g if g is not None else 0)
            except OSError:
                pass
        ecrire(os.path.join(USAGE, "usage.json"), r, mode=0o640, groupe=g)
        return r
    except Exception as e:   # le relevé ne bloque jamais le garde
        print("relevé d'usage impossible : %s" % sain(e, 120))
        return None


def passer(a_blanc=False):
    if not a_blanc:
        usage_ecrire()
    vu, absentes = lire()
    os.makedirs(ETAT, mode=0o700, exist_ok=True)
    ref_f = os.path.join(ETAT, "routines.json")
    try:
        with open(ref_f, encoding="utf-8") as f:
            ref = json.load(f)
    except (FileNotFoundError, ValueError):
        ref = None
    if ref is None:   # premier passage : la référence est ce qui existe déjà (vérifié à l'installation), aucun avis
        if not a_blanc:
            ecrire(ref_f, vu)
        print("référence posée : %d routine(s) et flux ; tables absentes : %s" % (len(vu), ", ".join(absentes) or "aucune"))
        return 0
    changes = [dict(v, id=k) for k, v in vu.items() if k not in ref or ref[k].get("empreinte") != v["empreinte"]]
    partis = [k for k in ref if k not in vu]
    if changes and not a_blanc:
        aviser(changes)
    if not a_blanc:
        ecrire(ref_f, vu)
    print("%d routine(s) et flux ; %d nouveau(x) ou changé(s)%s ; %d retiré(s)" % (len(vu), len(changes), " (avis déposé)" if changes and not a_blanc else "", len(partis)))
    for c in changes:
        print("  - %s : « %s »%s" % (c["id"].split(":")[0], c["nom"], " (planifiée)" if c["planifiee"] else ""))
    return 0


def etat():
    vu, absentes = lire()
    for k, v in sorted(vu.items(), key=lambda x: x[1]["nom"]):
        print("%s : « %s » %s" % (k.split(":")[0], v["nom"], "planifiée" if v["planifiee"] else "sans horaire (webhook ou à la main)"))
    print("%d au total ; tables absentes : %s" % (len(vu), ", ".join(absentes) or "aucune"))
    return 0


if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else "passer"
    if c == "usage":   # le relevé, affiché sans rien écrire
        print(json.dumps(usage(), ensure_ascii=False, indent=1))
        sys.exit(0)
    sys.exit(passer() if c == "passer" else passer(True) if c == "a-blanc" else etat() if c == "etat" else (print("Usage : garde.py passer|a-blanc|etat|usage") or 1))
