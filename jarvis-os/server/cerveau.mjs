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

export function createCerveau({dir, now = () => Date.now(), sain = () => true, parJour = 60, log = () => {}}) {
  const jourDe = (ms) => new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(ms));
  let compte = {jour: '', n: 0};

  /* un chemin de note, fermé : « Dossier/Sous-dossier/Note.md » */
  function chemin(c) {
    const s = typeof c === 'string' ? c.normalize('NFC') : '';
    if (!s || s.length > 200 || /[\\\u0000-\u001f]/.test(s)) throw new Error('Chemin refusé.');
    const segs = s.split('/');
    if (segs.length < 1 || segs.length > PROFONDEUR + 1 || !segs.every((x) => SEG.test(x) && x !== '..' && !/\.$/.test(x.replace(/\.md$/, ''))) || !/\.md$/.test(segs[segs.length - 1]) || segs.slice(0, -1).some((x) => /\.md$/i.test(x)))
      throw new Error('Chemin refusé : une note s’appelle « Dossier/Note.md » (lettres, chiffres, espaces ; trois dossiers au plus ; rien de caché).');
    return segs;
  }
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
  const git = (args) => new Promise((resolve) => {
    const d = new Date(now()).toISOString();
    execFile('git', ['-C', dir, '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', '-c', 'user.name=JARVIS', '-c', 'user.email=jarvis@localhost', ...args],
      {timeout: 20000, maxBuffer: 1 << 20, env: {PATH: process.env.PATH || '/usr/bin:/bin', HOME: dir, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_TERMINAL_PROMPT: '0', GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: d}},
      (err, out) => resolve({ok: !err, out: String(out || '')}));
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
    const notes = toutes().map((c) => { try { const {texte, maj} = texteDe(path.join(dir, c)); const t = /^#\s+(.+)$/m.exec(texte); return {chemin: c, titre: (t ? t[1] : c.split('/').pop().replace(/\.md$/, '')).trim().slice(0, 80), maj, taille: texte.length}; } catch { return null; } }).filter(Boolean);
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
  return {index, lire, chercher, ecrire, deplacer, historique};
}
