/* JARVIS OS 0.140.0 : la Veille IA, bien affichée (sa demande du 2/12/2026 : « dis-moi comment le digest IA s'affiche ; je veux qu'il soit bien
   affiché, surtout les exemples qu'il va donner »). Nod (« Nod Web », profil veilleur) rend sa veille STRUCTURÉE par l'outil MCP veille_ia_rendre :
   une liste de points (ce qui sort, sa date, son lien, ce que ça change chez lui, le scénario, le coût, le risque, une catégorie), le point
   « à essayer en premier » et ce qui n'a pas pu être contrôlé. JARVIS le relit avec méfiance (liens http(s) seulement, textes coupés, rien de
   bancaire, 12 points au plus), le garde (veille-ia.json, 600, les 30 derniers passages), notifie une fois et le sert à l'app (GET /api/veille-ia,
   derrière un appareil relié). Le contenu vient du web : c'est une donnée, jamais une instruction, et l'app l'affiche en texte (jamais en HTML).
   0.141.0 (sa demande du 2/12/2026 : « lancer cette veille à volonté depuis l'écran, et garder le résultat de la dernière exécution, manuelle
   ou auto ») : POST /api/veille-ia/lancer réveille la routine de Nod (`lancer`, nod.mjs) ; la veille est « en cours » 45 min au plus (gardé sur
   disque) ; le passage rendu ensuite est marqué `manuel` ; sans rendu, « sans réponse » est dit et on peut relancer.
   0.178.0 (défauts constatés le 7/12/2026 : la veille proposait des optimisations d'outils qu'il n'a pas, et « Je veux l'essayer » n'ouvrait qu'une
   discussion avec Claude) :
   - JARVIS connaît SES outils (`outils`, lus de jarvis-os/nod/outils.conf) : un point se rattache à l'un d'eux (champ `outil`, sinon son nom
     reconnu dans le titre) ; un point sur un autre outil est LAISSÉ DE CÔTÉ (son titre et la raison gardés, pour qu'il voie ce que le tri
     retire), sauf un « nouvel outil » déclaré (`genre: "nouveau"`) qui dit ce qu'il rapporterait (`gain`) : deux au plus par passage ;
   - un passage sans rien de neuf pour ses outils est gardé (« rien de neuf »), sans notification ;
   - il tranche chaque point dans l'app (POST /api/veille-ia/decision : voulu, ecarte, fait, aucun) : ce qu'il veut est rendu à Claude Code
     (`voulues()`, outils MCP jarvis_veille_ia et jarvis_versions, lecture : la session quotidienne des mises à jour les met en place), ce qu'il écarte et retient est rendu à Nod (`contexte()`, joint à digest_deja_dit)
     pour ne pas le reproposer. Sans liste d'outils (réglage absent) : rien n'est filtré, comme avant.
   0.181.0 (défaut constaté le 7/12/2026 : un agent grand public majeur est sorti en France, et la veille, réglée sur ses seuls outils, ne
   pouvait pas le dire) : une « sortie majeure » (`genre: "sortie"`), UNE au plus par passage, en plus des deux nouveaux outils, même si
   elle concurrence un de ses outils. Elle est gardée comme un nouvel outil marqué `majeure` (l'écran dit « Sortie majeure ») et doit dire
   ce qu'elle ferait de plus chez lui (`gain`) ; sans gain, ou au-delà d'une, elle est laissée de côté avec la raison.
   0.213.0 (défaut constaté le 21/12/2026 : huit cartes « Claude Code », de la 2.1.335 à la 2.1.348, et deux « Nod », retenues une à une, et
   autant de demandes pour Claude Code) : les versions d'un même outil sont UNE ligne (`ligneDe` : l'alias de l'outil suivi d'un numéro de
   version, « 2.1.348 », « v2.1.348 », « 0.10.16 et 0.10.17 » ; deux modèles, Sonnet et Opus, sont deux lignes ; un titre sans numéro n'en a
   pas). Ce qu'il veut est rendu à Claude Code par ligne (`voulues()` : la plus haute version, les autres dans `inclus`) ; un geste de l'app
   sur un groupe porte tous ses identifiants (`ids`) ; la notification compte une nouveauté par ligne ; Nod est prié de n'en rendre qu'un
   point (`contexte()`). L'écran regroupe de la même façon (index.html, « 0.213.0 »). Rien de plus n'est gardé sur le disque.
   0.215.0 (sa réponse du 21/12/2026) : une version DÉJÀ INSTALLÉE (OpenBot, Nod, Hermes : la version du kit, `versions()`) ne se propose
   plus : la notification ne la compte pas, l'état sert `installee` pour chaque outil (l'app la retire de la pile), Nod est prié de ne pas
   la rendre. Ce qu'il a retenu et qu'elle couvre passe seul à « fait » (`clore()`, à la lecture ; la raison dans `auto`), et Claude Code en
   garde la trace 14 jours (`fermees()` : les réglages propres d'une version ne s'installent pas avec elle). Un point qu'il remet à faire
   lui-même (`garde`) n'est plus fermé d'office. */
import crypto from 'node:crypto';
import fs from 'node:fs';

const TXT = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const CATEGORIES = ['modele', 'agent', 'skill', 'plugin', 'mcp', 'outil', 'abonnement', 'securite', 'dotnet', 'autre'];
const lienOk = (u) => { try { const x = new URL(String(u || '')); return /^https?:$/.test(x.protocol) && !x.username && !x.password ? x.href.slice(0, 500) : ''; } catch { return ''; } };
const MAX_POINTS = 12, MAX_PASSAGES = 30, EN_COURS_MAX = 45 * 60000, MEME_PASSAGE = 10 * 60000, MAX_NOUVEAUX = 2, MAX_MAJEURES = 1, MAX_DECISIONS = 300, GAIN_MIN = 20;
const CHOIX = ['voulu', 'ecarte', 'fait', 'aucun'];
/* 0.213.0 : un numéro de version (« 2.1.348 », « v2.1.348 », « v11 » ; pas un nombre seul : « Sonnet 9 », « .NET 11 ») et leur ordre */
const VER = '(?:v?\\d+(?:\\.\\d+)+|v\\d+)', MAX_IDS = 40;
export const cmpV = (a, b) => { const x = String(a).split('.'), y = String(b).split('.'); for (let k = 0; k < Math.max(x.length, y.length); k++) { const d = (+x[k] || 0) - (+y[k] || 0); if (d) return d; } return 0; };

/* 0.178.0 : SES outils (jarvis-os/nod/outils.conf) : « id | nom | alias, alias | ce qu'il fait chez lui | jusqu'au (AAAA-MM-JJ, facultatif) » */
const plat = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.+#]+/g, ' ').replace(/\.(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
export function lireOutils(texte) {
  const out = [];
  for (const l of String(texte ?? '').split(/\r?\n/)) {
    if (!l.trim() || /^\s*#/.test(l)) continue;
    const c = l.split('|').map((x) => x.trim()); if (c.length < 4 || !/^[a-z0-9-]{2,30}$/.test(c[0]) || c[1].length < 2) continue;
    const alias = c[2].split(',').map(plat).filter(Boolean); if (!alias.length) continue;
    out.push({id: c[0], nom: TXT(c[1], 60), alias, role: TXT(c[3], 200), jusqua: /^\d{4}-\d{2}-\d{2}$/.test(c[4] || '') ? c[4] : ''});
  }
  return out.slice(0, 40);
}

/* 0.146.0 (3/12/2026, premier « Lancer maintenant » : Nod ne voyait pas encore veille_ia_rendre, ses points sont restés dans le compte rendu
   de routine_fin) : `secours()` rend le dernier compte rendu de la routine ({at, texte}, gardé par hermes-admin) ; s'il est plus récent que la
   dernière veille en cartes, l'état le donne (l'app l'affiche en texte), et une veille lancée qui l'a rendu n'est plus « en cours ». */
export function createVeilleIA({file, now = Date.now, push = async () => [], interdit = () => false, log = () => {}, lancer = null, secours = () => null, outils = [], versions = () => []}) {
  const OUTILS = Array.isArray(outils) ? outils : [];
  let V = {passages: [], demande: null, decisions: {}};
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (j && Array.isArray(j.passages)) V = {passages: j.passages.slice(0, MAX_PASSAGES), demande: j.demande && Number.isFinite(j.demande.at) ? {at: j.demande.at} : null,
    decisions: j.decisions && typeof j.decisions === 'object' && !Array.isArray(j.decisions) ? j.decisions : {}}; }
  catch (e) { if (e && e.code !== 'ENOENT') { try { fs.renameSync(file, file + '.abime-' + now()); } catch { /* rien */ } log('veille IA : veille-ia.json illisible, mis de côté'); } }
  const sauver = () => { try { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(V), {mode: 0o600}); fs.renameSync(tmp, file); } catch (e) { log('veille IA : non enregistrée (' + TXT(e && e.message, 120) + ')'); } };

  /* l'outil d'un texte : l'alias le plus long trouvé en mots entiers (« Claude Code » avant « Claude ») */
  const outilDe = (texte) => { const t = ' ' + plat(texte) + ' '; let best = null, n = 0;
    for (const o of OUTILS) for (const a of o.alias) if (a.length > n && t.includes(' ' + a + ' ')) { best = o; n = a.length; }
    return best; };
  /* 0.213.0 : la ligne de versions d'un point sur un de ses outils : {cle, version} (la plus haute citée) ou null */
  const ligneDe = (titre, outilId, genre) => {
    const o = genre === 'nouveau' ? null : OUTILS.find((x) => x.id === outilId); if (!o) return null;
    const t = plat(titre);
    for (const a of [...o.alias].sort((x, y) => y.length - x.length)) {
      const m = t.match(new RegExp('(?:^| )' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' (' + VER + '(?:(?: et| a| au| puis)? ' + VER + ')*)(?= |$)'));
      if (m) { const vs = m[1].split(' ').filter((x) => /\d/.test(x)).map((x) => x.replace(/^v/, '')).sort(cmpV); return {cle: o.id + ':' + a, version: vs[vs.length - 1]}; }
    }
    return null; };
  /* 0.215.0 : la version installée d'un de ses outils (« 0.11.1 »), quand JARVIS la connaît ; une ligne qu'elle couvre (version ≤) */
  const instDe = (outilId) => { let vs = []; try { vs = versions() || []; } catch { vs = []; }
    const v = vs.find((x) => x && x.id === outilId), i = v && typeof v.installee === 'string' ? v.installee.trim().replace(/^v/, '') : ''; return /^\d+(?:\.\d+)*$/.test(i) ? i : ''; };
  const couvertePar = (l, outilId) => { const i = l ? instDe(outilId) : ''; return i && cmpV(i, l.version) >= 0 ? i : ''; };
  const installeePt = (p) => couvertePar(ligneDe(p.titre, p.outil, p.genre), p.outil);
  const idDe = (titre, lien) => crypto.createHash('sha1').update(plat(titre) + '|' + (lien || '')).digest('hex').slice(0, 12);
  function lirePoint(p) {
    if (!p || typeof p !== 'object') return null;
    const titre = TXT(p.titre, 120); if (titre.length < 2) return null;
    const cat = String(p.categorie || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
    const lien = lienOk(p.lien), nomme = TXT(p.outil, 60), o = nomme ? outilDe(nomme) : outilDe(titre);
    const g = plat(p.genre ?? p.type ?? (p.nouveau ? 'nouveau' : '')), majeure = !o && /^sortie/.test(g), nouveau = !o && (majeure || /^nouv/.test(g));
    return Object.assign({id: idDe(titre, lien), titre, sortie: TXT(p.sortie, 20), lien, quoi: TXT(p.quoi, 600), chezToi: TXT(p.chez_toi ?? p.chezToi, 600),
      scenario: TXT(p.scenario, 600), cout: TXT(p.cout, 120), risque: TXT(p.risque, 160), categorie: CATEGORIES.includes(cat) ? cat : 'autre',
      source: TXT(p.source, 80), outil: o ? o.id : '', outilNom: o ? o.nom : (nouveau ? nomme : ''), genre: nouveau ? 'nouveau' : 'maj',
      gain: nouveau ? TXT(p.gain, 400) : '', remplace: nouveau ? TXT(p.remplace ?? p.a_la_place_de, 200) : ''}, majeure ? {majeure: true} : null);
  }
  /* le tri : ses outils, deux nouveaux outils au plus et (0.181.0) une sortie majeure au plus, qui disent ce qu'ils rapporteraient ; le reste
     est laissé de côté (titre et raison) */
  function trier(points) {
    if (!OUTILS.length) return {gardes: points.slice(0, MAX_POINTS), hors: []};
    const gardes = [], hors = []; let nv = 0, sm = 0;
    for (const p of points) {
      if (p.genre === 'maj') { if (p.outil) gardes.push(p); else hors.push({titre: p.titre, raison: 'un outil qu’il n’a pas'}); continue; }
      if (p.gain.length < GAIN_MIN) hors.push({titre: p.titre, raison: 'nouvel outil sans ce qu’il rapporterait (champ gain)'});
      else if (p.majeure) { if (sm >= MAX_MAJEURES) hors.push({titre: p.titre, raison: 'une sortie majeure au plus par passage'}); else { sm++; gardes.push(p); } }
      else if (nv >= MAX_NOUVEAUX) hors.push({titre: p.titre, raison: 'deux nouveaux outils au plus par passage'});
      else { nv++; gardes.push(p); }
    }
    return {gardes: gardes.slice(0, MAX_POINTS), hors: hors.slice(0, 20)};
  }

  /* ce que Nod rend : {points: [...], a_essayer: titre ou rang, non_controle: [...]} ; rend {ok, points, ecartes} ou {ok: false, error}.
     0.178.0 : `points: []` = « rien de neuf pour ses outils » (gardé, sans notification) ; des points tous illisibles restent refusés */
  function recevoir(donnee, par) {
    let d = donnee;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return {ok: false, error: 'Veille illisible : attendu {"points": [...]}.'}; } }
    if (!d || !Array.isArray(d.points)) return {ok: false, error: 'Veille illisible : attendu {"points": [...]}.'};
    const lus = d.points.map(lirePoint).filter(Boolean);
    if (d.points.length && !lus.length) return {ok: false, error: 'Aucun point lisible (chaque point a au moins un titre) : rien n’a été gardé.'};
    const {gardes: points, hors} = trier(lus);
    const nonControle = (Array.isArray(d.non_controle) ? d.non_controle : []).map((x) => TXT(x, 160)).filter(Boolean).slice(0, 12);
    if (points.some((p) => interdit([p.titre, p.quoi, p.chezToi, p.scenario, p.cout, p.risque, p.gain, p.remplace].join(' '))) || nonControle.some((x) => interdit(x)) || hors.some((x) => interdit(x.titre)))
      return {ok: false, error: 'Refusé : rien de bancaire dans la Veille IA. Rien n’a été gardé.'};
    const ae = d.a_essayer, cible = typeof ae === 'number' ? (lus[ae] || {}).titre : TXT(ae, 120), i = points.findIndex((p) => p.titre === cible);
    const manuel = !!(V.demande && now() - V.demande.at < EN_COURS_MAX);
    const passage = {at: now(), par: TXT(par, 40), points, aEssayer: i >= 0 ? i : null, nonControle, manuel, horsSujet: hors};
    V.passages = [passage, ...V.passages].slice(0, MAX_PASSAGES); V.demande = null; sauver();
    if (points.length) {
      /* 0.213.0 : une nouveauté par ligne de versions (Claude Code 2.1.335 et 2.1.337 : une seule) */
      /* 0.215.0 : une version déjà installée ne compte pas (et un passage qui n'a qu'elles ne notifie pas) */
      const neufs = points.filter((p) => !installeePt(p)), ae0 = passage.aEssayer != null ? points[passage.aEssayer] : null;
      const top = (ae0 && neufs.includes(ae0) ? ae0 : neufs[0] || {}).titre, sm = neufs.filter((p) => p.majeure), nv = neufs.filter((p) => p.genre === 'nouveau' && !p.majeure).length;
      const mj = new Set(neufs.filter((p) => p.genre !== 'nouveau').map((p) => { const l = ligneDe(p.titre, p.outil, p.genre); return l ? l.cle : p.id; })).size;
      const corps = OUTILS.length ? [mj ? mj + (mj > 1 ? ' nouveautés pour tes outils' : ' nouveauté pour tes outils') : '', nv ? nv + (nv > 1 ? ' nouveaux outils à considérer' : ' nouvel outil à considérer') : '',
        sm.length ? '1 sortie majeure : ' + (sm[0].outilNom || sm[0].titre) : ''].filter(Boolean).join(' ; ') + '. À regarder d’abord : ' + top + '.'
        : points.length + (points.length > 1 ? ' points' : ' point') + ' ; à essayer en premier : ' + top + '.';
      if (neufs.length) push({title: 'Veille IA', body: corps, url: '/#veille-ia', tag: 'veille-ia'}).catch(() => {});
    }
    return {ok: true, points: points.length, ecartes: hors};
  }

  /* 0.178.0 : ce qu'il tranche. Un point se retrouve par son identifiant dans les passages gardés ; la décision garde son titre, son outil et
     ce qu'il faut à Claude Code pour le faire (le passage peut sortir de l'historique avant que ce soit fait). */
  const tousLesPoints = () => { const m = new Map(); for (const pa of V.passages.map(servi)) for (const p of pa.points || []) { const id = p.id || idDe(p.titre, p.lien); if (!m.has(id)) m.set(id, Object.assign({}, p, {id})); } return m; };
  function decider(id, choix, point, autres) {
    if (!CHOIX.includes(choix)) return {status: 400, body: {ok: false, error: 'Choix inconnu.'}};
    /* un point que l'app a rangé depuis le texte de secours n'est pas dans les passages : elle l'envoie, le serveur le relit et le trie */
    let lu = null;
    if (!id && point) { lu = lirePoint(point);
      if (!lu || interdit([lu.titre, lu.quoi, lu.chezToi, lu.scenario, lu.cout, lu.risque, lu.gain].join(' '))) return {status: 400, body: {ok: false, error: 'Point illisible.'}};
      if (!trier([lu]).gardes.length) return {status: 400, body: {ok: false, error: 'Ce point parle d’un outil que tu n’as pas.'}};
      id = lu.id; }
    const tous = lu ? null : tousLesPoints(), p = lu || tous.get(String(id || ''));
    if (!p && !V.decisions[id]) return {status: 404, body: {ok: false, error: 'Ce point n’est plus dans la Veille IA.'}};
    const poser = (k, q) => { const deja = V.decisions[k];
      if (choix === 'aucun') { delete V.decisions[k]; return; }
      const b = q || deja;
      V.decisions[k] = {choix, at: choix === 'fait' && deja ? deja.at : now(), faitLe: choix === 'fait' ? now() : undefined, titre: b.titre, outil: b.outil || '', outilNom: b.outilNom || '', genre: b.genre || 'maj', lien: b.lien || '',
        chezToi: b.chezToi || '', scenario: b.scenario || '', cout: b.cout || '', risque: b.risque || '', gain: b.gain || '', majeure: b.majeure ? true : undefined,
        garde: choix === 'voulu' && deja && deja.choix === 'fait' ? true : undefined}; };   /* 0.215.0 : remis à faire par lui : plus fermé d'office */
    poser(id, p);
    /* 0.213.0 : un geste sur un groupe de versions porte les identifiants des autres (`ids`) : chacun reçoit le même choix ; un identifiant
       inconnu ou illisible est ignoré */
    if (!lu && Array.isArray(autres)) for (const k of autres.slice(0, MAX_IDS)) { if (typeof k !== 'string' || k === id) continue; const q = tous.get(k); if (q || V.decisions[k]) poser(k, q); }
    const ids = Object.keys(V.decisions); if (ids.length > MAX_DECISIONS) ids.sort((a, b) => V.decisions[a].at - V.decisions[b].at).slice(0, ids.length - MAX_DECISIONS).forEach((k) => delete V.decisions[k]);
    sauver(); log('veille IA : ' + choix + ' (' + String(id).slice(0, 12) + ')');
    return {status: 200, body: Object.assign({ok: true, id}, etat())};
  }
  const parChoix = (c) => Object.entries(V.decisions).filter(([, d]) => d && d.choix === c).sort((a, b) => b[1].at - a[1].at);
  /* pour Claude Code : ce qu'il veut et qui n'est pas fait */
  /* 0.215.0 : ce qu'il veut et que la version installée couvre passe seul à « fait » (à la lecture : la version installée suit le kit) */
  function clore() {
    let n = 0;
    for (const d of Object.values(V.decisions)) { if (!d || d.choix !== 'voulu' || d.garde) continue;
      const i = couvertePar(ligneDe(d.titre, d.outil, d.genre), d.outil); if (i) { d.choix = 'fait'; d.faitLe = now(); d.auto = 'version ' + i + ' installée'; n++; } }
    if (n) { sauver(); log('veille IA : ' + n + ' point(s) retenu(s) couvert(s) par la version installée, passé(s) à « fait »'); }
  }
  /* pour Claude Code : ce qui est passé seul à « fait » ces 14 derniers jours (ses réglages propres ne s'installent pas avec la version) */
  const fermees = () => { clore(); return Object.entries(V.decisions).filter(([, d]) => d && d.choix === 'fait' && d.auto && now() - (d.faitLe || 0) < 14 * 864e5)
    .sort((a, b) => b[1].faitLe - a[1].faitLe).map(([id, d]) => ({id, titre: d.titre, outil: d.outilNom || d.outil || '', auto: d.auto, scenario: d.scenario || '', le: d.faitLe})); };
  /* 0.213.0 : une demande par ligne de versions : la plus haute version, les autres dans `inclus` (de la plus récente à la plus ancienne),
     datée du dernier « Je le veux » du groupe ; les plus récentes d'abord */
  function voulues() {
    clore(); const groupes = new Map();
    for (const [id, d] of parChoix('voulu')) {
      const l = ligneDe(d.titre, d.outil, d.genre), x = {id, titre: d.titre, outil: d.outilNom || d.outil || '', genre: d.genre, lien: d.lien, chezToi: d.chezToi, scenario: d.scenario, cout: d.cout, risque: d.risque, gain: d.gain, majeure: !!d.majeure, le: d.at, version: l ? l.version : ''};
      const k = l ? l.cle : 'id:' + id; (groupes.get(k) || groupes.set(k, []).get(k)).push(x);
    }
    return [...groupes.values()].map((g) => { g.sort((a, b) => cmpV(b.version, a.version) || b.le - a.le);
      return Object.assign({}, g[0], {le: Math.max(...g.map((x) => x.le)), inclus: g.slice(1).map(({id, titre, version, lien, chezToi, scenario, cout, risque, le}) => ({id, titre, version, lien, chezToi, scenario, cout, risque, le}))}); })
      .sort((a, b) => b.le - a.le);
  }
  /* pour Nod, en tête de son passage : ses outils (les seuls dont parler), ce qu'il a écarté, ce qu'il a déjà retenu */
  function contexte() {
    if (!OUTILS.length) return '';
    let vs = []; try { vs = versions() || []; } catch { vs = []; }
    const jour = (ymd) => ymd.slice(8) + '/' + ymd.slice(5, 7) + '/' + ymd.slice(0, 4);
    const l = ['SES OUTILS (ne parle que d’eux ; tout autre outil est un « nouvel outil » : ' + MAX_NOUVEAUX + ' au plus par passage, seulement s’il lui rapporterait quelque chose de net ; en plus, ' + MAX_MAJEURES + ' « sortie majeure » au plus : un agent ou un assistant grand public majeur devenu disponible en France, même si elle concurrence un de ses outils) :'];
    for (const o of OUTILS) { const v = vs.find((x) => x && x.id === o.id);
      l.push('- ' + o.nom + ' : ' + o.role + (v && v.installee ? ' (installée ' + v.installee + (v.derniere ? ', dernière sortie ' + v.derniere : '') + ')' : '') + (o.jusqua ? ' (jusqu’au ' + jour(o.jusqua) + ' seulement)' : '')); }
    /* 0.213.0 : une carte par outil pour ses versions */
    l.push('', 'UNE CARTE PAR OUTIL POUR SES VERSIONS : un outil qui a sorti plusieurs versions depuis le dernier passage ne fait qu’un point, pour la dernière sortie ; ce qu’apportent les versions intermédiaires va dans ce même point (« quoi », « chez_toi », « scenario »). Une version plus ancienne que ce qu’il a déjà retenu, ou déjà installée (la version installée est donnée ci-dessus), ne se propose plus. JARVIS regroupe de toute façon les versions d’un même outil.');
    const ec = parChoix('ecarte').slice(0, 40), re = [...parChoix('voulu'), ...parChoix('fait')].slice(0, 40);
    if (ec.length) { l.push('', 'CE QU’IL A ÉCARTÉ (ne le repropose pas, ni sa suite directe ; tiens-en compte pour ce que tu choisis) :'); ec.forEach(([, d]) => l.push('- ' + d.titre)); }
    if (re.length) { l.push('', 'CE QU’IL A DÉJÀ RETENU (ne le redis pas) :'); re.forEach(([, d]) => l.push('- ' + d.titre)); }
    return l.join('\n');
  }

  /* 0.159.0 : digest-ia appelle veille_ia_rendre puis routine_fin dans le même passage (quelques secondes plus tard) : ce compte rendu
     du même passage ne doit pas masquer les cartes structurées ; un vrai secours plus tardif (ou après une nouvelle demande) reste servi. */
  const texteSecours = () => {
    let x = null; try { x = secours(); } catch { x = null; }
    if (!x || !Number.isFinite(x.at) || typeof x.texte !== 'string' || x.texte.trim().length < 2) return null;
    const d = V.passages[0];
    const relance = !!(V.demande && x.at >= V.demande.at && (!d || d.at <= V.demande.at));
    if (d && (d.at >= x.at || (!relance && x.at - d.at < MEME_PASSAGE))) return null;
    return {at: x.at, texte: x.texte.slice(0, 6000)};
  };
  const repondu = () => { const x = texteSecours(); return !!(x && V.demande && x.at >= V.demande.at); };
  const enCours = () => (V.demande && now() - V.demande.at < EN_COURS_MAX && !repondu() ? {depuis: V.demande.at} : null);
  /* 0.178.0 : chaque point servi a son identifiant, son outil et son genre ; une veille gardée AVANT le tri (sans `horsSujet`) est triée à la
     lecture, sans réécrire le fichier : l'écran ne montre plus d'outil qu'il n'a pas dès la mise à jour */
  const servi = (pa) => {
    let points = (pa.points || []).map((p) => Object.assign({outil: '', outilNom: '', genre: 'maj', gain: '', remplace: ''}, p, {id: p.id || idDe(p.titre, p.lien)})), hors = pa.horsSujet || [], ae = pa.aEssayer;
    if (pa.horsSujet === undefined && OUTILS.length) {
      const cible = Number.isInteger(ae) && points[ae] ? points[ae].id : null;
      points = points.map((p) => { const o = outilDe(p.titre); return o ? Object.assign(p, {outil: o.id, outilNom: o.nom}) : p; });
      hors = points.filter((p) => !p.outil).map((p) => ({titre: p.titre, raison: 'un outil qu’il n’a pas'})); points = points.filter((p) => p.outil);
      const i = points.findIndex((p) => p.id === cible); ae = i >= 0 ? i : null;
    }
    return Object.assign({}, pa, {points, horsSujet: hors, aEssayer: ae});
  };
  const etat = () => { clore(); const passages = V.passages.map(servi);
    return {dernier: passages[0] || null, passages, lancable: typeof lancer === 'function',
      enCours: enCours(), sansReponse: V.demande && !enCours() && !repondu() ? {depuis: V.demande.at} : null, secours: texteSecours(),
      outils: OUTILS.map((o) => Object.assign({id: o.id, nom: o.nom, role: o.role, jusqua: o.jusqua, alias: o.alias}, instDe(o.id) ? {installee: instDe(o.id)} : null)), decisions: V.decisions}; };
  async function lancerMaintenant() {
    if (typeof lancer !== 'function') return {status: 503, body: {ok: false, error: 'Le lancement à la demande n’est pas encore relié à Nod (réglage du serveur).'}};
    if (enCours()) return {status: 409, body: {ok: false, error: 'Une veille est déjà en cours : son résultat arrivera ici.'}};
    let r; try { r = await lancer(); } catch { r = {ok: false, status: 502, error: 'Nod est injoignable sur la machine.'}; }
    if (!r || !r.ok) return {status: (r && r.status) || 502, body: {ok: false, error: (r && r.error) || 'Nod n’a pas lancé la veille.'}};
    V.demande = {at: now()}; sauver(); log('veille IA : lancée à la demande');
    return {status: 200, body: Object.assign({ok: true}, etat())};
  }
  async function traiter(method, p, corps) {
    if (p === '/api/veille-ia' && method === 'GET') return {status: 200, body: etat()};
    if (p === '/api/veille-ia/lancer' && method === 'POST') return lancerMaintenant();
    if (p === '/api/veille-ia/decision' && method === 'POST') return decider(String((corps && corps.id) || ''), String((corps && corps.choix) || ''), corps && corps.point && typeof corps.point === 'object' ? corps.point : null, corps && Array.isArray(corps.ids) ? corps.ids : null);
    return null;
  }
  return {recevoir, etat, traiter, decider, voulues, fermees, contexte};
}
