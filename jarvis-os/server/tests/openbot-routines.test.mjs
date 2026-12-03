/* Banc de openbot-routines.mjs (0.158.0, sa décision du 3/12/2026 : « JARVIS tient l'horaire » des routines d'OpenBot) : l'horaire
   déclenche le webhook à la bonne minute, une fois ; la pause l'arrête ; « Lancer » part et sa fin est notifiée ; un passage sans compte
   rendu au bout d'une heure est notifié une fois ; un webhook absent ou refusé est dit ; l'horaire se change et revient à l'origine ;
   le réveil (courrier, Canal) est borné à un par minute. Temps simulé, webhook simulé : rien ne sort. */
import {createOpenBotRoutines, paris, tombe} from '../openbot-routines.mjs';

const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const attendre = () => new Promise((z) => setTimeout(z, 10));
try {
  /* jeudi 3/12/2026, 7 h 39 à Paris (UTC+1) */
  let T = Date.UTC(2026, 11, 3, 6, 39, 0);
  const now = () => T, S = {push: {subs: [1]}}, envois = [], notes = [];
  let reponse = {ok: true};
  const CONF = {'veille-du-matin': {libelle: 'Veille du matin', jours: 'ouvres', heures: ['07:40']}, reveil: {libelle: 'Réveil', jours: 'tous', heures: ['09:15', '13:15', '18:15']}, 'bilan-hebdo': {libelle: 'Bilan de la semaine', jours: ['lun'], heures: ['08:50']}};
  const o = createOpenBotRoutines({S, save: () => {}, now, conf: () => CONF, declencher: async (nom, raison) => { envois.push({nom, raison, at: T}); return reponse; }, push: {send: async (m) => { notes.push(m); return [{ok: true}]; }}});

  ok('heure de Paris : jeudi 7 h 39', JSON.stringify(paris(T)) === JSON.stringify({jour: 'jeu', hm: '07:39', ymd: '2026-12-03'}), JSON.stringify(paris(T)));
  await o.tick(); T += 60e3; await o.tick(); await o.tick(); T += 20e3; await o.tick(); await attendre();
  ok('l’horaire : à 7 h 40 un jeudi, la Veille part une seule fois (trois passages du tick dans la minute), rien d’autre', envois.length === 1 && envois[0].nom === 'veille-du-matin' && envois[0].raison === 'horaire', JSON.stringify(envois));
  ok('le samedi à 7 h 40, rien ; le lundi à 8 h 50, le Bilan', !tombe(CONF['veille-du-matin'].heures && {jours: 'ouvres', heures: ['07:40']}, Date.UTC(2026, 11, 5, 6, 40)) && tombe({jours: ['lun'], heures: ['08:50']}, Date.UTC(2026, 11, 7, 7, 50)));

  /* la fin du passage (routine_fin) : un passage parti par l'horaire n'est pas notifié */
  const f1 = await o.fin('veille-du-matin', 'Veille envoyée : 2 points.');
  ok('routine_fin ferme le passage de l’horaire, sans notification', f1 === true && notes.length === 0 && o.etat('veille-du-matin').enCours === false, JSON.stringify(notes));

  /* « Lancer » depuis l'app, puis la fin : notifiée */
  const l1 = o.poser({nom: 'bilan-hebdo', action: 'lancer'}); await attendre();
  const l2 = o.poser({nom: 'bilan-hebdo', action: 'lancer'});
  ok('Lancer : 200, le webhook part (raison « jarvis »), la feuille dit « en cours » ; un second lancer est refusé (en cours)', l1.status === 200 && envois.length === 2 && envois[1].nom === 'bilan-hebdo' && envois[1].raison === 'jarvis' && o.etat('bilan-hebdo').enCours && o.etat('bilan-hebdo').ordre.etat === 'en cours' && l2.status === 409 && l2.body.code === 'en-cours', JSON.stringify([l1, l2]));
  T += 120e3; await o.fin('bilan-hebdo', 'Tout a tourné.');
  ok('la fin d’un passage lancé depuis JARVIS est notifiée : « OpenBot : « Bilan de la semaine » terminée », avec son résumé', notes.length === 1 && /OpenBot : « Bilan de la semaine » terminée/.test(notes[0].title) && /Tout a tourné/.test(notes[0].body) && notes[0].url === '/#voir-routine-bilan-hebdo', JSON.stringify(notes));
  const l3 = o.poser({nom: 'bilan-hebdo', action: 'lancer'});
  ok('relancer moins de 5 minutes après : refusé, avec l’heure possible', l3.status === 409 && l3.body.code === 'trop-tot' && /possible/.test(l3.body.error), JSON.stringify(l3));

  /* pause : l'horaire ne part plus ; reprendre : il repart */
  const p1 = o.poser({nom: 'reveil', action: 'pause'}), n0 = envois.length;
  T = Date.UTC(2026, 11, 3, 8, 15, 0); await o.tick(); await attendre();
  const r0 = o.reveil('courrier'); await attendre();
  ok('Pause : l’horaire de 9 h 15 ne part pas, le réveil (courrier) non plus ; la liste dit « en pause »', p1.status === 200 && envois.length === n0 && r0 === false && o.etat('reveil').pause && o.etat('reveil').active === false && o.poser({nom: 'reveil', action: 'lancer'}).body.code === 'pause', JSON.stringify(envois.slice(n0)));
  o.poser({nom: 'reveil', action: 'reprendre'}); T = Date.UTC(2026, 11, 3, 12, 15, 0); await o.tick(); await attendre();
  ok('Reprendre : l’horaire de 13 h 15 repart', envois.length === n0 + 1 && envois[n0].nom === 'reveil' && envois[n0].raison === 'horaire', JSON.stringify(envois.slice(n0)));

  /* le réveil : au plus un par minute */
  await o.fin('reveil', 'Rien à traiter.'); T += 61e3;
  const ra = o.reveil('courrier'), rb = o.reveil('canal'); await attendre();
  ok('réveil (courrier, Canal) : un seul webhook par minute', ra === true && rb === false && envois[envois.length - 1].raison === 'courrier', JSON.stringify(envois.slice(-2)));

  /* sans compte rendu au bout d'une heure : une notification, une seule fois */
  const nn = notes.length; T += 61 * 60e3; await o.tick(); await o.tick();
  ok('sans compte rendu une heure après : « sans compte rendu » notifié une seule fois', notes.length === nn + 1 && /« Réveil » sans compte rendu/.test(notes[nn].title) && /Regarde l’app OpenBot/.test(notes[nn].body), JSON.stringify(notes.slice(nn)));

  /* un webhook absent ou refusé : dit tout de suite, sans attendre l'heure */
  reponse = {ok: false, code: 'reglage'}; const nr = notes.length;
  T += 10 * 60e3; o.poser({nom: 'veille-du-matin', action: 'lancer'}); await attendre(); await attendre();
  ok('webhook pas posé : « n’est pas partie » notifié, avec la commande à lancer ; le passage n’attend pas de compte rendu', notes.length === nr + 1 && /n’est pas partie/.test(notes[nr].title) && /webhook\.sh/.test(notes[nr].body) && o.etat('veille-du-matin').enCours === false, JSON.stringify(notes.slice(nr)));
  T += 6 * 60e3; o.poser({nom: 'veille-du-matin', action: 'lancer'}); await attendre(); await attendre();
  ok('webhook pas posé, qu’il lance lui-même : redit à chaque fois', notes.length === nr + 2, JSON.stringify(notes.slice(nr)));
  /* l'horaire, webhook pas posé : dit une seule fois (pas à chaque passage), jusqu'à ce qu'un passage parte */
  const nh = notes.length; o.poser({nom: 'reveil', action: 'reprendre'});
  for (const hh of [8, 12, 17]) { T = Date.UTC(2026, 11, 5, hh, 15, 0); await o.tick(); await attendre(); await attendre(); }
  const nh2 = notes.length; reponse = {ok: true}; T = Date.UTC(2026, 11, 6, 8, 15, 0); await o.tick(); await attendre(); await o.fin('reveil', 'Rien à traiter.'); reponse = {ok: false, code: 'reglage'};
  T = Date.UTC(2026, 11, 6, 12, 15, 0); await o.tick(); await attendre(); await attendre();
  ok('horaire sans webhook : « n’est pas partie » une seule fois pour trois passages ; redit après un passage réussi', nh2 === nh + 1 && notes.length === nh2 + 1, JSON.stringify(notes.slice(nh)));
  reponse = {ok: true};

  /* l'horaire : forme fermée, puis l'origine */
  const h1 = o.poser({nom: 'veille-du-matin', action: 'horaire', jours: 'ouvres', heures: ['08:00']}), e1 = o.etat('veille-du-matin');
  const h2 = o.poser({nom: 'veille-du-matin', action: 'horaire', cron: '* * * * *'}), h3 = o.poser({nom: 'veille-du-matin', action: 'horaire', jours: 'ouvres', heures: ['08:03']});
  T = Date.UTC(2026, 11, 4, 7, 0, 0); const n2 = envois.length; await o.tick(); await attendre();
  ok('Horaire : changé en « du lundi au vendredi à 8 h » (modifié, l’origine gardée), il part à 8 h ; une expression cron libre et une minute hors du pas de 5 sont refusées', h1.status === 200 && e1.moment === 'du lundi au vendredi à 8 h' && e1.modifie && e1.origine === 'du lundi au vendredi à 7 h 40' && h2.status === 400 && h2.body.code === 'libre' && h3.status === 400 && envois.length === n2 + 1 && envois[n2].nom === 'veille-du-matin', JSON.stringify([h1, e1, h2, h3]));
  const h4 = o.poser({nom: 'veille-du-matin', action: 'horaire', origine: true});
  ok('Horaire d’origine : retour à 7 h 40', h4.status === 200 && o.etat('veille-du-matin').moment === 'du lundi au vendredi à 7 h 40' && !o.etat('veille-du-matin').modifie, JSON.stringify(h4));
  ok('routine inconnue et action inconnue : refusées', o.poser({nom: 'digest-ia', action: 'lancer'}).status === 400 && o.poser({nom: 'reveil', action: 'supprimer'}).status === 400);
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout passe') + ' (' + results.length + ' vérifications).');
process.exit(fails ? 1 : 0);
