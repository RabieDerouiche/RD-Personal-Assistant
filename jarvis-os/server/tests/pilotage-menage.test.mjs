/* Banc du ménage de Pilotage (0.190.0) : node jarvis-os/server/tests/pilotage-menage.test.mjs — données inventées */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {menage, ARCHIVES, STATUTS} from '../pilotage-menage.mjs';
import {construireMagasin, ecrireMagasin, lireMagasin, construireAtoi} from '../pilotage-local.mjs';
import {cliPilotage} from '../pilotage-cli.mjs';
import {vue} from '../pilotage-vues.mjs';
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info ? ' :: ' + info : '')); if (!cond) fails++; };

const ONGLETS = () => ({
  Canal: [['Date', 'De', 'Pour', 'Type', 'Message', 'Statut', 'Réponse', 'Objet'],
    ['01/11/2026', 'Lui', 'Bot arrêté', 'Reprise', 'Reprends la demande A', 'En cours', 'Reprise notée', 'Sujet A'],
    ['02/11/2026', 'Lui', 'Bot arrêté', 'Reprise', 'Reprends la demande B', 'En cours', '', 'Sujet B'],
    ['03/11/2026', 'Bot vivant', 'Rabie', 'Demande', 'Choisir une date', 'À faire', '', 'Sujet C'],
    ['04/11/2026', 'Lui', 'Bot vivant', 'Ordre', 'Déjà réglé', 'Fait', 'Vu', 'Sujet D']],
  'Échéances': [['Date', 'Sujet', 'Statut', 'Bot'], ['27/11/2026', 'Promotion passée', 'À venir', 'Bot arrêté'], ['15/01/2027', 'Rendez-vous', 'À venir', 'Bot vivant']],
  'Tâches': [['Tâche', 'Pour le', 'Statut'], ['Vieille tâche', '01/11/2026', 'À faire']],
  Autonomie: [['Règle', 'Bot', 'Niveau'], ['Règle un', 'Bot arrêté', 'Seul'], [], ['Règle deux', 'Bot arrêté', 'Avec oui']],
  Faits: [['Domaine', 'Fait', 'Valeur'], ['Système', 'Grok Bot arrêté le', '26/11/2026'], ['Système', 'Sonnette Bot arrêté', 'adresse']],
  'À toi': [['À toi', ''], ['Depuis le', 'Bot', 'Sujet', 'Ce qu\'on attend de toi'], ['', '', '', '']],
});
const magasin = () => construireMagasin({onglets: ONGLETS(), ordre: Object.keys(ONGLETS()), at: 1});
const PLAN = {le: '08/12/2026', actions: [
  {onglet: 'Canal', ligne: 2, attendu: 'Bot arrêté', statut: 'Annulé', note: 'Bot arrêté : suivi par un autre.'},
  {onglet: 'Canal', ligne: 3, attendu: 'Bot arrêté', statut: 'Annulé', note: 'Bot arrêté : suivi par un autre.'},
  {onglet: 'Canal', ligne: 5, attendu: 'Déjà réglé', statut: 'Annulé'},
  {onglet: 'Échéances', ligne: 2, attendu: 'Promotion', statut: 'Annulé'},
  {onglet: 'Tâches', ligne: 2, attendu: 'Vieille', statut: 'Fait'},
  {onglet: 'Autonomie', lignes: 'toutes', archiver: true}]};

/* à blanc : rien ne change, les comptes sont dits */
const s0 = magasin(), avant = JSON.stringify(s0), m0 = menage(s0, PLAN);
ok('à blanc : aucun refus, les comptes par onglet (statuts changés, déjà closes, lignes archivées) ; le magasin n’a pas bougé',
  m0.refus.length === 0 && m0.compte.Canal.statut === 2 && m0.compte.Canal.deja === 1 && m0.compte['Échéances'].statut === 1 && m0.compte['Tâches'].statut === 1 && m0.compte.Autonomie.archive === 2 && JSON.stringify(s0) === avant, JSON.stringify(m0.compte));

/* appliqué */
m0.appliquer();
const c = s0.onglets.Canal, a = s0.onglets[ARCHIVES];
ok('appliqué : les lignes du Canal passent à « Annulé », la note s’ajoute à la Réponse (après l’ancienne) ; une ligne déjà close n’est pas réécrite ; rien d’autre ne bouge',
  c[1][5] === 'Annulé' && c[1][6] === 'Reprise notée | Bot arrêté : suivi par un autre.' && c[2][5] === 'Annulé' && c[2][6] === 'Bot arrêté : suivi par un autre.' && c[3][5] === 'À faire' && c[4][5] === 'Fait' && c[4][6] === 'Vu' && c.length === 5 && c[1][4] === 'Reprends la demande A', JSON.stringify(c));
ok('appliqué : une ligne fermée garde son numéro et n’est plus rendue par la lecture vivante ; elle reste retrouvable par « cherche »',
  !/Reprends la demande/.test(vue(c, {onglet: 'Canal', auj: '2026-12-08'}).texte) && /\nL2 \| .*Reprends la demande A/.test(vue(c, {onglet: 'Canal', auj: '2026-12-08', cherche: 'demande A'}).texte));
ok('appliqué : l’échéance et la tâche prennent un statut que tous les lecteurs reconnaissent (« Annulé », « Fait »)', s0.onglets['Échéances'][1][2] === 'Annulé' && s0.onglets['Échéances'][2][2] === 'À venir' && s0.onglets['Tâches'][1][2] === 'Fait');
ok('appliqué : les règles d’Autonomie vont dans l’onglet « Archives » (date, onglet, ligne d’origine, puis les cases) ; l’en-tête d’Autonomie reste, les lignes sont vidées sans décaler',
  Array.isArray(a) && a.length === 3 && a[0][0] === 'Archivé le' && JSON.stringify(a[1]) === JSON.stringify(['08/12/2026', 'Autonomie', '2', 'Règle un', 'Bot arrêté', 'Seul']) && a[2][2] === '4' && a[2][3] === 'Règle deux'
  && s0.onglets.Autonomie[0][0] === 'Règle' && s0.onglets.Autonomie.slice(1).every((r) => !r.some((x) => x !== '')) && s0.ordre.includes(ARCHIVES), JSON.stringify([a, s0.onglets.Autonomie]));
ok('appliqué : « À toi » (calculé) garde la demande encore ouverte et rien de plus', (() => { const t = construireAtoi(s0).slice(3); return t.length === 1 && t[0][2] === 'Demande'; })(), JSON.stringify(construireAtoi(s0)));
const m1 = menage(s0, PLAN);
ok('rejoué : rien à refaire (lignes déjà closes, Autonomie déjà vide), aucun doublon dans Archives', m1.refus.length === 0 && (m1.compte.Canal.statut || 0) === 0 && ((m1.compte.Autonomie || {}).archive || 0) === 0 && (m1.appliquer(), s0.onglets[ARCHIVES].length === 3), JSON.stringify(m1.compte));

/* refus : tout ou rien */
const refuse = (actions) => { const s = magasin(), t = JSON.stringify(s), m = menage(s, {le: '08/12/2026', actions}); let jete = false; try { m.appliquer(); } catch { jete = true; } return {n: m.refus.length, intact: JSON.stringify(s) === t, jete, refus: m.refus}; };
const r1 = refuse([{onglet: 'Canal', ligne: 2, attendu: 'Bot arrêté', statut: 'Annulé'}, {onglet: 'Canal', ligne: 4, attendu: 'Autre chose', statut: 'Annulé'}]);
ok('refus : le texte attendu n’est pas dans la ligne (elle a bougé) : rien n’est appliqué, même la première action ; le refus dit l’onglet et la ligne, jamais le contenu',
  r1.n === 1 && r1.intact && r1.jete && /Canal, ligne 4/.test(r1.refus[0]) && !/Choisir|Sujet C|Autre chose/.test(r1.refus[0]), JSON.stringify(r1));
const r2 = refuse([{onglet: 'Faits', ligne: 3, archiver: true, attendu: 'Sonnette'}, {onglet: 'Faits', ligne: 2, attendu: 'Grok', statut: 'Annulé'}, {onglet: 'À toi', ligne: 4, archiver: true, attendu: 'xxx'}, {onglet: 'Inconnu', ligne: 2, archiver: true}]);
ok('refus : Faits (lu par libellé par le code), « À toi » (calculé) et un onglet inconnu ne se nettoient pas', r2.n === 4 && r2.intact, JSON.stringify(r2.refus));
const r3 = refuse([{onglet: 'Canal', ligne: 1, attendu: 'Date', statut: 'Annulé'}, {onglet: 'Canal', ligne: 99, attendu: 'xxx', statut: 'Annulé'}, {onglet: 'Canal', ligne: 2, attendu: 'Bot arrêté', statut: 'Clos'}, {onglet: 'Canal', ligne: 2, statut: 'Annulé'}, {onglet: 'Canal', ligne: 2, attendu: 'Bot arrêté', statut: 'Annulé', archiver: true}, {onglet: 'Canal', lignes: 'toutes', statut: 'Annulé', attendu: 'Bot'}, {onglet: 'Canal', ligne: 2, attendu: 'Bot arrêté', archiver: true}]);
ok('refus : l’en-tête, une ligne absente, un statut que tous les lecteurs ne reconnaissent pas (« Clos »), un statut sans texte attendu, deux actions à la fois, « toutes » pour un statut, archiver une ligne du Canal (la page la recréerait)',
  r3.n === 7 && r3.intact && STATUTS.includes('Annulé') && !STATUTS.includes('Clos'), JSON.stringify(r3.refus));
const r4 = refuse('pas une liste');
ok('refus : un plan mal formé', r4.n === 1 && r4.intact, JSON.stringify(r4.refus));

/* la commande : à blanc, refus si JARVIS tourne, appliqué avec la copie d'avant */
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'menage-')), MAG = path.join(DIR, 'pilotage.json'), PL = path.join(DIR, 'plan.json');
ecrireMagasin(MAG, magasin()); fs.writeFileSync(PL, JSON.stringify(PLAN), {mode: 0o600});
const lancer = async (args, port) => { let out = ''; const code = await cliPilotage({args, DATA: DIR, FILE: path.join(DIR, 'state.json'), PILOTAGE: 'x', RD_RACINE: 'x', PORT: port, sortie: {write: (t) => { out += t; }}, now: () => Date.UTC(2026, 11, 8, 14, 0)}); return {code, out}; };
const http = await import('node:http'), srv = http.createServer((q, r) => r.end('ok')); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const PORT = srv.address().port;
const b1 = await lancer(['menage', PL], 1);
ok('commande, à blanc : les comptes, « rien n’est écrit », jamais le contenu d’une case ; le magasin n’a pas changé', b1.code === 0 && /Canal : 2 ligne\(s\) à fermer, 1 déjà close/.test(b1.out) && /Autonomie : 2 ligne\(s\) à archiver/.test(b1.out) && /À blanc : rien n’est écrit/.test(b1.out) && !/Reprends|Règle un|Promotion/.test(b1.out) && lireMagasin(MAG).onglets.Canal[1][5] === 'En cours', b1.out);
const b2 = await lancer(['menage', PL, '--appliquer'], PORT);
ok('commande, JARVIS en marche : refusé (il garde Pilotage en mémoire et réécrirait par-dessus), rien n’est écrit', b2.code === 1 && /JARVIS est en marche/.test(b2.out) && lireMagasin(MAG).onglets.Canal[1][5] === 'En cours', b2.out);
await new Promise((r) => srv.close(r));
const b3 = await lancer(['menage', PL, '--appliquer'], 1), apres = lireMagasin(MAG), copies = fs.readdirSync(DIR).filter((f) => f.startsWith('pilotage.json.avant-'));
ok('commande, JARVIS arrêté : appliqué, la copie d’avant est gardée à côté (600) et contient l’état d’avant ; le fichier reste en 600',
  b3.code === 0 && /Fait/.test(b3.out) && apres.onglets.Canal[1][5] === 'Annulé' && apres.onglets[ARCHIVES].length === 3 && copies.length === 1 && lireMagasin(path.join(DIR, copies[0])).onglets.Canal[1][5] === 'En cours' && (fs.statSync(MAG).mode & 0o777) === 0o600 && (fs.statSync(path.join(DIR, copies[0])).mode & 0o777) === 0o600, b3.out + ' ' + copies.join(','));
fs.writeFileSync(PL, '{"actions": [{"onglet": "Canal", "ligne": 4, "attendu": "Introuvable", "statut": "Annulé"}]}');
const b4 = await lancer(['menage', PL, '--appliquer'], 1);
ok('commande, un refus : rien n’est écrit, sortie 1, aucune copie de plus', b4.code === 1 && /Canal, ligne 4/.test(b4.out) && fs.readdirSync(DIR).filter((f) => f.startsWith('pilotage.json.avant-')).length === 1 && lireMagasin(MAG).onglets.Canal[3][5] === 'À faire', b4.out);
const b5 = await lancer(['menage'], 1);
ok('commande sans plan : l’usage', b5.code !== 0 && /menage <plan\.json>/.test(b5.out), b5.out);
fs.rmSync(DIR, {recursive: true, force: true});

console.log(results.join('\n'));
console.log(fails ? '\nÉCHECS : ' + fails + ' (' + results.length + ' vérifications)' : '\nTout passe (' + results.length + ' vérifications).');
process.exit(fails ? 1 : 0);
