/* 0.134.0 (sa demande du 2/12/2026 : « à chaque fois qu'il y a un email, il devrait automatiquement voir si ça a un impact sur quelque chose qu'on a
   dans JARVIS et refléter cet impact » ; « si on check les emails toutes les 5 minutes, il faut que les mises à jour soient toutes les 5 minutes »).
   Avant : le Radar lisait ses mails une fois par jour (6 h 50 : un abonnement nouveau ou résilié n'apparaissait que le lendemain), les commandes
   et les initiatives toutes les 15 minutes, chacune de son côté. Le guetteur fait UNE recherche Gmail légère toutes les 5 minutes (identifiants
   des fils et leur historyId seulement, aucun contenu) ; dès qu'un fil est nouveau ou a bougé, il réveille chaque module qui lit les mails
   (Radar, commandes, initiatives) : chacun relit alors ses mails récents avec ses propres règles (fils déjà lus et inchangés sautés). Sans mail
   nouveau, rien n'est relu. Le premier tour après le démarrage réveille les modules une fois (rattrapage). Une erreur de Gmail ou d'un module
   n'arrête ni le guetteur ni les autres modules. Aucun outil MCP, rien n'est écrit dans Gmail. */
const REQUETE = 'newer_than:2d -in:sent -in:drafts -in:spam -in:trash';

/* 0.182.0 : `premiers` : des modules relus avant les autres (le courrier : un « Immédiat » n'attend pas la lecture du Radar) */
export function createGuetteur({gmail, modules: suivants = [], premiers = [], now = Date.now, log = () => {}, periode = 5 * 60e3, n = 30}) {
  const modules = [...premiers, ...suivants];
  let dernier = 0, signature = null, occupe = null;
  const E = {tours: 0, reveils: 0, nouveaux: 0, erreur: '', erreurLe: 0, dernierTour: 0, dernierReveil: 0};
  const sig = (fils) => fils.map((t) => String(t.id) + ':' + String(t.historyId || '')).sort();
  async function reveiller(raison) {
    E.reveils++; E.dernierReveil = now();
    for (const m of modules) {
      try { await m.lire(); } catch (e) { log('guetteur : ' + m.nom + ' n’a pas pu relire (' + String((e && e.message) || e).slice(0, 160) + ')'); }
    }
    log('guetteur : ' + raison + ' : ' + modules.map((m) => m.nom).join(', ') + ' relus');
  }
  async function tour() {
    if (!gmail.lie()) return;
    E.tours++; E.dernierTour = now();
    let fils;
    try { const r = await gmail.chercher(REQUETE, n); fils = (r && r.threads) || []; E.erreur = ''; }
    catch (e) { E.erreur = String((e && e.message) || e).slice(0, 200); E.erreurLe = now(); return; }
    const s = sig(fils);
    if (signature === null) { signature = new Set(s); await reveiller('premier tour'); return; }
    const neufs = s.filter((x) => !signature.has(x));
    signature = new Set(s);
    if (!neufs.length) return;
    E.nouveaux += neufs.length;
    await reveiller(neufs.length + ' fil' + (neufs.length > 1 ? 's' : '') + ' nouveau' + (neufs.length > 1 ? 'x' : '') + ' ou modifié' + (neufs.length > 1 ? 's' : ''));
  }
  function tic() {
    if (occupe || now() - dernier < periode) return occupe;
    dernier = now();
    occupe = tour().catch((e) => log('guetteur : tour impossible (' + String((e && e.message) || e).slice(0, 160) + ')')).finally(() => { occupe = null; });
    return occupe;
  }
  const etat = () => ({...E, periode});
  return {tic, etat, attendre: () => occupe || Promise.resolve()};
}
