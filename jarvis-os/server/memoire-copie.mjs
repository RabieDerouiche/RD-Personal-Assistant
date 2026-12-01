/* JARVIS OS — la copie chiffrée de la mémoire (Hindsight) dans Drive, chaque nuit (0.128.0). Son choix du 1/12/2026 : « tout passe dans
   Hindsight », le second cerveau est retiré ; or seule la copie de nuit du coffre protégeait ses notes : « un disque perdu, c'est le coffre
   perdu » (29/11) vaut aussi pour la mémoire. Même clé, même chiffrement et même dossier Drive (« Sauvegardes JARVIS ») que la copie de
   Pilotage ; ses fichiers portent leur propre marque (« memoire »), 30 copies gardées. La copie contient chaque souvenir en clair pour lui
   seul (texte, date, document d'origine, étiquettes) : de quoi tout reverser dans une mémoire neuve. Rien n'est lisible sans sa phrase de
   passe. memoire : {pret(), sante(), tout()} (hindsight.mjs) ; drive : {portee(), dossier, lister, envoyer, jeter} (google.mjs). */
import fs from 'node:fs';
import {chiffrer, lireCle, COPIES_GARDEES} from './pilotage-local.mjs';

const NOM = 'Copie chiffrée de la mémoire', MARQUE = 'memoire';
const ymdParis = (ms) => new Intl.DateTimeFormat('fr-CA', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(ms));
export const nomCopieMemoire = (ms) => 'memoire-' + ymdParis(ms) + '.jarvis';
/* ce qu'une copie déchiffrée doit être (pour `dechiffrer(..., {valider})`) */
export function validerCopieMemoire(c) {
  if (!c || c.sorte !== 'memoire' || !Array.isArray(c.souvenirs) || !c.souvenirs.every((x) => x && typeof x.texte === 'string')) throw new Error('Ce fichier n’est pas une copie de la mémoire.');
  return c;
}

export function createCopieMemoire({memoire, drive, cleFichier, parent, banque = 'proprio', S, save, now = Date.now, garder = COPIES_GARDEES}) {
  S.sauvegarde = S.sauvegarde || {};
  const enService = async () => { try { return memoire.pret() && (await memoire.sante()); } catch { return false; } };
  async function envoyer({remplacer = false} = {}) {
    if (!(await enService())) return {ok: false, saute: true, error: 'Mémoire pas en service : rien à copier.'};
    const s = (S.sauvegarde.memoire = S.sauvegarde.memoire || {});
    try {
      const souvenirs = (await memoire.tout({max: 5000})).map((x) => ({id: x.id, texte: x.texte, quand: x.quand, document: x.document, tags: x.tags, type: x.type}));
      if (!souvenirs.length) return {ok: false, saute: true, error: 'Mémoire vide : rien à copier.'};
      const cle = lireCle(cleFichier);
      if (drive.portee() === 'non') throw Object.assign(new Error('portée'), {code: 'portee'});
      const dossier = await drive.dossier('Sauvegardes JARVIS', parent), nom = nomCopieMemoire(now());
      const deja = await drive.lister(dossier.id, MARQUE), duJour = deja.filter((f) => f.name === nom);
      if (!duJour.length || remplacer) {
        await drive.envoyer({dossier: dossier.id, nom, octets: chiffrer({v: 1, sorte: 'memoire', banque, le: new Date(now()).toISOString(), souvenirs}, cle, now()), marque: MARQUE});
        for (const f of duJour) { try { await drive.jeter(f.id); } catch { /* reprise demain */ } }
      }
      const toutes = [...new Set([...deja.map((f) => f.name), nom])].sort(), trop = toutes.slice(0, Math.max(0, toutes.length - garder));
      for (const f of deja.filter((x) => trop.includes(x.name))) { try { await drive.jeter(f.id); } catch { /* reprise demain */ } }
      Object.assign(s, {at: now(), nom, souvenirs: souvenirs.length, error: '', code: '', racine: !!dossier.racine, copies: Math.min(toutes.length, garder)}); save();
      return {ok: true, nom, souvenirs: souvenirs.length, racine: !!dossier.racine, copies: s.copies};
    } catch (e) {
      const portee = e.code === 'portee' || e.code === 'not_granted';
      Object.assign(s, {essai: now(), error: portee ? 'Google refuse à JARVIS l’écriture de ses copies dans Drive : Réglages, Google, « Reconnecter », et coche tout.' : String(e.message || e).slice(0, 240), code: portee ? 'portee' : e.code || ''}); save();
      return {ok: false, error: s.error, code: s.code};
    }
  }
  /* pour la santé du serveur : rien à dire tant que la mémoire n'est pas installée, ni avant la première nuit */
  async function sante() {
    if (!memoire.pret()) return null;
    const s = S.sauvegarde.memoire || {};
    if (!s.at && !s.error) return null;
    if (!fs.existsSync(cleFichier)) return {nom: NOM, ok: false, detail: 'phrase de passe à poser (la même que pour Pilotage).'};
    if (s.code === 'portee' || drive.portee() === 'non') return {nom: NOM, ok: false, detail: 'à relier : Réglages, Google, « Reconnecter » (coche tout), pour que JARVIS écrive ses copies dans Drive.'};
    if (s.error) return {nom: NOM, ok: false, detail: s.error};
    const vieille = now() - s.at > 50 * 3600000;
    return {nom: NOM, ok: !vieille, detail: vieille ? 'pas de copie de la mémoire dans Drive depuis plus de deux jours.' : 'à jour (' + (s.souvenirs || 0) + ' souvenir' + (s.souvenirs > 1 ? 's' : '') + ' ; Drive, « Sauvegardes JARVIS »' + (s.racine ? ', à la racine de ton Drive' : '') + ')'};
  }
  return {envoyer, sante};
}
