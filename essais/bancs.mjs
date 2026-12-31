#!/usr/bin/env node
/* Les bancs d'essai, lancés intelligemment (28/11/2026 ; sa demande : « refais une passe sur comment les bancs sont lancés et gérés, ça devient
   beaucoup trop lent ; je ne veux pas qu'on fasse moins de bancs, mais de façon plus intelligente et optimisée »).

     node essais/bancs.mjs              ce qui a besoin de tourner (les bancs dont les fichiers ont changé depuis leur dernier passage vert)
     node essais/bancs.mjs --tout       tous, sans tenir compte du dernier passage
     node essais/bancs.mjs --quoi       dit seulement ce qui tournerait, et pourquoi
     node essais/bancs.mjs --sur-place  sans copie figée (les bancs lisent le dépôt lui-même)
     node essais/bancs.mjs --sauf portail   tous sauf celui-là (plusieurs : séparés par des virgules)
     node essais/bancs.mjs app radar    ceux-là seulement (noms : app, bout, ecran, portail, ordres, relance, garde, routines-conf, note, lancer, memoire,
                                        et chaque banc du serveur par son nom de fichier sans « .test.mjs » : server, jours, travail, radar…)
     node essais/bancs.mjs app --seg "0\.101"    le banc de l'app, seulement les segments dont le code contient cette expression (essai rapide
                                                 pendant qu'on écrit ; ne compte pas comme un passage vert)

   Ce qui le rend rapide, sans une vérification de moins :
   1. chaque banc connaît ses fichiers : il ne retourne que s'ils ont changé depuis son dernier passage vert (empreinte gardée dans
      essais/.bancs-verts.json, hors dépôt) ; un texte de documentation ou une skill ne relance pas le banc de l'app ;
   2. le banc de l'app est découpé en segments indépendants ; un segment en échec est relancé seul, une fois, pour séparer l'instable du vrai
      défaut ; un segment passé vert n'est pas refait tant que ni la page, ni son code, ni le reste du banc n'ont changé ;
   3. un passage n'est compté vert que si ses fichiers n'ont pas bougé pendant qu'il tournait ;
   4. les bancs tournent sur une COPIE FIGÉE du code (un instantané pris au lancement, 0,1 seconde).

   TOUT EN MÊME TEMPS (1/12/2026 ; sa demande : « retravaille les benchs pour maximiser le traitement en parallèle autant que possible »).
   Avant, trois familles se suivaient : les bancs du serveur à trois de front, PUIS le banc de l'app en quatre lots fixes, le banc du portail
   à côté ; le banc de bout en bout se lançait à la main, après. Maintenant il n'y a plus qu'UNE file pour tout :
   a. chaque chose à lancer est une UNITÉ : un banc du serveur, un banc d'Hermes, le banc du portail, le banc de bout en bout (« bout », entré
      dans le lanceur avec son empreinte), et CHAQUE SEGMENT du banc de l'app (un navigateur à lui, le temps du segment) ;
   b. chaque unité a un POIDS, ce qu'elle prend à la machine : 1 pour ce qui ouvre un navigateur, 0,5 pour un banc en node seul, 0,5 pour un
      banc fait d'attentes (portail, bout en bout). Le BUDGET est le nombre de cœurs (`os.availableParallelism()`, borné par la mémoire :
      1,5 Go par unité ; BANCS_PARTS pour l'imposer). Dès qu'il reste de la place, l'unité la plus longue qui y tient démarre : lourds et
      légers ensemble, jamais une famille qui attend l'autre. Un demi-cœur resté libre accueille une unité entière s'il n'y a rien de plus
      petit à y mettre (à côté du seul portail : quatre navigateurs, pas trois) ;
   c. LES PLUS LONGUES D'ABORD, d'après les durées MESURÉES au passage précédent (gardées dans le même fichier hors dépôt, clé `_durees`) ;
      à défaut, l'estimation que le banc de l'app donne de chaque segment. Comme la file est commune, les navigateurs finissent ensemble
      (avant : jusqu'à 80 secondes d'écart entre le premier lot fini et le dernier, les cœurs du premier inoccupés) ;
   d. seuls les bancs d'Hermes qui partagent des dossiers du système restent l'un après l'autre (un verrou), au milieu des autres ;
   e. un segment en échec repasse seul, une fois, quand tous les autres segments ont fini ; un banc entier en échec repasse seul, une fois ;
      les reprises passent en dernier dans la file (machine plus calme) ; ce qui ne passe qu'à la reprise est signalé « instable ». Une
      erreur de page relance son segment (avant : le lanceur relançait un « segment 0 » vide, qui passait, et la disait instable).
   Mesuré le 28/11/2026 sur 4 cœurs : à 8 navigateurs, 15 minutes et des contrôles instables, contre 9 à 11 minutes à 4 : c'est le processeur
   qui limite (chaque page relit 1,4 Mo de code), pas les attentes. D'où le poids 1 d'un navigateur.

   Sortie : une ligne par banc (vert, rouge, sauté et depuis quand), les échecs mot pour mot, la durée totale ; code 0 si tout est vert. */
import {spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const DEPOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), VERTS = path.join(DEPOT, 'essais', '.bancs-verts.json');
let RACINE = DEPOT;
const args = process.argv.slice(2), opt = (n) => args.includes(n), iSeg = args.indexOf('--seg'), SEG = iSeg >= 0 ? args[iSeg + 1] : '', iSauf = args.indexOf('--sauf'), SAUF = iSauf >= 0 ? String(args[iSauf + 1] || '').split(',') : [];
const noms = args.filter((a, i) => !a.startsWith('--') && !(iSeg >= 0 && i === iSeg + 1) && !(iSauf >= 0 && i === iSauf + 1));
const JOURNAUX = fs.mkdtempSync(path.join(os.tmpdir(), 'bancs-'));
/* le budget : autant d'unités de poids 1 que de cœurs donnés à ce processus, sans dépasser ce que la mémoire porte (un navigateur et sa
   page : 1 Go mesuré, 1,5 Go compté) ; deux au moins */
const COEURS = typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length;
const BUDGET = +process.env.BANCS_PARTS || Math.max(2, Math.min(COEURS, Math.floor(os.totalmem() / 2 ** 30 / 1.5)));
const POIDS = {navigateur: 1, node: 0.5, attente: 0.5};
if (!opt('--quoi') && !opt('--sur-place')) { const copie = path.join(JOURNAUX, 'code'); fs.mkdirSync(copie);
  for (const n of fs.readdirSync(DEPOT)) { if (['.git', '.claude', 'node_modules'].includes(n)) continue; fs.cpSync(path.join(DEPOT, n), path.join(copie, n), {recursive: true, filter: (src) => !/(^|\/)(node_modules|__pycache__)(\/|$)/.test(src)}); }
  /* .claude/ reste hors de la copie, sauf les skills (banc « skills », 4/12/2026) */
  if (fs.existsSync(path.join(DEPOT, '.claude', 'skills'))) fs.cpSync(path.join(DEPOT, '.claude', 'skills'), path.join(copie, '.claude', 'skills'), {recursive: true});
  RACINE = copie; }
const APP = 'essais/jarvis-os-maquette', SERVEUR = 'jarvis-os/server', HERMES = 'jarvis-os/hermes';

/* ---------- les bancs, leurs fichiers, leur poids ---------- */
/* le banc de l'app ouvre la page en mode maquette (données d'exemple) : il ne lit ni le pont vers le serveur (jarvis-serveur.js) ni les autres
   bancs du dossier ; un changement de l'écran de connexion ne le relance donc pas (il a son banc, « ecran », et celui du verrou) */
const bancs = [{nom: 'app', sorte: 'app', poids: POIDS.navigateur, cmd: ['node', APP + '/banc/banc.cjs'], entrees: ['index.html', 'donnees-fictives.js', 'jarvis-voix.js', 'sw.js', 'manifest.webmanifest', 'invite', 'banc/banc.cjs'].map((x) => APP + '/' + x)}];
/* la page servie (ce qu'un banc du serveur peut ouvrir) : pas le dossier banc/ ; corriger un contrôle de l'app ne relance pas les bancs du serveur */
const PAGE = ['index.html', 'jarvis-serveur.js', 'donnees-fictives.js', 'jarvis-voix.js', 'sw.js', 'manifest.webmanifest', 'invite'].map((x) => APP + '/' + x);
/* ce qu'un banc du serveur lit, d'après son texte : le serveur toujours ; la page s'il l'ouvre ; le kit d'Hermes s'il en parle ; un dossier
   voisin de jarvis-os/ s'il en importe un module (`../../coffre/…` : avant le 1/12/2026 un changement du coffre ne relançait pas coffre-app) */
const lus = (src) => [SERVEUR].concat(/jarvis-os-maquette|essais\//.test(src) ? PAGE : [], /hermes/.test(src) ? [HERMES] : [], /outils\.conf|digest-ia/.test(src) ? ['jarvis-os/nod'] : [],   /* 0.178.0 : la liste de ses outils et la consigne de la Veille IA */
  [...new Set([...src.matchAll(/(?:from|import\()\s*['"`]\.\.\/\.\.\/([\w-]+)\//g)].map((m) => 'jarvis-os/' + m[1]))]);
for (const f of fs.readdirSync(path.join(RACINE, SERVEUR, 'tests')).filter((x) => x.endsWith('.test.mjs')).sort()) {
  const src = fs.readFileSync(path.join(RACINE, SERVEUR, 'tests', f), 'utf8');
  bancs.push({nom: f.replace('.test.mjs', ''), sorte: 'serveur', poids: /playwright/.test(src) ? POIDS.navigateur : POIDS.node, cmd: ['node', SERVEUR + '/tests/' + f], entrees: lus(src)});
}
/* l'écran de connexion (0.102.0) : un faux serveur, une fausse passkey, quatre tailles d'écran */
bancs.push({nom: 'ecran', sorte: 'serveur', poids: POIDS.navigateur, cmd: ['node', APP + '/banc/ecran-verrou.cjs'], entrees: [APP + '/jarvis-serveur.js', APP + '/index.html', APP + '/banc/ecran-verrou.cjs']});
/* 0.201.0 : Réglages › IA (vrai serveur, faux Claude, faux Codex, faux Antigravity, l'app dans Chromium) */
bancs.push({nom: 'ia', sorte: 'serveur', poids: POIDS.navigateur, cmd: ['node', APP + '/banc/banc-ia.mjs'], entrees: [APP + '/jarvis-serveur.js', APP + '/index.html', APP + '/banc/banc-ia.mjs', 'jarvis-os/server/server.mjs', 'jarvis-os/server/moteurs.mjs', 'jarvis-os/server/tests/fake-moteur.mjs']});
/* le banc de bout en bout (1/12/2026 : entré dans le lanceur ; avant, à la main) : le vrai serveur (faux Claude, faux Google) et l'app dans un
   navigateur, un seul scénario d'une dizaine de minutes dont 500 secondes d'attentes : il tourne à côté du reste, dès le début */
{ const f = APP + '/banc/banc-serveur.mjs'; let src = ''; try { src = fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch { /* absent : pas de banc */ }
  if (src) bancs.push({nom: 'bout', sorte: 'bout', poids: POIDS.attente, defaut: 600000, cmd: ['node', f], entrees: [...new Set(lus(src).concat(PAGE, [HERMES, f]))]}); }
const copies = ['jours', 'reponses', 'signe', 'signe-controle', 'radar', 'notify', 'pdf', 'bots', 'google'].map((m) => SERVEUR + '/' + m + '.mjs');
bancs.push({nom: 'portail', sorte: 'hermes', poids: POIDS.attente, defaut: 900000, cmd: ['bash', 'essais/hermes/portail.test.sh'], entrees: [HERMES + '/portail', HERMES + '/limite.py', 'essais/hermes'].concat(copies)});
/* les petits bancs d'Hermes et celui de la mémoire partagent des dossiers du système : un seul à la fois (verrou « hermes ») */
for (const n of ['ordres', 'relance', 'garde', 'routines-conf', 'note', 'lancer']) bancs.push({nom: n, sorte: 'hermes', poids: POIDS.node, groupe: 'hermes', defaut: 20000, cmd: ['bash', 'essais/hermes/' + n + '.test.sh'], entrees: [HERMES, 'essais/hermes'].concat(n === 'ordres' ? [SERVEUR + '/hermes-admin.mjs', SERVEUR + '/hermes-routines.mjs'] : [])});
bancs.push({nom: 'memoire', sorte: 'hermes', poids: POIDS.node, groupe: 'hermes', defaut: 20000, cmd: ['bash', 'essais/memoire/install.test.sh'], entrees: ['jarvis-os/memoire', 'essais/memoire']});   /* 30/11/2026 : le kit de la mémoire (Hindsight), simulé */
bancs.push({nom: 'ia-basculer', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/agents/ia-basculer.test.sh'], entrees: ['jarvis-os/agents/ia-basculer', 'essais/agents/ia-basculer.test.sh', 'jarvis-os/hermes/portail/politique.yaml']});   /* 0.201.0 : la bascule d'IA de l'écosystème */
bancs.push({nom: 'nod-images', sorte: 'hermes', poids: POIDS.node, defaut: 5000, cmd: ['bash', 'essais/nod/menage-images.test.sh'], entrees: ['jarvis-os/nod/menage-images.sh', 'jarvis-os/nod/install.sh', 'essais/nod/menage-images.test.sh']});   /* 31/12/2026 : le disque plein pendant une installation de Nod ; faux docker */
bancs.push({nom: 'agents-maj', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/agents/agents-maj.test.sh'], entrees: ['jarvis-os/agents/agents-maj', 'jarvis-os/agents/agents-maj-installer.sh', 'essais/agents/agents-maj.test.sh']});   /* 19/12/2026 : les mises à jour d'OpenBot et de Nod faites par le serveur (version seule), faux dépôt git */
bancs.push({nom: 'agents', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/agents/kit.test.sh'], entrees: ['jarvis-os/agents', 'essais/agents']});   /* 1/12/2026 : le kit du compte agents (Claude et Gemini sous T3 Code ; ancien kit d'Antigravity), simulé */
bancs.push({nom: 't3code', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/t3code/kit.test.sh'], entrees: ['jarvis-os/t3code', 'essais/t3code']});   /* 1/12/2026 : le kit de T3 Code (politique imposée, adresse Meshnet seulement), simulé */
bancs.push({nom: 'codex-serveur', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/codex-serveur/kit.test.sh'], entrees: ['jarvis-os/codex-serveur', 'essais/codex-serveur']});   /* 17/12/2026 : « Serveur Codex », Codex en Remote Control sous root (service codex-rc), simulé */
bancs.push({nom: 'orca', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/orca/kit.test.sh'], entrees: ['jarvis-os/orca', 'essais/orca']});   /* 3/12/2026 : le kit de l'essai d'Orca (Tailscale seulement, utilisateur sans sudo), simulé */
bancs.push({nom: 'mausbot', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/mausbot/kit.test.sh'], entrees: ['jarvis-os/mausbot', 'essais/mausbot', 'jarvis-os/openbot/consigne-courrier.md' /* 8/12/2026 : sa consigne se compare à celle d'OpenBot ; sans cette entrée le lanceur sautait le banc quand celle d'OpenBot changeait, et la CI le voyait rouge */]});   /* 4/12/2026 : le kit de l'essai de MausBot (versions figées, Tailscale seulement, ports à lui seul), simulé */
bancs.push({nom: 'openbot', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/openbot/kit.test.sh'], entrees: ['jarvis-os/openbot', 'essais/openbot', SERVEUR + '/courrier-agent.mjs', SERVEUR + '/courrier.mjs', SERVEUR + '/server.mjs', SERVEUR + '/mcp.mjs']});   /* 3/12/2026 : le kit d'OpenBot (version figée, scripts relus, utilisateur borné), simulé */
bancs.push({nom: 'consignes', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/openbot/consignes.test.sh'], entrees: ['jarvis-os/openbot', 'essais/openbot/consignes.test.sh']});   /* 7/12/2026 : les consignes des agents d'OpenBot écrites sans rien coller (0.171.0), simulé */
bancs.push({nom: 'confier', sorte: 'hermes', poids: POIDS.node, defaut: 20000, cmd: ['bash', 'essais/openbot/confier.test.sh'], entrees: ['jarvis-os/openbot', 'essais/openbot/confier.test.sh']});   /* 7/12/2026 : le relais « L'Assistant confie » (0.174.0), faux OpenBot local */
bancs.push({nom: 'skills', sorte: 'hermes', poids: POIDS.node, defaut: 5000, cmd: ['node', 'essais/skills/skills.test.mjs'], entrees: ['.claude/skills', 'essais/skills', 'CLAUDE.md', 'docs', 'jarvis-os']});   /* 4/12/2026 : une skill par agent IA, à jour (chemins cités, dossiers d'agent, tableau de CLAUDE.md) */
/* les bancs trouvent Playwright par NODE_PATH : s'il manque, celui de la machine */
const ENV = {}; if (!process.env.NODE_PATH) for (const d of ['/opt/node-tools/node_modules', '/usr/local/lib/node_modules_global']) if (!ENV.NODE_PATH && fs.existsSync(path.join(d, 'playwright'))) ENV.NODE_PATH = d;

/* ---------- l'empreinte des fichiers d'un banc ---------- */
const fichiers = (rel, acc = []) => { const abs = path.join(RACINE, rel); let st; try { st = fs.statSync(abs); } catch { return acc; }
  if (st.isFile()) { acc.push(rel); return acc; }
  for (const n of fs.readdirSync(abs).sort()) { if (n === 'node_modules' || n === '__pycache__' || n.startsWith('.bancs')) continue; fichiers(path.join(rel, n), acc); }
  return acc; };
/* la même empreinte qu'avant (noms et contenus), mais calculée une fois par jeu de fichiers tant qu'aucun n'a changé de taille ni de date :
   les 44 bancs du serveur relisaient chacun les 2,5 Mo du serveur, au début puis à la fin de leur passage */
const EMPREINTES = new Map();
const empreinte = (b) => { const liste = [...new Set(b.entrees.flatMap((e) => fichiers(e)))].sort();
  const etat = liste.map((f) => { try { const s = fs.statSync(path.join(RACINE, f)); return f + ':' + s.size + ':' + s.mtimeMs; } catch { return f + ':?'; } }).join('|'), deja = EMPREINTES.get(etat); if (deja) return deja;
  const h = crypto.createHash('sha256'); for (const f of liste) { h.update(f + '\0'); h.update(fs.readFileSync(path.join(RACINE, f))); h.update('\0'); }
  const e = h.digest('hex').slice(0, 24); EMPREINTES.set(etat, e); return e; };
/* ce qui est gardé hors dépôt : un passage vert par banc (son empreinte), `_app` (les segments du banc de l'app passés verts, pour quelle page),
   `_durees` (la durée mesurée de chaque banc et de chaque segment). On relit le fichier avant d'écrire : deux lanceurs en même temps (un
   passage complet et un essai `--seg`) n'effacent plus les passages verts l'un de l'autre. */
const lireVerts = () => { try { const j = JSON.parse(fs.readFileSync(VERTS, 'utf8')); return j && typeof j === 'object' ? j : null; } catch { return null; } };
const verts = lireVerts() || {};
const garder = (quoi) => { Object.assign(verts, quoi); try { fs.writeFileSync(VERTS, JSON.stringify(Object.assign(lireVerts() || {...verts}, quoi), null, 1)); } catch { /* le passage suivant refera le banc */ } };
const DUREES = verts._durees && typeof verts._durees === 'object' ? {...verts._durees} : {};

/* ---------- lancer une commande, garder sa sortie ---------- */
const lancer = (cmd, env, journal) => new Promise((res) => { const t0 = Date.now(), sortie = fs.createWriteStream(journal); let tout = '';
  const p = spawn(cmd[0], cmd.slice(1), {cwd: RACINE, env: {...process.env, ...ENV, ...env}});
  const lire = (d) => { tout += d; sortie.write(d); }; p.stdout.on('data', lire); p.stderr.on('data', lire);
  p.on('close', (code) => { sortie.end(); res({code, tout, ms: Date.now() - t0}); }); p.on('error', (e) => { sortie.end(); res({code: 127, tout: tout + String(e), ms: Date.now() - t0}); }); });
const duree = (ms) => (ms >= 60000 ? Math.floor(ms / 60000) + ' min ' + String(Math.round(ms % 60000 / 1000)).padStart(2, '0') + ' s' : Math.round(ms / 1000) + ' s');
const compte = (t) => { const ok = (t.match(/^OK /gm) || []).length + (t.match(/^\s*✓/gm) || []).length, ko = (t.match(/^ÉCHEC /gm) || []).length + (t.match(/^\s*✗/gm) || []).length; return {ok, ko}; };
const echecs = (t) => t.split('\n').filter((l) => /^ÉCHEC |^\s*✗/.test(l)).map((l) => l.slice(0, 400));
const passe = (r) => r.code === 0 && !compte(r.tout).ko;

/* ---------- la file commune ---------- */
/* Une unité : {nom, poids, ms (durée attendue), groupe (verrou : une seule du groupe à la fois), dernier (après tout le reste), faire}.
   À chaque place libérée, parmi celles qui tiennent dans le budget, la plus longue démarre ; une unité d'un groupe vaut ce qui reste à faire
   dans son groupe (c'est une chaîne). */
const Q = {attente: [], pris: 0, enCours: 0, verrous: new Set(), prevu: false, pointe: 0, charge: 0};
const rang = (u) => (u.dernier ? -1 : u.groupe ? Q.attente.reduce((t, v) => t + (v.groupe === u.groupe ? v.ms : 0), 0) : u.ms);
const servir = () => { for (;;) { const libre = BUDGET - Q.pris + 1e-9, prets = Q.attente.filter((u) => !(u.groupe && Q.verrous.has(u.groupe)));
  let cand = prets.filter((u) => u.poids <= libre);
  if (!cand.length && libre >= 0.5) cand = prets.filter((u) => u.poids <= libre + 0.5);   /* le demi-cœur resté libre accueille une unité entière */
  if (!cand.length && !Q.enCours) cand = prets;                                           /* rien ne tourne : la suivante part, quel que soit son poids */
  if (!cand.length) return;
  const u = cand.reduce((m, c) => (rang(c) > rang(m) ? c : m));
  Q.attente.splice(Q.attente.indexOf(u), 1); Q.pris += u.poids; Q.enCours++; if (u.groupe) Q.verrous.add(u.groupe); Q.pointe = Math.max(Q.pointe, Q.enCours); Q.charge = Math.max(Q.charge, Q.pris);
  Promise.resolve().then(u.faire).catch((e) => ({code: 126, tout: 'ÉCHEC ' + u.nom + ' : le lanceur n’a pas pu le lancer :: ' + String((e && e.stack) || e), ms: 0}))
    .then((r) => { Q.pris -= u.poids; Q.enCours--; if (u.groupe) Q.verrous.delete(u.groupe); u.rendre(r); servir(); }); } };
const soumettre = (u) => new Promise((rendre) => { Q.attente.push({...u, rendre}); if (!Q.prevu) { Q.prevu = true; setImmediate(() => { Q.prevu = false; servir(); }); } });

/* ---------- le passage d'un banc ---------- */
const resultats = [];
const maintenant = () => new Date().toLocaleString('fr-FR', {timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'});
const finir = (x, r) => { const c = r.ok === undefined ? compte(r.tout) : r, vert = r.code === 0 && !c.ko, stable = empreinte(x.b) === x.e;
  if (vert && stable && !r.partiel) garder({[x.b.nom]: {e: x.e, quand: maintenant(), ok: r.total || c.ok}});
  resultats.push({nom: x.b.nom, vert, ok: c.ok, ko: c.ko, ms: r.ms, echecs: r.echecs || echecs(r.tout), instables: r.instables || [], fin: vert ? '' : 'arrêt sans résultat lisible (code ' + r.code + ') ' + r.tout.trim().split('\n').slice(-3).join(' | ').slice(0, 300)});
  console.log((vert ? 'vert   ' : 'ROUGE  ') + x.b.nom.padEnd(16) + c.ok + ' passées' + (c.ko ? ', ' + c.ko + ' en échec' : '') + ' · ' + duree(r.ms) + (r.detail ? ' · ' + r.detail : '') + (r.partiel ? ' · partiel (--seg)' : '') + (!stable ? ' · ses fichiers ont changé pendant le passage : pas compté vert' : '')); };
/* un banc d'un seul tenant : une unité ; en échec, il repasse seul, une fois, en dernier dans la file (avant : aussitôt, sous la même charge) :
   l'instable se sépare du vrai défaut */
const passerBanc = async (x) => { const b = x.b, unite = (reprise) => soumettre({nom: b.nom, poids: b.poids, groupe: b.groupe, dernier: reprise, ms: DUREES['banc:' + b.nom] || b.defaut || 10000,
    faire: () => lancer(b.cmd, {}, path.join(JOURNAUX, b.nom + (reprise ? '-reprise' : '') + '.log'))});
  const r1 = await unite(false); let r = r1, mesure = r1.ms;
  if (!passe(r1)) { const r2 = await unite(true); mesure = r2.ms;
    if (passe(r2)) r = {...r2, ms: r1.ms + r2.ms, instables: echecs(r1.tout).concat(echecs(r1.tout).length ? [] : ['arrêt sans résultat (code ' + r1.code + ') au premier passage']), detail: 'passé à la reprise'}; }
  if (passe(r)) { DUREES['banc:' + b.nom] = mesure; garder({_durees: DUREES}); }
  finir(x, r); };

/* ---------- le banc de l'app : un segment = une unité ---------- */
/* ce que le banc de l'app dit de lui-même : la durée estimée et l'empreinte de chaque segment, l'empreinte du reste du fichier */
async function listeApp(b) { const l = await lancer(b.cmd, {BANC_LISTE: '2'}, path.join(JOURNAUX, 'app-liste.log')); try { const j = JSON.parse(l.tout.trim().split('\n').pop()); return j && j.durees && j.sig ? j : null; } catch { return null; } }
/* `--seg` : les segments dont le texte contient l'expression. Le lanceur les cherche dans le fichier (de chaque `await seg(n,` au suivant :
   un peu plus large que le segment, jamais moins) pour les lancer de front ; chaque navigateur reçoit aussi l'expression, et c'est le banc
   qui tranche. Si le découpage ne retrouve pas exactement les segments que le banc annonce : rien (le banc entier filtre alors lui-même). */
const candidats = (b, L) => { try { const src = fs.readFileSync(path.join(RACINE, b.cmd[1]), 'utf8'), pos = [...src.matchAll(/await seg\((\d+),/g)].map((m) => [m[1], m.index]), ids = pos.map((p) => p[0]);
  if (ids.length !== Object.keys(L.sig).length || new Set(ids).size !== ids.length || ids.some((id) => !(id in L.sig))) return null;
  const F = new RegExp(SEG, 'i'); return pos.filter(([, i], k) => F.test(src.slice(i, k + 1 < pos.length ? pos[k + 1][1] : src.length))).map((p) => p[0]); } catch { return null; } };
/* ce qui reste à faire du banc de l'app. Un segment déjà passé vert pour CETTE page, CE code du segment et CE reste du banc n'est pas refait
   (qu'il ait passé au dernier passage complet ou dans un passage resté rouge ailleurs : corriger un contrôle ne refait que son segment). */
async function preparerApp(x) { const b = x.b, L = x.L = await listeApp(b); if (!L) return;
  const tous = Object.keys(L.sig), base = empreinte({entrees: b.entrees.filter((f) => !f.endsWith('banc/banc.cjs'))}), v = verts._app;
  x.acquis = !opt('--tout') && v && v.base === base && v.commun === L.commun && v.sig && v.oks ? {base, commun: L.commun, sig: {...v.sig}, oks: {...v.oks}} : {base, commun: L.commun, sig: {}, oks: {}};
  for (const id of Object.keys(x.acquis.sig)) if (x.acquis.sig[id] !== L.sig[id]) { delete x.acquis.sig[id]; delete x.acquis.oks[id]; }   /* segment changé ou disparu */
  if (SEG) { x.ids = candidats(b, L); if (!x.ids) x.L = null; return; }
  x.ids = tous.filter((id) => !x.acquis.sig[id]); x.moins = tous.length - x.ids.length;   /* `--tout` : on repart de rien, tous repassent */
  if (!x.ids.length) { const ok = tous.reduce((t, id) => t + x.acquis.oks[id], 0) + 1, quand = maintenant(); if (!opt('--quoi')) garder({[b.nom]: {e: x.e, quand, ok}}); x.saute = {quand, ok}; } }
const PAGE_OK = 'OK    aucune erreur de page';   /* dite par chaque navigateur ; comptée une fois pour le banc (avant : une fois par lot) */
async function passerApp(x) { const b = x.b, L = x.L, t0 = Date.now();
  if (!L) {   /* le banc ne sait pas se décrire, ou le découpage de `--seg` n'est pas sûr : d'un seul tenant, comme à la main */
    const r = await soumettre({nom: b.nom, poids: b.poids, ms: 600000, faire: () => lancer(b.cmd, SEG ? {BANC_FILTRE: SEG} : {}, path.join(JOURNAUX, 'app.log'))});
    return finir(x, {...r, ...compte(r.tout), echecs: echecs(r.tout), partiel: !!SEG}); }
  if (!x.ids.length) return finir(x, {code: 1, tout: 'ÉCHEC app : aucun segment du banc ne contient « ' + SEG + ' »', ms: 0, partiel: true});
  if (x.moins) console.log('app : ' + x.ids.length + ' segment(s) à passer, ' + x.moins + ' déjà vert(s) pour cette page et ce code (' + x.ids.join(', ') + ')');
  const lu = (id, r) => { const lignes = r.tout.split('\n').filter((l) => /^(OK|ÉCHEC) /.test(l)), page = lignes.includes(PAGE_OK), l = lignes.filter((y) => y !== PAGE_OK);
    if ((r.code !== 0 || !page) && !lignes.some((y) => y.startsWith('ÉCHEC '))) l.push('ÉCHEC segment ' + id + ' : le banc s’est arrêté sans rendre ses résultats (code ' + r.code + ') :: ' + r.tout.trim().split('\n').slice(-3).join(' | ').slice(0, 300));
    return {l, page, vert: r.code === 0 && page && !l.some((y) => y.startsWith('ÉCHEC ')), ok: l.filter((y) => y.startsWith('OK ')).length, ms: r.ms}; };
  const res = {}, instables = [], nom = (y) => y.split(' :: ')[0];
  const un = async (id, reprise) => { const r = await soumettre({nom: 'app:' + id, poids: b.poids, dernier: reprise, ms: DUREES['seg:' + id] || (L.durees[id] || 0) + 3000,
      faire: () => lancer(b.cmd, {BANC_SEGS: String(id), ...(SEG ? {BANC_FILTRE: SEG} : {})}, path.join(JOURNAUX, 'app-seg-' + id + (reprise ? '-reprise' : '') + '.log'))}), s = lu(id, r);
    if (reprise) instables.push(...res[id].l.filter((y) => y.startsWith('ÉCHEC ') && !s.l.some((z) => z.startsWith('ÉCHEC ') && nom(z) === nom(y))).map((y) => y.slice(0, 400)));
    res[id] = s;
    if (s.vert && !SEG && empreinte(b) === x.e) { x.acquis.sig[id] = L.sig[id]; x.acquis.oks[id] = s.ok; DUREES['seg:' + id] = s.ms; garder({_app: x.acquis, _durees: DUREES}); } };
  await Promise.all(x.ids.map((id) => un(id, false)));
  /* un segment en échec repasse seul, une fois, quand tous les autres ont fini : l'instable (machine chargée) se sépare du vrai défaut */
  const rates = x.ids.filter((id) => !res[id].vert); await Promise.all(rates.map((id) => un(id, true)));
  const lignes = x.ids.flatMap((id) => res[id].l); if (x.ids.every((id) => res[id].page)) lignes.push(PAGE_OK);
  const tout = lignes.join('\n'), c = compte(tout), tous = Object.keys(L.sig), complet = !c.ko && tous.every((id) => x.acquis.sig[id]);
  finir(x, {code: c.ko ? 1 : 0, tout, ms: Date.now() - t0, ...c, echecs: echecs(tout), instables, partiel: !!SEG, total: complet ? tous.reduce((t, id) => t + x.acquis.oks[id], 0) + 1 : 0,
    detail: x.ids.length + ' segment(s)' + (x.moins ? ' sur ' + tous.length : '') + (rates.length ? ', ' + rates.length + ' repris seul(s)' : '')}); }

/* ---------- le passage ---------- */
const choisis = bancs.filter((b) => (!noms.length || noms.includes(b.nom)) && !SAUF.includes(b.nom));   /* --sauf portail,app : tout sauf ceux-là */
const inconnus = noms.filter((n) => !bancs.some((b) => b.nom === n)); if (inconnus.length) { console.log('Banc inconnu : ' + inconnus.join(', ') + '. Connus : ' + bancs.map((b) => b.nom).join(', ')); process.exit(2); }
const plan = choisis.map((b) => { const e = empreinte(b), v = verts[b.nom]; return {b, e, saute: !opt('--tout') && !SEG && v && v.e === e ? v : null}; });
const dire = (x) => console.log('sauté  ' + x.b.nom.padEnd(16) + 'inchangé depuis son passage vert du ' + x.saute.quand + ' (' + x.saute.ok + ' vérifications)');
const lApp = plan.find((x) => x.b.sorte === 'app' && !x.saute);
for (const x of plan.filter((y) => y.saute)) dire(x);
if (opt('--quoi')) { if (lApp) { await preparerApp(lApp); if (lApp.saute) dire(lApp); }
  for (const x of plan.filter((y) => !y.saute)) console.log('à faire ' + x.b.nom.padEnd(16) + (x === lApp && x.L && x.moins ? x.ids.length + ' segment(s) seulement, les autres déjà verts : ' + x.ids.join(', ') : verts[x.b.nom] ? 'ses fichiers ont changé' : 'jamais passé vert ici'));
  process.exit(0); }
const T0 = Date.now();
/* tout part en même temps : les bancs d'un seul tenant tout de suite, les segments de l'app dès que le banc s'est décrit (une seconde) */
await Promise.all(plan.filter((x) => !x.saute && x !== lApp).map(passerBanc).concat(lApp ? [preparerApp(lApp).then(() => (lApp.saute ? dire(lApp) : passerApp(lApp)))] : []));
if (!resultats.length) { console.log('Rien à relancer : tout est vert et inchangé.'); process.exit(0); }
const rouges = resultats.filter((r) => !r.vert);
for (const r of resultats) { for (const e of r.echecs) console.log('  ' + r.nom + ' : ' + e); for (const e of r.instables) console.log('  ' + r.nom + ' (instable : a passé seul) : ' + e.slice(0, 200)); if (!r.vert && !r.echecs.length) console.log('  ' + r.nom + ' : ' + r.fin); }
console.log((rouges.length ? rouges.length + ' banc(s) en échec' : 'Tout est vert') + ' · ' + resultats.reduce((t, r) => t + r.ok, 0) + ' vérifications passées · ' + duree(Date.now() - T0) + ' · jusqu’à ' + Q.pointe + ' de front (budget ' + BUDGET + ', ' + COEURS + ' cœurs) · journaux : ' + JOURNAUX);
process.exit(rouges.length ? 1 : 0);
