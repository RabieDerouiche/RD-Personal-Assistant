/* JARVIS OS 0.37.0 : la mémoire durable (choix du propriétaire, QCM du 21/11/2026, « Mémoire durable », après le rapport
   « Ce qui manque à JARVIS OS » : toutes les plateformes mûres gardent un MEMORY.md et un USER.md ; JARVIS oubliait tout).
   1. Ce que Claude doit retenir de lui d'une discussion à l'autre (préférences, habitudes, personnes, lieux) : ajouté par lui seul,
      d'un appui sur « Retenir » sous une proposition de Claude, ou à la main dans Réglages ; gardé sur le serveur (DATA/memoire.json,
      jamais dans le dépôt, qui est public) ; rien de bancaire, aucun mot de passe ni code (refusé à l'entrée).
   2. Son Profil (Google Doc « Profil » du dossier RD Assistant), lu par l'accès Google du serveur (Drive en lecture), sans ses parties
      finances, relu toutes les 6 heures.
   Les deux vont dans la consigne de chaque Claude (discussion, missions, Siri, tour). Pilotage reste la source de vérité pour les faits,
   les seuils et les échéances (CLAUDE.md). */

/* rien de bancaire, aucun secret : mots du domaine, IBAN, et toute suite de 12 chiffres ou plus (carte, compte ; un téléphone en a 10) */
/* 0.73.0 : bornes de mot Unicode : \b ne connaît que les lettres sans accent (« mensualité », « restant dû », « à découvert » passaient) */
const MOTS = /(?<![\p{L}\p{N}])(iban|bic|rib|cvv|cryptogramme|carte bancaire|carte bleue|num[ée]ro de (carte|compte)|identifiant bancaire|code (pin|secret|confidentiel|d'acc[eè]s)|mot de passe|mdp|password|solde (du|de mon|de son|bancaire)|(à|en) d[ée]couvert|d[ée]couvert (bancaire|autoris[ée]))(?![\p{L}\p{N}])/iu;
/* 21/11/2026 (Radar) : les chiffres d'un crédit (mensualité, restant dû, taux) ne vont pas en mémoire : elle est lue par le serveur MCP,
   que Grok Bot peut joindre (règle du 12/11/2026 : ces chiffres jamais chez les bots). Le Radar les garde à part, sur le serveur seulement. */
const CREDIT = '(?:cr[ée]dit|pr[eê]t (?:immobilier|personnel|auto|travaux|[àa] la consommation)|emprunt|mensualit[ée]s?|restant d[uû]|reste [àa] rembourser|assurance (?:de pr[eê]t|emprunteur)|taux)';
const B0 = '(?<![\\p{L}\\p{N}])', B1 = '(?![\\p{L}\\p{N}])';
const CREDIT_CHIFFRE = new RegExp(B0 + CREDIT + B1 + '[^\\n]{0,60}\\d|\\d[^\\n]{0,60}' + B0 + CREDIT + B1, 'iu');
export function interdit(t) {
  const s = String(t || '').normalize('NFC').replace(/[’‘ʼ]/g, "'");   /* 0.73.0 : l'apostrophe de l'iPhone (’) compte comme ' */
  return MOTS.test(s) || /\bFR\d{2}\s?\d{4}/i.test(s) || /\d{12,}/.test(s.replace(/[\s.\-]/g, '')) || CREDIT_CHIFFRE.test(s);
}

/* 0.129.0 : la liste « Ce que JARVIS retient » (createMemoire, 0.37.0) et le journal des discussions (createJournal, 0.42.0) sont retirés :
   tout vit dans la mémoire Hindsight (hindsight.mjs). Il reste ici le filtre du bancaire (`interdit`) et la lecture du Profil. */
/* le Profil, en HTML exporté par Drive → texte, sans les parties dont le titre parle d'argent (finances, budget, banque, crédit, épargne) */
const ARGENT = /financ|budget|banqu|bancaire|cr[ée]dit|[ée]pargne|argent|imp[oô]t|salaire|revenu|patrimoine/i;
const profilHtmlTexte = (x) => x.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h[1-6]|tr|div)>/gi, '\n').replace(/<li[^>]*>/gi, '- ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '’').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
  .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
/* 0.161.0 : ce qu'un bot spécialisé d'OpenBot (profil « recherche ») lit de son Profil : les parties Voyages et Bons plans (et leurs
   sous-parties), et, d'ailleurs, les seules lignes de sa ville et de ses langues ; jamais son nom, son foyer, ses finances ni le reste */
const GARDE = /voyage|bons? plans?|achats?|shopping/i, LIGNE_GARDEE = /^(?:-\s*)?(?:ville|langues?)(?![\p{L}])/iu;
export function profilExtrait(html, maxLen = 4000) {
  const h = String(html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<head[\s\S]*?<\/head>/i, ' ');
  const out = []; let garde = 0, saute = 0;
  for (const p of h.split(/(?=<h[1-4][^>]*>)/i)) {
    const m = /^<h([1-4])[^>]*>([\s\S]*?)<\/h[1-4]>/i.exec(p), niv = m ? +m[1] : 0, titre = m ? profilHtmlTexte(m[2]) : '';
    if (saute && niv && niv <= saute) saute = 0;
    if (garde && niv && niv <= garde) garde = 0;
    if (saute || (titre && ARGENT.test(titre))) { if (!saute) saute = niv; continue; }   /* « Budget voyage » : retiré, même sous Voyages */
    if (!garde && titre && GARDE.test(titre) && !ARGENT.test(titre)) garde = niv;
    const t = profilHtmlTexte(p); if (!t) continue;
    if (garde) out.push(...t.split('\n'));
    else out.push(...t.split('\n').filter((l) => LIGNE_GARDEE.test(l)));
  }
  const r = out.filter((l) => !interdit(l)).join('\n');
  return r.length > maxLen ? r.slice(0, maxLen - 1) + '…' : r;
}
export function profilTexte(html, maxLen = 6000) {
  const h = String(html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<head[\s\S]*?<\/head>/i, ' ');
  const parts = h.split(/(?=<h[1-4][^>]*>)/i);
  const texte = (x) => x.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h[1-6]|tr|div)>/gi, '\n').replace(/<li[^>]*>/gi, '- ').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '’').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  let out = '', retire = 0, saute = 0;   /* 0.73.0 : les sous-parties (titres de niveau inférieur) d'une partie retirée partent avec elle */
  for (const p of parts) {
    const m = /^<h([1-4])[^>]*>([\s\S]*?)<\/h[1-4]>/i.exec(p), niv = m ? +m[1] : 0, titre = m ? texte(m[2]) : '';
    if (saute && niv && niv <= saute) saute = 0;
    if (saute) continue;
    if (titre && ARGENT.test(titre)) { retire++; saute = niv; continue; }
    const t = texte(p); if (t) out += (out ? '\n' : '') + t;
  }
  out = out.split('\n').filter((l) => !interdit(l)).join('\n');   /* une ligne bancaire égarée ailleurs : retirée aussi */
  return {texte: out.length > maxLen ? out.slice(0, maxLen - 1) + '…' : out, retire};
}
