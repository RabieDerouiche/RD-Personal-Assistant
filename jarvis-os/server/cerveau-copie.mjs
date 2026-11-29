/* JARVIS OS — la copie chiffrée du coffre (le second cerveau) dans Drive, chaque nuit (0.114.0 ; son choix du 29/11/2026 : « Copie de nuit »,
   après « un disque perdu, c'est le coffre perdu »). Même clé, même chiffrement et même dossier Drive (« Sauvegardes JARVIS ») que la copie de
   Pilotage (pilotage-local.mjs) ; les fichiers du coffre portent leur propre marque (« cerveau ») : les deux séries ne se voient pas, chacune
   garde ses 30 copies. La copie contient toutes les notes (Corbeille comprise) et tout l'historique git du coffre (un paquet « bundle », lu sur la sortie de git).
   Rien n'est lisible sans sa phrase de passe ; le coffre lui-même ne quitte jamais le serveur en clair, et jamais vers GitHub.
   drive : {portee(), dossier(nom, parent), lister(id, marque), envoyer({dossier, nom, octets, marque}), jeter(id)} (google.mjs). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {chiffrer, lireCle, COPIES_GARDEES} from './pilotage-local.mjs';
import {validerCopie} from './cerveau.mjs';

export const validerCopieCerveau = validerCopie;
const NOM = 'Copie chiffrée du coffre', MARQUE = 'cerveau';
const ymdParis = (ms) => new Intl.DateTimeFormat('fr-CA', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(ms));
export const nomCopieCerveau = (ms) => 'cerveau-' + ymdParis(ms) + '.jarvis';

/* remettre une copie déchiffrée dans un coffre vide : le paquet d'historique est posé un instant dans un dossier à part (700, hors du coffre),
   donné à cerveau.restaurer, puis retiré ici (le module du coffre, lui, n'efface jamais rien) */
export async function restaurerCoffre(cerveau, copie) {
  const c = validerCopie(copie); let d = '';
  try {
    if (c.bundle) { d = fs.mkdtempSync(path.join(os.tmpdir(), 'jarvis-coffre-')); fs.writeFileSync(path.join(d, 'copie.bundle'), Buffer.from(c.bundle, 'base64'), {mode: 0o600}); }
    return await cerveau.restaurer(c, {paquet: d ? path.join(d, 'copie.bundle') : ''});
  } finally { if (d) fs.rmSync(d, {recursive: true, force: true}); }
}

export function createCopieCerveau({cerveau, drive, cleFichier, parent, S, save, now = Date.now, garder = COPIES_GARDEES}) {
  S.sauvegarde = S.sauvegarde || {};
  /* une copie par jour ; « remplacer » (la commande « cerveau copie ») refait celle du jour : la neuve d'abord, l'ancienne à la corbeille ensuite */
  async function envoyer({remplacer = false} = {}) {
    if (!cerveau.compte()) return {ok: false, saute: true, error: 'Coffre vide : rien à copier.'};
    const s = (S.sauvegarde.cerveau = S.sauvegarde.cerveau || {});
    try {
      const cle = lireCle(cleFichier);
      if (drive.portee() === 'non') throw Object.assign(new Error('portée'), {code: 'portee'});
      const dossier = await drive.dossier('Sauvegardes JARVIS', parent), nom = nomCopieCerveau(now());
      const deja = await drive.lister(dossier.id, MARQUE), duJour = deja.filter((f) => f.name === nom);
      let notes = s.notes || 0;
      if (!duJour.length || remplacer) {
        const x = await cerveau.instantane(); if (!x) throw new Error('Coffre vide : rien à copier.');
        await drive.envoyer({dossier: dossier.id, nom, octets: chiffrer(x, cle, now()), marque: MARQUE});
        for (const f of duJour) { try { await drive.jeter(f.id); } catch { /* reprise demain */ } }
        notes = x.notes.length;
      }
      const toutes = [...new Set([...deja.map((f) => f.name), nom])].sort(), trop = toutes.slice(0, Math.max(0, toutes.length - garder));
      for (const f of deja.filter((x) => trop.includes(x.name))) { try { await drive.jeter(f.id); } catch { /* reprise demain */ } }
      Object.assign(s, {at: now(), nom, notes, error: '', code: '', racine: !!dossier.racine, copies: Math.min(toutes.length, garder)}); save();
      return {ok: true, nom, notes, racine: !!dossier.racine, copies: s.copies};
    } catch (e) {
      const portee = e.code === 'portee' || e.code === 'not_granted';   /* Google refuse l'écriture : drive.file pas accordée */
      Object.assign(s, {essai: now(), error: portee ? 'Google refuse à JARVIS l’écriture de ses copies dans Drive : Réglages, Google, « Reconnecter », et coche tout.' : String(e.message || e).slice(0, 240), code: portee ? 'portee' : e.code || ''}); save();
      return {ok: false, error: s.error, code: s.code};
    }
  }
  /* pour la santé du serveur : rien à dire tant que le coffre est vide, ni avant la première nuit */
  async function sante() {
    if (!cerveau.compte()) return null;
    const s = S.sauvegarde.cerveau || {};
    if (!fs.existsSync(cleFichier)) return {nom: NOM, ok: false, detail: 'phrase de passe à poser : dans Termius, « sudo -iu jarvis node /opt/rd/jarvis-os/server/server.mjs pilotage cle » (la même que pour Pilotage).'};
    if (s.code === 'portee' || drive.portee() === 'non') return {nom: NOM, ok: false, detail: 'à relier : Réglages, Google, « Reconnecter » (coche tout), pour que JARVIS écrive ses copies dans Drive.'};
    if (s.error) return {nom: NOM, ok: false, detail: s.error};
    if (!s.at) return null;
    const vieille = now() - s.at > 50 * 3600000;
    return {nom: NOM, ok: !vieille, detail: vieille ? 'pas de copie du coffre dans Drive depuis plus de deux jours.' : 'à jour (' + (s.notes || 0) + ' note' + (s.notes > 1 ? 's' : '') + ' ; Drive, « Sauvegardes JARVIS »' + (s.racine ? ', à la racine de ton Drive' : '') + ')'};
  }
  return {envoyer, sante};
}
