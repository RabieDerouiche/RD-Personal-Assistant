/* 0.190.0 : le ménage de Pilotage, fait par la commande du serveur (pilotage-cli.mjs, « menage »), jamais par un agent.
   Un plan (fichier JSON du serveur, jamais dans le dépôt : il nomme des lignes de son classeur) liste des actions :
     {onglet, ligne, attendu, statut, note?}     fermer une ligne : son Statut passe à « Annulé » ou « Fait » ; la note s'ajoute à la Réponse
     {onglet, ligne | lignes: 'toutes', archiver: true, attendu?}   copier la ligne dans l'onglet « Archives », puis la vider sur place
   Rien n'est supprimé et aucun numéro de ligne ne bouge. Tout ou rien : un seul refus, et rien n'est appliqué.
   Pourquoi ces limites (relevé du 8/12/2026) :
   - fermer, c'est « Annulé » ou « Fait » : « Clos » n'est pas reconnu par les rappels (notify.mjs), ni par la page ;
   - le Canal ne se vide jamais : la page y relit les lignes « Reprise » pour ne pas reprendre deux fois la même demande ;
   - Faits, État, Sources et Expéditeurs sont lus par libellé ou par nom de bot (sonnettes, « Grok Bot arrêté le », sites connus,
     expéditeurs surveillés) : ils ne se nettoient pas ici ;
   - « À toi » est calculé. */
const plat = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const pleine = (r) => Array.isArray(r) && r.some((x) => String(x ?? '') !== '');
export const STATUTS = ['Annulé', 'Fait'];
export const ONGLETS_STATUT = ['Canal', 'Échéances', 'Tâches', 'Dossiers'];
export const ONGLETS_ARCHIVE = ['Autonomie', 'Routines', 'Textes des routines'];
export const ARCHIVES = 'Archives';
const ENTETE_ARCHIVES = ['Archivé le', 'Onglet', 'Ligne', 'Contenu'];
const CLOS = new Set(['fait', 'faite', 'annule', 'annulee']);
const MAX_ACTIONS = 500, MAX_NOTE = 200, MAX_COLONNES = 52;

/* prépare le ménage sans rien changer : {refus: [phrases sans contenu], compte: {onglet: {statut, deja, archive}}, appliquer()} */
export function menage(store, plan, {le = ''} = {}) {
  const refus = [], compte = {}, faire = [];
  const actions = plan && Array.isArray(plan.actions) ? plan.actions : null, jour = String((plan && plan.le) || le || '').slice(0, 10);
  if (!actions || actions.length > MAX_ACTIONS) return {refus: ['Plan mal formé : il faut {"actions": [...]}, ' + MAX_ACTIONS + ' actions au plus.'], compte, appliquer: () => { throw new Error('Plan refusé : rien n’est appliqué.'); }};
  const K = (o) => (compte[o] = compte[o] || {statut: 0, deja: 0, archive: 0});
  const prises = new Set();
  actions.forEach((a, n) => {
    const ici = (t) => refus.push('Action ' + (n + 1) + (a && typeof a.onglet === 'string' ? ' (' + a.onglet.slice(0, 40) + (Number.isInteger(a.ligne) ? ', ligne ' + a.ligne : '') + ')' : '') + ' : ' + t);
    if (!a || typeof a !== 'object' || typeof a.onglet !== 'string') return ici('mal formée.');
    const fermer = a.statut !== undefined, archiver = a.archiver === true, o = a.onglet;
    if (fermer === archiver) return ici('il faut « statut » ou « archiver », l’un des deux.');
    if (!Object.hasOwn(store.onglets, o)) return ici('onglet absent du magasin.');
    if (fermer && !ONGLETS_STATUT.includes(o)) return ici('cet onglet ne se ferme pas par le ménage.');
    if (archiver && !ONGLETS_ARCHIVE.includes(o)) return ici('cet onglet ne s’archive pas par le ménage (lu par le code, calculé, ou relu par la page).');
    const rows = store.onglets[o], attendu = plat(a.attendu);
    let lignes;
    if (a.lignes !== undefined) {
      if (a.lignes !== 'toutes' || !archiver) return ici('« lignes » : seulement "toutes", et pour archiver.');
      lignes = rows.map((r, i) => (i > 0 && pleine(r) ? i + 1 : 0)).filter(Boolean);
    } else {
      if (!Number.isInteger(a.ligne) || a.ligne < 2) return ici('« ligne » : un numéro à partir de 2 (la ligne 1 est l’en-tête).');
      if (!pleine(rows[a.ligne - 1])) { if (archiver) return; return ici('ligne vide ou absente.'); }   /* déjà archivée : rien à refaire */
      lignes = [a.ligne];
    }
    if (fermer) {
      if (!STATUTS.includes(a.statut)) return ici('statut refusé : ' + STATUTS.map((s) => '« ' + s + ' »').join(' ou ') + ' (reconnus par tous les lecteurs).');
      if (attendu.length < 3) return ici('« attendu » : au moins trois lettres de la ligne, pour ne pas fermer la mauvaise.');
      if (a.note !== undefined && (typeof a.note !== 'string' || a.note.length > MAX_NOTE)) return ici('« note » : ' + MAX_NOTE + ' caractères au plus.');
    }
    const hd = (rows[0] || []).map(plat), iS = hd.findIndex((h) => h.startsWith('statut')), iR = hd.findIndex((h) => h.startsWith('reponse'));
    if (fermer && iS < 0) return ici('pas de colonne Statut.');
    for (const l of lignes) {
      const r = rows[l - 1], cle = o + '\u0001' + l;
      if (attendu && !plat(r.join(' \u0001 ')).includes(attendu)) return ici('le texte attendu n’est pas dans la ligne' + (lignes.length > 1 ? ' ' + l : '') + ' : elle a peut-être bougé.');
      if (prises.has(cle)) return ici('ligne déjà prise par une autre action.');
      if (archiver && r.length + 3 > MAX_COLONNES) return ici('ligne trop large pour l’archive.');
    }
    for (const l of lignes) {
      prises.add(o + '\u0001' + l);
      if (archiver) { K(o).archive++; faire.push({o, l, archiver: true}); continue; }
      if (CLOS.has(plat(rows[l - 1][iS]).split(/[\s:(]/)[0])) { K(o).deja++; continue; }
      K(o).statut++; faire.push({o, l, iS, iR, statut: a.statut, note: a.note ? a.note.trim() : ''});
    }
  });
  function appliquer() {
    if (refus.length) throw new Error('Plan refusé (' + refus.length + ') : rien n’est appliqué.');
    for (const f of faire) {
      const rows = store.onglets[f.o], r = rows[f.l - 1];
      if (f.archiver) {
        if (!Object.hasOwn(store.onglets, ARCHIVES)) { store.onglets[ARCHIVES] = [ENTETE_ARCHIVES.slice()]; if (Array.isArray(store.ordre) && !store.ordre.includes(ARCHIVES)) store.ordre.push(ARCHIVES); }
        store.onglets[ARCHIVES].push([jour, f.o, String(f.l), ...r.map((x) => String(x ?? ''))]);
        rows[f.l - 1] = [];
        continue;
      }
      while (r.length <= Math.max(f.iS, f.note && f.iR >= 0 ? f.iR : 0)) r.push('');
      r[f.iS] = f.statut;
      if (f.note && f.iR >= 0) r[f.iR] = (r[f.iR] ? r[f.iR] + ' | ' : '') + f.note;
    }
    faire.length = 0;
  }
  return {refus, compte, appliquer};
}
