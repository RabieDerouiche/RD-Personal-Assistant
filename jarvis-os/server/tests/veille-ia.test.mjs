/* Banc de la Veille IA (0.140.0, sa demande du 2/12/2026 : « qu'elle soit bien affichée, surtout les exemples ») :
   Nod rend des points structurés ; JARVIS les relit avec méfiance, les garde (30 passages), et les sert à l'app. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {createVeilleIA, lireOutils} from '../veille-ia.mjs';
let n = 0, ko = 0; const ok = (t, c, d) => { n++; if (c) console.log('OK    ' + t); else { ko++; console.log('ÉCHEC ' + t + (d !== undefined ? ' :: ' + d : '')); } };
const J_ = (x) => JSON.stringify(x);
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'veille-ia-')), FILE = path.join(DIR, 'veille-ia.json');
let t = Date.parse('2026-12-04T08:10:00Z'), pushs = [];
const V = createVeilleIA({file: FILE, now: () => t, push: async (m) => { pushs.push(m); return []; }, interdit: (s) => /solde|IBAN/i.test(s)});
const point = (k, x = {}) => ({titre: 'Nouveauté ' + k, sortie: '2026-12-03', lien: 'https://exemple.ai/n' + k, quoi: 'Ce qui sort ' + k, chez_toi: 'Ta Veille du matin pourrait ' + k, scenario: 'Brancher ' + k, cout: 'faible', risque: 'aucun', categorie: 'agent', ...x});
const r1 = V.recevoir({points: [point(1), point(2, {lien: 'javascript:alert(1)'}), point(3, {categorie: 'inventee'}), {titre: ''}], a_essayer: 'Nouveauté 1', non_controle: ['un forum']}, 'Nod Web');
const e1 = V.etat();
ok('reçu : les points valides gardés (titre, date, lien http(s), quoi, chez toi, scénario, coût, risque, catégorie) ; un point sans titre écarté',
  r1.ok && e1.dernier && e1.dernier.points.length === 3 && e1.dernier.points[0].chezToi === 'Ta Veille du matin pourrait 1' && e1.dernier.points[0].lien === 'https://exemple.ai/n1', J_([r1, e1.dernier && e1.dernier.points]));
ok('un lien qui n’est pas http(s) est retiré (le point reste) ; une catégorie inconnue devient « autre »', e1.dernier.points[1].lien === '' && e1.dernier.points[2].categorie === 'autre', J_(e1.dernier.points.map((p) => [p.lien, p.categorie])));
ok('« À essayer en premier » désigne un point existant ; « non contrôlé » gardé ; signé par celui qui a rendu', e1.dernier.aEssayer === 0 && J_(e1.dernier.nonControle) === J_(['un forum']) && e1.dernier.par === 'Nod Web', J_(e1.dernier));
ok('une notification : « Veille IA » avec le nombre de points et « À essayer », lien vers la vue', pushs.length === 1 && pushs[0].title === 'Veille IA' && /3 points/.test(pushs[0].body) && /Nouveauté 1/.test(pushs[0].body) && pushs[0].url === '/#veille-ia', J_(pushs));
const r2 = V.recevoir({points: [point(9, {quoi: 'Voir ton solde du compte'})]}, 'Nod Web');
ok('rien de bancaire : un point qui en parle est refusé (rien n’est gardé de ce passage)', !r2.ok && /bancaire/.test(r2.error) && V.etat().passages.length === 1, J_(r2));
ok('illisible : refusé sans rien changer', !V.recevoir({}, 'Nod Web').ok && !V.recevoir('pas du json', 'Nod Web').ok && !V.recevoir({points: [{titre: ''}]}, 'Nod Web').ok && V.etat().passages.length === 1);
const long = Array.from({length: 20}, (_, k) => point(10 + k, {quoi: 'x'.repeat(2000)}));
V.recevoir({points: long}, 'Nod Web');
const d = V.etat().dernier;
ok('au plus 12 points par passage ; chaque texte coupé (quoi 600, chez toi 600, scénario 600, titre 120)', d.points.length === 12 && d.points[0].quoi.length <= 600, J_([d.points.length, d.points[0].quoi.length]));
for (let k = 0; k < 40; k++) { t += 3 * 864e5; V.recevoir({points: [point('h' + k)]}, 'Nod Web'); }
ok('l’historique garde les 30 derniers passages, le plus récent d’abord', V.etat().passages.length === 30 && V.etat().passages[0].at === t, J_(V.etat().passages.length));
ok('fichier écrit en 600', (fs.statSync(FILE).mode & 0o777) === 0o600);
const api = await V.traiter('GET', '/api/veille-ia');
ok('API : GET /api/veille-ia rend le dernier passage et l’historique', api.status === 200 && api.body.dernier && Array.isArray(api.body.passages), J_(api && api.status));
const V2 = createVeilleIA({file: FILE, now: () => t, push: async () => []});
ok('relu au redémarrage', V2.etat().passages.length === 30);
fs.writeFileSync(FILE, '{abîmé'); const V3 = createVeilleIA({file: FILE, now: () => t, push: async () => []});
ok('fichier abîmé : mis de côté, la veille repart vide (rien ne plante)', V3.etat().passages.length === 0 && fs.readdirSync(DIR).some((f) => /\.abime-/.test(f)));
/* 0.141.0 (sa demande du 2/12/2026 : « donne la possibilité de lancer cette veille à volonté depuis l'écran, et garde le résultat de la dernière
   exécution, qu'elle soit manuelle ou auto ») : « Lancer maintenant » réveille la routine de Nod ; le passage qui suit est marqué « lancé par toi » */
{ const F2 = path.join(DIR, 'v2.json'); let tt = Date.parse('2026-12-04T10:00:00Z'), appels = 0, rep = {ok: true};
  const L = createVeilleIA({file: F2, now: () => tt, push: async () => [], lancer: async () => { appels++; return rep; }});
  const e0 = L.etat();
  ok('0.141 : la veille se dit lançable quand Nod est relié ; rien en cours au départ', e0.lancable === true && !e0.enCours, J_(e0));
  const l1 = await L.traiter('POST', '/api/veille-ia/lancer');
  ok('0.141 : « Lancer maintenant » réveille Nod une fois ; la veille est « en cours » depuis l’heure du geste', l1.status === 200 && l1.body.ok && appels === 1 && L.etat().enCours && L.etat().enCours.depuis === tt, J_(l1));
  const l2 = await L.traiter('POST', '/api/veille-ia/lancer');
  ok('0.141 : un second geste pendant qu’elle tourne ne relance pas Nod (409, la phrase le dit)', l2.status === 409 && appels === 1 && /déjà en cours/.test(l2.body.error), J_(l2));
  tt += 20 * 60000; L.recevoir({points: [point('m')]}, 'Nod Web');
  const e1 = L.etat();
  ok('0.141 : le passage rendu ensuite est gardé comme les autres, marqué « lancé par toi » ; plus rien en cours', e1.dernier.manuel === true && !e1.enCours && e1.passages.length === 1, J_(e1.dernier));
  tt += 3 * 864e5; L.recevoir({points: [point('a')]}, 'Nod Web');
  ok('0.141 : un passage automatique (sans geste) n’est pas marqué « lancé par toi » ; le dernier est toujours en tête', L.etat().dernier.manuel === false && L.etat().passages.length === 2 && L.etat().passages[1].manuel === true, J_(L.etat().passages.map((p) => p.manuel)));
  rep = {ok: false, status: 409, error: 'Nod fait déjà cette routine.'};
  const l3 = await L.traiter('POST', '/api/veille-ia/lancer');
  ok('0.141 : Nod déjà en train de la faire (sa routine automatique) : 409, rien n’est marqué en cours', l3.status === 409 && /déjà/.test(l3.body.error) && !L.etat().enCours, J_(l3));
  rep = {ok: true}; await L.traiter('POST', '/api/veille-ia/lancer'); tt += 46 * 60000;
  const e2 = L.etat();
  ok('0.141 : sans rendu au bout de 45 min, la veille n’est plus « en cours » : « sans réponse » est dit, et on peut relancer', !e2.enCours && e2.sansReponse && e2.sansReponse.depuis === tt - 46 * 60000 && (await L.traiter('POST', '/api/veille-ia/lancer')).status === 200, J_(e2));
  const L2 = createVeilleIA({file: F2, now: () => tt, push: async () => []});
  ok('0.141 : l’état « en cours » survit au redémarrage de JARVIS', !!L2.etat().enCours, J_(L2.etat().enCours));
  const r = await L2.traiter('POST', '/api/veille-ia/lancer');
  ok('0.141 : Nod pas relié (réglage absent) : pas lançable, 503 et la phrase le dit', L2.etat().lancable === false && r.status === 503 && /pas encore relié/.test(r.body.error), J_(r)); }
/* 0.146.0 (3/12/2026, premier « Lancer maintenant » : Nod ne voyait pas encore veille_ia_rendre, ses 7 points sont restés dans routine_fin) :
   sa demande du 2/12 (« garder le résultat de la dernière exécution ») vaut aussi sans cartes : le dernier compte rendu de la routine, s'il est
   plus récent que la dernière veille structurée, est donné en secours ; une veille lancée qui rend ce compte rendu n'est plus « en cours ». */
{ let tt = Date.parse('2026-12-03T00:10:00Z'), sec = null;
  const S = createVeilleIA({file: path.join(DIR, 'v-secours.json'), now: () => tt, push: async () => [], lancer: async () => ({ok: true}), secours: () => sec});
  sec = {at: tt - 1000, texte: 'Veille IA en texte\n- Un point'};
  ok('0.146 : sans veille structurée, le dernier compte rendu de la routine est donné en secours (date et texte)', S.etat().secours && S.etat().secours.at === tt - 1000 && S.etat().secours.texte === 'Veille IA en texte\n- Un point', J_(S.etat().secours));
  S.recevoir({points: [{titre: 'Une carte'}]}, 'Nod Web');
  ok('0.146 : une veille structurée plus récente que le compte rendu : pas de secours', S.etat().secours === null, J_(S.etat().secours));
  tt += 60000; await S.traiter('POST', '/api/veille-ia/lancer'); tt += 60000; sec = {at: tt, texte: 'Rendu sans cartes'};
  const e = S.etat();
  ok('0.146 : lancée, puis un compte rendu sans cartes arrive : il est donné en secours, la veille n’est plus « en cours »', e.secours && e.secours.texte === 'Rendu sans cartes' && !e.enCours && !e.sansReponse, J_(e));
  tt += 46 * 60000;
  ok('0.146 : 45 min plus tard, pas de « sans réponse » : elle a répondu (en texte)', !S.etat().sansReponse && !!S.etat().secours, J_(S.etat()));
  sec = {at: 'hier', texte: 3}; const e2 = S.etat();
  const S2 = createVeilleIA({file: path.join(DIR, 'v-secours2.json'), now: () => tt, secours: () => { throw new Error('x'); }});
  ok('0.146 : un compte rendu illisible ou une erreur en le lisant : pas de secours, l’état reste servi', e2.secours === null && S2.etat().secours === null && Array.isArray(S2.etat().passages), J_([e2.secours]));
}
/* 0.159.0 : digest-ia appelle veille_ia_rendre puis routine_fin quelques secondes plus tard dans le même passage ; ce compte rendu du même
   passage ne doit pas masquer les cartes structurées ni créer un second onglet, tout en gardant un vrai secours plus tardif ou après relance. */
{ let tt = Date.parse('2026-12-03T17:21:50Z'), sec = null;
  const S3 = createVeilleIA({file: path.join(DIR, 'v-meme-passage.json'), now: () => tt, push: async () => [], lancer: async () => ({ok: true}), secours: () => sec});
  S3.recevoir({points: [{titre: 'Carte structurée'}]}, 'Nod Web');
  sec = {at: tt + 20000, texte: '1. Même passage en texte (20 s)'};
  const e20 = S3.etat();
  sec = {at: tt + 60000, texte: '1. Même passage en texte (60 s)'};
  const e60 = S3.etat();
  ok('0.159 : routine_fin arrivé 20 s ou 60 s après veille_ia_rendre (même passage) ne produit pas de secours', e20.secours === null && e60.secours === null, J_([e20.secours, e60.secours]));
  tt += 90000; await S3.traiter('POST', '/api/veille-ia/lancer');
  const eAtt = S3.etat();
  ok('0.159 : après relance manuelle, l’ancien routine_fin d’avant la demande ne répond pas à la relance', eAtt.secours === null && !!eAtt.enCours, J_([eAtt.secours, eAtt.enCours]));
  tt += 30000; sec = {at: tt, texte: '1. Relance rendue en texte seul'};
  const eRel = S3.etat();
  ok('0.159 : un secours arrivé après une nouvelle demande manuelle (même < 10 min après les cartes) est bien servi', eRel.secours && eRel.secours.texte === '1. Relance rendue en texte seul' && !eRel.enCours, J_(eRel));
  let t4 = Date.parse('2026-12-03T17:21:50Z'), sec4 = null;
  const S4 = createVeilleIA({file: path.join(DIR, 'v-tardif.json'), now: () => t4, push: async () => [], secours: () => sec4});
  S4.recevoir({points: [{titre: 'Passage précédent'}]}, 'Nod Web');
  sec4 = {at: t4 + 15 * 60000, texte: '1. Passage suivant en texte seul'};
  ok('0.159 : un secours plus tardif (au-delà de la fenêtre même-passage, sans demande manuelle) reste servi', S4.etat().secours && S4.etat().secours.texte === '1. Passage suivant en texte seul', J_(S4.etat().secours));
}
/* 0.178.0 (défauts constatés le 7/12/2026 : la veille parlait d'outils qu'il n'a pas, et « Je veux l'essayer » n'ouvrait qu'une discussion) :
   - JARVIS connaît SES outils (jarvis-os/nod/outils.conf) : un point sur un autre outil est laissé de côté (son titre et la raison gardés),
     sauf un « nouvel outil » déclaré, avec ce qu'il rapporterait (deux au plus par passage) ;
   - un passage sans rien de neuf pour ses outils est gardé tel quel (« rien de neuf »), sans notification ;
   - il tranche chaque point (« Je le veux », « Pas pour moi ») : gardé, rendu à Nod (ne pas reproposer) et à Claude Code (à faire). */
{ const conf = '# commentaire\nclaude-code | Claude Code | claude code, agent sdk | Le moteur de JARVIS sur le serveur |\nclaude | Claude (modèles, abonnement) | claude, anthropic, sonnet, opus | Son abonnement Max |\n'
    + 'nod | Nod | nod | Les routines du web |\nopenbot | OpenBot | openbot | Son assistant |\ngemini | Gemini et Antigravity | gemini, antigravity | Tests | 2027-01-01\nligne illisible\n';
  const outils = lireOutils(conf);
  ok('0.178 outils.conf : une ligne par outil (id, nom, alias, rôle, date de fin) ; commentaires et lignes illisibles sautés',
    outils.length === 5 && outils[0].id === 'claude-code' && outils[0].nom === 'Claude Code' && J_(outils[0].alias) === J_(['claude code', 'agent sdk']) && outils[4].jusqua === '2027-01-01', J_(outils));
  let tt = Date.parse('2026-12-07T08:10:00Z'), pushs = [];
  const F = path.join(DIR, 'v-outils.json');
  const mk = () => createVeilleIA({file: F, now: () => tt, push: async (m) => { pushs.push(m); return []; }, outils, versions: () => [{id: 'nod', installee: '0.10.6', derniere: '0.10.9'}]});
  const O = mk();
  const r = O.recevoir({points: [
    point(1, {titre: 'Claude Code 2.1.337 : plugin installable depuis une adresse git', outil: 'Claude Code'}),
    point(2, {titre: 'OpenClaw 2026.12.4 : nouveau mode', outil: 'OpenClaw'}),
    point(3, {titre: 'Nod 0.10.9 : mémoire automatique'}),
    point(4, {titre: 'OpenCode v2.4.4 : politiques gérées'}),
    point(5, {titre: 'Instinct 1.0 : il téléphone et réserve', genre: 'nouveau', outil: 'Instinct', gain: 'Téléphoner et réserver à sa place, ce qu’aucun de ses agents ne fait.', remplace: 'Rien : il complète OpenBot.'}),
    point(6, {titre: 'Agent Machin 3', genre: 'nouveau', outil: 'Machin'}),
    point(7, {titre: 'Truc 2 : un autre agent', genre: 'nouveau', outil: 'Truc', gain: 'Un gain assez long pour passer le contrôle de longueur.'}),
    point(8, {titre: 'Bidule 5 : encore un agent', genre: 'nouveau', outil: 'Bidule', gain: 'Un troisième nouvel outil, de trop pour un seul passage.'}),
    point(9, {titre: 'Sonnet 5.6 annoncé', genre: 'nouveau', outil: 'Claude', gain: 'Plus rapide que le modèle actuel pour le même forfait.'}),
    point(10, {titre: 'Gemini 4.1 : contexte doublé', outil: 'Gemini'})], a_essayer: 'Nod 0.10.9 : mémoire automatique'}, 'Nod Web');
  const d = O.etat().dernier, T = (d.points || []).map((p) => p.titre.split(' ')[0] + ':' + p.outil + ':' + p.genre);
  ok('0.178 : seuls les points sur SES outils restent (outil nommé, ou reconnu dans le titre), chacun rattaché à son outil',
    r.ok && J_(T.filter((x) => /:maj$/.test(x))) === J_(['Claude:claude-code:maj', 'Nod:nod:maj', 'Sonnet:claude:maj', 'Gemini:gemini:maj']), J_(T));
  ok('0.178 : un point sur un outil qu’il n’a pas (OpenClaw, OpenCode) est laissé de côté ; son titre et la raison sont gardés, rien d’autre',
    Array.isArray(d.horsSujet) && d.horsSujet.filter((x) => /qu’il n’a pas/.test(x.raison)).map((x) => x.titre.split(' ')[0]).join() === 'OpenClaw,OpenCode' && Object.keys(d.horsSujet[0]).sort().join() === 'raison,titre', J_(d.horsSujet));
  ok('0.178 : un « nouvel outil » n’est gardé que s’il dit ce qu’il rapporterait ; deux au plus par passage ; ce qu’il remplace est gardé',
    J_(d.points.filter((p) => p.genre === 'nouveau').map((p) => p.titre.split(' ')[0])) === J_(['Instinct', 'Truc']) && d.points.find((p) => /^Instinct/.test(p.titre)).gain.startsWith('Téléphoner') && /complète OpenBot/.test(d.points.find((p) => /^Instinct/.test(p.titre)).remplace)
      && d.horsSujet.some((x) => /^Agent Machin/.test(x.titre) && /rapporterait/.test(x.raison)) && d.horsSujet.some((x) => /^Bidule/.test(x.titre) && /deux/.test(x.raison)), J_([d.points.map((p) => p.genre), d.horsSujet]));
  ok('0.178 : un « nouveau » qui est en fait un de ses outils (Sonnet) redevient une évolution de cet outil', d.points.find((p) => /^Sonnet/.test(p.titre)).genre === 'maj' && d.points.find((p) => /^Sonnet/.test(p.titre)).outil === 'claude');
  ok('0.178 : « à regarder d’abord » suit le point désigné après le tri (Nod 0.10.9)', d.aEssayer != null && /^Nod 0\.10\.9/.test(d.points[d.aEssayer].titre), J_(d.aEssayer));
  ok('0.178 : la réponse à Nod dit ce qui est gardé et ce qui est laissé de côté, avec la raison', r.points === 6 && Array.isArray(r.ecartes) && r.ecartes.length === 4, J_(r));
  ok('0.178 : la notification compte les nouveautés de ses outils et les nouveaux outils à part', pushs.length === 1 && /4 nouveautés pour tes outils/.test(pushs[0].body) && /2 nouveaux outils à considérer/.test(pushs[0].body) && /Nod 0\.10\.9/.test(pushs[0].body), J_(pushs));
  ok('0.178 : chaque point a un identifiant stable (le même titre et le même lien rendent le même)', d.points.every((p) => /^[0-9a-f]{12}$/.test(p.id)) && new Set(d.points.map((p) => p.id)).size === d.points.length, J_(d.points.map((p) => p.id)));
  const e0 = O.etat();
  ok('0.178 : l’état donne ses outils (nom, rôle, date de fin) pour l’écran', Array.isArray(e0.outils) && e0.outils.length === 5 && e0.outils[2].nom === 'Nod' && e0.outils[4].jusqua === '2027-01-01', J_(e0.outils));
  /* il tranche */
  const idNod = d.points.find((p) => /^Nod/.test(p.titre)).id, idCC = d.points[0].id, idInst = d.points.find((p) => /^Instinct/.test(p.titre)).id;
  const a1 = await O.traiter('POST', '/api/veille-ia/decision', {id: idNod, choix: 'voulu'});
  const a2 = await O.traiter('POST', '/api/veille-ia/decision', {id: idInst, choix: 'ecarte'});
  ok('0.178 : « Je le veux » et « Pas pour moi » sont gardés par point (date, titre, outil) et rendus dans l’état',
    a1.status === 200 && a2.status === 200 && a2.body.decisions[idNod].choix === 'voulu' && a2.body.decisions[idNod].at === tt && a2.body.decisions[idInst].choix === 'ecarte' && a2.body.decisions[idNod].titre.startsWith('Nod 0.10.9'), J_([a1, a2.body && a2.body.decisions]));
  const a3 = await O.traiter('POST', '/api/veille-ia/decision', {id: 'inconnu00000', choix: 'voulu'}), a4 = await O.traiter('POST', '/api/veille-ia/decision', {id: idCC, choix: 'peut-être'});
  ok('0.178 : un point inconnu (404) ou un choix inconnu (400) ne change rien', a3.status === 404 && a4.status === 400 && Object.keys(O.etat().decisions).length === 2, J_([a3, a4]));
  const v = O.voulues();
  ok('0.178 : ce qu’il veut est rendu à Claude Code (titre, outil, lien, l’idée chez lui, le scénario, coût, risque, date) ; ce qu’il écarte n’y est pas',
    v.length === 1 && v[0].titre.startsWith('Nod 0.10.9') && v[0].outil === 'Nod' && v[0].lien === 'https://exemple.ai/n3' && v[0].chezToi && v[0].scenario && v[0].le === tt, J_(v));
  const c = O.contexte();
  ok('0.178 : le contexte rendu à Nod liste ses outils (version installée et dernière quand JARVIS la connaît, date de fin), ce qu’il a écarté et ce qu’il a retenu',
    /SES OUTILS/.test(c) && /- Claude Code : Le moteur de JARVIS/.test(c) && /- Nod : .*installée 0\.10\.6, dernière sortie 0\.10\.9/.test(c) && /- Gemini et Antigravity : .*jusqu’au 01\/01\/2027/.test(c)
      && /ÉCARTÉ[^\n]*\n- Instinct 1\.0/.test(c) && /RETENU[^\n]*\n- Nod 0\.10\.9/.test(c), c);
  tt += 3600e3; const a5 = await O.traiter('POST', '/api/veille-ia/decision', {id: idNod, choix: 'fait'});
  ok('0.178 : « C’est fait » clôt un point voulu (il sort de la liste de Claude Code, reste dit à Nod comme retenu)', a5.status === 200 && a5.body.decisions[idNod].choix === 'fait' && O.voulues().length === 0 && /RETENU[^\n]*\n- Nod 0\.10\.9/.test(O.contexte()), J_(a5.body && a5.body.decisions));
  const a6 = await O.traiter('POST', '/api/veille-ia/decision', {id: idInst, choix: 'aucun'});
  ok('0.178 : « Annuler » retire la décision', a6.status === 200 && !a6.body.decisions[idInst] && !/Instinct/.test(O.contexte()), J_(a6.body && a6.body.decisions));
  ok('0.178 : les décisions survivent au redémarrage', mk().etat().decisions[idNod].choix === 'fait');
  /* un point rangé par l'app depuis le texte de secours n'a pas d'identifiant : la décision le porte (titre, lien…), le serveur le relit et le trie */
  const s1 = await O.traiter('POST', '/api/veille-ia/decision', {choix: 'voulu', point: {titre: 'OpenBot 0.99 : les routines en parallèle', lien: 'https://exemple.ai/ob', chez_toi: 'La Veille et le Bilan le même matin.', scenario: 'Essai sur deux routines.'}});
  const s2 = await O.traiter('POST', '/api/veille-ia/decision', {choix: 'voulu', point: {titre: 'OpenClaw 9 : thèmes', lien: 'https://exemple.ai/oc'}});
  const s3 = await O.traiter('POST', '/api/veille-ia/decision', {choix: 'voulu', point: {titre: ''}});
  const idSec = s1.body && s1.body.id;
  ok('0.178 : un point du texte de secours se tranche aussi (le serveur le relit, lui donne son identifiant et son outil) ; un outil qu’il n’a pas ou un point illisible est refusé',
    s1.status === 200 && /^[0-9a-f]{12}$/.test(idSec || '') && s1.body.decisions[idSec].choix === 'voulu' && s1.body.decisions[idSec].outil === 'openbot' && /Bilan/.test(s1.body.decisions[idSec].chezToi)
      && O.voulues().some((x) => x.id === idSec) && s2.status === 400 && s3.status === 400, J_([s1.status, idSec, s2, s3]));
  await O.traiter('POST', '/api/veille-ia/decision', {id: idSec, choix: 'aucun'});
  /* rien de neuf */
  tt += 3 * 864e5; pushs = [];
  const r0 = O.recevoir({points: [point(20, {titre: 'OpenClaw 2026.12.9 : thèmes', outil: 'OpenClaw'})]}, 'Nod Web');
  const d0 = O.etat().dernier;
  ok('0.178 : un passage où rien ne concerne ses outils est gardé comme « rien de neuf » (0 point, ce qui a été laissé de côté), sans notification',
    r0.ok && r0.points === 0 && d0.at === tt && d0.points.length === 0 && d0.horsSujet.length === 1 && pushs.length === 0, J_([r0, d0, pushs]));
  tt += 3 * 864e5;
  const r00 = O.recevoir({points: []}, 'Nod Web');
  ok('0.178 : Nod peut rendre « rien de neuf » (aucun point) : gardé, sans notification ; un rendu illisible reste refusé', r00.ok && O.etat().dernier.at === tt && O.etat().dernier.points.length === 0 && pushs.length === 0 && !O.recevoir('pas du json', 'Nod Web').ok && !O.recevoir({}, 'Nod Web').ok, J_(r00));
  /* sans liste d'outils (serveur pas encore réglé) : comme avant, rien n'est filtré */
  const S = createVeilleIA({file: path.join(DIR, 'v-sans-outils.json'), now: () => tt, push: async () => []});
  S.recevoir({points: [point(1, {titre: 'OpenClaw 1'})]}, 'Nod Web');
  ok('0.178 : sans liste d’outils, rien n’est filtré (comme avant)', S.etat().dernier.points.length === 1 && S.etat().dernier.points[0].genre === 'maj' && S.etat().dernier.points[0].outil === '', J_(S.etat().dernier));
}
/* 0.181.0 (7/12/2026 ; défaut constaté : un agent grand public majeur est sorti en France et la Veille IA, réglée sur ses seuls outils, ne
   pouvait pas le dire) : une « sortie majeure » (`genre: "sortie"`), une au plus par passage, en plus des deux nouveaux outils, même si
   elle concurrence un de ses outils ; elle dit ce qu'elle ferait de plus chez lui (`gain`), sinon elle est laissée de côté. */
{ const outils = lireOutils('nod | Nod | nod | Les routines du web |\nopenbot | OpenBot | openbot | Son assistant |\n');
  let tt = Date.parse('2026-12-10T08:10:00Z'), pushs = [];
  const F = path.join(DIR, 'v-majeure.json'), mk = () => createVeilleIA({file: F, now: () => tt, push: async (m) => { pushs.push(m); return []; }, outils});
  const M = mk();
  const r = M.recevoir({points: [
    point(1, {titre: 'Nod 0.11 : les routines en parallèle'}),
    point(2, {titre: 'Instinct 1.0 : il téléphone', genre: 'nouveau', outil: 'Instinct', gain: 'Téléphoner et réserver à sa place, ce qu’aucun de ses agents ne fait.'}),
    point(3, {titre: 'Truc 2 : un autre agent', genre: 'nouveau', outil: 'Truc', gain: 'Un gain assez long pour passer le contrôle de longueur.'}),
    point(4, {titre: 'Grand Agent disponible en France', genre: 'sortie', outil: 'Grand Agent', gain: 'Des enseignes partenaires que le bot Achats ne peut pas ouvrir.', remplace: 'Concurrent d’OpenBot : à essayer à part.'}),
    point(5, {titre: 'Autre Géant arrive en France', genre: 'sortie', outil: 'Autre Géant', gain: 'Une seconde sortie majeure, de trop pour un seul passage.'}),
    point(6, {titre: 'Sans Gain arrive en France', genre: 'Sortie majeure', outil: 'Sans Gain'}),
    point(7, {titre: 'OpenBot 1.0 sort en France', genre: 'sortie', outil: 'OpenBot', gain: 'Une sortie qui concerne en fait un de ses outils.'})]}, 'Nod Web');
  const d = M.etat().dernier, sm = d.points.filter((p) => p.majeure);
  ok('0.181 : une « sortie majeure » est gardée en plus des deux nouveaux outils, à part (genre « nouveau », marquée `majeure`), avec ce qu’elle ferait de plus et ce qu’elle concurrence',
    r.ok && sm.length === 1 && /^Grand Agent/.test(sm[0].titre) && sm[0].genre === 'nouveau' && sm[0].outilNom === 'Grand Agent' && /enseignes partenaires/.test(sm[0].gain) && /Concurrent/.test(sm[0].remplace)
      && d.points.filter((p) => p.genre === 'nouveau' && !p.majeure).length === 2, J_(d.points.map((p) => [p.titre, p.genre, p.majeure])));
  ok('0.181 : une sortie majeure au plus par passage ; sans ce qu’elle ferait de plus (gain), elle est laissée de côté ; la raison est dite à Nod',
    d.horsSujet.some((x) => /^Autre Géant/.test(x.titre) && /une sortie majeure au plus/.test(x.raison)) && d.horsSujet.some((x) => /^Sans Gain/.test(x.titre) && /rapporterait/.test(x.raison)) && r.ecartes.length === 2, J_(d.horsSujet));
  ok('0.181 : une « sortie » qui concerne un de ses outils reste une évolution de cet outil (pas une sortie majeure) ; un point ordinaire ne porte pas la marque',
    d.points.find((p) => /^OpenBot/.test(p.titre)).genre === 'maj' && !d.points.find((p) => /^OpenBot/.test(p.titre)).majeure && !('majeure' in d.points.find((p) => /^Nod/.test(p.titre))), J_(d.points.map((p) => [p.titre, p.genre, p.majeure])));
  ok('0.181 : la notification nomme la sortie majeure, à part des nouveautés de ses outils et des nouveaux outils',
    pushs.length === 1 && /2 nouveautés pour tes outils/.test(pushs[0].body) && /2 nouveaux outils à considérer/.test(pushs[0].body) && /1 sortie majeure : Grand Agent/.test(pushs[0].body), J_(pushs));
  const a = await M.traiter('POST', '/api/veille-ia/decision', {id: sm[0].id, choix: 'voulu'}), v = M.voulues();
  ok('0.181 : « Je le veux » sur une sortie majeure la rend à Claude Code, marquée comme telle ; la marque survit au redémarrage',
    a.status === 200 && v.length === 1 && v[0].majeure === true && v[0].genre === 'nouveau' && mk().voulues()[0].majeure === true && mk().etat().dernier.points.filter((p) => p.majeure).length === 1, J_(v));
  ok('0.181 : le contexte rendu à Nod annonce la sortie majeure (une au plus, même concurrente d’un de ses outils)', /sortie majeure/.test(M.contexte()) && /même si elle concurrence/.test(M.contexte()), M.contexte().split('\n')[0]);
  const NOD = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'nod'), txt = fs.readFileSync(path.join(NOD, 'routines', 'digest-ia.md'), 'utf8');
  ok('0.181 routine : la consigne a sa rubrique « Sortie majeure » (une au plus, disponible en France, même concurrente, page officielle, `"genre": "sortie"`, `gain`), dit où la chercher, et n’écarte plus un concurrent sans la regarder',
    /\*\*Sortie majeure\*\* \(1 au plus par passage/.test(txt) && /"genre": "sortie"/.test(txt) && /en France/.test(txt) && /même s[’']il concurrence/.test(txt) && /page officielle/.test(txt) && /sauf une « sortie majeure »/.test(txt) && /4\. Pour la sortie majeure/.test(txt), '');
}
/* 0.178.0 : les veilles gardées AVANT le tri (sans `horsSujet`) sont triées à la lecture : l'écran est propre dès la mise à jour */
{ const F = path.join(DIR, 'v-avant.json'), outils = lireOutils('nod | Nod | nod | Les routines du web |\nclaude-code | Claude Code | claude code | Le moteur |\n');
  fs.writeFileSync(F, J_({passages: [{at: 1, par: 'Nod Web', points: [{titre: 'OpenClaw 2026.12.4 : le transport', lien: 'https://exemple.ai/oc', chezToi: 'x'}, {titre: 'Nod 0.10.9 : mémoire automatique', lien: 'https://exemple.ai/nod', chezToi: 'y'}, {titre: 'Claude Code 2.1.337', lien: '', chezToi: 'z'}], aEssayer: 1, nonControle: [], manuel: false}], demande: null}));
  const A = createVeilleIA({file: F, now: () => t, push: async () => [], outils}), d = A.etat().dernier;
  ok('0.178 : une veille gardée avant le tri est triée à la lecture (ses outils seulement, le reste laissé de côté, « à regarder d’abord » suit son point) ; le fichier n’est pas réécrit',
    d.points.map((p) => p.outil).join() === 'nod,claude-code' && d.horsSujet.length === 1 && /^OpenClaw/.test(d.horsSujet[0].titre) && d.aEssayer === 0 && d.points.every((p) => /^[0-9a-f]{12}$/.test(p.id)) && JSON.parse(fs.readFileSync(F, 'utf8')).passages[0].points.length === 3, J_(d));
  ok('0.178 : l’état donne aussi les alias de ses outils (l’app trie de la même façon une veille rendue en texte)', A.etat().outils[0].alias.join() === 'nod', J_(A.etat().outils)); }
/* 0.178.0 : la vraie liste (jarvis-os/nod/outils.conf) et la consigne de la routine (jarvis-os/nod/routines/digest-ia.md) */
{ const NOD = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'nod');
  const vrais = lireOutils(fs.readFileSync(path.join(NOD, 'outils.conf'), 'utf8')), ids = vrais.map((o) => o.id);
  const lignes = fs.readFileSync(path.join(NOD, 'outils.conf'), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).length;
  ok('0.178 outils.conf : chaque ligne se lit ; ses agents en service y sont (Claude Code, Claude, OpenBot, Nod, Hermes), aucun agent arrêté (MausBot, Orca, Grok Bot), identifiants uniques',
    vrais.length === lignes && ['claude-code', 'claude', 'openbot', 'nod', 'hermes'].every((x) => ids.includes(x)) && !vrais.some((o) => /mausbot|orca|grok/i.test(o.id + o.nom + o.alias.join())) && new Set(ids).size === ids.length, J_([vrais.length, lignes, ids]));
  const R = createVeilleIA({file: path.join(DIR, 'v-vrais.json'), now: () => t, push: async () => [], outils: vrais});
  R.recevoir({points: ['Claude Code 2.1.337 : correctif des skills servis par MCP', 'Nod 0.10.9 : mémoire automatique, écran Artifacts', 'OpenClaw 2026.12.4 : le transport', 'n8n 3.5.2 : correctif de sécurité', 'OpenCode v2.4.4 : politiques gérées', 'Cursor CLI v2026.11.17 : hooks', 'Qwen4-35B-A3B : modèle ouvert', '.NET 11 aperçu 1 : AOT plus léger', 'Hermes Agent 0.23.4 : correctif', 'Correctif de sécurité pour Caddy.'].map((x) => ({titre: x}))}, 'Nod Web');
  const dr = R.etat().dernier;
  ok('0.178 : sur de vrais titres des veilles passées, seuls ses outils restent (Claude Code, Nod, .NET, Hermes, Caddy) ; OpenClaw, n8n, OpenCode, Cursor et Qwen sont laissés de côté',
    dr.points.map((p) => p.outil).join() === 'claude-code,nod,dotnet,hermes,serveur' && dr.horsSujet.map((x) => x.titre.split(' ')[0]).join() === 'OpenClaw,n8n,OpenCode,Cursor,Qwen4-35B-A3B', J_([dr.points.map((p) => p.outil), dr.horsSujet.map((x) => x.titre)]));
  const txt = fs.readFileSync(path.join(NOD, 'routines', 'digest-ia.md'), 'utf8');
  ok('0.178 routine : elle lit d’abord SES outils (digest_deja_dit), ne décrit plus son système en dur, ne cite aucun outil qu’il n’a pas, rend `outil` et, pour un nouvel outil, `genre`, `gain`, `remplace` ; « rien de neuf » est prévu ; une seule notification (celle de JARVIS)',
    /D'abord\*\* : appelle `digest_deja_dit`/.test(txt) && !/Son système\*\*|OpenClaw|NanoClaw|OpenCode|Cursor|n8n\b|DeepSeek|Qwen|Mistral/.test(txt) && /"outil"/.test(txt) && /"genre": "nouveau"/.test(txt) && /"gain"/.test(txt) && /"remplace"/.test(txt) && /"points": \[\]/.test(txt) && /Pas de `jarvis_notifier`/.test(txt), '');
}
/* 0.213.0 (21/12/2026 ; défaut constaté : huit cartes « Claude Code », de la 2.1.335 à la 2.1.348, et deux « Nod », retenues une à une, et
   autant de demandes pour Claude Code) : les versions d'un même outil ne font qu'une demande, celle de la plus récente, les autres dedans ;
   un geste sur le groupe vaut pour chacun ; Nod est prié de n'en rendre qu'un point. */
{ const outils = lireOutils('claude-code | Claude Code | claude code, agent sdk | Le moteur |\nnod | Nod | nod | Les routines du web |\nclaude | Claude | claude, sonnet, opus | Les modèles |\n');
  let tt = Date.parse('2026-12-07T08:10:00Z'), pushs = [];
  const F = path.join(DIR, 'v-versions.json'), mk = () => createVeilleIA({file: F, now: () => tt, push: async (m) => { pushs.push(m); return []; }, outils});
  const G = mk();
  G.recevoir({points: [point(1, {titre: 'Claude Code 2.1.335 : hook Interrupt', scenario: 'Brancher un hook Interrupt'}), point(2, {titre: 'Claude Code 2.1.337 : skills servis par MCP'}), point(3, {titre: 'Nod 0.10.9 : mémoire automatique'}),
    point(4, {titre: 'Claude Code : brouillons de retour désactivables'}), point(5, {titre: 'Claude Sonnet 5.6 : plus rapide'}), point(6, {titre: 'Claude Opus 5.5 : plus précis'}), point(7, {titre: 'Agent SDK 0.3.1 : sous-agents'})]}, 'Nod Web');
  ok('0.213 : la notification compte une nouveauté par outil et par ligne de versions (Claude Code 2.1.335 et 2.1.337 : une seule), pas une par version',
    pushs.length === 1 && /6 nouveautés pour tes outils/.test(pushs[0].body), J_(pushs));
  const P1 = G.etat().dernier.points, id1 = (re) => P1.find((p) => re.test(p.titre)).id;
  const a = await G.traiter('POST', '/api/veille-ia/decision', {id: id1(/2\.1\.337/), choix: 'voulu', ids: [id1(/2\.1\.335/), 'inconnu00000', 42]});
  ok('0.213 : « Je le veux » sur un groupe (`ids`) retient chacun de ses points ; un identifiant inconnu ou illisible est ignoré',
    a.status === 200 && a.body.decisions[id1(/2\.1\.337/)].choix === 'voulu' && a.body.decisions[id1(/2\.1\.335/)].choix === 'voulu' && Object.keys(a.body.decisions).length === 2, J_(a.body && a.body.decisions));
  for (const re of [/^Nod/, /brouillons/, /Sonnet/, /Opus/, /Agent SDK/]) await G.traiter('POST', '/api/veille-ia/decision', {id: id1(re), choix: 'voulu'});
  tt = Date.parse('2026-12-18T13:35:00Z');
  G.recevoir({points: [point(11, {titre: 'Claude Code 2.1.339 : avertissement du mode auto'}), point(12, {titre: 'Claude Code v2.1.348 : MCP HTTP qui gardent leurs outils', scenario: 'Mettre à jour vers la 2.1.348'}), point(13, {titre: 'Nod 0.10.16 et 0.10.17 : réponses plus rapides'})]}, 'Nod Web');
  const P2 = G.etat().dernier.points, id2 = (re) => P2.find((p) => re.test(p.titre)).id;
  await G.traiter('POST', '/api/veille-ia/decision', {id: id2(/2\.1\.348/), choix: 'voulu', ids: [id2(/2\.1\.339/)]});
  await G.traiter('POST', '/api/veille-ia/decision', {id: id2(/^Nod/), choix: 'voulu'});
  const v = G.voulues(), cc = v.find((x) => /^Claude Code v?2\.1\.348/.test(x.titre)), nd = v.find((x) => /^Nod/.test(x.titre));
  ok('0.213 : Claude Code reçoit UNE demande par outil et par ligne de versions : la plus récente (2.1.348, retenue le 18/12), les autres dedans, de la plus récente à la plus ancienne, chacune avec son scénario',
    v.length === 6 && !!cc && cc.version === '2.1.348' && cc.inclus.map((x) => x.version).join() === '2.1.339,2.1.337,2.1.335' && /hook Interrupt/.test(cc.inclus[2].scenario) && cc.le === tt && v[0] === cc, J_(v.map((x) => [x.titre, x.version, (x.inclus || []).map((y) => y.version)])));
  ok('0.213 : « 0.10.16 et 0.10.17 » vaut la 0.10.17, qui reprend la 0.10.9 retenue avant ; un point sans version (brouillons de retour), deux modèles différents (Sonnet, Opus) et l’Agent SDK restent à part',
    !!nd && nd.version === '0.10.17' && nd.inclus.length === 1 && nd.inclus[0].version === '0.10.9' && ['brouillons', 'Sonnet', 'Opus', 'Agent SDK'].every((m) => v.some((x) => x.titre.includes(m) && !x.inclus.length)), J_(v.map((x) => [x.titre, x.version, x.inclus.length])));
  const f = await G.traiter('POST', '/api/veille-ia/decision', {id: cc.id, choix: 'fait', ids: cc.inclus.map((x) => x.id)});
  ok('0.213 : « C’est fait » sur le groupe clôt toutes ses versions : il sort de la liste de Claude Code ; le reste ne bouge pas',
    f.status === 200 && [cc.id, ...cc.inclus.map((x) => x.id)].every((k) => f.body.decisions[k].choix === 'fait') && G.voulues().length === 5 && !G.voulues().some((x) => /^Claude Code \d|^Claude Code v/.test(x.titre)), J_(G.voulues().map((x) => x.titre)));
  ok('0.213 : les groupes se refont au redémarrage (rien de plus n’est gardé sur le disque)', mk().voulues().find((x) => /^Nod/.test(x.titre)).inclus.length === 1);
  ok('0.213 : le contexte rendu à Nod demande un seul point par outil pour ses versions (la dernière sortie, les intermédiaires dedans)',
    /UNE CARTE PAR OUTIL/.test(G.contexte()) && /versions intermédiaires/.test(G.contexte()), G.contexte().split('\n').slice(0, 3).join('\n'));
  const NOD = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'nod'), txt = fs.readFileSync(path.join(NOD, 'routines', 'digest-ia.md'), 'utf8');
  ok('0.213 routine : la consigne de Nod dit aussi un seul point par outil qui change de version, pour la dernière sortie', /un seul point par outil/.test(txt) && /versions intermédiaires/.test(txt), ''); }
/* 0.214.0 (sa réponse du 21/12/2026) : une version déjà installée (OpenBot, Nod, Hermes : la version du kit, versions.mjs) ne se propose
   plus ; ce qu'il a retenu et qu'elle couvre passe seul à « fait », la trace gardée pour Claude Code (ses réglages propres) ; un point qu'il
   remet à faire lui-même reste à faire. */
{ const outils = lireOutils('nod | Nod | nod | Les routines du web |\nopenbot | OpenBot | openbot | Son assistant |\nclaude-code | Claude Code | claude code | Le moteur |\n');
  let tt = Date.parse('2026-12-21T10:00:00Z'), pushs = [], inst = '0.11.1';
  const F = path.join(DIR, 'v-installee.json'), mk = () => createVeilleIA({file: F, now: () => tt, push: async (m) => { pushs.push(m); return []; }, outils, versions: () => [{id: 'nod', installee: inst, derniere: '0.11.1'}, {id: 'openbot', installee: null}]});
  const I = mk();
  I.recevoir({points: [point(1, {titre: 'Nod 0.10.9 : mémoire automatique', scenario: 'Relire la mémoire de Nod après quelques routines'}), point(2, {titre: 'Claude Code 2.1.348 : MCP HTTP'})]}, 'Nod Web');
  const idN = I.etat().dernier.points.find((p) => /^Nod/.test(p.titre)).id;
  ok('0.214 : l’état donne la version installée de ses outils quand JARVIS la connaît (Nod 0.11.1 ; rien pour OpenBot ni Claude Code)',
    I.etat().outils.find((o) => o.id === 'nod').installee === '0.11.1' && !I.etat().outils.find((o) => o.id === 'openbot').installee && !I.etat().outils.find((o) => o.id === 'claude-code').installee, J_(I.etat().outils));
  ok('0.214 : la notification ne compte pas une version déjà installée (Nod 0.10.9, installée 0.11.1) ; elle ne la nomme pas « à regarder d’abord »',
    pushs.length === 1 && /1 nouveauté pour tes outils/.test(pushs[0].body) && /Claude Code 2\.1\.348/.test(pushs[0].body) && !/Nod/.test(pushs[0].body), J_(pushs));
  pushs = []; tt += 3600e3; I.recevoir({points: [point(3, {titre: 'Nod 0.10.17 : réponses plus rapides'})]}, 'Nod Web');
  ok('0.214 : un passage qui ne rend que des versions déjà installées est gardé, sans notification', pushs.length === 0 && I.etat().dernier.points.length === 1, J_(pushs));
  inst = '0.10.6'; await I.traiter('POST', '/api/veille-ia/decision', {id: idN, choix: 'voulu'});
  ok('0.214 : tant que la version installée est plus ancienne, ce qu’il veut reste à faire', I.voulues().some((x) => x.id === idN) && I.etat().decisions[idN].choix === 'voulu', J_(I.etat().decisions[idN]));
  inst = '0.11.1'; tt += 3600e3;
  const e = I.etat(), d = e.decisions[idN], v = I.voulues(), fe = I.fermees();
  ok('0.214 : la version installée (0.11.1) couvre ce qu’il a retenu (0.10.9) : passé seul à « fait », la raison gardée ; il sort de la liste de Claude Code',
    d.choix === 'fait' && d.faitLe === tt && /0\.11\.1 installée/.test(d.auto) && !v.some((x) => x.id === idN) && JSON.parse(fs.readFileSync(F, 'utf8')).decisions[idN].choix === 'fait', J_([d, v]));
  ok('0.214 : Claude Code garde la trace de ce qui est passé seul à « fait » (titre, raison, scénario : ses réglages propres restent à vérifier)',
    fe.length === 1 && fe[0].id === idN && /0\.11\.1 installée/.test(fe[0].auto) && /Relire la mémoire/.test(fe[0].scenario), J_(fe));
  const r = await I.traiter('POST', '/api/veille-ia/decision', {id: idN, choix: 'voulu'});
  ok('0.214 : « Le remettre à faire » sur un point fermé d’office le garde à faire (son geste l’emporte), même relu ensuite',
    r.status === 200 && r.body.decisions[idN].choix === 'voulu' && I.etat().decisions[idN].choix === 'voulu' && mk().etat().decisions[idN].choix === 'voulu', J_(I.etat().decisions[idN]));
  ok('0.214 : le contexte rendu à Nod dit de ne plus proposer une version déjà installée', /déjà installée/.test(I.contexte()), ''); }
fs.rmSync(DIR, {recursive: true, force: true});
console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
