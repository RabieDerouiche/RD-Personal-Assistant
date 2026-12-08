/* 0.191.0 : espace « Hermes » (hermes-portail-espace.mjs) — état du portail (CRA, notes de frais, télétravail, coffre),
   outils et limites déclarés, sans aucun hôte ni nom de portail, sans aucun montant, ni aucun outil MCP. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHermesPortailEspace, OUTILS_PORTAIL, LIMITES_PORTAIL} from '../hermes-portail-espace.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
let n = 0, ko = 0;
const ok = (nom, c, d) => { n++; if (c) console.log('OK    ' + nom); else { ko++; console.log('ÉCHEC ' + nom + (d !== undefined ? ' :: ' + JSON.stringify(d).slice(0, 700) : '')); } };

const etatTravail = {
  maj: Date.parse('2026-12-08T12:20:00+01:00'),
  aujourdhui: '2026-12-08',
  routines: [
    {
      id: 'semaine', bloc: 'cra', titre: 'CRA de la semaine', qui: 'reel', quiDit: 'Hermes · réel',
      prochaine: 'Aujourd’hui à 12 h 30',
      etapes: [['Jours relevés', 'fait'], ['Proposés', 'fait'], ['À valider sur le portail', 'bloque']],
      derniere: {quand: '2026-12-08T11:30:00Z', quoi: 'Attend ton feu vert dans l’app', par: 'hermes-portail', ok: false},
      toi: 'Relancer Hermes si la session du portail vient d’être rouverte', ouvrir: 'semaine', lundi: '2026-12-07'
    },
    {
      id: 'mois', bloc: 'cra', titre: 'CRA de décembre', mois: '2026-12', qui: 'reel', quiDit: 'Hermes · réel',
      prochaine: 'Fin du mois (26 au 5)',
      etapes: [['Congés validés', 'fait'], ['Mail au client', ''], ['CRA validé', ''], ['CRA du client reçu', ''], ['Rattaché', '']],
      derniere: {quand: '2026-12-07T09:00:00Z', quoi: 'En attente de la fin du mois', par: 'hermes-portail', ok: true},
      attend: 'Attends la fin du mois pour valider le CRA.', rattachable: false,
      signe: {etat: 'attente', mois: '2026-12', dit: 'En attente du CRA signé du client.'},
      toi: null, ouvrir: 'mois'
    },
    {
      id: 'box', bloc: 'frais', titre: 'Note Box', qui: 'reel', quiDit: 'Hermes · réel',
      prochaine: 'Ce mois-ci',
      etapes: [['Facture', 'fait'], ['Saisie', 'encours'], ['Validée', '']],
      derniere: {quand: '2026-12-08T08:15:00Z', quoi: 'Brouillon prêt sur le portail', par: 'hermes-portail', ok: true},
      toi: 'Valider sur le portail quand tu es prêt', ouvrir: 'note',
      note: {cle: 'box', etat: 'saisie', valide: false, prevu: 999.99}   /* piège : ne doit jamais fuiter dans l'API */
    },
    {
      id: 'claude', bloc: 'frais', titre: 'Note Claude', qui: 'reel', quiDit: 'Hermes · réel',
      prochaine: 'Mois prochain',
      etapes: [['Facture', ''], ['Saisie', ''], ['Validée', '']],
      derniere: null, toi: null, ouvrir: 'note',
      note: {cle: 'claude', etat: 'attente', valide: false}
    },
    {
      id: 'teletravail', bloc: 'frais', titre: 'Note de télétravail', qui: 'reel', quiDit: 'Hermes · réel',
      prochaine: '31 déc à 12 h 20',
      etapes: [['Jours comptés', 'fait'], ['Note envoyée', 'fait']],
      derniere: {quand: '2026-11-30T11:21:00Z', quoi: 'Note déposée en brouillon', par: 'hermes-portail', ok: true},
      toi: null, ouvrir: 'note',
      note: {cle: 'teletravail', etat: 'envoye', valide: true}
    }
  ],
  frise: []
};

let coffreEtat = {installe: true, existe: true, ouvert: false, depuis: null, secrets: 2, bloque: 1};
let haListe = {disponible: true, passerelle: 'arrêtée', routines: []};
let semEtat = {etat: 'a_la_main', blocage: 'Session expirée sur le portail'};

const he = createHermesPortailEspace({
  travail: {etat: async () => structuredClone(etatTravail)},
  jours: {etatSemaine: () => structuredClone(semEtat)},
  coffre: {etat: async () => structuredClone(coffreEtat)},
  hermesAdmin: {liste: async () => structuredClone(haListe)},
  now: () => Date.parse('2026-12-08T12:25:00+01:00')
});

const rGet = await he.traiter({method: 'GET'}, '/api/hermes/portail', new URL('http://localhost/api/hermes/portail'));
const b = rGet && rGet.body;
const findR = (id) => (b && b.routines || []).find((x) => x.id === id);

ok('GET /api/hermes/portail renvoie 200 et les clés attendues',
  rGet && rGet.status === 200 && b && b.ok === true && typeof b.maj === 'number'
  && b.coffre && b.coffre.disponible === true && b.coffre.ouvert === false && b.coffre.bloque === 1
  && b.principal && b.principal.actif === false && b.principal.routines === 0
  && Array.isArray(b.routines) && b.routines.length === 5
  && Array.isArray(b.outils) && b.outils.length === OUTILS_PORTAIL.length
  && Array.isArray(b.limites) && b.limites.length === LIMITES_PORTAIL.length, b);

const rSem = findR('cra-semaine'), rMois = findR('cra-mois'), rBox = findR('ndf-box'), rCl = findR('ndf-claude'), rTt = findR('note-teletravail');
ok('routines portail : CRA semaine bloqué avec peutRelancer=true, CRA mois, NDF Box/Claude, note télétravail',
  !!rSem && rSem.categorie === 'cra' && rSem.statut === 'bloque' && rSem.peutRelancer === true && rSem.lundi === '2026-12-07'
  && !!rMois && rMois.categorie === 'cra' && rMois.mois === '2026-12' && rMois.signe && rMois.signe.etat === 'attente'
  && !!rBox && rBox.categorie === 'frais' && rBox.statut === 'en_cours' && rBox.lienTravail === 'travail'
  && !!rCl && rCl.categorie === 'frais' && rCl.statut === 'en_attente'
  && !!rTt && rTt.categorie === 'teletravail' && rTt.statut === 'ok',
  [rSem, rMois, rBox, rCl, rTt]);

ok('aucun montant (prevu) ni donnée de note de frais brute ne fuite dans la réponse',
  !/999\.99|"prevu"/.test(JSON.stringify(b)), b);

coffreEtat = {installe: true, existe: true, ouvert: true, depuis: '2026-12-08T12:24:00Z', secrets: 2, bloque: 0};
haListe = {disponible: true, passerelle: 'active', routines: [{id: 'r1'}]};
semEtat = {etat: 'valide'};
etatTravail.routines[0].etapes = [['Jours relevés', 'fait'], ['Proposés', 'fait'], ['À valider sur le portail', 'encours']];
etatTravail.routines[0].toi = null;
const rOuvert = await he.traiter({method: 'GET'}, '/api/hermes/portail', new URL('http://localhost/api/hermes/portail'));
const sOuvert = rOuvert.body.routines.find((x) => x.id === 'cra-semaine');
ok('coffre ouvert + semaine en cours + Hermes principal actif reflétés en direct',
  rOuvert.body.coffre.ouvert === true && rOuvert.body.coffre.bloque === 0
  && rOuvert.body.principal.actif === true && rOuvert.body.principal.routines === 1
  && sOuvert.statut === 'en_cours' && sOuvert.peutRelancer === false,
  [rOuvert.body.coffre, rOuvert.body.principal, sOuvert]);

const rAutre = await he.traiter({method: 'POST'}, '/api/hermes/portail', new URL('http://localhost/api/hermes/portail'));
const rAutre2 = await he.traiter({method: 'GET'}, '/api/autre', new URL('http://localhost/api/autre'));
ok('autres méthodes ou routes renvoient null', rAutre === null && rAutre2 === null, [rAutre, rAutre2]);

/* Contrôles statiques sur server.mjs, mcp.mjs et hermes-portail-espace.mjs */
const MOD_SRC = fs.readFileSync(path.join(HERE, '..', 'hermes-portail-espace.mjs'), 'utf8');
const SRV_SRC = fs.readFileSync(path.join(HERE, '..', 'server.mjs'), 'utf8');
const MCP_SRC = fs.readFileSync(path.join(HERE, '..', 'mcp.mjs'), 'utf8');
const iAuthed = SRV_SRC.indexOf('if (!authed(req))');
const iRoute = SRV_SRC.indexOf("'/api/hermes/portail'");
const iTrafic = SRV_SRC.indexOf('const TRAFIC = createTrafic(');
const iHermesPortail = SRV_SRC.indexOf('const HERMES_PORTAIL_ESPACE = createHermesPortailEspace(');
const iMcpStart = SRV_SRC.indexOf('const MCP_OUTILS = [');
const iMcpEnd = SRV_SRC.indexOf("].map((o) => exeOutil(o, {google: !['courrier_a_traiter'");
const mcpBloc = iMcpStart >= 0 && iMcpEnd > iMcpStart ? SRV_SRC.slice(iMcpStart, iMcpEnd) : '';

ok('sécurité : aucun outil MCP pour hermes_portail, /api/hermes/portail après authed(req), instanciation après TRAFIC, zéro URL ou montant en dur',
  !/hermes_portail/i.test(MCP_SRC) && !/hermes_portail/i.test(mcpBloc)
  && iAuthed > 0 && iRoute > iAuthed && iTrafic > 0 && iHermesPortail > iTrafic
  && !/https?:\/\//i.test(MOD_SRC) && !/\b(19,|32,|20\s*€|39\s*€)\b/.test(MOD_SRC),
  {iAuthed, iRoute, iTrafic, iHermesPortail});

console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
