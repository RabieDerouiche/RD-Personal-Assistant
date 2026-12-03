/* JARVIS OS — le suivi officiel des colis de La Poste (Colissimo, Chronopost, lettre suivie) (0.153.0, 3/12/2026 ; plan « Nod + outils » du
   3/12 : « colis par l'API officielle La Poste, pas par Nod »). API « Suivi v2 » (gratuite, clé personnelle créée par lui sur developer.laposte.fr) :
   GET https://api.laposte.fr/suivi/v2/idships/<numéro>?lang=fr_FR, clé dans l'en-tête X-Okapi-Key (vérifié le 3/12 : 401 « UNAUTHORIZED » sans).
   Forme de la réponse : `shipment.event[]` ({code, label, date}), `shipment.isFinal`, `shipment.product` (lue dans une bibliothèque publique
   qui l'emploie : la page de documentation se construit en JavaScript et n'a pas pu être lue).
   Les garde-fous, tous ici :
   - le numéro : 11 à 15 lettres majuscules ou chiffres, vérifié AVANT l'appel (il vient d'un mail : jamais une adresse composée avec autre chose) ;
   - un seul hôte, écrit ici ; aucune redirection suivie ; 10 s au plus ; 200 Ko lus au plus ; 60 appels par heure au plus ;
   - la clé vient de l'environnement (fichier root 600 posé par jarvis-os/laposte/cle.sh, tapée par lui), jamais du dépôt ni d'une réponse ;
   - ce que l'API rend est une donnée : codes vérifiés, libellés nettoyés et coupés, jamais donnés à une IA. */
const HOTE = 'https://api.laposte.fr/suivi/v2/idships/';
const TXT = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const NUMERO_LP = /^[A-Z0-9]{11,15}$/;

export function createLaPoste({cle = '', fetch: f = globalThis.fetch, now = Date.now, delai = 10000, parHeure = 60} = {}) {
  let fen = [];
  const refus = (status, raison) => ({ok: false, status, raison});
  async function suivre(numero) {
    if (!cle) return refus(503, 'Le suivi La Poste n’est pas configuré (pas de clé).');
    const n = typeof numero === 'string' ? numero : '';
    if (!NUMERO_LP.test(n)) return refus(400, 'Numéro de suivi invalide.');
    const t = now(); fen = fen.filter((x) => t - x < 3600000);
    if (fen.length >= parHeure) return refus(429, 'Limite d’appels à La Poste atteinte pour cette heure.');
    fen.push(t);
    let r, texte;
    try {
      r = await f(HOTE + n + '?lang=fr_FR', {method: 'GET', redirect: 'error', headers: {'X-Okapi-Key': cle, Accept: 'application/json'}, signal: AbortSignal.timeout(delai)});
      texte = (await r.text()).slice(0, 200000);
    } catch { return refus(502, 'La Poste injoignable.'); }
    if (r.status === 401 || r.status === 403) return refus(502, 'La Poste refuse la clé de JARVIS.');
    if (r.status === 404) return refus(404, 'Numéro inconnu de La Poste.');
    if (r.status === 429) return refus(429, 'La Poste limite les appels.');
    let j = null; try { j = JSON.parse(texte); } catch { j = null; }
    if (!r.ok && r.status !== 207) return refus(502, 'La Poste a répondu ' + r.status + '.');
    const s = j && j.shipment && typeof j.shipment === 'object' ? j.shipment : null;
    if (!s) return refus(502, 'Réponse de La Poste illisible.');
    const evenements = (Array.isArray(s.event) ? s.event : []).slice(0, 60).map((e) => ({code: String((e && e.code) || ''), libelle: TXT(e && e.label, 120), date: Date.parse(String((e && e.date) || ''))}))
      .filter((e) => /^[A-Z]{2}\d$/.test(e.code) && Number.isFinite(e.date)).sort((a, b) => a.date - b.date);
    return {ok: true, numero: n, final: s.isFinal === true, produit: TXT(s.product, 30), evenements};
  }
  return {pret: () => !!cle, suivre};
}
