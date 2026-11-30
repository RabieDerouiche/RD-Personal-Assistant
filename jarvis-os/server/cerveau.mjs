/* JARVIS OS 0.113.0 : le second cerveau (sa demande du 28/11/2026 : « un second cerveau qui me ressemble, qui me connaît, beaucoup plus
   léger, beaucoup plus facile d'accès, persistant […] principalement pour toi » ; son choix du 29/11 : « Mon serveur », pas de GitHub).
   Un coffre de notes Markdown, lisible tel quel par Obsidian, dans le dossier de données de JARVIS ; chaque écriture est un commit d'un git
   LOCAL (jamais poussé nulle part) : l'historique dit quoi, quand et pourquoi, et tout se défait.
   Sa règle d'or : aucune modification sans sa validation. Elle se fait dans la conversation, AVANT l'appel (l'outil le rappelle) ; ici, les
   filets : un « pourquoi » obligatoire, rien de bancaire ni de mot de passe, un plafond par jour, une notification à chaque écriture
   (server.mjs), et rien n'est jamais effacé (« retirer » = ranger dans Corbeille).
   Le module ne sort jamais du coffre : chemins fermés (pas de « .. », rien de caché, .md seulement, trois dossiers au plus), aucun lien suivi. */
import fs from 'node:fs';
import path from 'node:path';
import {execFile} from 'node:child_process';

const SEG = /^[\p{L}\p{N}][\p{L}\p{N} _'’().,&+-]{0,59}$/u;
const TAILLE = 20000, PROFONDEUR = 3;
const plie = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* un chemin de note, fermé : « Dossier/Sous-dossier/Note.md » */
function chemin(c) {
  const s = typeof c === 'string' ? c.normalize('NFC') : '';
  if (!s || s.length > 200 || /[\\\u0000-\u001f]/.test(s)) throw new Error('Chemin refusé.');
  const segs = s.split('/');
  if (segs.length < 1 || segs.length > PROFONDEUR + 1 || !segs.every((x) => SEG.test(x) && x !== '..' && !/\.$/.test(x.replace(/\.md$/, ''))) || !/\.md$/.test(segs[segs.length - 1]) || segs.slice(0, -1).some((x) => /\.md$/i.test(x)))
    throw new Error('Chemin refusé : une note s’appelle « Dossier/Note.md » (lettres, chiffres, espaces ; trois dossiers au plus ; rien de caché).');
  return segs;
}
/* 0.114.0 : ce que contient une copie du coffre (cerveau-copie.mjs) : toutes les notes et, si git l'a donné, tout l'historique en un paquet.
   Vérifiée en entier avant qu'une restauration n'écrive quoi que ce soit : chemins fermés comme pour une écriture, tailles bornées. */
export const GENRE_COPIE = 'jarvis-cerveau';
const MAX_NOTES = 5000, MAX_PAQUET = 24 * 1024 * 1024;
export function validerCopie(x) {
  if (!x || typeof x !== 'object' || x.genre !== GENRE_COPIE || x.v !== 1 || !Array.isArray(x.notes)) throw new Error('Ce fichier n’est pas une copie du coffre.');
  if (!x.notes.length || x.notes.length > MAX_NOTES) throw new Error('Copie du coffre refusée : ' + (x.notes.length ? 'trop de notes.' : 'aucune note.'));
  const vus = new Set(), notes = x.notes.map((n) => {
    const c = chemin(n && n.chemin).join('/'), t = n && typeof n.texte === 'string' ? n.texte : null;
    if (t === null || Buffer.byteLength(t) > TAILLE * 4 || vus.has(c)) throw new Error('Copie du coffre refusée : note abîmée, démesurée ou en double.');
    vus.add(c); return {chemin: c, texte: t, maj: Number.isFinite(+n.maj) && +n.maj > 0 ? Math.round(+n.maj) : 0};
  });
  const bundle = typeof x.bundle === 'string' && x.bundle.length <= MAX_PAQUET * 1.4 && /^[A-Za-z0-9+/=]*$/.test(x.bundle) ? x.bundle : '';
  return {genre: GENRE_COPIE, v: 1, notes, bundle};
}

/* 0.115.0 : les liens d'une note vers d'autres notes ([[Dossier/Note]], [[Note|un autre nom]]) : le chemin complété de « .md », sans doublon.
   C'est ce qui fait du coffre une toile plutôt qu'une pile de fiches : l'app en tire le graphe et « qui mène à cette note ». */
export function liensDe(texte) {
  const out = [], re = /\[\[([^\]\n]+)\]\]/g; let m;
  while ((m = re.exec(String(texte || ''))) && out.length < 200) { const c = m[1].split('|')[0].split('#')[0].trim().replace(/\.md$/, ''); if (c && !out.includes(c + '.md')) out.push(c + '.md'); }
  return out;
}

export function createCerveau({dir, now = () => Date.now(), sain = () => true, parJour = 60, log = () => {}}) {
  const jourDe = (ms) => new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(ms));
  let compte = {jour: '', n: 0};
  /* 0.116.0 : une chose à la fois. Deux écritures lancées ensemble se disputaient l'index de git : les notes étaient écrites, mais une seule
     ligne d'historique notée, les autres « pourquoi » perdus (vu le 29/11/2026 : six écritures ensemble, un seul commit). Tout ce qui écrit
     dans le coffre ou lit son historique en entier passe par cette file, dans l'ordre d'arrivée ; un refus ne bloque pas la suite. */
  let file = Promise.resolve();
  const chacunSonTour = (f) => (...a) => { const p = file.then(() => f(...a)); file = p.catch(() => {}); return p; };

  /* aucun dossier du chemin n'est un lien ; la note, si elle existe, est un vrai fichier */
  function verifie(segs, creer) {
    let d = dir;
    if (creer) fs.mkdirSync(d, {recursive: true, mode: 0o700});
    for (const x of segs.slice(0, -1)) {
      d = path.join(d, x);
      let st = null; try { st = fs.lstatSync(d); } catch { st = null; }
      if (!st) { if (!creer) throw new Error('Note introuvable.'); fs.mkdirSync(d, {mode: 0o700}); continue; }
      if (!st.isDirectory() || st.isSymbolicLink()) throw new Error('Chemin refusé : ce dossier n’en est pas un.');
    }
    const f = path.join(d, segs[segs.length - 1]);
    let st = null; try { st = fs.lstatSync(f); } catch { st = null; }
    if (st && (!st.isFile() || st.isSymbolicLink())) throw new Error('Chemin refusé : cette note n’est pas un fichier.');
    return {f, existe: !!st};
  }
  /* « brut » (0.114.0) : la sortie en octets, pour le paquet d'historique écrit sur la sortie (aucun fichier à retirer ensuite) */
  const git = (args, {brut = false} = {}) => new Promise((resolve) => {
    const d = new Date(now()).toISOString();
    execFile('git', ['-C', dir, '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', '-c', 'user.name=JARVIS', '-c', 'user.email=jarvis@localhost', ...args],
      {timeout: brut ? 60000 : 20000, maxBuffer: brut ? MAX_PAQUET + (1 << 20) : 1 << 20, encoding: brut ? 'buffer' : 'utf8', env: {PATH: process.env.PATH || '/usr/bin:/bin', HOME: dir, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_TERMINAL_PROMPT: '0', GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: d}},
      (err, out) => resolve(brut ? {ok: !err, out: '', octets: Buffer.isBuffer(out) ? out : Buffer.alloc(0)} : {ok: !err, out: String(out || '')}));
  });
  /* un commit par écriture ; sans git (absent, en panne), l'écriture reste et le dit */
  async function noter(pourquoi) {
    try {
      if (!fs.existsSync(path.join(dir, '.git'))) { const i = await git(['init', '-q']); if (!i.ok) return false; }
      const a = await git(['add', '-A', '--', '.']); if (!a.ok) return false;
      return (await git(['commit', '-q', '--allow-empty-message', '-m', pourquoi])).ok;
    } catch { return false; }
  }
  function plafond() {
    const j = jourDe(now()); if (compte.jour !== j) compte = {jour: j, n: 0};
    if (compte.n >= parJour) throw new Error('Refusé : ' + parJour + ' écritures dans le coffre aujourd’hui, c’est le plafond.');
  }
  const raison = (p) => { const t = String(p || '').replace(/\s+/g, ' ').trim().slice(0, 200); if (t.length < 3) throw new Error('Refusé : dis en une phrase « pourquoi » ce changement (il est noté dans l’historique).'); return t; };

  /* toutes les notes, sans rien suivre de caché ni de lié */
  function toutes() {
    const out = [];
    const va = (d, rel, prof) => {
      let noms = []; try { noms = fs.readdirSync(d, {withFileTypes: true}); } catch { return; }
      for (const n of noms.sort((a, b) => a.name.localeCompare(b.name, 'fr'))) {
        if (n.name.startsWith('.') || n.isSymbolicLink() || !SEG.test(n.name)) continue;
        const r = rel ? rel + '/' + n.name : n.name;
        if (n.isDirectory()) { if (prof < PROFONDEUR) va(path.join(d, n.name), r, prof + 1); }
        else if (n.isFile() && /\.md$/.test(n.name)) out.push(r);
      }
    };
    va(dir, '', 0);
    return out.sort((a, b) => a.localeCompare(b, 'fr'));
  }
  const texteDe = (f) => { const st = fs.statSync(f); if (st.size > TAILLE * 4) throw new Error('Note trop grosse.'); return {texte: fs.readFileSync(f, 'utf8'), maj: Math.round(st.mtimeMs)}; };

  async function index() {
    const notes = toutes().map((c) => { try { const {texte, maj} = texteDe(path.join(dir, c)); const t = /^#\s+(.+)$/m.exec(texte); return {chemin: c, titre: (t ? t[1] : c.split('/').pop().replace(/\.md$/, '')).trim().slice(0, 80), maj, taille: texte.length, liens: liensDe(texte)}; } catch { return null; } }).filter(Boolean);
    return {notes};
  }
  async function lire(c) { const {f, existe} = verifie(chemin(c), false); if (!existe) throw new Error('Note introuvable.'); return {chemin: chemin(c).join('/'), ...texteDe(f)}; }
  async function chercher(q) {
    const m = plie(String(q || '').trim()); if (m.length < 2) return {erreur: 'Donne au moins deux lettres.', resultats: []};
    const resultats = [];
    for (const c of toutes()) {
      if (resultats.length >= 12) break;
      let texte = ''; try { texte = texteDe(path.join(dir, c)).texte; } catch { continue; }
      const l = texte.split('\n').find((x) => plie(x).includes(m));
      if (l !== undefined || plie(c).includes(m)) resultats.push({chemin: c, extrait: String(l !== undefined ? l : texte.split('\n').find((x) => x.trim()) || '').trim().slice(0, 160)});
    }
    return {resultats};
  }
  async function ecrire({chemin: c, contenu, pourquoi} = {}) {
    const segs = chemin(c), p = raison(pourquoi), t = String(contenu == null ? '' : contenu).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ');
    if (!t.trim()) throw new Error('Refusé : une note vide.');
    if (t.length > TAILLE) throw new Error('Refusé : ' + TAILLE + ' caractères au plus par note (coupe-la en deux).');
    if (!sain(t) || !sain(segs.join(' '))) throw new Error('Refusé : rien de bancaire (solde, compte, chiffres d’un crédit), aucun mot de passe ni code dans le coffre.');
    plafond();
    const {f, existe} = verifie(segs, true), avant = existe ? fs.readFileSync(f, 'utf8') : '', corps = t.endsWith('\n') ? t : t + '\n';
    const tmp = f + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, corps, {mode: 0o600, flag: 'wx'}); fs.renameSync(tmp, f);
    fs.chmodSync(f, 0o600); fs.utimesSync(f, now() / 1000, now() / 1000); try { fs.chmodSync(dir, 0o700); } catch { /* déjà à lui */ }
    compte.n++;
    const sac = (x) => { const m = new Map(); for (const l of x.split('\n')) m.set(l, (m.get(l) || 0) + 1); return m; }, A = sac(avant.replace(/\n$/, '')), B = sac(corps.replace(/\n$/, ''));
    let plus = 0, moins = 0; for (const [l, n] of B) plus += Math.max(0, n - (A.get(l) || 0)); if (existe) for (const [l, n] of A) moins += Math.max(0, n - (B.get(l) || 0));
    const historique = await noter(p);
    log('cerveau : ' + (existe ? 'note modifiée' : 'note créée') + ' « ' + segs.join('/') + ' » — ' + p);
    return {ok: true, chemin: segs.join('/'), cree: !existe, lignes: {plus, moins}, historique};
  }
  /* renommer ou ranger ; « retirer » une note = la déplacer dans Corbeille/ : rien n'est jamais effacé */
  async function deplacer({de, vers, pourquoi} = {}) {
    const a = chemin(de), b = chemin(vers), p = raison(pourquoi);
    if (!sain(b.join(' '))) throw new Error('Refusé : rien de bancaire dans le coffre.');
    plafond();
    const src = verifie(a, false); if (!src.existe) throw new Error('Note introuvable.');
    const dst = verifie(b, true); if (dst.existe) throw new Error('Refusé : une note existe déjà à cet endroit.');
    fs.renameSync(src.f, dst.f); compte.n++;
    const historique = await noter(p);
    log('cerveau : note déplacée « ' + a.join('/') + ' » → « ' + b.join('/') + ' » — ' + p);
    return {ok: true, de: a.join('/'), vers: b.join('/'), historique};
  }
  /* les derniers changements (du coffre, ou d'une note) : quand et pourquoi */
  async function historique(c, n = 20) {
    if (!fs.existsSync(path.join(dir, '.git'))) return [];
    const args = ['log', '--format=%aI%x09%s', '-n', String(Math.max(1, Math.min(50, +n || 20)))];
    if (c) args.push('--follow', '--', chemin(c).join('/'));
    const r = await git(args);
    return r.ok ? r.out.split('\n').filter(Boolean).map((l) => { const i = l.indexOf('\t'); return {quand: l.slice(0, i), pourquoi: l.slice(i + 1)}; }) : [];
  }
  const combien = () => toutes().length;   /* le nombre de notes */
  /* 0.114.0 : tout le coffre pour la copie chiffrée de la nuit : les notes (Corbeille comprise) et l'historique git en un paquet (« bundle »),
     lu sur la sortie de git : rien n'est écrit ni retiré dans le coffre. Sans git, ou paquet démesuré : les notes seules. null si le coffre est vide. */
  async function instantane() {
    const notes = toutes().map((c) => { try { const {texte, maj} = texteDe(path.join(dir, c)); return {chemin: c, texte, maj}; } catch { return null; } }).filter(Boolean);
    if (!notes.length) return null;
    let bundle = '';
    if (fs.existsSync(path.join(dir, '.git'))) { const b = await git(['bundle', 'create', '-', '--all'], {brut: true}); if (b.ok && b.octets.length && b.octets.length <= MAX_PAQUET) bundle = b.octets.toString('base64'); }
    return {genre: GENRE_COPIE, v: 1, notes, bundle};
  }
  /* 0.114.0 : remettre une copie dans un coffre VIDE (la commande « cerveau restaurer » range d'abord l'ancien à côté). L'historique revient du
     paquet quand l'appelant l'a posé dans un fichier (« paquet » : restaurerCoffre de cerveau-copie.mjs, qui le retire ensuite ; ce module-ci
     n'efface jamais rien) et que git l'accepte ; les notes de la copie font foi dans tous les cas (réécrites si elles diffèrent). */
  async function restaurer(x, {paquet = ''} = {}) {
    const c = validerCopie(x);
    if (toutes().length || fs.existsSync(path.join(dir, '.git'))) throw new Error('Refusé : le coffre n’est pas vide (rien n’est changé).');
    fs.mkdirSync(dir, {recursive: true, mode: 0o700}); fs.chmodSync(dir, 0o700);
    let hist = false;
    if (c.bundle && paquet) {
      try {
        if ((await git(['init', '-q'])).ok) {
          const refs = (await git(['fetch', '-q', path.resolve(paquet), '+refs/heads/*:refs/copie/*'])).ok ? (await git(['for-each-ref', '--format=%(refname)', 'refs/copie'])).out.split('\n').filter(Boolean) : [];
          if (refs.length) { hist = (await git(['reset', '-q', '--hard', refs[0]])).ok; for (const r of refs) await git(['update-ref', '-d', r]); }
        }
      } catch { hist = false; }
    }
    let ecrites = 0;
    for (const n of c.notes) {
      const {f, existe} = verifie(chemin(n.chemin), true);
      if (!existe || fs.readFileSync(f, 'utf8') !== n.texte) { const tmp = f + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, n.texte, {mode: 0o600, flag: 'wx'}); fs.renameSync(tmp, f); ecrites++; }
      fs.chmodSync(f, 0o600); if (n.maj) fs.utimesSync(f, n.maj / 1000, n.maj / 1000);
    }
    const durcir = (d) => { for (const e of fs.readdirSync(d, {withFileTypes: true})) { if (e.name.startsWith('.') || e.isSymbolicLink() || !e.isDirectory()) continue; fs.chmodSync(path.join(d, e.name), 0o700); durcir(path.join(d, e.name)); } };
    durcir(dir);
    if (!hist || ecrites) await noter('Restauré depuis une copie chiffrée (' + c.notes.length + ' note' + (c.notes.length > 1 ? 's' : '') + ')' + (hist ? '' : ', sans son historique'));
    log('cerveau : coffre restauré depuis une copie (' + c.notes.length + ' notes, historique ' + (hist ? 'complet' : 'recommencé') + ')');
    return {ok: true, notes: c.notes.length, historique: hist};
  }
  /* 0.121.0 (sa remarque du 30/11/2026 : « c'est pour être utilisé et exploité efficacement selon le besoin, pas juste pour alimenter une
     base que personne n'utilise ») : les notes qui recoupent une question, pour le Claude de JARVIS. Lecture seule, sans IA : les mots de la
     question (trois lettres au moins, hors mots-outils, ramenés à leur début pour ignorer pluriels et conjugaisons) comptent triple dans un titre, simple dans
     le texte ; il en faut deux points ; trois notes au plus, 900 signes chacune ; jamais la Corbeille ni le plan (« Accueil.md »). */
  const CREUX = new Set(['avec', 'pour', 'dans', 'sans', 'sous', 'vers', 'chez', 'mais', 'donc', 'alors', 'quoi', 'quel', 'quelle', 'quels', 'quelles', 'comment', 'pourquoi', 'quand', 'est-ce', 'cette', 'cela', 'tout', 'tous', 'toute', 'toutes', 'plus', 'moins', 'tres', 'bien', 'faire', 'fait', 'fais', 'font', 'veux', 'peux', 'peut', 'dois', 'faut', 'suis', 'sont', 'etre', 'avoir', 'moi', 'mes', 'mon', 'nous', 'vous', 'elle', 'elles', 'leur', 'leurs', 'aussi', 'encore', 'deja', 'jarvis', 'stp', 'merci', 'liee',
    /* 0.121.0 : les mots de trois lettres comptent (un sigle : QCM, CRA), sauf les mots-outils */
    'les', 'des', 'une', 'pas', 'par', 'sur', 'que', 'qui', 'est', 'tes', 'ses', 'son', 'ton', 'nos', 'vos', 'aux', 'ces', 'cet', 'ete', 'toi', 'lui', 'eux', 'ils', 'oui', 'non', 'bon', 'peu', 'car', 'ont', 'ait', 'fut', 'ici', 'tot', 'via', 'the', 'and', 'for', 'quel', 'cest', 'rappelle', 'dis']);
  const racines = (t) => new Set(plie(t).replace(/\[\[[^\]]*\]\]/g, ' ').split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !CREUX.has(w)).map((w) => (w.length > 5 ? w.slice(0, 5) : w)));
  async function pertinentes(question, n = 3) {
    const q = [...racines(String(question || '').slice(0, 2000))]; if (!q.length) return [];
    const out = [];
    for (const c of toutes()) {
      if (/^Corbeille\//.test(c) || c === 'Accueil.md') continue;
      let texte = ''; try { texte = texteDe(path.join(dir, c)).texte; } catch { continue; }
      const t = /^#\s+(.+)$/m.exec(texte), titre = t ? t[1].trim() : c.split('/').pop().replace(/\.md$/, ''), rt = racines(titre + ' ' + c.replace(/\.md$/, '')), rx = racines(texte);
      const score = q.reduce((sc, w) => sc + (rt.has(w) ? 3 : rx.has(w) ? 1 : 0), 0); if (score < 2) continue;
      const corps = texte.replace(/^#\s+.+$/m, '').replace(/\n{3,}/g, '\n\n').trim();
      out.push({chemin: c, titre, score, texte: corps.length > 900 ? corps.slice(0, 900).trimEnd() + '…' : corps});
    }
    /* une note qui ne recoupe qu'un mot banal est écartée quand une autre répond nettement mieux (la moitié du meilleur score, ou moins) */
    const best = out.reduce((m, x) => Math.max(m, x.score), 0);
    return out.filter((x) => x.score > best * 0.5).sort((a, b) => b.score - a.score || (a.chemin < b.chemin ? -1 : 1)).slice(0, Math.max(1, Math.min(5, n))).map(({score, ...x}) => x);
  }
  return {index, lire, chercher, pertinentes, ecrire: chacunSonTour(ecrire), deplacer: chacunSonTour(deplacer), historique, compte: combien, instantane: chacunSonTour(instantane), restaurer: chacunSonTour(restaurer), liensDe};
}
