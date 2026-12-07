/* 0.171.0 (sa demande du 6/12/2026 : les réglages MCP sont pénibles, surtout le va-et-vient « je crée l'agent, je crée le connecteur, je
   m'arrête, je crée le jeton, je reviens, je finis le connecteur ») : « Relier un agent », en un passage. OpenBot n'offre aucune API pour
   créer un agent, lui donner sa consigne ou lui brancher un connecteur à en-tête (vérifié dans sa doc le 6/12) : JARVIS prépare donc tout
   d'avance, sur un seul écran et dans l'ordre (réglages, connecteur avec son jeton, consigne), et lui n'a qu'à coller.
   Le catalogue est lu dans les fichiers du kit (`jarvis-os/openbot/`) : la consigne est le texte sous le premier trait « --- », mot pour
   mot ; les réglages, le texte au-dessus, sans le titre. Lecture seule ; un fichier manquant retire seulement l'agent de la liste. */
import fs from 'node:fs'; import path from 'node:path';

/* id, nom dans OpenBot, profil du jeton ('' : aucun connecteur), nom du jeton proposé, fichier du kit */
export const AGENTS = [
  ['assistant', 'Assistant', 'courrier', 'OpenBot', 'openbot/consigne-courrier.md'],
  ['recherche', 'Recherche', 'recherche', 'OpenBot Recherche', 'openbot/bots/recherche.md'],
  ['voyage', 'Voyage', 'recherche', 'OpenBot Voyage', 'openbot/bots/voyage.md'],
  ['sorties', 'Sorties', 'recherche', 'OpenBot Sorties', 'openbot/bots/sorties.md'],
  ['achats', 'Achats', 'recherche', 'OpenBot Achats', 'openbot/bots/achats.md'],
  ['atelier', 'Atelier', '', '', 'openbot/bots/atelier.md'],
  ['conseiller', 'Conseiller', '', '', 'openbot/bots/finances.md'],
].map(([id, nom, profil, jeton, fichier]) => ({id, nom, profil, jeton, fichier}));

export function lireKit(texte) {
  const t = String(texte || '').replace(/\r\n/g, '\n'), i = t.indexOf('\n---\n'); if (i < 0) return null;
  const haut = t.slice(0, i).split('\n'), titre = (haut[0] || '').replace(/^#+\s*/, '').trim();
  return {titre, reglages: haut.slice(1).join('\n').trim(), consigne: t.slice(i + 5).trim()};
}
/* racine : le dossier `jarvis-os` */
export function catalogue(racine) {
  const out = [];
  for (const a of AGENTS) {
    let k = null; try { k = lireKit(fs.readFileSync(path.join(racine, a.fichier), 'utf8')); } catch { k = null; }
    if (k && k.consigne) out.push({id: a.id, nom: a.nom, profil: a.profil, jeton: a.jeton, titre: k.titre, reglages: k.reglages, consigne: k.consigne});
  }
  return out;
}
