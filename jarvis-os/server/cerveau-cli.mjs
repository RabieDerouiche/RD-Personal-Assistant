/* JARVIS OS — le coffre (le second cerveau) : la commande du serveur (0.114.0). Sous l'utilisateur jarvis (sudo -iu jarvis) :
     node server.mjs cerveau etat        combien de notes, le dernier changement, la phrase des copies, la dernière copie dans Drive
     node server.mjs cerveau copie       envoie tout de suite la copie chiffrée du jour dans Drive (celle du jour est remplacée)
     node server.mjs cerveau restaurer <fichier> | --drive [AAAA-MM-JJ] [--forcer]   une copie chiffrée, avec sa phrase (service arrêté)
   Ce qui s'affiche : des comptes et des dates, jamais le texte ni le nom d'une note. L'état du serveur (state.json) n'est que lu. */
import fs from 'node:fs';
import path from 'node:path';
import {createCerveau} from './cerveau.mjs';
import {createCopieCerveau, restaurerCoffre, validerCopieCerveau} from './cerveau-copie.mjs';
import {dechiffrer, lireFichierSur} from './pilotage-local.mjs';
import {outilsCli, quand} from './pilotage-cli.mjs';

export async function cliCerveau({args, DATA, FILE, RD_RACINE, PORT, entree = process.stdin, sortie = process.stdout, now = Date.now}) {
  const {dit, google, enMarche, masque, terminal} = outilsCli({FILE, PORT, entree, sortie});
  const [cmd, ...reste] = args || [], opt = new Set(reste.filter((x) => x.startsWith('--'))), pos = reste.filter((x) => !x.startsWith('--'));
  const DIR = path.join(DATA, 'cerveau'), CLE = path.join(DATA, 'pilotage-cle.json'), C = createCerveau({dir: DIR, now});
  const combien = (n) => n + ' note' + (n > 1 ? 's' : '');
  const USAGE = 'Usage : node server.mjs cerveau etat | copie | restaurer <fichier> | --drive [AAAA-MM-JJ] [--forcer]';
  try {
    if (cmd === 'etat') {
      const n = C.compte(), h = n ? await C.historique(null, 1) : [];
      dit('Coffre : ' + (n ? combien(n) : 'vide'));
      if (h[0]) dit('Dernier changement : ' + quand(Date.parse(h[0].quand)) + '.');
      dit('Phrase des copies chiffrées : ' + (fs.existsSync(CLE) ? 'posée' : 'à poser (pilotage cle)'));
      let s = null; try { s = (JSON.parse(fs.readFileSync(FILE, 'utf8')).sauvegarde || {}).cerveau || null; } catch { s = null; }
      dit('Copie de la nuit dans Drive : ' + (s && s.at ? String(s.nom || '?') + ', le ' + quand(s.at) + (s.error ? ' ; depuis, une erreur : ' + String(s.error).slice(0, 200) : '') : s && s.error ? 'aucune ; erreur : ' + String(s.error).slice(0, 200) : 'aucune encore (elle part chaque nuit vers 3 h, après celle de Pilotage)') + '.');
      try { const G = google(); dit('Google : relié ; écriture des copies dans Drive : ' + ({oui: 'accordée', non: 'non accordée (Réglages, Google, « Reconnecter »)', inconnue: 'pas encore vue (lien d’avant la 0.88.0)'}[G.drive.portee()] || '?') + '.'); }
      catch (e) { dit('Google : ' + e.message); }
      return 0;
    }
    if (cmd === 'copie') {
      if (!C.compte()) { dit('Coffre vide : rien à copier.'); return 1; }
      const G = google();
      const r = await createCopieCerveau({cerveau: C, drive: G.drive, cleFichier: CLE, parent: RD_RACINE, S: {sauvegarde: {}}, save: () => {}, now}).envoyer({remplacer: true});
      dit(r.ok ? 'Copie chiffrée du coffre dans Drive : ' + r.nom + ' (' + combien(r.notes) + ' ; ' + r.copies + ' copie(s) gardée(s), dossier « Sauvegardes JARVIS »' + (r.racine ? ' à la racine de ton Drive' : ' dans RD Assistant') + ').' : 'Copie non envoyée : ' + r.error);
      return r.ok ? 0 : 1;
    }
    if (cmd === 'restaurer') {
      if (!opt.has('--drive') && !pos[0]) { dit(USAGE); return 2; }
      if (!terminal()) return 2;
      let octets, quoi;
      if (opt.has('--drive')) {
        const G = google(), d = await G.drive.dossier('Sauvegardes JARVIS', RD_RACINE), l = await G.drive.lister(d.id, 'cerveau');
        const voulu = pos[0] ? 'cerveau-' + pos[0] + '.jarvis' : l.map((f) => f.name).sort().pop(), f = l.find((x) => x.name === voulu);
        if (!f) { dit('Aucune copie du coffre ' + (pos[0] ? 'du ' + pos[0] + ' ' : '') + 'dans « Sauvegardes JARVIS » (' + l.length + ' copies).'); return 1; }
        octets = await G.drive.lire(f.id); quoi = f.name;
      } else { octets = lireFichierSur(path.resolve(pos[0]), 64 * 1024 * 1024); quoi = path.basename(pos[0]); }
      const r = dechiffrer(octets, {phrase: await masque('Phrase de passe des copies : '), valider: validerCopieCerveau});
      dit('Copie ' + quoi + ' du ' + quand(r.at) + ' : ' + combien(r.store.notes.length) + (r.store.bundle ? ', avec son historique' : ', sans historique') + ', déchiffrée.');
      if (await enMarche()) { dit('Refusé : arrête d’abord JARVIS (sudo systemctl stop jarvis), il écrirait dans le coffre pendant la restauration.'); return 1; }
      let garde = '';
      if (C.compte() || fs.existsSync(path.join(DIR, '.git'))) {
        if (!opt.has('--forcer')) { dit('Le coffre a déjà des notes : --forcer pour le remplacer (il sera gardé à côté, rien n’est effacé).'); return 1; }
        garde = 'cerveau.avant-' + new Date(now()).toISOString().replace(/[-:]/g, '').slice(0, 15); fs.renameSync(DIR, path.join(DATA, garde));
      }
      const x = await restaurerCoffre(C, r.store);
      dit('Restauré : ' + combien(x.notes) + (x.historique ? ', historique complet' : ', historique recommencé (la copie n’en portait pas, ou git a refusé)') + (garde ? ' ; l’ancien coffre est gardé (' + garde + ')' : '') + '. Relance JARVIS : sudo systemctl start jarvis.');
      return 0;
    }
    dit(USAGE);
    return 2;
  } catch (e) { dit('Erreur : ' + String(e && e.message || e).slice(0, 300)); return 1; }
}
