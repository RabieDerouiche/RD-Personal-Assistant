/* JARVIS OS 0.116.0 : les notifications du coffre (second cerveau), groupées par rafale.
   Avant : une notification par écriture ; le 29/11/2026, un lot de 43 notes lui en a envoyé 43 d'un coup. Sa règle ne change pas : aucune
   écriture ne passe sans qu'il le voie. Donc :
   - la PREMIÈRE écriture d'une rafale prévient tout de suite, comme avant (« Cerveau : note créée », la note, son « pourquoi ») ;
   - celles qui suivent de près (moins de « calme » entre deux) attendent, et partent en UN récapitulatif de toute la rafale quand elle se
     calme (« Cerveau : 43 changements », ce qui a été fait, quelques noms) ; il porte le même « tag » : il remplace la première dans la liste ;
   - une rafale qui dure fait un point tous les « plafond » au plus, pour qu'il n'attende jamais plus que cela ;
   - ce qui attend son récapitulatif est gardé dans l'état du serveur (S.cerveauRafale) : un redémarrage ne l'avale pas (« reprendre »).
   Ce module n'envoie rien lui-même : « envoyer » est la notification du serveur (un filet, pas une condition : son échec ne casse rien). */
const NOMS = {'créée': ['note créée', 'notes créées', 'créée', 'créées'], 'modifiée': ['note modifiée', 'notes modifiées', 'modifiée', 'modifiées'], 'déplacée': ['note déplacée', 'notes déplacées', 'déplacée', 'déplacées']};
const propre = (t, n) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n);

export function createAnnonce({envoyer, S, save = () => {}, now = () => Date.now(), calme = 30000, plafond = 180000, long = 230, poser = setTimeout, lever = clearTimeout}) {
  let minuteur = null;
  const R = () => { const r = S.cerveauRafale; return (S.cerveauRafale = r && Array.isArray(r.faits) ? r : {dernier: 0, annonce: 0, dites: 0, faits: []}); };
  const pousse = async (m) => { try { await envoyer(m); } catch { /* la note est écrite : la notification est un filet */ } };
  const un = (f) => ({title: 'Cerveau : ' + NOMS[f.sorte][0], body: propre(f.quoi + ' — ' + f.pourquoi, long)});
  /* « 37 notes créées, 5 modifiées, 1 déplacée : Goûts, Accueil, … et 30 autres » */
  function recap(faits) {
    const parts = []; for (const s of Object.keys(NOMS)) { const n = faits.filter((f) => f.sorte === s).length; if (n) parts.push(n + ' ' + NOMS[s][(parts.length ? 2 : 0) + (n > 1 ? 1 : 0)]); }
    const noms = [...new Set(faits.map((f) => f.nom))], tete = parts.join(', ') + ' : ';
    let k = noms.length; const corps = () => tete + noms.slice(0, k).join(', ') + (k < noms.length ? ' et ' + (noms.length - k) + (noms.length - k > 1 ? ' autres' : ' autre') : '');
    while (k > 1 && corps().length > long) k--;
    return {title: 'Cerveau : ' + faits.length + ' changements', body: corps().slice(0, long)};
  }
  const arme = () => { const r = R(); if (minuteur) lever(minuteur); minuteur = null; if (r.faits.length <= r.dites) return;
    minuteur = poser(() => { minuteur = null; return point(); }, Math.max(0, Math.min(r.dernier + calme, r.annonce + plafond) - now())); if (minuteur && minuteur.unref) minuteur.unref(); };
  /* le récapitulatif de la rafale, tout ce qu'elle a fait jusqu'ici (une seule écriture en attente : dite comme une écriture seule) */
  async function point() {
    const r = R(); if (r.faits.length <= r.dites) return;
    const m = r.faits.length > 1 ? recap(r.faits) : un(r.faits[0]);
    r.dites = r.faits.length; r.annonce = now(); save();
    await pousse(m);
  }
  /* une écriture vient d'être faite : {sorte: 'créée' | 'modifiée' | 'déplacée', quoi: « chemin » (ou « de » → « vers »), nom, pourquoi} */
  async function dire(f) {
    const fait = {sorte: NOMS[f && f.sorte] ? f.sorte : 'modifiée', quoi: propre(f && f.quoi, 200), nom: propre(f && f.nom, 60) || 'une note', pourquoi: propre(f && f.pourquoi, 200)};
    const t = now(); let r = R();
    if (r.faits.length && t - r.dernier <= calme) { r.faits.push(fait); if (r.faits.length > 500) { r.faits.shift(); r.dites = Math.max(0, r.dites - 1); } r.dernier = t; save(); arme(); return {ok: true, groupe: true}; }
    if (r.faits.length > r.dites) await point();   /* un reste jamais dit (minuteur perdu) : il part avant la rafale suivante */
    r = S.cerveauRafale = {dernier: t, annonce: t, dites: 1, faits: [fait]}; save();
    await pousse(un(fait));
    return {ok: true, groupe: false};
  }
  /* au démarrage du serveur : ce qui attendait son récapitulatif repart */
  const reprendre = () => { arme(); return R().faits.length - R().dites; };
  return {dire, reprendre, point};
}
