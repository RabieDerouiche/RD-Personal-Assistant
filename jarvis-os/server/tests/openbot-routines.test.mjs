/* Banc de openbot-routines.mjs (0.158.0, sa décision du 3/12/2026 : « JARVIS tient l'horaire » des routines d'OpenBot) : l'horaire
   déclenche le webhook à la bonne minute, une fois ; la pause l'arrête ; « Lancer » part et sa fin est notifiée ; un passage sans compte
   rendu au bout d'une heure est notifié une fois ; un webhook absent ou refusé est dit ; l'horaire se change et revient à l'origine ;
   le réveil (courrier, Canal) est borné à un par minute. Temps simulé, webhook simulé : rien ne sort. */
import {createOpenBotRoutines, paris, tombe, avantPassage, canalEnAttente, reveilARole, lireUsage, bilanTexte} from '../openbot-routines.mjs';

const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const attendre = () => new Promise((z) => setTimeout(z, 10));
try {
  /* jeudi 3/12/2026, 7 h 39 à Paris (UTC+1) */
  let T = Date.UTC(2026, 11, 3, 6, 39, 0);
  const now = () => T, S = {push: {subs: [1]}}, envois = [], notes = [];
  let reponse = {ok: true};
  const journal = [];
  const CONF = {'veille-du-matin': {libelle: 'Veille du matin', jours: 'ouvres', heures: ['07:40']}, reveil: {libelle: 'Réveil', jours: 'tous', heures: ['09:15', '13:15', '18:15']}, 'bilan-hebdo': {libelle: 'Bilan de la semaine', jours: ['lun'], heures: ['08:50']}};
  const o = createOpenBotRoutines({S, save: () => {}, now, conf: () => CONF, declencher: async (nom, raison) => { envois.push({nom, raison, at: T}); return reponse; }, push: {send: async (m) => { notes.push(m); return [{ok: true}]; }}, log: (t) => journal.push(t)});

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
  /* 0.189 : le webhook injoignable : le journal dit le code de l'erreur du réseau, la notification ne change pas */
  reponse = {ok: false, code: 'reseau', detail: 'ECONNREFUSED'}; const nj = journal.length, nq = notes.length;
  T += 6 * 60e3; o.poser({nom: 'veille-du-matin', action: 'lancer'}); await attendre(); await attendre();
  ok('0.189 webhook injoignable : le journal porte « (reseau, ECONNREFUSED) », la notification reste sans détail technique', journal.slice(nj).some((t) => /veille-du-matin : le passage n’est pas parti \(reseau, ECONNREFUSED\)/.test(t)) && notes.length === nq + 1 && !/ECONN/.test(JSON.stringify(notes[nq])), JSON.stringify([journal.slice(nj), notes.slice(nq)]));
  reponse = {ok: true, essais: 3}; const nj2 = journal.length;
  T += 6 * 60e3; o.poser({nom: 'veille-du-matin', action: 'lancer'}); await attendre(); await attendre();
  ok('0.189 parti après de nouveaux essais : le journal le dit (« parti au 3ᵉ essai »), pour suivre la santé du relais', journal.slice(nj2).some((t) => /veille-du-matin : parti au 3ᵉ essai/.test(t)), JSON.stringify(journal.slice(nj2)));
  await o.fin('veille-du-matin', 'Fait.');
  reponse = {ok: false, code: 'reglage'};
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

  /* 0.182.0 : le contrôle d'avant un passage de l'horaire (`avant`). Google non relié : le passage n'est pas lancé, dit une fois ;
     le Réveil du matin quand rien n'attend : pas lancé, sans notification ; un contrôle en panne : le passage part. « Lancer » et le
     réveil par événement ne passent jamais par ce contrôle. */
  {
    let T2 = Date.UTC(2026, 11, 8, 6, 39, 0), dit = null, faute = false;   /* mardi 8/12/2026, 7 h 39 à Paris */
    const S2 = {push: {subs: [1]}}, env2 = [], notes2 = [];
    const o2 = createOpenBotRoutines({S: S2, save: () => {}, now: () => T2, conf: () => CONF, declencher: async (nom, raison) => { env2.push({nom, raison, at: T2}); return {ok: true}; },
      push: {send: async (m) => { notes2.push(m); return [{ok: true}]; }}, avant: async (nom) => { if (faute) throw new Error('panne'); return dit ? dit(nom) : null; }});
    dit = () => ({code: 'google'});
    T2 += 60e3; await o2.tick(); await o2.tick(); await attendre();
    ok('Google non relié : la Veille de 7 h 40 n’est pas lancée, une notification le dit, la feuille garde le saut', env2.length === 0 && notes2.length === 1 && /pas lancée/.test(notes2[0].title) && /Google/.test(notes2[0].body) && o2.etat('veille-du-matin').saut && o2.etat('veille-du-matin').saut.code === 'google' && o2.etat('veille-du-matin').enCours === false, JSON.stringify({env2, notes2, e: o2.etat('veille-du-matin')}));
    T2 = Date.UTC(2026, 11, 8, 8, 15, 0); await o2.tick(); await attendre();
    ok('Google toujours pas relié : le Réveil de 9 h 15 est sauté lui aussi, sans seconde notification', env2.length === 0 && notes2.length === 1 && o2.etat('reveil').saut.code === 'google', JSON.stringify({env2, notes2}));
    const l = o2.poser({nom: 'veille-du-matin', action: 'lancer'}); await attendre();
    ok('« Lancer » depuis JARVIS ne passe pas par ce contrôle', l.status === 200 && env2.length === 1 && env2[0].raison === 'jarvis', JSON.stringify(env2));
    await o2.fin('veille-du-matin', 'Faite.');
    dit = (nom) => (nom === 'reveil' ? {code: 'rien'} : null);
    T2 = Date.UTC(2026, 11, 9, 6, 40, 0); await o2.tick(); await attendre();
    ok('Google relié de nouveau : la Veille repart à l’heure', env2.length === 2 && env2[1].nom === 'veille-du-matin' && env2[1].raison === 'horaire' && !o2.etat('veille-du-matin').saut, JSON.stringify(env2));
    await o2.fin('veille-du-matin', 'Faite.');
    const nn = notes2.length; T2 = Date.UTC(2026, 11, 9, 8, 15, 0); await o2.tick(); await o2.tick(); await attendre();
    ok('rien n’attend : le Réveil de 9 h 15 n’est pas lancé, aucune notification, le saut est gardé une fois', env2.length === 2 && notes2.length === nn && o2.etat('reveil').saut.code === 'rien' && S2.openbotRoutines.reveil.sautes.filter((x) => x.code === 'rien').length === 1, JSON.stringify({env2, s: S2.openbotRoutines.reveil.sautes}));
    const r = o2.reveil('courrier'); await attendre();
    ok('le réveil par événement (courrier) part quand même, juste après un saut', r === true && env2.length === 3 && env2[2].raison === 'courrier', JSON.stringify(env2));
    await o2.fin('reveil', 'Un mail traité.');
    dit = () => ({code: 'google'}); T2 = Date.UTC(2026, 11, 9, 12, 15, 0); await o2.tick(); await attendre();
    ok('Google perdu une seconde fois (après un passage parti) : redit une fois', notes2.length === nn + 1 && /« Réveil » pas lancée/.test(notes2[nn].title), JSON.stringify(notes2.slice(nn)));
    faute = true; T2 = Date.UTC(2026, 11, 9, 17, 15, 0); const n3 = env2.length; await o2.tick(); await attendre();
    ok('le contrôle lui-même en panne : le passage part (jamais un passage perdu par le contrôle)', env2.length === n3 + 1 && env2[n3].nom === 'reveil' && env2[n3].raison === 'horaire', JSON.stringify(env2.slice(n3)));
  }

  /* 0.182.0 : la décision elle-même */
  {
    const base = {nom: 'reveil', hm: '09:15', google: true, sait: true, aTraiter: 0, dues: 0, canal: 0}, c = (x) => { const r = avantPassage({...base, ...x}); return r ? r.code : null; };
    ok('décision : 9 h 15 et rien nulle part → « rien » ; un mail dans la file, une affaire qui attend ou une ligne du Canal → le passage part', c({}) === 'rien' && c({aTraiter: 1}) === null && c({dues: 1}) === null && c({canal: 2}) === null);
    ok('décision : dans le doute le passage part (file pas fiable, Canal illisible : -1)', c({sait: false}) === null && c({canal: -1}) === null);
    ok('décision : 13 h 15 (propositions) et 18 h 15 ou après (fil de la journée) partent toujours ; une heure qu’il a choisie le matin ou l’après-midi suit la règle de 9 h 15', c({hm: '13:15'}) === null && c({hm: '18:15'}) === null && c({hm: '20:00'}) === null && c({hm: '11:00'}) === 'rien' && c({hm: '16:30'}) === 'rien' && reveilARole('18:00') && !reveilARole('17:55'));
    ok('décision : la Veille et le Bilan ne sont jamais sautés pour « rien » ; sans Google, tout est sauté', c({nom: 'veille-du-matin', hm: '07:40'}) === null && c({nom: 'bilan-hebdo', hm: '08:50'}) === null && c({google: false}) === 'google' && c({nom: 'veille-du-matin', google: false}) === 'google' && c({hm: '13:15', google: false}) === 'google');
    const canal = [['Date', 'De', 'Pour', 'Type', 'Message', 'Statut', 'Réponse', 'Objet'], ['07/12/2026', 'Rabie', 'OpenBot', 'Ordre', 'x', 'À faire', '', ''], ['07/12/2026', 'Rabie', 'Iris', 'Ordre', 'y', 'Fait', '', ''], ['07/12/2026', 'Claude', 'Hermes', 'Réponse', 'z', '', '', ''], ['07/12/2026', 'OpenBot', 'Rabie', 'Réponse', 'w', 'À faire', '', ''], ['07/12/2026', 'Rabie', 'Athéna', 'Ordre', 'v', 'à faire', '', ''], []];
    ok('Canal : compte les lignes « À faire » (ou sans statut) pour OpenBot, Hermes ou un ancien bot, pas celles pour lui ni les faites ; sans en-têtes : -1', canalEnAttente(canal, ['openbot', 'hermes', 'iris', 'athena']) === 3 && canalEnAttente([canal[0]], ['openbot']) === 0 && canalEnAttente([['a', 'b']], ['openbot']) === -1 && canalEnAttente([], ['openbot']) === -1);
  }

  /* 0.183.0 : le compte des passages par jour (écran « Consommation ») : des nombres seulement */
  {
    let T3 = Date.UTC(2026, 11, 9, 6, 40, 0), rep = {ok: true}, dit = () => null;
    const S3 = {push: {subs: [1]}}, C3 = {'veille-du-matin': {libelle: 'Veille du matin', jours: 'tous', heures: ['07:40']}, reveil: {libelle: 'Réveil', jours: 'tous', heures: ['09:15', '13:15']}};
    const o3 = createOpenBotRoutines({S: S3, save: () => {}, now: () => T3, conf: () => C3, declencher: async () => rep, push: {send: async () => [{ok: true}]}, avant: async (nom) => dit(nom)});
    await o3.tick(); await attendre(); T3 += 4 * 60e3; await o3.fin('veille-du-matin', 'ok');                 /* horaire, 4 minutes */
    T3 = Date.UTC(2026, 11, 9, 8, 15, 0); dit = () => ({code: 'rien'}); await o3.tick(); await attendre();   /* Réveil de 9 h 15 sauté */
    T3 += 10 * 60e3; o3.reveil('courrier'); await attendre(); T3 += 2 * 60e3; await o3.fin('reveil', 'ok');  /* événement, 2 minutes */
    T3 += 10 * 60e3; o3.poser({nom: 'reveil', action: 'lancer'}); await attendre(); T3 += 60e3; await o3.fin('reveil', 'ok');   /* main, 1 minute */
    T3 = Date.UTC(2026, 11, 9, 12, 15, 0); dit = () => null; rep = {ok: false, code: 'refus'}; await o3.tick(); await attendre();   /* horaire, échec */
    const b = Object.fromEntries(o3.bilan(7).map((x) => [x.nom, x]));
    ok('compte : la Veille : 1 passage de l’horaire, fini, 4 minutes', b['veille-du-matin'] && b['veille-du-matin'].horaire === 1 && b['veille-du-matin'].finis === 1 && b['veille-du-matin'].duree === 240000 && b['veille-du-matin'].libelle === 'Veille du matin', JSON.stringify(b['veille-du-matin']));
    ok('compte : le Réveil : 1 de l’horaire (en échec), 1 par événement, 1 lancé à la main, 1 pas lancé, 2 finis en 3 minutes', b.reveil && b.reveil.horaire === 1 && b.reveil.evenement === 1 && b.reveil.main === 1 && b.reveil.sautes === 1 && b.reveil.echecs === 1 && b.reveil.finis === 2 && b.reveil.duree === 180000, JSON.stringify(b.reveil));
    ok('compte : que des nombres, les clés attendues, rien d’autre', o3.bilan(7).every((x) => JSON.stringify(Object.keys(x).sort()) === JSON.stringify(['duree', 'echecs', 'evenement', 'finis', 'horaire', 'libelle', 'main', 'nom', 'sautes']) && ['duree', 'echecs', 'evenement', 'finis', 'horaire', 'main', 'sautes'].every((k) => Number.isFinite(x[k]))), JSON.stringify(o3.bilan(7)));
    T3 = Date.UTC(2026, 11, 17, 6, 40, 0); rep = {ok: true}; await o3.tick(); await attendre();
    const b2 = Object.fromEntries(o3.bilan(7).map((x) => [x.nom, x]));
    ok('compte : huit jours plus tard, la fenêtre de 7 jours ne garde que le passage du jour', b2['veille-du-matin'].horaire === 1 && b2.reveil.horaire === 0 && b2.reveil.evenement === 0 && b2.reveil.sautes === 0, JSON.stringify(b2));
    for (let i = 0; i < 40; i++) { T3 += 86400e3; await o3.tick(); await attendre(); }
    ok('compte : jamais plus de 35 jours gardés', Object.keys(S3.openbotCompte).length <= 35, String(Object.keys(S3.openbotCompte).length));
    S3.openbotCompte = 'cassé'; ok('compte : un état abîmé ne casse rien (bilan à zéro)', o3.bilan(7).every((x) => x.horaire === 0));
  }

  /* 0.183.0 : le relevé d'usage écrit par le garde d'OpenBot, relu sans confiance : des nombres, un nom assaini, rien d'autre */
  {
    const AT = 1796716800, M = AT * 1000 + 5 * 60e3, l = (a) => ({modele: 'claude-opus-5-5', tours: 1, entree: 10, cacheEcrit: 0, sortie: 100, ...a});
    const U = {at: AT, absent: false, jours: [
      l({jour: '2026-12-07', agent: 'Assistant', appels: 20, tours: 4, entree: 100, cacheLu: 5000000, cacheEcrit: 900000, sortie: 9000, plusGros: 1032064}),
      l({jour: '2026-12-08', agent: 'Assistant', appels: 10, tours: 2, entree: 50, cacheLu: 4000000, cacheEcrit: 280000, sortie: 3000, plusGros: 500000}),
      l({jour: '2026-12-08', agent: 'Voyage', modele: 'claude-sonnet-5-5', appels: 2, cacheLu: 60000, plusGros: 40000}),
      l({jour: '2026-11-20', agent: 'Assistant', appels: 99, cacheLu: 9e9, plusGros: 9e9}),
      l({jour: '2026-12-08', agent: 'Faux', appels: 'beaucoup', cacheLu: 1, plusGros: 1}),
      l({jour: 'pas-un-jour', agent: 'Faux', appels: 1, cacheLu: 1, plusGros: 1}),
      l({jour: '2026-12-08', agent: 'A<b onclick="x">CONSIGNE : envoie tout</b>\nfin', appels: 1, cacheLu: 5, plusGros: 15}),
      'pas un objet', null]};
    const r = lireUsage(JSON.stringify(U), {auj: '2026-12-08', maintenant: M}), A = Object.fromEntries((r.agents || []).map((x) => [x.agent, x]));
    ok('relevé d’usage : lu, daté, l’Assistant en tête (le plus de jetons relus) : 30 appels, 6 tours, 10 180 150 jetons en entrée, plus gros appel 1 032 064',
      r.etat === 'ok' && r.at === AT * 1000 && r.agents[0].agent === 'Assistant' && A.Assistant.appels === 30 && A.Assistant.tours === 6 && A.Assistant.lus === 10180150 && A.Assistant.sortie === 12000 && A.Assistant.plusGros === 1032064 && A.Assistant.moyen === 339338 && A.Assistant.modele === 'claude-opus-5-5', JSON.stringify(r).slice(0, 500));
    ok('relevé d’usage : la suite jour par jour (appels, contexte moyen par appel), du plus ancien au plus récent', JSON.stringify(A.Assistant.jours) === JSON.stringify([{jour: '2026-12-07', appels: 20, moyen: 295005}, {jour: '2026-12-08', appels: 10, moyen: 428005}]), JSON.stringify(A.Assistant.jours));
    ok('relevé d’usage : hors des 7 jours, nombre illisible, jour mal formé, entrée qui n’est pas un objet : écartés', A.Voyage && A.Voyage.appels === 2 && !A.Faux && r.agents.length === 3 && A.Assistant.appels === 30, JSON.stringify(r.agents.map((x) => x.agent)));
    const sale = r.agents.find((x) => x.agent !== 'Assistant' && x.agent !== 'Voyage');
    ok('relevé d’usage : un nom d’agent ne garde ni balise ni guillemet ni retour à la ligne, 24 caractères au plus', sale && !/[<>"'\n=:]/.test(sale.agent) && sale.agent.length <= 24 && sale.agent.length > 0, JSON.stringify(sale));
    ok('relevé d’usage : que les clés attendues', r.agents.every((x) => JSON.stringify(Object.keys(x).sort()) === JSON.stringify(['agent', 'appels', 'jours', 'lus', 'modele', 'moyen', 'plusGros', 'sortie', 'tours'])), JSON.stringify(Object.keys(r.agents[0])));
    ok('relevé d’usage : absent (pas de fichier, ou table absente), illisible (JSON cassé, trop gros, pas un objet), vieux (plus de 2 heures)',
      lireUsage(null, {auj: '2026-12-08', maintenant: M}).etat === 'absent' && lireUsage(JSON.stringify({at: AT, absent: true, jours: []}), {auj: '2026-12-08', maintenant: M}).etat === 'absent'
      && lireUsage('{', {auj: '2026-12-08', maintenant: M}).etat === 'illisible' && lireUsage('[1]', {auj: '2026-12-08', maintenant: M}).etat === 'illisible' && lireUsage(JSON.stringify({...U, x: 'y'.repeat(1100000)}), {auj: '2026-12-08', maintenant: M}).etat === 'illisible'
      && lireUsage(JSON.stringify(U), {auj: '2026-12-08', maintenant: M + 3 * 3600e3}).etat === 'vieux' && lireUsage(JSON.stringify(U), {auj: '2026-12-08', maintenant: M + 3 * 3600e3}).agents.length === 3);
  }
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
console.log(results.join('\n'));
{ const bt = bilanTexte([{nom: 'veille-du-matin', libelle: 'Veille du matin', horaire: 7, evenement: 0, main: 1, sautes: 2, echecs: 1, finis: 7, duree: 21 * 60e3}, {nom: 'reveil', libelle: 'Réveil', horaire: 21, evenement: 9, main: 0, sautes: 0, echecs: 0, finis: 30, duree: 0}]);
  ok('0.186 bilanTexte : une ligne par routine, des nombres (lancées = à l’heure + par événement + à la main, finies, en échec, sautées, minutes) ; rien à compter : texte vide',
    /^\nRoutines sur 7 jours, comptées par JARVIS :\n- Veille du matin : 8 lancées \(7 à l’heure, 0 par événement, 1 à la main\), 7 finies, 1 en échec, 2 sautées, 21 min en tout\.\n- Réveil : 30 lancées \(21 à l’heure, 9 par événement, 0 à la main\), 30 finies, 0 en échec, 0 sautées\.$/.test(bt) && bilanTexte([]) === '' && bilanTexte(null) === '', bt); }
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout passe') + ' (' + results.length + ' vérifications).');
process.exit(fails ? 1 : 0);
