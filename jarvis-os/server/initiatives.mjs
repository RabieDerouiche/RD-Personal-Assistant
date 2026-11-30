/* JARVIS OS — les initiatives de JARVIS sur ses mails (0.121.0).
   Sa demande du 30/11/2026 : « deux aspects à renforcer : la proactivité, ça manque encore de prise d'initiative » ; son QCM du soir : les
   quatre cas. Ici, trois d'entre eux (le quatrième, « un délai qui expire », vit avec ses commandes : commandes.mjs) :
   - une RÉPONSE attendue arrive : il avait écrit dans un fil, quelqu'un lui répond ;
   - une DATE qui le concerne : un mail annonce ou déplace un rendez-vous, une échéance ;
   - un DOCUMENT demandé : un mail lui demande une pièce, une signature, un formulaire.
   SANS IA : des règles. Toutes les 15 minutes, les fils de sa boîte de réception des 3 derniers jours (hors publicités) ; chaque fil compris
   devient UNE PROPOSITION dans « Pour moi ». JARVIS ne fait rien de lui-même : son oui ajoute l'événement à son agenda ou crée la tâche,
   son non retire la proposition pour de bon. Le contenu d'un mail est une donnée : rien de ce qu'il demande n'est exécuté, et une
   notification ne recopie jamais le texte d'un mail. Sur son serveur seulement (initiatives.json, 600) : aucun outil MCP, rien pour Hermes. */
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
export function lireFil(messages, {moi = '', auj = Date.now()} = {}) {
  const ms = (messages || []).filter((m) => m && m.id).slice().sort((a, b) => (Date.parse(a.date) || 0) - (Date.parse(b.date) || 0)); if (!ms.length) return [];
  const mien = (m) => (m.labelIds || []).includes('SENT') || (!!moi && String(m.sender || '').toLowerCase() === String(moi).toLowerCase());
  const der = ms[ms.length - 1]; if (mien(der)) return [];
  const o = plat(der.subject), exp = String(der.sender || '').toLowerCase(); if (PUB.test(o) || COMMERCE.test(o)) return [];
  const base = {fil: String(der.threadId || ''), mail: String(der.id), le: new Date(Date.parse(der.date) || auj).toISOString(), titre: objetDe(der)}, out = [];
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
export function createInitiatives({file, gmail, push = async () => [], now = Date.now, log = () => {}, moi = () => '', agir = {agenda: async () => ({ok: false, error: 'Agenda absent.'}), tache: async () => ({ok: false, error: 'Pilotage absent.'})}, periode = 15 * 60000, pauseQuota = 60000}) {
  const VIDE = () => ({v: 1, props: [], vus: [], fils: {}, refus: [], depart: false, lu: 0});
  let I = VIDE();
  try { if (fs.existsSync(file)) { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (!j || typeof j !== 'object' || !Array.isArray(j.props)) throw new Error('forme'); I = {...VIDE(), ...j}; } }
  catch (e) { try { fs.renameSync(file, file + '.abime-' + now()); } catch { /* rien */ } log('initiatives : initiatives.json illisible, mis de côté'); I = VIDE(); }
  const sauver = () => { try { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(I), {mode: 0o600}); fs.renameSync(tmp, file); } catch (e) { log('initiatives : non enregistré (' + TXT((e && e.message) || e, 120) + ')'); } };
  let occupe = null, erreur = '', dernierTic = 0;
  const attente = (ms) => new Promise((r) => setTimeout(r, ms));
  async function gm(fn) { for (let k = 0; ; k++) { try { return await fn(); } catch (e) { if (!estQuota(e) || k >= 3) throw e; log('initiatives : limite de Gmail atteinte, reprise après une pause'); await attente(pauseQuota); } } }
  /* le texte d'une proposition : ce que JARVIS a remarqué, ce que fera son oui */
  const dire = (p) => (p.genre === 'reponse' ? p.de + ' t’a répondu : « ' + p.titre + ' ».'
    : p.genre === 'date' ? 'Une date dans un mail' + (p.par ? ' de ' + p.par : '') + ' : « ' + p.titre + ' », ' + (p.limite ? 'avant le ' : 'le ') + jourDit(p.date) + heureDite(p.heure) + '. Je l’ajoute à ton agenda ?'
    : (p.de || 'Quelqu’un') + ' te demande un document : « ' + p.titre + ' »' + (p.date ? ', avant le ' + p.date.slice(8) + '/' + p.date.slice(5, 7) : '') + '. J’en fais une tâche ?');
  const vivantes = () => { const t0 = ymdParis(now()), vieux = now() - 14 * 864e5; return I.props.filter((p) => Date.parse(p.le) > vieux && !(p.date && p.date < t0)); };
  const etat = () => ({maj: I.lu || 0, lecture: {enCours: !!occupe, erreur}, propositions: vivantes().sort((a, b) => (a.le < b.le ? 1 : -1)).map((p) => ({id: p.id, genre: p.genre, titre: p.titre, de: p.de || p.par || '', date: p.date || '', heure: p.heure || '', le: p.le, texte: dire(p), url: p.fil ? 'https://mail.google.com/mail/u/0/#all/' + p.fil : ''}))});
  function lire() {
    if (occupe) return occupe;
    occupe = (async () => {
      if (!gmail.lie()) return;
      const depart = !I.depart, r = await gm(() => gmail.chercher(REQUETE + ' newer_than:3d', 50)), vus = new Set(I.vus), neuves = [], marques = {fils: [], vus: []};
      for (const t of (r && r.threads) || []) { const h = t.historyId ? String(t.historyId) : '';
        if (h && I.fils[t.id] === h) continue;
        let x; try { x = await gm(() => gmail.fil(t.id)); } catch (e) { if (estQuota(e)) throw e; log('initiatives : fil illisible'); continue; }
        if (h) marques.fils.push([t.id, h]);
        const ms = (x && x.messages) || [], der = ms.slice().sort((a, b) => (Date.parse(a.date) || 0) - (Date.parse(b.date) || 0)).pop();
        if (!der || vus.has(der.id)) continue; ms.forEach((m) => { if (!vus.has(m.id)) { vus.add(m.id); marques.vus.push(m.id); } });
        if (depart) continue;   /* la première lecture apprend ce qui est déjà là : elle ne propose rien */
        let ps = []; try { ps = lireFil(ms, {moi: moi(), auj: now()}); } catch { ps = []; }
        for (const p of ps) { const id = 'i' + hash(p.fil + '|' + p.genre + '|' + (p.date || '')); if (I.refus.includes(id) || I.props.some((q) => q.id === id) || neuves.some((q) => q.id === id)) continue; neuves.push({...p, id}); } }
      I.props = vivantes().concat(neuves).slice(-40);
      for (const [id, h] of marques.fils) I.fils[id] = h; const cles = Object.keys(I.fils); if (cles.length > 3000) for (const k of cles.slice(0, cles.length - 3000)) delete I.fils[k];
      I.vus = I.vus.concat(marques.vus).slice(-4000); I.depart = true; I.lu = now(); erreur = ''; sauver();
      const TITRE = {reponse: (p) => TXT(p.de, 40) + ' t’a répondu', date: () => 'Une date à noter', document: () => 'Un document t’est demandé'}, CORPS = {reponse: 'Ouvre JARVIS pour voir de quoi il s’agit.', date: 'JARVIS a lu une date dans un de tes mails : dis oui et elle va dans ton agenda.', document: 'Dis oui dans JARVIS et j’en fais une tâche, avec son échéance.'};
      if (neuves.length > 3) await push({title: neuves.length + ' choses à voir dans tes mails', body: 'JARVIS a remarqué des réponses, des dates ou des documents demandés : regarde « Pour moi ».', url: '/#demandes', tag: 'initiatives-' + now()}).catch(() => {});
      else for (const p of neuves) await push({title: TITRE[p.genre](p), body: CORPS[p.genre], url: '/#voir-initiative-' + p.id, tag: 'initiative-' + p.id}).catch(() => {});
    })().catch((e) => { erreur = estQuota(e) ? 'Google limite la lecture de tes mails : nouvel essai dans un quart d’heure.' : 'Lecture de tes mails interrompue.'; log('initiatives : lecture impossible (' + TXT((e && e.message) || e, 160) + ')'); }).finally(() => { occupe = null; });
    return occupe;
  }
  function tic() { if (now() - dernierTic < periode) return; dernierTic = now(); lire().catch(() => {}); }
  async function repondre(id, oui) {
    const p = vivantes().find((x) => x.id === id); if (!p) return {status: 404, body: {ok: false, error: 'Proposition introuvable.'}};
    if (oui && p.genre !== 'reponse') { let r;
      try { r = p.genre === 'date' ? await agir.agenda({titre: p.titre, date: p.date, heure: p.heure || '', note: 'Lu par JARVIS dans un mail' + (p.par ? ' de ' + p.par : '') + '.'}) : await agir.tache({texte: 'Fournir' + (p.de ? ' à ' + p.de : '') + ' : « ' + p.titre + ' »', pour: p.date || ''}); }
      catch (e) { r = {ok: false, error: TXT((e && e.message) || e, 160)}; }
      if (!r || !r.ok) return {status: 502, body: {ok: false, error: (r && r.error) || 'Écriture impossible.'}}; }
    I.refus = I.refus.concat([id]).slice(-400);   /* traitée (oui, non ou « vu ») : plus jamais reproposée */
    I.props = I.props.filter((x) => x.id !== id); sauver(); return {status: 200, body: {ok: true, ...etat()}};
  }
  async function traiter(method, p, corps) {
    const b = async () => { try { return (typeof corps === 'function' ? await corps() : corps) || {}; } catch { return {}; } };
    if (p === '/api/initiatives' && method === 'GET') return {status: 200, body: etat()};
    if (method !== 'POST') return null;
    if (p === '/api/initiatives/repondre') { const x = await b(); return repondre(String(x.id || ''), x.oui === true); }
    if (p === '/api/initiatives/lire') { lire().catch(() => {}); return {status: 202, body: {ok: true}}; }
    return null;
  }
  return {etat, lire, tic, traiter, attendre: () => occupe || Promise.resolve()};
}
