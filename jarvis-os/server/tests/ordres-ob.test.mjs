/* Banc des ordres de l'Assistant d'OpenBot (0.166.0, sa demande du 6/12/2026) : ce qui est réversible se fait tout de suite, sans son
   oui : routines (lancer, pause, reprendre), jeux et produits suivis, rappels, événements d'agenda ; chaque ordre est notifié et
   s'annule dans JARVIS ; entrées fermées, plafond par jour, rien d'autre. */
import {createOrdresOB, ORDRES_JOUR, ORDRES_ROUTINE_JOUR} from '../ordres-ob.mjs';

let n = 0, ko = 0;
const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const J_ = (x) => JSON.stringify(x);

let T = Date.parse('2026-12-06T18:00:00Z');   /* 19 h à Paris */
const S = {}, pushs = [], faits = [];
const faire = {
  routine: async (a) => { faits.push(['routine', a]); return a.nom === 'inconnue' ? {ok: false, error: 'Routine inconnue.'} : {ok: true}; },
  jeu: async (a) => { faits.push(['jeu', a]); return a.geste === 'suivre' ? {ok: true, id: 'j1'} : {ok: true}; },
  produit: async (a) => { faits.push(['produit', a]); return {ok: true}; },
  agenda: async (a) => { faits.push(['agenda', a]); return {ok: true, id: 'ev42'}; },
  agendaRetirer: async (id) => { faits.push(['agendaRetirer', id]); return {ok: true}; },
  commande: async (a) => { faits.push(['commande', a]); return a.id === 'inconnue' ? {ok: false, error: 'Commande introuvable.'} : {ok: true, titre: 'Lecteur audio', avant: a.statut === 'auto' ? 'livree' : 'auto'}; }
};
const O = createOrdresOB({S, save: () => {}, now: () => T, push: async (m) => { pushs.push(m); }, faire});
const cli = {id: 'c1', nom: 'OpenBot', profil: 'courrier'};
const run = (a) => O.outil.run(a, cli).then((t) => ({ok: true, t}), (e) => ({ok: false, t: String(e && e.message)}));

try {
  ok('l’outil s’appelle jarvis_ordre, c’est une écriture, décrite comme immédiate et annulable', O.outil.name === 'jarvis_ordre' && O.outil.ecriture === true && /tout de suite/.test(O.outil.description) && /annul/i.test(O.outil.description));

  const r1 = await run({type: 'routine', nom: 'prix-suivis', geste: 'pause'});
  ok('routine : la pause part tout de suite, une notification dit ce qui est fait et où l’annuler', r1.ok && J_(faits[0]) === J_(['routine', {nom: 'prix-suivis', geste: 'pause'}]) && pushs.length === 1 && /OpenBot/.test(pushs[0].title) && /pause/i.test(pushs[0].body + pushs[0].title) && pushs[0].url === '/#voir-ordres', J_([r1, pushs]));
  const id1 = O.etat().ordres[0].id;
  const a1 = await run({type: 'annuler', id: id1});
  ok('annuler une pause : la routine est reprise ; l’ordre est marqué annulé', a1.ok && J_(faits[1]) === J_(['routine', {nom: 'prix-suivis', geste: 'reprendre'}]) && O.etat().ordres.find((x) => x.id === id1).annule > 0, J_([a1, faits]));
  const a1b = await run({type: 'annuler', id: id1});
  ok('un ordre déjà annulé ne s’annule pas deux fois', !a1b.ok && faits.length === 2, J_(a1b));

  const r2 = await run({type: 'jeu', geste: 'suivre', nom: 'Phantom Blade Zero', plateforme: 'pc'});
  const id2 = O.etat().ordres[0].id; await O.annuler(id2);
  ok('jeu suivi, puis annulé depuis JARVIS : le jeu est retiré par son identifiant', r2.ok && J_(faits[2]) === J_(['jeu', {geste: 'suivre', nom: 'Phantom Blade Zero', plateforme: 'pc'}]) && J_(faits[3]) === J_(['jeu', {geste: 'retirer', id: 'j1'}]), J_(faits));

  const r3 = await run({type: 'produit', geste: 'suivre', produit: 'Bouilloire Delta K2', seuil: 69});
  ok('produit suivi : nom et seuil passés tels quels', r3.ok && J_(faits[4]) === J_(['produit', {geste: 'suivre', produit: 'Bouilloire Delta K2', seuil: 69}]), J_(faits[4]));

  const r4 = await run({type: 'agenda', titre: 'Dentiste', debut: '2026-12-09T14:30', fin: '2026-12-09T15:00', lieu: 'Cabinet'});
  const id4 = O.etat().ordres[0].id; await O.annuler(id4);
  ok('agenda : un événement sans invité (titre, début, fin, lieu) ; annulé : l’événement est retiré', r4.ok && faits[5][0] === 'agenda' && !('invites' in faits[5][1]) && faits[5][1].debut === '2026-12-09T14:30' && J_(faits[6]) === J_(['agendaRetirer', 'ev42']), J_(faits.slice(5)));

  const r5 = await run({type: 'rappel', texte: 'Appeler la crèche', quand: '2026-12-06T19:30'});
  ok('rappel : gardé pour 19 h 30 (heure de Paris)', r5.ok && O.etat().rappels.length === 1, J_([r5, O.etat().rappels]));
  const np = pushs.length; T = Date.parse('2026-12-06T18:29:00Z'); await O.tick();
  ok('rappel : rien avant l’heure', pushs.length === np);
  T = Date.parse('2026-12-06T18:30:30Z'); await O.tick(); await O.tick();
  ok('rappel : notifié une fois à l’heure dite, avec son texte', pushs.length === np + 1 && /Appeler la crèche/.test(pushs[np].body + pushs[np].title), J_(pushs.slice(np)));

  /* 0.175.0 : ses colis (son choix du 7/12/2026) : marquer une commande livrée, annulée ou retournée, tout de suite, annulable */
  const nc = faits.length, npc = pushs.length;
  const rc = await run({type: 'commande', id: 'c-42', geste: 'livree'});
  ok('0.175 commande : marquée livrée tout de suite (le statut passe à JARVIS), notifiée, dite avec son titre', rc.ok && J_(faits[nc]) === J_(['commande', {id: 'c-42', statut: 'livree'}]) && pushs.length === npc + 1 && /Lecteur audio/.test(rc.t + pushs[npc].title) && /livrée/.test(rc.t), J_([rc, faits.slice(nc), pushs.slice(npc)]));
  const idc = O.etat().ordres[0].id, ac = await run({type: 'annuler', id: idc});
  ok('0.175 commande : annulée, elle revient à son statut d’avant (ici automatique)', ac.ok && J_(faits[nc + 1]) === J_(['commande', {id: 'c-42', statut: 'auto'}]), J_([ac, faits.slice(nc)]));
  const badc = await Promise.all([run({type: 'commande', id: 'c-42', geste: 'payee'}), run({type: 'commande', id: '', geste: 'annulee'}), run({type: 'commande', id: 'inconnue', geste: 'retournee'}), run({type: 'commande', id: 'x/../y', geste: 'livree'})]);
  ok('0.175 commande : un geste hors liste (livree, annulee, retournee), un id vide ou piégé sont refusés ; une commande inconnue rend l’erreur de JARVIS', badc.every((x) => !x.ok) && /introuvable/.test(badc[2].t) && faits.filter((f) => f[0] === 'commande').length === 3, J_(badc.map((x) => x.t)));
  ok('0.175 la description de l’outil nomme les commandes', /commande/.test(O.outil.description) && O.outil.inputSchema.properties.type.enum.includes('commande'));

  const bad = await Promise.all([run({type: 'mail', a: 'x@y.fr'}), run({type: 'routine', nom: 'prix-suivis', geste: 'supprimer'}), run({type: 'jeu', geste: 'suivre', nom: '', plateforme: 'pc'}),
    run({type: 'jeu', geste: 'suivre', nom: 'X', plateforme: 'xbox'}), run({type: 'rappel', texte: 'x', quand: '2020-01-01T10:00'}), run({type: 'agenda', titre: 'Réunion', debut: '2026-12-09T14:30', invites: 'a@b.fr'}),
    run({type: 'agenda', titre: 'x', debut: 'demain'}), run({type: 'routine', nom: 'inconnue', geste: 'lancer'})]);
  ok('refusés : un type hors liste (mail), un geste inconnu, un jeu sans nom ou sur une plateforme inconnue, un rappel dans le passé, des invités dans l’agenda, une date illisible ; une routine inconnue rend l’erreur de JARVIS',
    bad.every((x) => !x.ok) && /Routine inconnue/.test(bad[7].t), J_(bad.map((x) => x.t)));

  const S2 = {}, O2 = createOrdresOB({S: S2, now: () => T, push: async () => {}, faire});
  for (let i = 0; i < ORDRES_JOUR; i++) await O2.outil.run({type: 'rappel', texte: 'r' + i, quand: '2026-12-07T10:00'}, cli);
  const trop = await O2.outil.run({type: 'rappel', texte: 'encore', quand: '2026-12-07T10:00'}, cli).then(() => 'passé', (e) => e.message);
  ok('plafond : ' + ORDRES_JOUR + ' ordres par jour, le suivant est refusé', /plafond|par jour/i.test(trop), trop);

  const liste = await run({type: 'liste'});
  ok('liste : les derniers ordres, avec leur identifiant pour les annuler', liste.ok && liste.t.includes(id1) && /annulé/.test(liste.t), liste.t.slice(0, 300));
  ok('l’état garde 50 ordres au plus et ne contient ni jeton ni secret', O.etat().ordres.length <= 50 && !/jvf_|Bearer/.test(J_(S)), O.etat().ordres.length);

  /* 0.176.0 : pendant un passage de routine (d'après un mail), seul le réversible sans effet sur ses routines se fait seul */
  { const S2 = {}, p2 = [], f2 = []; let routine = true;
    const fa = {routine: async (a) => { f2.push(['routine', a]); return {ok: true}; }, jeu: async (a) => { f2.push(['jeu', a]); return {ok: true, id: 'j9'}; }, produit: async (a) => { f2.push(['produit', a]); return {ok: true}; },
      agenda: async (a) => { f2.push(['agenda', a]); return {ok: true, id: 'ev9'}; }, agendaRetirer: async () => ({ok: true})};
    const O2 = createOrdresOB({S: S2, save: () => {}, now: () => T, push: async (m) => { p2.push(m); }, faire: fa, enRoutine: () => routine});
    const r2 = (a) => O2.outil.run(a, cli).then((t) => ({ok: true, t}), (e) => ({ok: false, t: String(e && e.message)}));
    const quand = '2026-12-20T09:00';
    const a1 = await r2({type: 'rappel', texte: 'Signer le bail', quand}), a2 = await r2({type: 'agenda', titre: 'Signature du bail', debut: quand}), a3 = await r2({type: 'produit', geste: 'suivre', produit: 'Marque Modèle 3'});
    ok('en routine : un rappel, un événement d’agenda sans invité et le suivi d’un produit se font seuls, marqués « routine »', a1.ok && a2.ok && a3.ok && S2.ordresOB.ordres.length === 3 && S2.ordresOB.ordres.every((o) => o.origine === 'routine') && O2.etat().ordres.every((o) => o.origine === 'routine'), J_([a1, a2, a3]));
    ok('en routine : la notification dit que c’est fait de lui-même, d’après un mail, et annulable', p2.length === 3 && p2.every((m) => /de lui-même, d’après un mail/.test(m.body) && /annuler/.test(m.body)), J_(p2[0]));
    const n0 = f2.length, b1 = await r2({type: 'routine', nom: 'veille-du-matin', geste: 'pause'}), b2 = await r2({type: 'jeu', geste: 'suivre', nom: 'Jeu inventé', plateforme: 'ps5'}), b3 = await r2({type: 'produit', geste: 'retirer', produit: 'Marque Modèle 3'}), b4 = await r2({type: 'annuler', id: S2.ordresOB.ordres[0].id});
    ok('en routine : ni routine (lancer, pause, reprendre), ni jeu, ni retrait d’un produit, ni annulation : refusés, rien n’est fait', [b1, b2, b3, b4].every((x) => !x.ok && /passage de routine/.test(x.t)) && f2.length === n0 && !S2.ordresOB.ordres[0].annule, J_([b1, b2, b3, b4]));
    const li = await r2({type: 'liste'});
    ok('en routine : la liste reste lisible', li.ok && /Signer le bail/.test(li.t));
    let dernier; for (let i = 3; i <= ORDRES_ROUTINE_JOUR; i++) dernier = await r2({type: 'rappel', texte: 'Rappel ' + i, quand});
    ok('en routine : ' + ORDRES_ROUTINE_JOUR + ' actions faites seul par jour au plus', !dernier.ok && /Plafond/.test(dernier.t) && S2.ordresOB.ordres.filter((o) => o.origine === 'routine').length === ORDRES_ROUTINE_JOUR, J_(dernier));
    routine = false;
    const c1 = await r2({type: 'routine', nom: 'veille-du-matin', geste: 'pause'}), c2 = await r2({type: 'rappel', texte: 'Demandé par lui', quand});
    ok('hors routine (sa demande dans la conversation) : tout reste permis, sans la marque ni le plafond des routines', c1.ok && c2.ok && !S2.ordresOB.ordres[0].origine && !/d’après un mail/.test(p2[p2.length - 1].body), J_([c1, c2])); }
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }

console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
