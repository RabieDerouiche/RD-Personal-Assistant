/* JARVIS OS 0.140.0 : la Veille IA, bien affichée (sa demande du 2/12/2026 : « dis-moi comment le digest IA s'affiche ; je veux qu'il soit bien
   affiché, surtout les exemples qu'il va donner »). Nod (« Nod Web », profil veilleur) rend sa veille STRUCTURÉE par l'outil MCP veille_ia_rendre :
   une liste de points (ce qui sort, sa date, son lien, ce que ça change chez lui, le scénario, le coût, le risque, une catégorie), le point
   « à essayer en premier » et ce qui n'a pas pu être contrôlé. JARVIS le relit avec méfiance (liens http(s) seulement, textes coupés, rien de
   bancaire, 12 points au plus), le garde (veille-ia.json, 600, les 30 derniers passages), notifie une fois et le sert à l'app (GET /api/veille-ia,
   derrière un appareil relié). Le contenu vient du web : c'est une donnée, jamais une instruction, et l'app l'affiche en texte (jamais en HTML).
   0.141.0 (sa demande du 2/12/2026 : « lancer cette veille à volonté depuis l'écran, et garder le résultat de la dernière exécution, manuelle
   ou auto ») : POST /api/veille-ia/lancer réveille la routine de Nod (`lancer`, nod.mjs) ; la veille est « en cours » 45 min au plus (gardé sur
   disque) ; le passage rendu ensuite est marqué `manuel` ; sans rendu, « sans réponse » est dit et on peut relancer. */
import fs from 'node:fs';

const TXT = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const CATEGORIES = ['modele', 'agent', 'skill', 'plugin', 'mcp', 'outil', 'abonnement', 'securite', 'dotnet', 'autre'];
const lienOk = (u) => { try { const x = new URL(String(u || '')); return /^https?:$/.test(x.protocol) && !x.username && !x.password ? x.href.slice(0, 500) : ''; } catch { return ''; } };
const MAX_POINTS = 12, MAX_PASSAGES = 30, EN_COURS_MAX = 45 * 60000, MEME_PASSAGE = 10 * 60000;

/* 0.146.0 (3/12/2026, premier « Lancer maintenant » : Nod ne voyait pas encore veille_ia_rendre, ses points sont restés dans le compte rendu
   de routine_fin) : `secours()` rend le dernier compte rendu de la routine ({at, texte}, gardé par hermes-admin) ; s'il est plus récent que la
   dernière veille en cartes, l'état le donne (l'app l'affiche en texte), et une veille lancée qui l'a rendu n'est plus « en cours ». */
export function createVeilleIA({file, now = Date.now, push = async () => [], interdit = () => false, log = () => {}, lancer = null, secours = () => null}) {
  let V = {passages: [], demande: null};
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (j && Array.isArray(j.passages)) V = {passages: j.passages.slice(0, MAX_PASSAGES), demande: j.demande && Number.isFinite(j.demande.at) ? {at: j.demande.at} : null}; }
  catch (e) { if (e && e.code !== 'ENOENT') { try { fs.renameSync(file, file + '.abime-' + now()); } catch { /* rien */ } log('veille IA : veille-ia.json illisible, mis de côté'); } }
  const sauver = () => { try { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(V), {mode: 0o600}); fs.renameSync(tmp, file); } catch (e) { log('veille IA : non enregistrée (' + TXT(e && e.message, 120) + ')'); } };

  function lirePoint(p) {
    if (!p || typeof p !== 'object') return null;
    const titre = TXT(p.titre, 120); if (titre.length < 2) return null;
    const cat = String(p.categorie || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
    return {titre, sortie: TXT(p.sortie, 20), lien: lienOk(p.lien), quoi: TXT(p.quoi, 600), chezToi: TXT(p.chez_toi ?? p.chezToi, 600),
      scenario: TXT(p.scenario, 600), cout: TXT(p.cout, 120), risque: TXT(p.risque, 160), categorie: CATEGORIES.includes(cat) ? cat : 'autre',
      source: TXT(p.source, 80)};
  }

  /* ce que Nod rend : {points: [...], a_essayer: titre ou rang, non_controle: [...]} ; rend {ok, points} ou {ok: false, error} */
  function recevoir(donnee, par) {
    let d = donnee;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return {ok: false, error: 'Veille illisible : attendu {"points": [...]}.'}; } }
    if (!d || !Array.isArray(d.points)) return {ok: false, error: 'Veille illisible : attendu {"points": [...]}.'};
    const points = d.points.map(lirePoint).filter(Boolean).slice(0, MAX_POINTS);
    if (!points.length) return {ok: false, error: 'Aucun point lisible (chaque point a au moins un titre) : rien n’a été gardé.'};
    const nonControle = (Array.isArray(d.non_controle) ? d.non_controle : []).map((x) => TXT(x, 160)).filter(Boolean).slice(0, 12);
    if (points.some((p) => interdit([p.titre, p.quoi, p.chezToi, p.scenario, p.cout, p.risque].join(' '))) || nonControle.some((x) => interdit(x)))
      return {ok: false, error: 'Refusé : rien de bancaire dans la Veille IA. Rien n’a été gardé.'};
    const ae = d.a_essayer, i = typeof ae === 'number' ? ae : points.findIndex((p) => p.titre === TXT(ae, 120));
    const manuel = !!(V.demande && now() - V.demande.at < EN_COURS_MAX);
    const passage = {at: now(), par: TXT(par, 40), points, aEssayer: Number.isInteger(i) && i >= 0 && i < points.length ? i : null, nonControle, manuel};
    V.passages = [passage, ...V.passages].slice(0, MAX_PASSAGES); V.demande = null; sauver();
    const top = passage.aEssayer != null ? points[passage.aEssayer].titre : points[0].titre;
    push({title: 'Veille IA', body: points.length + (points.length > 1 ? ' points' : ' point') + ' ; à essayer en premier : ' + top + '.', url: '/#veille-ia', tag: 'veille-ia'}).catch(() => {});
    return {ok: true, points: points.length};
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
  const etat = () => ({dernier: V.passages[0] || null, passages: V.passages, lancable: typeof lancer === 'function',
    enCours: enCours(), sansReponse: V.demande && !enCours() && !repondu() ? {depuis: V.demande.at} : null, secours: texteSecours()});
  async function lancerMaintenant() {
    if (typeof lancer !== 'function') return {status: 503, body: {ok: false, error: 'Le lancement à la demande n’est pas encore relié à Nod (réglage du serveur).'}};
    if (enCours()) return {status: 409, body: {ok: false, error: 'Une veille est déjà en cours : son résultat arrivera ici.'}};
    let r; try { r = await lancer(); } catch { r = {ok: false, status: 502, error: 'Nod est injoignable sur la machine.'}; }
    if (!r || !r.ok) return {status: (r && r.status) || 502, body: {ok: false, error: (r && r.error) || 'Nod n’a pas lancé la veille.'}};
    V.demande = {at: now()}; sauver(); log('veille IA : lancée à la demande');
    return {status: 200, body: Object.assign({ok: true}, etat())};
  }
  async function traiter(method, p) {
    if (p === '/api/veille-ia' && method === 'GET') return {status: 200, body: etat()};
    if (p === '/api/veille-ia/lancer' && method === 'POST') return lancerMaintenant();
    return null;
  }
  return {recevoir, etat, traiter};
}
