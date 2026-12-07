/* Banc de « L'Assistant confie » (0.174.0, son choix du 7/12/2026) : l'Assistant d'OpenBot confie une demande web à un bot spécialisé
   (Recherche, Voyage, Sorties, Achats) par JARVIS ; la réponse du bot lui arrive en notification, dans la conversation du bot, et ne
   revient JAMAIS à l'Assistant. JARVIS ne fait que poser la demande dans une file (un fichier par demande) ; le relais de root
   (jarvis-os/openbot/confier.sh) la porte à OpenBot par son API locale et laisse un état que JARVIS relit. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createConfierOB, CONFIER_JOUR, CONFIER_BOT_JOUR, BOTS_CONFIER} from '../confier-ob.mjs';

let n = 0, ko = 0;
const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const J_ = (x) => JSON.stringify(x);

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'confier-')), FILE = path.join(TMP, 'file'), ETAT = path.join(TMP, 'etat.json');
let T = Date.parse('2026-12-07T10:00:00Z'), routine = false;
const S = {}, pushs = [];
const C = createConfierOB({S, save: () => {}, now: () => T, push: async (m) => { pushs.push(m); }, dossier: FILE, etatFichier: ETAT,
  routineEnCours: () => routine, sain: (t) => !/IBAN|\b\d{16}\b/.test(t)});
const cli = {id: 'c1', nom: 'OpenBot', profil: 'courrier'};
const run = (a) => C.outil.run(a, cli).then((t) => ({ok: true, t}), (e) => ({ok: false, t: String(e && e.message)}));
const fichiers = () => (fs.existsSync(FILE) ? fs.readdirSync(FILE) : []).filter((f) => f.endsWith('.json')).sort();

try {
  ok('l’outil s’appelle jarvis_confier, c’est une écriture ; sa description dit que la réponse ne revient pas à l’Assistant et qu’on ne confie rien dans une routine',
    C.outil.name === 'jarvis_confier' && C.outil.ecriture === true && /ne (te )?revient pas|jamais à toi|ne te revient/i.test(C.outil.description) && /routine/i.test(C.outil.description)
    && J_(C.outil.inputSchema.properties.bot.enum) === J_(BOTS_CONFIER) && J_(BOTS_CONFIER) === J_(['recherche', 'voyage', 'sorties', 'achats']));

  const r1 = await run({bot: 'recherche', demande: 'Compare les avis sur les aspirateurs robots à moins de 400 euros, sources citées.'});
  const f1 = fichiers(), d1 = f1.length ? JSON.parse(fs.readFileSync(path.join(FILE, f1[0]), 'utf8')) : {};
  ok('une demande est posée dans la file : un fichier par demande (id, bot, texte, at), lisible par root seulement (600), aucun fichier temporaire laissé',
    r1.ok && f1.length === 1 && d1.bot === 'recherche' && /aspirateurs/.test(d1.texte) && d1.at === T && /^[a-z0-9]{10,}$/.test(d1.id) && f1[0] === d1.id + '.json'
    && (fs.statSync(path.join(FILE, f1[0])).mode & 0o777) === 0o600 && fs.readdirSync(FILE).length === 1, J_([r1, f1, d1]));
  ok('la réponse à l’Assistant : confié, la réponse arrive à lui en notification et dans la conversation du bot, pas à toi',
    /Recherche/.test(r1.t) && /notification/.test(r1.t) && /pas à toi|ne te revient pas/.test(r1.t), r1.t);
  ok('JARVIS garde la demande (en attente), sans la notifier tout de suite (c’est le bot qui répondra)', C.etat().demandes[0].statut === 'en-attente' && C.etat().demandes[0].bot === 'recherche' && pushs.length === 0, J_([C.etat(), pushs]));

  routine = true;
  const r2 = await run({bot: 'voyage', demande: 'Trouve un vol Paris Lisbonne le 12 janvier.'});
  ok('pendant une routine (un passage de l’Assistant ouvert) : refusé, rien n’est posé (un mail lu ne déclenche jamais un bot)', !r2.ok && /routine/i.test(r2.t) && fichiers().length === 1, J_(r2));
  routine = false;

  const r3 = await run({bot: 'achats', demande: 'Mon IBAN est FR76 0000, cherche une banque.'});
  ok('rien de bancaire ni de secret dans une demande : refusé, rien n’est posé', !r3.ok && /bancaire|secret/i.test(r3.t) && fichiers().length === 1, J_(r3));
  const r4 = await run({bot: 'conseiller', demande: 'Analyse mon crédit immobilier en détail.'});
  const r5 = await run({bot: 'atelier', demande: 'Écris un script qui fait quelque chose.'});
  ok('Conseiller et Atelier ne se confient pas (seulement Recherche, Voyage, Sorties, Achats)', !r4.ok && !r5.ok && /Recherche, Voyage, Sorties ou Achats/.test(r4.t) && fichiers().length === 1, J_([r4, r5]));
  const r6 = await run({bot: 'sorties', demande: 'court'});
  const r7 = await run({bot: 'sorties', demande: 'x'.repeat(3001)});
  ok('une demande vide ou trop longue (plus de 3000 caractères) est refusée', !r6.ok && !r7.ok && fichiers().length === 1, J_([r6, r7]));

  /* l'état du relais de root : envoyée */
  fs.writeFileSync(ETAT, J_({maj: T + 30e3, demandes: [{id: d1.id, statut: 'envoyee', quand: T + 30e3}]}));
  T += 60e3; await C.tick();
  ok('le relais l’a portée au bot : statut « envoyée », aucune notification de JARVIS (le bot répond lui-même)', C.etat().demandes[0].statut === 'envoyee' && pushs.length === 0, J_([C.etat(), pushs]));

  /* une demande que le bot n'a pas pu recevoir : Local scripts coupé */
  const r8 = await run({bot: 'sorties', demande: 'Quelles expositions pour enfants ce week-end à Paris ?'});
  const d8 = JSON.parse(fs.readFileSync(path.join(FILE, fichiers().find((f) => !f.startsWith(d1.id))), 'utf8'));
  fs.writeFileSync(ETAT, J_({maj: T + 30e3, demandes: [{id: d1.id, statut: 'envoyee', quand: T}, {id: d8.id, statut: 'local-scripts', quand: T + 30e3}]}));
  T += 60e3; await C.tick(); await C.tick();
  ok('refusée par OpenBot (Local scripts coupé pour ce bot) : une notification, une seule, qui dit quoi faire (Permissions › Local scripts)',
    r8.ok && C.etat().demandes[0].statut === 'local-scripts' && pushs.length === 1 && /Sorties/.test(pushs[0].title + pushs[0].body) && /Local scripts/.test(pushs[0].body), J_([C.etat().demandes, pushs]));

  /* une demande que le relais ne prend jamais : perdue au bout de 10 minutes, dite une fois */
  const r9 = await run({bot: 'voyage', demande: 'Quels papiers pour un enfant qui part au Maroc en février ?'});
  T += 11 * 60e3; await C.tick(); await C.tick();
  ok('une demande que le relais n’a pas prise au bout de 10 minutes : « non partie », dite une fois (le relais du serveur est-il installé ?)',
    r9.ok && C.etat().demandes[0].statut === 'non-partie' && pushs.length === 2 && /relais/i.test(pushs[1].body), J_([C.etat().demandes.map((x) => x.statut), pushs]));

  /* plafonds */
  let refus = null;
  for (let i = 0; i < CONFIER_BOT_JOUR + 2 && !refus; i++) { const r = await run({bot: 'achats', demande: 'Compare les prix de la cafetière numéro ' + i + ' chez les vendeurs autorisés.'}); if (!r.ok) refus = r.t; }
  ok('plafond par bot et par jour (' + CONFIER_BOT_JOUR + ') : au-delà, refusé', refus && /plafond/i.test(refus) && C.etat().demandes.filter((x) => x.bot === 'achats').length === CONFIER_BOT_JOUR, refus);
  ok('plafond du jour, tous bots (' + CONFIER_JOUR + '), plus haut que celui d’un bot', CONFIER_JOUR > CONFIER_BOT_JOUR);

  /* la file est bornée : JARVIS ne garde que les 30 dernières ; un état illisible ne casse rien */
  fs.writeFileSync(ETAT, '{pas du json');
  await C.tick();
  ok('un état illisible du relais : rien ne casse, rien n’est notifié', pushs.length === 2);
  ok('l’état montré à l’app ne garde que l’aperçu (80 caractères au plus), jamais le texte entier', C.etat().demandes.every((x) => !('texte' in x) && String(x.apercu).length <= 80));
} catch (e) { ko++; console.log('ÉCHEC exception :: ' + (e && e.stack)); }
fs.rmSync(TMP, {recursive: true, force: true});
console.log(ko ? 'ÉCHECS : ' + ko + ' (' + n + ' vérifications)' : 'Tout est bon (' + n + ' vérifications)');
process.exit(ko ? 1 : 0);
