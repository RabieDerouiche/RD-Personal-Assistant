#!/usr/bin/env python3
"""JARVIS OS — mesurer la mémoire (Hindsight) et relire par l'IA les notes de l'ancien coffre.

Appelé par install.sh (root, depuis /root/rd), jamais seul :
  outils.py mesurer       <conf> <port>          lecture seule : chiffres seulement (jamais un contenu, jamais la clé)
  outils.py relire-coffre <conf> <port> [max]    relit par l'IA les documents étiquetés « coffre » (route reprocess de Hindsight) :
                                                 un à la fois, attend la fin de chacun, s'arrête au premier échec ; reprend où il
                                                 s'était arrêté (liste des faits dans <conf>/relire-coffre.fait).
La clé est lue dans <conf>/cle, jamais affichée, jamais passée en argument.
"""
import datetime as dt
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BANQUE = 'proprio'
SEUIL = 0.1  # le seuil du client de JARVIS (hindsight.mjs)
# Questions de mesure : générales, sans contenu personnel. La dernière est hors sujet (rien ne doit passer le seuil).
QUESTIONS = [
    "ses règles de travail avec ses assistants",
    "ce qu'il veut pour les couleurs d'un écran",
    "ce qu'il a décidé pour la page Jarvis",
    "comment il veut qu'on lui pose les questions",
    "qui fait quoi parmi ses agents",
    "Quelle est la capitale du Pérou ?",
]


def dire(s):
    print('[memoire] ' + s, flush=True)


def echec(s):
    print('[memoire] REFUS : ' + s, file=sys.stderr, flush=True)
    sys.exit(1)


class Client:
    def __init__(self, conf, port):
        try:
            with open(os.path.join(conf, 'cle')) as f:
                self.cle = f.read().strip()
        except OSError:
            echec("clé illisible : le service n'est pas installé.")
        self.base = 'http://127.0.0.1:%s/v1/default/banks/%s' % (port, BANQUE)

    def appel(self, methode, chemin, corps=None, delai=60):
        donnees = None if corps is None else json.dumps(corps).encode()
        req = urllib.request.Request(self.base + chemin, data=donnees, method=methode,
                                     headers={'Authorization': 'Bearer ' + self.cle, 'Content-Type': 'application/json'})
        t0 = time.monotonic()
        try:
            with urllib.request.urlopen(req, timeout=delai) as r:
                code, texte = r.status, r.read()
        except urllib.error.HTTPError as e:
            code, texte = e.code, e.read()
        except (urllib.error.URLError, TimeoutError, OSError):
            return 0, None, time.monotonic() - t0
        try:
            corps_r = json.loads(texte or b'null')
        except ValueError:
            corps_r = None
        return code, corps_r, time.monotonic() - t0

    def documents(self, tag=None):
        l, depuis = [], 0
        while depuis < 5000:
            q = 'limit=100&offset=%d' % depuis + ('&tags=%s&tags_match=any' % urllib.parse.quote(tag) if tag else '')
            code, c, _ = self.appel('GET', '/documents?' + q)
            if code != 200 or not isinstance(c, dict):
                echec('liste des documents : code %s.' % code)
            page = c.get('items') or []
            l.extend(page)
            if len(page) < 100:
                break
            depuis += 100
        return l

    def operations(self, max_n=500):
        l, depuis = [], 0
        while depuis < max_n:
            code, c, _ = self.appel('GET', '/operations?limit=100&offset=%d&exclude_parents=true' % depuis)
            if code != 200 or not isinstance(c, dict):
                return l
            page = c.get('operations') or []
            l.extend(page)
            if len(page) < 100:
                break
            depuis += 100
        return l


def jour(iso):
    return str(iso or '')[:10]


def mesurer(cl):
    code, st, _ = cl.appel('GET', '/stats')
    if code == 200 and isinstance(st, dict):
        nft = st.get('nodes_by_fact_type') or {}
        dire('banque : %s documents, %s souvenirs (%s), %s opérations en attente, %s en échec.' % (
            st.get('total_documents'), st.get('total_nodes'),
            ', '.join('%s %s' % (k, v) for k, v in sorted(nft.items())) or 'aucun type',
            st.get('pending_operations'), st.get('failed_operations')))
    else:
        dire('banque : statistiques illisibles (code %s).' % code)
    docs = cl.documents()
    par_tag = {}
    for d in docs:
        t = (d.get('tags') or ['sans étiquette'])[0]
        n, u, entiers = par_tag.get(t, (0, 0, 0))
        uc = int(d.get('memory_unit_count') or 0)
        par_tag[t] = (n + 1, u + uc, entiers + (1 if uc <= 1 else 0))
    for t, (n, u, e) in sorted(par_tag.items()):
        dire('documents « %s » : %d, %d souvenirs extraits, %d restés en un seul bloc.' % (t, n, u, e))
    auj = dt.datetime.now(dt.timezone.utc).date()
    jours = [(auj - dt.timedelta(days=i)).isoformat() for i in range(6, -1, -1)]
    nouveaux = {j: 0 for j in jours}
    for d in docs:
        if jour(d.get('created_at')) in nouveaux:
            nouveaux[jour(d.get('created_at'))] += 1
    dire('documents nouveaux par jour (7 j, UTC) : ' + ', '.join('%s %d' % (j[5:], nouveaux[j]) for j in jours) + '.')
    ops = cl.operations()
    par_jour = {j: [0, 0] for j in jours}
    types = {}
    for o in ops:
        j = jour(o.get('created_at'))
        ty = o.get('task_type') or o.get('operation_type') or '?'
        types[ty] = types.get(ty, 0) + 1
        if j in par_jour and ty in ('retain', 'file_convert_retain'):
            par_jour[j][0] += 1
            if o.get('status') == 'failed':
                par_jour[j][1] += 1
    dire('extractions par l\'IA (opérations « retain », 7 j) : ' + ', '.join(
        '%s %d%s' % (j[5:], par_jour[j][0], (' dont %d en échec' % par_jour[j][1]) if par_jour[j][1] else '') for j in jours) + '.')
    dire('opérations gardées par type (toutes dates) : ' + (', '.join('%s %d' % kv for kv in sorted(types.items())) or 'aucune') + '.')
    for i, q in enumerate(QUESTIONS, 1):
        code, r, duree = cl.appel('POST', '/memories/recall', {'query': q, 'budget': 'low', 'max_tokens': 900}, delai=30)
        res = ((r or {}).get('results') or []) if code == 200 and isinstance(r, dict) else []
        notes = [(x.get('scores') or {}).get('reranker') for x in res if isinstance(x, dict)]
        notes = [s for s in notes if isinstance(s, (int, float))]
        utiles = [s for s in notes if s >= SEUIL]
        dire('rappel %d%s : %.1f s, code %s, %d au-dessus du seuil, meilleur %s.' % (
            i, ' (hors sujet)' if i == len(QUESTIONS) else '', duree, code, len(utiles), ('%.2f' % max(notes)) if notes else 'aucun'))


def relire_coffre(cl, conf, maxi):
    fait_f = os.path.join(conf, 'relire-coffre.fait')
    try:
        with open(fait_f) as f:
            faits = set(json.load(f))
    except (OSError, ValueError):
        faits = set()
    docs = [d for d in cl.documents('coffre') if 'coffre' in (d.get('tags') or [])]
    a_faire = [d for d in docs if d.get('id') not in faits]
    avant = sum(int(d.get('memory_unit_count') or 0) for d in docs)
    dire('coffre : %d documents (%d souvenirs), %d déjà relus, %d à relire%s.' % (
        len(docs), avant, len(docs) - len(a_faire), len(a_faire), (' (au plus %d ce passage)' % maxi) if maxi else ''))
    if maxi:
        a_faire = a_faire[:maxi]
    t_debut = time.monotonic()
    for n, d in enumerate(a_faire, 1):
        did = d['id']
        u_avant = int(d.get('memory_unit_count') or 0)
        code, r, _ = cl.appel('POST', '/documents/%s/reprocess' % urllib.parse.quote(did, safe=''))
        op = (r or {}).get('operation_id') if code == 200 else None
        if not op:
            echec('document %d/%d : relecture refusée (code %s). Arrêt : %d relus ce passage.' % (n, len(a_faire), code, n - 1))
        t0, statut = time.monotonic(), ''
        while time.monotonic() - t0 < 300:
            c2, o, _ = cl.appel('GET', '/operations/%s' % urllib.parse.quote(op, safe=''))
            statut = (o or {}).get('status', '') if c2 == 200 else ''
            if statut in ('completed', 'failed', 'cancelled'):
                break
            time.sleep(float(os.environ.get('MEMOIRE_ATTENTE', '3')))
        if statut != 'completed':
            echec('document %d/%d : relecture %s (après %.0f s). Arrêt : %d relus ce passage ; le texte du document est gardé par '
                  'Hindsight, relancer « relire-coffre » le reprend.' % (n, len(a_faire), statut or 'sans fin', time.monotonic() - t0, n - 1))
        c3, dd, _ = cl.appel('GET', '/documents/%s' % urllib.parse.quote(did, safe=''))
        u_apres = int((dd or {}).get('memory_unit_count') or 0) if c3 == 200 else -1
        faits.add(did)
        tmp = fait_f + '.tmp'
        with open(tmp, 'w') as f:
            json.dump(sorted(faits), f)
        os.chmod(tmp, 0o600)
        os.replace(tmp, fait_f)
        dire('document %d/%d : %d → %d souvenirs, %.0f s.' % (n, len(a_faire), u_avant, u_apres, time.monotonic() - t0))
    apres = sum(int(d.get('memory_unit_count') or 0) for d in cl.documents('coffre') if 'coffre' in (d.get('tags') or []))
    dire('relecture finie : %d documents ce passage en %.0f s ; souvenirs du coffre : %d → %d.' % (len(a_faire), time.monotonic() - t_debut, avant, apres))


def main():
    if len(sys.argv) < 4:
        echec('usage : outils.py mesurer|relire-coffre <conf> <port> [max]')
    cmd, conf, port = sys.argv[1:4]
    cl = Client(conf, port)
    if cmd == 'mesurer':
        mesurer(cl)
    elif cmd == 'relire-coffre':
        maxi = int(sys.argv[4]) if len(sys.argv) > 4 and sys.argv[4].isdigit() else 0
        relire_coffre(cl, conf, maxi)
    else:
        echec('commande inconnue : ' + cmd)


if __name__ == '__main__':
    main()
