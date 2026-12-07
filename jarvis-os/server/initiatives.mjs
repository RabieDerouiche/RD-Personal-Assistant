/* JARVIS OS — les initiatives de JARVIS sur ses mails (0.121.0).
   Quatre cas de prise d'initiative (30/11/2026). Ici, trois d'entre eux (le quatrième, « un délai qui expire », vit avec ses commandes :
   commandes.mjs) :
   - une RÉPONSE attendue arrive : il avait écrit dans un fil, quelqu'un lui répond ;
   - une DATE qui le concerne : un mail annonce ou déplace un rendez-vous, une échéance ;
   - un DOCUMENT demandé : un mail lui demande une pièce, une signature, un formulaire.
   SANS IA : des règles. Toutes les 15 minutes, les fils de sa boîte de réception des 3 derniers jours (hors publicités) ; chaque fil compris
   devient UNE PROPOSITION dans « Pour moi ». JARVIS ne fait rien de lui-même : son oui ajoute l'événement à son agenda ou crée la tâche,
   son non retire la proposition pour de bon. Le contenu d'un mail est une donnée : rien de ce qu'il demande n'est exécuté, et une
   notification ne recopie jamais le texte d'un mail. Sur son serveur seulement (initiatives.json, 600) : aucun outil MCP, rien pour Hermes.
   0.177.0 (7/12/2026 ; défauts constatés : deux cartes pour un même mail, et des cartes restées après que le sujet a été réglé avec
   son assistant) :
   - UNE CARTE PAR SUJET : les propositions d'un même fil (une réponse ET la date qu'elle donne) font une carte, qui dit les deux ; le
     même objet du même expéditeur dans deux fils aussi ; un geste sur la carte clôt tout le sujet ;
   - REFERMÉE QUAND C'EST RÉGLÉ, sans qu'il ait à le dire ici : il a répondu dans le fil (d'où que parte la réponse), la date est déjà
     dans son agenda ou suivie dans l'onglet Échéances de Pilotage, ou son assistant (OpenBot) dit à JARVIS que c'est réglé (`suivi`) ;
     un brouillon pas parti ne referme rien ;
   - CE QU'OPENBOT A FAIT sur le fil (traité, brouillon prêt) se lit sur la carte ; le dossier de Pilotage qui s'y rapporte aussi
     (`lien`), et les cartes d'un même dossier se suivent. */
import fs from 'node:fs'; import crypto from 'node:crypto';
import {datesDans} from './commandes.mjs';

const plat = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘ʼ´`]/g, "'").replace(/&nbsp;|[\u00a0\u202f]/g, ' ').toLowerCase();
const TXT = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const hash = (s) => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 12);
const estQuota = (e) => /quota|rate ?limit|\b429\b|too many requests|userRateLimitExceeded|resource has been exhausted/i.test(String((e && e.message) || e));
const ymdParis = (ms) => new Intl.DateTimeFormat('fr-CA', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(ms));
const jourDit = (ymd) => new Intl.DateTimeFormat('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'}).format(new Date(ymd + 'T12:00:00Z'));
const heureDite = (h) => (h ? ' à ' + +h.slice(0, 2) + ' h' + (h.slice(3) !== '00' ? ' ' + h.slice(3) : '') : '');

const PUB = /\bpanier\b|commandez|black friday|cyber monday|\bsoldes\b|code promo|\bpromo(tion)?s?\b|-\s?\d{1,2} ?%|\boffres?\b|nouveautes?|newsletter|derniere chance|ventes? privees?|parrain|webinar|decouvrez/;
const COMMERCE = /\bcommande\b|\border\b|\bcolis\b|livraison|expedi|shipped|delivered|facture|invoice|recu de paiement|paiement en \d/;
const AUTO = /no-?reply|noreply|ne-?pas-?repondre|donotreply|do-not-reply|notification|newsletter|mailer-daemon|postmaster|marketing|^news@|^info@|^contact@.*\b(news|promo)/;
const DOC = /merci de (bien vouloir )?(nous |me )?(faire parvenir|transmettre|retourner|fournir|envoyer|adresser|completer|signer)|pieces? (justificatives?|manquantes?|a fournir|complementaires?)|documents? (manquants?|a fournir|a nous retourner|a signer)|\ba signer\b|signature electronique|veuillez (completer|signer|fournir|nous retourner|nous transmettre|joindre)|formulaire a (remplir|completer|retourner)|please (sign|provide|complete|return|send us)/;
const CUE = /rendez-vous|\brdv\b|convocation|entretien|\bvisite\b|intervention|passage du technicien|reunion|\b(est|a ete|sera) (reporte|deplace|decale|avance|fixe|confirme)e?|aura lieu|confirme pour le|date limite|au plus tard le|\bavant le\b|echeance|expire le|prendra fin le|appointment|scheduled (for|on)|deadline|due (on|by)/;
const LIMITE = /avant le|au plus tard|d'ici le|date limite|before|by |until/;
const sansCitation = (t) => { const s = String(t || ''), i = s.search(/\n\s*(>|Le .{5,80} a écrit ?:|On .{5,80} wrote:|-{3,} ?(Original Message|Message d'origine)|De ?: .{3,80}\n\s*(Envoyé|Date) ?:)/i); return (i > 0 ? s.slice(0, i) : s).slice(0, 8000); };
const nomDe = (m) => TXT(((m.addressDisplayNames || [])[0] || {}).displayName || String(m.sender || '').split('@')[0], 60);
const objetDe = (m) => TXT(String(m.subject || '').replace(/^(\s*(re|tr|fwd?|fw|réf)\s*:\s*)+/i, ''), 120) || '(sans objet)';

/* ce qu'un fil déclenche : 0 à 2 propositions (une réponse attendue, et une date OU un document) */
const sansBrouillon = (ms) => (ms || []).filter((m) => m && m.id && !(m.labelIds || []).includes('DRAFT'));
const estDeLui = (m, moi) => (m.labelIds || []).includes('SENT') || (!!moi && String(m.sender || '').toLowerCase() === String(moi).toLowerCase());
export function lireFil(messages, {moi = '', auj = Date.now()} = {}) {
  const ms = sansBrouillon(messages).slice().sort((a, b) => (Date.parse(a.date) || 0) - (Date.parse(b.date) || 0)); if (!ms.length) return [];
  const mien = (m) => estDeLui(m, moi);
  const der = ms[ms.length - 1]; if (mien(der)) return [];
  const o = plat(der.subject), exp = String(der.sender || '').toLowerCase(); if (PUB.test(o) || COMMERCE.test(o)) return [];
  const base = {fil: String(der.threadId || ''), mail: String(der.id), le: new Date(Date.parse(der.date) || auj).toISOString(), titre: objetDe(der), adresse: TXT(exp, 120)}, out = [];
  if (ms.slice(0, -1).some(mien) && !AUTO.test(exp)) out.push({...base, genre: 'reponse', de: nomDe(der)});
  const t = plat(sansCitation(der.plaintextBody)), tout = o + ' . ' + t, t0 = ymdParis(auj), t1 = ymdParis(auj + 180 * 864e5), aVenir = (seg) => datesDans(seg, base.le).filter((d) => d >= t0 && d <= t1)[0] || '';
  const dk = tout.match(DOC);
  if (dk) { const lk = tout.slice(dk.index).match(LIMITE); out.push({...base, genre: 'document', de: nomDe(der), date: lk ? aVenir(tout.slice(dk.index + lk.index, dk.index + lk.index + 120)) : ''}); return out; }
  for (const ck of tout.matchAll(new RegExp(CUE.source, 'g'))) { const seg = tout.slice(ck.index, ck.index + 170), d = aVenir(seg); if (!d) continue;
    const h = seg.match(/\b(\d{1,2}) ?(?:h|:) ?(\d{2})?\b(?! ?(?:janv|fevr|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec))/), hh = h && +h[1] <= 23 && +(h[2] || 0) <= 59 && /\d ?h|\d:\d\d/.test(h[0]) ? String(+h[1]).padStart(2, '0') + ':' + (h[2] || '00') : '';
    out.push({...base, genre: 'date', de: '', par: nomDe(der), date: d, heure: hh, limite: LIMITE.test(seg)}); break; }
  return out;
}

const REQUETE = 'in:inbox -category:promotions -category:social -category:forums -in:spam -in:trash';
export function createInitiatives({file, gmail, push = async () => [], now = Date.now, log = () => {}, moi = () => '', agir = {agenda: async () => ({ok: false, error: 'Agenda absent.'}), tache: async () => ({ok: false, error: 'Pilotage absent.'})}, periode = 15 * 60000, pauseQuota = 60000,
  suivi = () => null, lien = async () => ''}) {
  const VIDE = () => ({v: 1, props: [], vus: [], fils: {}, refus: [], depart: false, lu: 0});
  let I = VIDE();
  try { if (fs.existsSync(file)) { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (!j || typeof j !== 'object' || !Array.isArray(j.props)) throw new Error('forme'); I = {...VIDE(), ...j}; } }
  catch (e) { try { fs.renameSync(file, file + '.abime-' + now()); } catch { /* rien */ } log('initiatives : initiatives.json illisible, mis de côté'); I = VIDE(); }
  const sauver = () => { try { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(I), {mode: 0o600}); fs.renameSync(tmp, file); } catch (e) { log('initiatives : non enregistré (' + TXT((e && e.message) || e, 120) + ')'); } };
  let occupe = null, erreur = '', dernierTic = 0;
  const attente = (ms) => new Promise((r) => setTimeout(r, ms));
  async function gm(fn) { for (let k = 0; ; k++) { try { return await fn(); } catch (e) { if (!estQuota(e) || k >= 3) throw e; log('initiatives : limite de Gmail atteinte, reprise après une pause'); await attente(pauseQuota); } } }
  /* le texte d'une carte : ce que JARVIS a remarqué, ce que fera son oui ; `rep` = la réponse attendue du même sujet, quand la carte porte aussi une date ou une demande */
  const dire = (p, rep) => (p.genre === 'reponse' ? p.de + ' t’a répondu : « ' + p.titre + ' ».'
    : p.genre === 'date' ? (rep ? rep.de + ' t’a répondu : « ' + p.titre + ' ». Sa réponse donne une date : ' : 'Une date dans un mail' + (p.par ? ' de ' + p.par : '') + ' : « ' + p.titre + ' », ') + (p.limite ? 'avant le ' : 'le ') + jourDit(p.date) + heureDite(p.heure) + '. Je l’ajoute à ton agenda ?'
    : (rep ? rep.de + ' t’a répondu : « ' + p.titre + ' ». Sa réponse te demande un document' : (p.de || 'Quelqu’un') + ' te demande un document : « ' + p.titre + ' »') + (p.date ? ', avant le ' + p.date.slice(8) + '/' + p.date.slice(5, 7) : '') + '. J’en fais une tâche ?');
  /* ce que son assistant a fait sur un fil depuis le mail (donné par le serveur) : {regle, lignes} ; jamais une exception */
  const suiviDe = (p) => { try { const x = p.fil ? suivi(p.fil, Date.parse(p.le) || 0) : null; return x && typeof x === 'object' ? {regle: !!x.regle, lignes: (Array.isArray(x.lignes) ? x.lignes : []).map((l) => TXT(l, 220)).filter(Boolean).slice(0, 3)} : {regle: false, lignes: []}; } catch { return {regle: false, lignes: []}; } };
  const vivantes = () => { const t0 = ymdParis(now()), vieux = now() - 14 * 864e5; return I.props.filter((p) => Date.parse(p.le) > vieux && !(p.date && p.date < t0) && !suiviDe(p).regle); };
  const fermer = (ids) => { if (!ids.length) return; I.refus = I.refus.concat(ids).slice(-400); I.props = I.props.filter((x) => !ids.includes(x.id)); };
  /* les sujets : les propositions d'un même fil, puis les fils au même objet et au même expéditeur */
  function sujets() {
    const parFil = new Map(), parCle = new Map();
    for (const p of vivantes()) { const k = p.fil || p.id; if (!parFil.has(k)) parFil.set(k, []); parFil.get(k).push(p); }
    for (const ps of parFil.values()) { const k = plat(ps[0].titre) + '|' + plat(ps[0].de || ps[0].par || ''); if (!parCle.has(k)) parCle.set(k, []); parCle.get(k).push(...ps); }
    return [...parCle.values()].map((ps) => { const tri = ps.slice().sort((a, b) => (a.le < b.le ? 1 : -1)), tete = tri.find((p) => p.genre !== 'reponse') || tri[0], rep = tete.genre === 'reponse' ? null : tri.find((p) => p.genre === 'reponse') || null;
      return {props: ps, tete, rep, le: tri[0].le, fils: [...new Set(ps.map((p) => p.fil).filter(Boolean))]}; });
  }
  function etat() {
    const cartes = sujets().sort((a, b) => (a.le < b.le ? 1 : -1)).map((g) => { const p = g.tete;
      return {id: p.id, genre: p.genre, repondu: !!g.rep, titre: p.titre, de: (g.rep && g.rep.de) || p.de || p.par || '', date: p.date || '', heure: p.heure || '', le: g.le,
        texte: dire(p, g.rep) + (g.fils.length > 1 ? ' (' + g.fils.length + ' mails sur ce sujet.)' : ''), url: p.fil ? 'https://mail.google.com/mail/u/0/#all/' + p.fil : '',
        suivi: [...new Set(g.props.flatMap((x) => suiviDe(x).lignes))].slice(0, 3), dossier: (g.props.find((x) => x.dossier) || {}).dossier || '', mails: g.fils.length || 1}; });
    /* les cartes d'un même dossier se suivent, à la place de la plus récente d'entre elles */
    const rang = new Map(); cartes.forEach((c, i) => { const k = c.dossier || c.id; if (!rang.has(k)) rang.set(k, i); });
    const propositions = cartes.map((c, i) => [c, i]).sort((a, b) => rang.get(a[0].dossier || a[0].id) - rang.get(b[0].dossier || b[0].id) || a[1] - b[1]).map((x) => x[0]);
    return {maj: I.lu || 0, lecture: {enCours: !!occupe, erreur}, propositions};
  }
  /* les cartes en attente sur un fil (pour la fiche que JARVIS joint au courrier de son assistant) */
  const duFil = (fil) => vivantes().filter((p) => p.fil && p.fil === String(fil || '')).map((p) => ({genre: p.genre, date: p.date || ''}));
  const dansAgenda = async (p) => { if (typeof agir.dansAgenda !== 'function') return false; try { return !!(await agir.dansAgenda({titre: p.titre, date: p.date, adresse: p.adresse || ''})); } catch { return false; } };
  function lire() {
    if (occupe) return occupe;
    occupe = (async () => {
      if (!gmail.lie()) return;
      const depart = !I.depart, r = await gm(() => gmail.chercher(REQUETE + ' newer_than:3d', 50)), vus = new Set(I.vus), neuves = [], marques = {fils: [], vus: []};
      for (const t of (r && r.threads) || []) { const h = t.historyId ? String(t.historyId) : '';
        if (h && I.fils[t.id] === h) continue;
        let x; try { x = await gm(() => gmail.fil(t.id)); } catch (e) { if (estQuota(e)) throw e; log('initiatives : fil illisible'); continue; }
        if (h) marques.fils.push([t.id, h]);
        const ms = sansBrouillon((x && x.messages) || []), der = ms.slice().sort((a, b) => (Date.parse(a.date) || 0) - (Date.parse(b.date) || 0)).pop();
        /* 0.177.0 : il a répondu dans ce fil (depuis Gmail, JARVIS ou son assistant) : ses cartes se referment ; un brouillon ne compte pas */
        if (der && estDeLui(der, moi())) { const clos = I.props.filter((q) => q.fil && q.fil === String(t.id)).map((q) => q.id); if (clos.length) { fermer(clos); log('initiatives : ' + clos.length + ' proposition(s) refermée(s), il a répondu dans le fil'); } }
        if (!der || vus.has(der.id)) continue; ms.forEach((m) => { if (!vus.has(m.id)) { vus.add(m.id); marques.vus.push(m.id); } });
        if (depart) continue;   /* la première lecture apprend ce qui est déjà là : elle ne propose rien */
        let ps = []; try { ps = lireFil(ms, {moi: moi(), auj: now()}); } catch { ps = []; }
        let dossier = null;
        for (const p of ps) { const id = 'i' + hash(p.fil + '|' + p.genre + '|' + (p.date || '')); if (I.refus.includes(id) || I.props.some((q) => q.id === id) || neuves.some((q) => q.id === id)) continue;
          if (p.genre === 'date' && (await dansAgenda(p))) { I.refus = I.refus.concat([id]).slice(-400); continue; }   /* déjà dans son agenda : rien à proposer */
          if (dossier === null) { try { dossier = TXT(await lien({titre: p.titre, adresse: p.adresse || ''}), 80); } catch { dossier = ''; } }
          neuves.push({...p, id, lienVu: 1, ...(dossier ? {dossier} : {})}); } }
      /* 0.177.0 : ce qui s'est réglé ailleurs depuis la dernière lecture : la date est entrée dans son agenda (tout le fil se referme), ou son assistant l'a dit */
      { let k = 0; for (const p of vivantes().filter((x) => x.genre === 'date')) { if (k++ >= 8) break; if (await dansAgenda(p)) fermer(I.props.filter((q) => q.id === p.id || (p.fil && q.fil === p.fil)).map((q) => q.id)); } }
      fermer(I.props.filter((p) => suiviDe(p).regle).map((p) => p.id));
      /* une carte gardée d'avant la 0.177.0 n'a pas de dossier : il est cherché une fois (cinq cartes par lecture au plus) */
      { let k = 0; for (const p of vivantes().filter((x) => !x.lienVu)) { if (k++ >= 5) break; let d = ''; try { d = TXT(await lien({titre: p.titre, adresse: p.adresse || ''}), 80); } catch { continue; } p.lienVu = 1; if (d && !p.dossier) p.dossier = d; } }
      I.props = vivantes().concat(neuves).slice(-40);
      for (const [id, h] of marques.fils) I.fils[id] = h; const cles = Object.keys(I.fils); if (cles.length > 3000) for (const k of cles.slice(0, cles.length - 3000)) delete I.fils[k];
      I.vus = I.vus.concat(marques.vus).slice(-4000); I.depart = true; I.lu = now(); erreur = ''; sauver();
      const TITRE = {reponse: (p) => TXT(p.de, 40) + ' t’a répondu', date: () => 'Une date à noter', document: () => 'Un document t’est demandé'}, CORPS = {reponse: 'Ouvre JARVIS pour voir de quoi il s’agit.', date: 'JARVIS a lu une date dans un de tes mails : dis oui et elle va dans ton agenda.', document: 'Dis oui dans JARVIS et j’en fais une tâche, avec son échéance.'};
      /* une notification par fil, pas par proposition : celle de la date ou du document quand le fil porte aussi une réponse */
      const parFil = new Map(); for (const p of neuves) { const k = p.fil || p.id, q = parFil.get(k); if (!q || (q.genre === 'reponse' && p.genre !== 'reponse')) parFil.set(k, p); }
      const aDire = [...parFil.values()];
      if (aDire.length > 3) await push({title: aDire.length + ' choses à voir dans tes mails', body: 'JARVIS a remarqué des réponses, des dates ou des documents demandés : regarde « Pour moi ».', url: '/#demandes', tag: 'initiatives-' + now()}).catch(() => {});
      else for (const p of aDire) await push({title: TITRE[p.genre](p), body: CORPS[p.genre], url: '/#voir-initiative-' + p.id, tag: 'initiative-' + p.id}).catch(() => {});
    })().catch((e) => { erreur = estQuota(e) ? 'Google limite la lecture de tes mails : nouvel essai dans un quart d’heure.' : 'Lecture de tes mails interrompue.'; log('initiatives : lecture impossible (' + TXT((e && e.message) || e, 160) + ')'); }).finally(() => { occupe = null; });
    return occupe;
  }
  function tic() { if (now() - dernierTic < periode) return; dernierTic = now(); lire().catch(() => {}); }
  async function repondre(id, oui) {
    const g = sujets().find((x) => x.props.some((y) => y.id === id)), p = g && g.props.find((x) => x.id === id); if (!p) return {status: 404, body: {ok: false, error: 'Proposition introuvable.'}};
    if (oui && p.genre !== 'reponse') { let r;
      try { r = p.genre === 'date' ? await agir.agenda({titre: p.titre, date: p.date, heure: p.heure || '', note: 'Lu par JARVIS dans un mail' + (p.par ? ' de ' + p.par : '') + '.'}) : await agir.tache({texte: 'Fournir' + (p.de ? ' à ' + p.de : '') + ' : « ' + p.titre + ' »', pour: p.date || ''}); }
      catch (e) { r = {ok: false, error: TXT((e && e.message) || e, 160)}; }
      if (!r || !r.ok) return {status: 502, body: {ok: false, error: (r && r.error) || 'Écriture impossible.'}}; }
    fermer(g.props.map((x) => x.id)); sauver();   /* traitée (oui, non ou « vu ») : tout le sujet est clos, plus jamais reproposé */ return {status: 200, body: {ok: true, ...etat()}};
  }
  async function traiter(method, p, corps) {
    const b = async () => { try { return (typeof corps === 'function' ? await corps() : corps) || {}; } catch { return {}; } };
    if (p === '/api/initiatives' && method === 'GET') return {status: 200, body: etat()};
    if (method !== 'POST') return null;
    if (p === '/api/initiatives/repondre') { const x = await b(); return repondre(String(x.id || ''), x.oui === true); }
    if (p === '/api/initiatives/lire') { lire().catch(() => {}); return {status: 202, body: {ok: true}}; }
    return null;
  }
  return {etat, lire, tic, traiter, duFil, attendre: () => occupe || Promise.resolve()};
}
