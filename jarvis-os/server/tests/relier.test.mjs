/* Banc de « Relier un agent » (0.171.0) : node jarvis-os/server/tests/relier.test.mjs — aucun réseau.
   Sa demande du 6/12/2026 (réglages MCP pénibles : le va-et-vient créer l'agent, créer le jeton, revenir, finir le connecteur) :
   un seul passage, tout préparé d'avance ; changer les droits d'un jeton sur place ; voir ce que chaque jeton peut faire. */
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {createMcp} from '../mcp.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
try {
  const R = await import('../relier.mjs');
  const cat = R.catalogue(path.join(HERE, '..', '..'));
  const ag = (id) => cat.find((x) => x.id === id);
  ok('catalogue : l’Assistant (courrier), Recherche, Voyage, Sorties, Achats (recherche), Atelier et Conseiller (sans jeton), lus dans les fichiers du kit d’OpenBot',
    ['assistant', 'recherche', 'voyage', 'sorties', 'achats', 'atelier', 'conseiller'].every((x) => ag(x)) && ag('assistant').profil === 'courrier' && ['recherche', 'voyage', 'sorties', 'achats'].every((x) => ag(x).profil === 'recherche')
    && ag('atelier').profil === '' && ag('conseiller').profil === '', JSON.stringify(cat.map((x) => [x.id, x.profil])));
  const kit = fs.readFileSync(path.join(HERE, '..', '..', 'openbot', 'bots', 'voyage.md'), 'utf8'), apres = kit.slice(kit.indexOf('\n---\n') + 5).trim();
  ok('catalogue : la consigne est le texte sous le trait, mot pour mot ; les réglages, le texte au-dessus (sans le titre) ; rien d’autre du dépôt',
    ag('voyage').consigne === apres && /Espace de travail uniquement/.test(ag('voyage').reglages) && !/^#/.test(ag('voyage').reglages) && ag('assistant').consigne.length > 2000 && !/^---/.test(ag('assistant').consigne), ag('voyage').reglages.slice(0, 200));
  ok('catalogue : un fichier manquant n’arrête rien (l’agent est seulement absent)', Array.isArray(R.catalogue('/nulle/part')) && R.catalogue('/nulle/part').length === 0);

  /* mcp.mjs : changer le profil d'un jeton sur place, voir ses droits */
  const S = {}, outils = [{name: 'a_lire', title: 'Lire sa journée', profils: ['lecture', 'courrier', 'recherche']}, {name: 'b_mail', title: 'Écrire un brouillon', profils: ['courrier']},
    {name: 'c_cra', title: 'Déposer un CRA', profils: ['executant']}, {name: 'd_voyage', title: 'Proposer un voyage', profils: ['recherche']}];
  const M = createMcp({S, save: () => {}, version: 'x', base: () => 'http://x', outils});
  const j = M.jetonFixe('OpenBot Voyage', 'lecture'), avant = S.mcp.jetons.find((x) => x.id === j.id).h;
  const c1 = M.changerProfil(j.id, 'recherche'), apresH = S.mcp.jetons.find((x) => x.id === j.id);
  ok('changer ses droits : le profil change, le MÊME jeton continue de marcher (rien à recoller dans l’agent)', c1 && c1.ok && apresH.profil === 'recherche' && apresH.h === avant && M.qui({headers: {authorization: 'Bearer ' + j.jeton}}).profil === 'recherche', JSON.stringify(c1));
  const c2 = M.changerProfil(j.id, 'roi'), c3 = M.changerProfil('inconnu', 'lecture');
  ok('changer ses droits : profil inconnu ou jeton inconnu : refusé, rien ne change', c2 && c2.error && c3 && c3.error && S.mcp.jetons.find((x) => x.id === j.id).profil === 'recherche');
  const d = M.etat().droits;
  ok('ce que chaque profil peut faire, en titres d’outils ; le courrier hérite de l’exécutant', d && d.recherche.join() === 'Lire sa journée,Proposer un voyage' && d.courrier.includes('Écrire un brouillon') && d.courrier.includes('Déposer un CRA') && !d.lecture.includes('Écrire un brouillon'), JSON.stringify(d));
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout est bon') + ' (' + results.length + ' vérifications)');
process.exit(fails ? 1 : 0);
