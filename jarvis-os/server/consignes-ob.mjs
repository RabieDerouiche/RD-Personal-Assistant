/* JARVIS OS 0.171.0 (sa décision du 7/12/2026 : les consignes des agents d'OpenBot se mettent à jour seules) : JARVIS lit l'état laissé
   par la minuterie du kit (`jarvis-os/openbot/consignes.sh`, root, 644 : noms d'agents et heures, jamais le texte), le montre dans
   Équipe et notifie chaque réécriture une fois (« Rien à coller »), et un agent refusé ou introuvable une fois par jour. Lecture seule. */
import fs from 'node:fs';
export const ETAT_CONSIGNES = '/var/lib/jarvis-openbot-consignes/etat.json';
const ETATS = new Set(['a-jour', 'ecrit', 'a-changer', 'introuvable', 'refuse', 'sans-kit']);
export function createConsignesOB({S, save, now = Date.now, push = async () => [], fichier = ETAT_CONSIGNES}) {
  const lire = () => {
    let e; try { e = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch { return null; }
    if (!e || typeof e !== 'object' || !Array.isArray(e.agents)) return null;
    const nom = (x) => String(x || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 30);
    return {maj: +e.maj || 0, agents: e.agents.slice(0, 20).map((a) => ({id: nom(a.id), nom: nom(a.nom), etat: ETATS.has(a.etat) ? a.etat : 'refuse', quand: +a.quand || 0})),
      ecrits: (Array.isArray(e.ecrits) ? e.ecrits : []).slice(0, 10).map((x) => ({quand: +x.quand || 0, noms: (Array.isArray(x.noms) ? x.noms : []).slice(0, 20).map(nom)}))};
  };
  const etat = () => lire() || {absent: true};
  async function tick() {
    const e = lire(); if (!e) return;
    const C = S.consignesOB || (S.consignesOB = {vu: 0, alerte: ''}), d = e.ecrits[0];
    if (d && d.quand > (C.vu || 0)) {
      C.vu = d.quand; save();
      try { await push({title: 'Consignes d’OpenBot mises à jour', body: 'Réécrites : ' + d.noms.join(', ') + '. Rien à coller.', url: '/#voir-versions', tag: 'openbot-consignes'}); } catch { /* rien */ }
    }
    const ko = e.agents.filter((a) => a.etat === 'refuse' || a.etat === 'introuvable'), jour = new Date(now()).toISOString().slice(0, 10);
    if (ko.length && C.alerte !== jour) {
      C.alerte = jour; save();
      try { await push({title: 'Consignes d’OpenBot : un agent pas mis à jour', body: ko.map((a) => a.nom + (a.etat === 'introuvable' ? ' (espace de travail introuvable)' : ' (refusé)')).join(', ') + '. Claude Code s’en occupe à la prochaine mise à jour.', url: '/#voir-versions', tag: 'openbot-consignes'}); } catch { /* rien */ }
    }
  }
  return {etat, tick};
}
