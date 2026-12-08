#!/usr/bin/env python3
"""Faux service Hindsight pour le banc du kit de la mémoire (essais/memoire/install.test.sh).

Ne connaît que les routes dont se servent `install.sh mesurer` et `install.sh relire-coffre` (banque proprio).
Usage : faux-hindsight.py <port> <fichier de la clé> <journal>
Le journal reçoit une ligne par relecture demandée (« reprocess <id> »).
Un document dont l'id contient « echec » voit sa relecture finir en échec.
"""
import json
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT, CLE_F, JOURNAL = int(sys.argv[1]), sys.argv[2], sys.argv[3]
B = '/v1/default/banks/proprio'
DOCS = {}
for i in range(1, 4):
    DOCS['coffre:Notes/n%d.md' % i] = {'tags': ['coffre'], 'units': 1, 'created_at': '2026-12-01T00:00:00+00:00'}
DOCS['coffre:Notes/echec.md'] = {'tags': ['coffre'], 'units': 1, 'created_at': '2026-12-01T00:00:00+00:00'}
DOCS['retenu:1'] = {'tags': ['retenu'], 'units': 2, 'created_at': '2026-12-05T10:00:00+00:00'}
OPS = {}


def doc_json(did, avec_texte=False):
    d = DOCS[did]
    r = {'id': did, 'bank_id': 'proprio', 'created_at': d['created_at'], 'updated_at': d['created_at'],
         'memory_unit_count': d['units'], 'tags': d['tags'], 'text_length': 20}
    if avec_texte:
        r['original_text'] = 'TEXTE-SECRET du document'
    return r


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def rendre(self, code, corps):
        b = json.dumps(corps).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def cle_ok(self):
        with open(CLE_F) as f:
            if self.headers.get('Authorization') != 'Bearer ' + f.read().strip():
                self.rendre(401, {'detail': 'clé'})
                return False
        return True

    def do_GET(self):
        if not self.cle_ok():
            return
        u = urllib.parse.urlsplit(self.path)
        q = urllib.parse.parse_qs(u.query)
        p = urllib.parse.unquote(u.path)
        if p == B + '/stats':
            return self.rendre(200, {'bank_id': 'proprio', 'total_documents': len(DOCS), 'total_nodes': sum(d['units'] for d in DOCS.values()),
                                     'nodes_by_fact_type': {'world': 3, 'experience': 2}, 'pending_operations': 0, 'failed_operations': 0})
        if p == B + '/documents':
            tags = q.get('tags') or []
            ids = [i for i in DOCS if not tags or set(tags) & set(DOCS[i]['tags'])]
            off, lim = int(q.get('offset', ['0'])[0]), int(q.get('limit', ['100'])[0])
            return self.rendre(200, {'items': [doc_json(i) for i in ids[off:off + lim]], 'total': len(ids), 'limit': lim, 'offset': off})
        if p.startswith(B + '/documents/'):
            did = p[len(B + '/documents/'):]
            return self.rendre(200, doc_json(did, True)) if did in DOCS else self.rendre(404, {'detail': 'absent'})
        if p == B + '/operations':
            l = [{'id': k, 'task_type': 'retain', 'created_at': v['created_at'], 'status': v['status']} for k, v in OPS.items()]
            return self.rendre(200, {'bank_id': 'proprio', 'total': len(l), 'limit': 100, 'offset': 0, 'operations': l})
        if p.startswith(B + '/operations/'):
            op = OPS.get(p[len(B + '/operations/'):])
            if not op:
                return self.rendre(404, {'detail': 'absent'})
            if op['status'] == 'pending':  # finit au premier passage suivant
                op['status'] = 'failed' if 'echec' in op['doc'] else 'completed'
                if op['status'] == 'completed':
                    DOCS[op['doc']]['units'] = 4
                return self.rendre(200, {'id': p.rsplit('/', 1)[1], 'status': 'processing'})
            return self.rendre(200, {'id': p.rsplit('/', 1)[1], 'status': op['status']})
        self.rendre(404, {'detail': 'route inconnue'})

    def do_POST(self):
        if not self.cle_ok():
            return
        n = int(self.headers.get('Content-Length') or 0)
        corps = json.loads(self.rfile.read(n) or b'{}')
        p = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if p == B + '/memories/recall':
            hors = 'Pérou' in corps.get('query', '')
            return self.rendre(200, {'results': [{'text': 'TEXTE-SECRET', 'scores': {'reranker': 0.00005 if hors else 0.91}},
                                                 {'text': 'TEXTE-SECRET', 'scores': {'reranker': 0.02}}]})
        if p.startswith(B + '/documents/') and p.endswith('/reprocess'):
            did = p[len(B + '/documents/'):-len('/reprocess')]
            if did not in DOCS:
                return self.rendre(404, {'detail': 'absent'})
            with open(JOURNAL, 'a') as f:
                f.write('reprocess %s\n' % did)
            op = 'op%d' % (len(OPS) + 1)
            OPS[op] = {'doc': did, 'status': 'pending', 'created_at': '2026-12-08T20:00:00+00:00'}
            return self.rendre(200, {'success': True, 'operation_id': op, 'items_count': 1})
        self.rendre(404, {'detail': 'route inconnue'})


HTTPServer(('127.0.0.1', PORT), H).serve_forever()
