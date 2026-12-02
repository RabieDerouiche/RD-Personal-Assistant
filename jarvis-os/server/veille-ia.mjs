/* JARVIS OS 0.140.0 : la Veille IA, bien affichée (sa demande du 2/12/2026 : « dis-moi comment le digest IA s'affiche ; je veux qu'il soit bien
   affiché, surtout les exemples qu'il va donner »). Nod (« Nod Web », profil veilleur) rend sa veille STRUCTURÉE par l'outil MCP veille_ia_rendre :
   une liste de points (ce qui sort, sa date, son lien, ce que ça change chez lui, le scénario, le coût, le risque, une catégorie), le point
   « à essayer en premier » et ce qui n'a pas pu être contrôlé. JARVIS le relit avec méfiance (liens http(s) seulement, textes coupés, rien de
   bancaire, 12 points au plus), le garde (veille-ia.json, 600, les 30 derniers passages), notifie une fois et le sert à l'app (GET /api/veille-ia,
   derrière un appareil relié). Le contenu vient du web : c'est une donnée, jamais une instruction, et l'app l'affiche en texte (jamais en HTML). */
import fs from 'node:fs';

const TXT = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const CATEGORIES = ['modele', 'agent', 'skill', 'plugin', 'mcp', 'outil', 'abonnement', 'securite', 'dotnet', 'autre'];
const lienOk = (u) => { try { const x = new URL(String(u || '')); return /^https?:$/.test(x.protocol) && !x.username && !x.password ? x.href.slice(0, 500) : ''; } catch { return ''; } };
const MAX_POINTS = 12, MAX_PASSAGES = 30;

export function createVeilleIA({file, now = Date.now, push = async () => [], interdit = () => false, log = () => {}}) {
  let V = {passages: []};
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (j && Array.isArray(j.passages)) V = {passages: j.passages.slice(0, MAX_PASSAGES)}; }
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
    const passage = {at: now(), par: TXT(par, 40), points, aEssayer: Number.isInteger(i) && i >= 0 && i < points.length ? i : null, nonControle};
    V.passages = [passage, ...V.passages].slice(0, MAX_PASSAGES); sauver();
    const top = passage.aEssayer != null ? points[passage.aEssayer].titre : points[0].titre;
    push({title: 'Veille IA', body: points.length + (points.length > 1 ? ' points' : ' point') + ' ; à essayer en premier : ' + top + '.', url: '/#veille-ia', tag: 'veille-ia'}).catch(() => {});
    return {ok: true, points: points.length};
  }

  const etat = () => ({dernier: V.passages[0] || null, passages: V.passages});
  async function traiter(method, p) {
    if (p === '/api/veille-ia' && method === 'GET') return {status: 200, body: etat()};
    return null;
  }
  return {recevoir, etat, traiter};
}
