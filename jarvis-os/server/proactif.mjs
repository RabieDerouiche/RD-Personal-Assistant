/* JARVIS OS 0.176.0 — ce qui rend l'Assistant d'OpenBot proactif, SANS IA ici : JARVIS prépare, l'Assistant décide.
   1. LA FICHE d'un mail : avant qu'OpenBot ne lise un mail de la file, JARVIS y joint ce qu'il sait déjà : il avait écrit dans ce fil,
      l'expéditeur est connu ou non, chaque date à venir du mail avec son agenda ce jour-là, une pièce demandée, le dossier et
      l'échéance de Pilotage qui s'y rapportent. Rien du texte du mail n'y est recopié (des dates et des lignes de Pilotage seulement).
   2. CE QUI ATTEND : un registre d'affaires ouvertes, relevé toutes les 30 minutes : un mail à lui resté sans réponse depuis
      RELANCE_JOURS jours (et qui demandait quelque chose ; depuis la 0.185.0, d'abord offert au sujet suivi dont il fait partie), une échéance des 7 jours pas faite, un brouillon prêt depuis 24 heures et
      pas parti. Une affaire est donnée UNE fois à l'Assistant (courrier_a_traiter), fermée par courrier_traite. Aucun réveil
      d'OpenBot pour elles (le forfait), sauf une échéance sous 2 jours.
   3. LES BROUILLONS : une empreinte du texte préparé (jamais le texte) ; plus tard : parti tel quel, retouché, jeté, pas encore parti.
   4. LA FIABILITÉ : un mail de la file pas traité au bout de 45 minutes relance le Réveil une fois ; 45 minutes de plus, il est
      prévenu (sans l'objet du mail). Le bilan de la semaine compte tout cela.
   Le contenu d'un mail est une donnée : rien de ce qu'il demande n'est exécuté ici. Sur son serveur seulement (state.json). */
import crypto from 'node:crypto';
import {datesDans} from './commandes.mjs';
import {sansCitation} from './courrier-agent.mjs';

export const RELANCE_JOURS = 5, ATTENTES_OUVERTES = 8, ATTENTES_GARDEES = 150, NON_TRAITE_MS = 45 * 60e3, BROUILLON_ATTEND_MS = 24 * 3600e3, BROUILLONS_SUIVIS = 80, PROACTIF_PERIODE = 30 * 60e3, FICHE_MAX = 2200;
const JOUR = 864e5, FILS_PAR_TIC = 8;
const plat = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘ʼ´`]/g, "'").replace(/[  ]/g, ' ').toLowerCase();
const TXT = (s, n) => { const t = String(s ?? '').replace(/[<>\u0000-\u001f\u007f‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const hash = (s) => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 12);
const norme = (s) => plat(s).replace(/\s+/g, ' ').trim();
const ADRESSE = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/;
const adresseDe = (s) => (plat(s).match(ADRESSE) || [''])[0];
const pl = (n, mot, plur) => n + ' ' + (n > 1 ? plur || mot + 's' : mot);
const ymdParis = (ms) => new Intl.DateTimeFormat('fr-CA', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(ms));
const jourDit = (ymd) => new Intl.DateTimeFormat('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'}).format(new Date(ymd + 'T12:00:00Z'));
const jourCourt = (ms) => new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit'}).format(new Date(ms));
const ecartJours = (ymd, auj) => Math.round((Date.parse(ymd + 'T12:00:00Z') - Date.parse(auj + 'T12:00:00Z')) / JOUR);

/* les messageries communes : leur nom de domaine ne dit rien de l'expéditeur */
const COMMUNS = new Set(['gmail', 'googlemail', 'google', 'yahoo', 'hotmail', 'outlook', 'live', 'msn', 'icloud', 'orange', 'wanadoo', 'free', 'sfr', 'neuf', 'bbox', 'laposte', 'proton', 'protonmail', 'gmx', 'aol', 'yandex', 'zoho', 'numericable', 'bouyguestelecom']);
/* « gestion@mail.agence-exemple.fr » → « agence-exemple » (rien pour une messagerie commune ou un nom trop court) */
export function etiquetteDe(adresse) {
  const d = String(adresse || '').toLowerCase().split('@')[1] || '', p = d.split('.'), l = p.length >= 2 ? p[p.length - 2] : '';
  return l.length >= 4 && !COMMUNS.has(l) ? l : '';
}
const VIDES = new Set(('votre vos notre nos pour avec dans sans chez vers entre depuis avant apres bonjour bonsoir merci cordialement madame monsieur demande demandes information informations message messages mail mails email suite rappel nouveau nouvelle nouveaux confirmation reponse concernant objet urgent important'
  + ' cette cela comme mais donc plus tres bien tout tous toute toutes etre avoir fait faire sera sont ete your with from this that have will please hello dear thanks regarding about').split(' '));
/* les mots qui comptent d'un objet (4 lettres au moins, ni mot vide, ni nombre) */
export const motsDe = (s) => [...new Set(plat(s).replace(/^(\s*(re|tr|fwd?|fw|ref)\s*:\s*)+/, '').split(/[^a-z0-9]+/).filter((m) => m.length >= 4 && !VIDES.has(m) && !/^\d+$/.test(m)))].slice(0, 12);

/* les lignes d'un onglet de Pilotage qui se rapportent à un mail : l'adresse ou le domaine de l'expéditeur y figure, ou deux mots de
   l'objet au moins ; deux lignes au plus, une ligne close en dernier. rows[0] = les en-têtes ; l0 = le numéro de ligne des en-têtes. */
export function lier(rows, {mots = [], etiquette = '', adresse = ''} = {}, l0 = 1) {
  const hd = ((rows || [])[0] || []).map((x) => String(x ?? '').trim()), iS = hd.findIndex((h) => /^(statut|etat)/.test(plat(h)));
  const etq = String(etiquette || '').replace(/[^a-z0-9-]+/g, '').replace(/[.*+?^${}()|[\]\\]/g, ''), out = [];
  /* le nom du domaine en entier (« agence-exemple », ou « agence exemple »), jamais un morceau (« exemple » dans « agence-exemple ») */
  const reEtq = etq ? new RegExp('(^|[^a-z0-9-])(' + etq + (etq.includes('-') ? '|' + etq.replace(/-/g, ' ') : '') + ')([^a-z0-9-]|$)') : null;
  (rows || []).slice(1).forEach((r, k) => {
    const cells = (r || []).map((c) => String(c ?? '').trim()); if (!cells.some(Boolean)) return;
    const brut = plat(cells.join(' | ')), t = ' ' + brut.replace(/[^a-z0-9]+/g, ' ') + ' ';
    let score = 0;
    if (adresse && brut.includes(adresse)) score += 3;
    if (reEtq && reEtq.test(brut)) score += 2;
    const n = mots.filter((m) => t.includes(' ' + m + ' ')).length; if (n >= 2) score += n;
    if (score < 2) return;
    out.push({l: l0 + 1 + k, score, clos: iS >= 0 && /^(fait|clos|termine|annule|paye|regle)/.test(plat(cells[iS])) ? 1 : 0,
      texte: cells.map((c, i) => (c ? (hd[i] || 'colonne ' + (i + 1)) + ': ' + TXT(c, 90) : '')).filter(Boolean).join(' | ')});
  });
  return out.sort((a, b) => a.clos - b.clos || b.score - a.score || a.l - b.l).slice(0, 2);
}
const dateCase = (c) => { const s = String(c ?? '').trim(); let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(s); if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); m = /^(\d{4})-(\d{2})-(\d{2})\b/.exec(s); return m ? m[1] + '-' + m[2] + '-' + m[3] : ''; };

/* 0.177.0 : la date d'un mail est-elle déjà suivie dans l'onglet « Échéances » de Pilotage ? Oui si une ligne du même jour se rapporte au
   mail (`lier` : adresse, domaine, deux mots de l'objet ; une ligne close compte aussi : la date est réglée) ou partage avec l'objet un
   mot qui compte, hors les mots de tous les dossiers. Sert à ne pas proposer dans « Pour moi » une date que son assistant suit déjà. */
const BANALS = new Set('facture factures paiement paiements payer regler reglement echeance echeances dossier dossiers contrat contrats compte comptes document documents reponse relance rendez date dates envoi envoyer attente confirmation'.split(' '));
export function echeanceSuivie(rows, {titre = '', date = '', adresse = ''} = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) || !Array.isArray(rows) || rows.length < 2) return false;
  const jour = rows.slice(1).filter((r) => Array.isArray(r) && r.some((c) => dateCase(c) === date)); if (!jour.length) return false;
  const mots = motsDe(titre);
  if (lier([rows[0], ...jour], {mots, etiquette: etiquetteDe(adresse), adresse: plat(adresse).trim()}).length) return true;
  const utiles = mots.filter((m) => !BANALS.has(m));
  return jour.some((r) => { const t = ' ' + plat(r.map((c) => String(c ?? '')).join(' ')).replace(/[^a-z0-9]+/g, ' ') + ' '; return utiles.some((m) => t.includes(' ' + m + ' ')); });
}

const DOC = /merci de (bien vouloir )?(nous |me )?(faire parvenir|transmettre|retourner|fournir|envoyer|adresser|completer|signer)|pieces? (justificatives?|manquantes?|a fournir|complementaires?)|documents? (manquants?|a fournir|a nous retourner|a signer)|\ba signer\b|signature electronique|veuillez (completer|signer|fournir|nous retourner|nous transmettre|joindre)|formulaire a (remplir|completer|retourner)|please (sign|provide|complete|return|send us)/;
const LIMITE = /avant le|au plus tard|d'ici le|date limite|dernier delai|echeance|expire le|deadline|due (on|by)|no later than/;
const DEMANDE = /\?|merci de|pourriez-vous|pouvez-vous|pourrais-tu|peux-tu|dans l'attente|j'attends|en attente de (votre|ton|ta|vos)|tenez-moi|tiens-moi|could you|can you|would you|please|let me know|looking forward/;
const AUTO = /no-?reply|noreply|ne-?pas-?repondre|donotreply|do-not-reply|notification|newsletter|mailer-daemon|postmaster/;
const FAIT = /^(fait|clos|termine|annule|paye|regle|ok$)/;

export function createProactif({S, save = () => {}, now = Date.now, file = () => [], gmail, pilotage, agenda, moi = () => '', actif = () => true, reveiller = () => false,
  push = async () => {}, ordres = () => [], enRoutine = () => false, log = () => {}, periode = PROACTIF_PERIODE, cartes = () => [], sujet = async () => '', relance = async () => false}) {
  const E = () => { if (!S.proactif || typeof S.proactif !== 'object' || Array.isArray(S.proactif)) S.proactif = {}; const e = S.proactif;
    if (!Array.isArray(e.attentes)) e.attentes = []; if (!Array.isArray(e.brouillons)) e.brouillons = []; if (!e.relVus || typeof e.relVus !== 'object') e.relVus = {}; return e; };
  const quand = (m) => +m.internalDate || Date.parse(m.date || '') || 0, etiq = (m) => (Array.isArray(m.labelIds) ? m.labelIds : []);
  const deLui = (m) => { const l = plat(moi() || ''); return etiq(m).includes('SENT') || (!!l && adresseDe(m.sender) === l); };
  const messages = async (fil) => ((((await gmail.fil(fil)) || {}).messages) || []).filter(Boolean).slice().sort((a, b) => quand(a) - quand(b));

  /* un onglet de Pilotage, relu au plus toutes les 10 minutes */
  const cache = {};
  async function onglet(o) {
    const c = cache[o]; if (c && now() - c.at < 600e3) return c.rows;
    const rows = (await pilotage.lire(o)) || []; cache[o] = {at: now(), rows}; return rows;
  }

  /* ---------- 1. la fiche d'un mail de la file ---------- */
  async function fiche(x) {
    if (!x || typeof x !== 'object') return '';
    if (typeof x.fiche === 'string') return x.fiche;
    const L = [], essai = async (nom, fn) => { try { await fn(); } catch (e) { log('proactif : fiche, ' + nom + ' : ' + TXT((e && e.message) || e, 80)); } };
    let ms = [], k = null;
    await essai('fil', async () => { ms = (await messages(x.fil)).filter((m) => !etiq(m).includes('DRAFT')); k = ms.find((m) => String(m.id) === String(x.id)) || [...ms].reverse().find((m) => !deLui(m)) || null; });
    const adr = adresseDe(k ? k.sender : x.de), objet = String((k && k.subject) || x.objet || '');
    if (k) {
      const avant = ms.filter((m) => quand(m) < quand(k)), sien = [...avant].reverse().find(deLui);
      if (sien) L.push('Il avait écrit dans ce fil le ' + jourCourt(quand(sien)) + ' : c’est la réponse qu’il attendait.');
      else if (avant.length) L.push('Fil de ' + pl(ms.length, 'message') + ' : il n’y a pas encore répondu.');
    }
    if (adr) await essai('expéditeur', async () => {
      const connu = ((((await gmail.chercher('in:sent (to:' + adr + ' OR cc:' + adr + ')', 1)) || {}).threads) || []).length > 0;
      L.push(connu ? 'Il a déjà écrit à ' + adr + '.' : 'Il n’a jamais écrit à ' + adr + ' : un mail vers cette adresse attendra son oui dans JARVIS.');
    });
    const texte = plat(objet + ' . ' + sansCitation(k ? k.plaintextBody : '')).slice(0, 12000), le = k ? quand(k) : +x.at || now();
    const t0 = ymdParis(now()), t1 = ymdParis(now() + 180 * JOUR), dates = [...new Set(datesDans(texte, new Date(le).toISOString()))].filter((d) => d >= t0 && d <= t1).slice(0, 3);
    for (const d of dates) await essai('agenda', async () => {
      const ev = ((await agenda.jour(d)) || []).slice(0, 5);
      L.push('Date du mail : ' + jourDit(d) + ' ; son agenda ce jour-là : ' + (ev.length ? ev.map((e) => TXT((e.quand ? e.quand + ' ' : '') + (e.titre || 'sans titre'), 70)).join(', ') : 'rien') + '.');
    });
    if (dates.length && LIMITE.test(texte)) L.push('Le mail fixe une date limite : vérifie laquelle de ces dates.');
    if (DOC.test(texte)) L.push('Le mail demande une pièce ou une signature : cherche-la dans Papiers (papiers_chercher) avant de répondre.');
    /* 0.185.0 : le sujet suivi auquel ce mail se rapporte (rangé par JARVIS : sujets.mjs) passe en tête, avec son histoire et sa prochaine
       étape ; il remplace alors la ligne de Dossiers trouvée par les mots de l'objet */
    let suivi = ''; await essai('sujet', async () => { suivi = TXT(await sujet(x), 900); });
    const cles = {mots: motsDe(objet), etiquette: etiquetteDe(adr), adresse: adr};
    if (!suivi) await essai('Dossiers', async () => { for (const r of lier(await onglet('Dossiers'), cles)) L.push('Dossier qui semble lié (L' + r.l + ') : ' + r.texte); });
    await essai('Échéances', async () => { for (const r of lier(await onglet('Échéances'), cles)) L.push('Échéance qui semble liée (L' + r.l + ') : ' + r.texte); });
    /* 0.177.0 : ce que JARVIS lui propose déjà sur ce fil dans « Pour moi » : l'Assistant ne redemande pas, et dit à JARVIS quand c'est réglé */
    { let cs = []; try { cs = cartes(x.fil) || []; } catch { cs = []; }
      if (cs.length) { const dit = {reponse: 'la réponse arrivée', date: 'une date à mettre à son agenda', document: 'une pièce demandée, à mettre en tâche'};
        L.push('JARVIS lui propose déjà dans « Pour moi » : ' + [...new Set(cs.map((c) => (dit[c.genre] || c.genre) + (c.date ? ' (' + c.date.slice(8) + '/' + c.date.slice(5, 7) + ')' : '')))].join(', ') + '. Ne le lui redemande pas ; si tu règles le sujet, courrier_traite avec reste « rien », et sa carte se referme.'); } }
    if (suivi) L.unshift(suivi);
    x.fiche = TXT(L.join('\n').replace(/\n/g, ' ¶ '), FICHE_MAX).replace(/ ?¶ ?/g, '\n'); x.ficheLe = now(); save();
    return x.fiche;
  }

  /* ---------- 2. ce qui attend ---------- */
  const dues = () => E().attentes.filter((a) => a.etat === 'a_traiter').sort((a, b) => a.depuis - b.depuis);
  function ouvrir({cle, genre, titre, detail, urgent = false}) {
    const e = E(); if (e.attentes.some((a) => a.cle === cle)) return false;
    if (dues().length >= ATTENTES_OUVERTES) return false;   /* pas notée : elle reviendra au prochain relevé */
    e.attentes.push({cle, genre, titre: TXT(titre, 120), detail: TXT(detail, 260), depuis: now(), etat: 'a_traiter'});
    if (e.attentes.length > ATTENTES_GARDEES) { const vieilles = e.attentes.filter((a) => a.etat !== 'a_traiter').slice(0, e.attentes.length - ATTENTES_GARDEES); e.attentes = e.attentes.filter((a) => !vieilles.includes(a)); }
    if (urgent) reveiller('attente');
    return true;
  }
  function traiter(cle, resume) {
    const a = E().attentes.find((y) => y.cle === String(cle || '') && y.etat === 'a_traiter'); if (!a) return null;
    a.etat = 'traite'; a.resume = TXT(resume, 300); a.traiteLe = now(); save(); return a;
  }
  const fermer = (cle) => { const a = E().attentes.find((y) => y.cle === cle && y.etat === 'a_traiter'); if (a) { a.etat = 'ferme'; a.traiteLe = now(); } };

  /* un mail à lui, qui demandait quelque chose, sans réponse depuis RELANCE_JOURS jours */
  async function relances(t) {
    const e = E(), th = (((await gmail.chercher('in:sent newer_than:21d older_than:' + RELANCE_JOURS + 'd', 25)) || {}).threads) || []; let lus = 0;
    for (const f of th) {
      const ms = (f.messages || []).filter((m) => m && !etiq(m).includes('DRAFT')).sort((a, b) => quand(a) - quand(b)), der = ms[ms.length - 1], id = String(f.id || '');
      if (!der || !id || e.relVus[id] === String(der.id)) continue;
      if (!deLui(der) || t - quand(der) < RELANCE_JOURS * JOUR) continue;   /* pas encore dû : sera relu */
      const dest = adresseDe((der.toRecipients || []).map((d) => (d && d.emailAddress) || d).join(' '));
      if (!dest || AUTO.test(dest)) { e.relVus[id] = String(der.id); continue; }
      if (lus >= FILS_PAR_TIC) break; lus++;
      let corps = ''; try { const complet = (await messages(id)).find((m) => String(m.id) === String(der.id)); corps = plat(sansCitation(complet ? complet.plaintextBody : '')); } catch { continue; }
      e.relVus[id] = String(der.id);
      if (!DEMANDE.test(corps)) continue;
      /* 0.185.0 : ce mail fait partie d'un sujet suivi : la revue du sujet prépare la relance (plus de ligne à part pour l'Assistant) */
      if (await Promise.resolve(relance({fil: id, objet: String(der.subject || ''), dest, le: quand(der)})).catch(() => false)) continue;
      ouvrir({cle: 'rel-' + der.id, genre: 'relance', titre: String(der.subject || '(sans objet)'),
        detail: 'Sans réponse de ' + dest + ' depuis son mail du ' + jourCourt(quand(der)) + ' (' + Math.floor((t - quand(der)) / JOUR) + ' jours), fil ' + id + '. Relis le fil ; s’il faut relancer, prépare la relance en brouillon dans ce fil.'});
    }
    const cles = Object.keys(e.relVus); if (cles.length > 300) for (const c of cles.slice(0, cles.length - 300)) delete e.relVus[c];
  }
  /* une échéance des 7 jours qui n'est pas faite */
  async function echeances(t) {
    const rows = await onglet('Échéances'), hd = (rows[0] || []).map((h) => plat(h)), iS = hd.findIndex((h) => /^(statut|etat)/.test(h)), auj = ymdParis(t);
    rows.slice(1).forEach((r, k) => {
      const cells = (r || []).map((c) => String(c ?? '').trim()), iD = cells.findIndex((c) => dateCase(c)); if (iD < 0) return;
      const d = dateCase(cells[iD]), n = ecartJours(d, auj); if (!(n >= 0 && n <= 7)) return;
      if (iS >= 0 && FAIT.test(plat(cells[iS]))) return;
      const titre = cells.find((c, i) => i !== iD && i !== iS && c) || 'Échéance';
      ouvrir({cle: 'ech-' + hash(cells.join('|')), genre: 'echeance', titre, urgent: n <= 2,
        detail: 'Échéance le ' + jourDit(d) + ' (' + (n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : 'dans ' + n + ' jours') + '), ligne L' + (k + 2) + ' de l’onglet Échéances. Prépare ce qu’il lui faut (pièce, brouillon, rappel) et dis-lui ce qui est prêt.'});
    });
  }

  /* ---------- 3. les brouillons préparés ---------- */
  function noterBrouillon({id, fil = '', a = [], objet = '', texte = ''} = {}) {
    if (!id) return; const e = E();
    e.brouillons.push({id: String(id), fil: String(fil || ''), a: TXT([].concat(a).join(', '), 120), objet: TXT(objet, 120), at: now(), h: hash(norme(texte)), par: enRoutine() ? 'routine' : 'chat', etat: 'pret', vu: 0});
    if (e.brouillons.length > BROUILLONS_SUIVIS) e.brouillons.splice(0, e.brouillons.length - BROUILLONS_SUIVIS);
    save();
  }
  async function brouillons(t) {
    let lus = 0;
    for (const b of E().brouillons) {
      if (b.etat !== 'pret') continue;
      if (t - b.at > 8 * JOUR) { b.etat = 'oublie'; fermer('bro-' + b.id); continue; }
      if (!b.fil || t - b.at < 3600e3 || t - (b.vu || 0) < 3 * 3600e3 || lus >= FILS_PAR_TIC) continue;
      lus++; let ms; try { ms = await messages(b.fil); } catch { continue; }
      b.vu = t;
      const partis = ms.filter((m) => etiq(m).includes('SENT') && !etiq(m).includes('DRAFT') && quand(m) >= b.at - 60e3);
      if (partis.length) { b.etat = partis.some((m) => hash(norme(sansCitation(m.plaintextBody))) === b.h) ? 'tel' : 'retouche'; fermer('bro-' + b.id); }
      else if (!ms.some((m) => etiq(m).includes('DRAFT'))) { b.etat = 'jete'; fermer('bro-' + b.id); }
      else if (t - b.at >= BROUILLON_ATTEND_MS && !b.signale) { b.signale = t;
        ouvrir({cle: 'bro-' + b.id, genre: 'brouillon', titre: b.objet || '(sans objet)', detail: 'Brouillon prêt depuis le ' + jourCourt(b.at) + ' pour ' + (b.a || 'son destinataire') + ', pas encore parti' + (b.fil ? ', fil ' + b.fil : '') + '. Rappelle-le-lui en une ligne (rien à réécrire).'}); }
    }
  }

  /* ---------- 4. les mails de la file restés sans traitement ---------- */
  async function nonTraites(t) {
    const enAttente = file().filter((x) => x && x.etat === 'a_traiter' && !x.auto);   /* 0.186.0 : un mail automatique attend le réveil suivant, sans relance ni alerte */
    const aRelancer = enAttente.filter((x) => !x.relance && t - (x.recu || t) >= NON_TRAITE_MS);
    if (aRelancer.length && reveiller('courrier-rappel')) { for (const x of aRelancer) x.relance = t; save(); }
    const oublies = enAttente.filter((x) => x.relance && !x.alerte && t - x.relance >= NON_TRAITE_MS);
    if (oublies.length) {
      for (const x of oublies) x.alerte = t; save();
      try { await push({title: 'OpenBot : ' + pl(oublies.length, 'mail') + ' pas traité' + (oublies.length > 1 ? 's' : ''), body: 'Reçu' + (oublies.length > 1 ? 's' : '') + ' il y a plus d’une heure et demie ; le Réveil a été relancé une fois, toujours rien. Regarde l’app OpenBot.', url: '/#voir-routine-reveil', tag: 'proactif-non-traite'}); }
      catch (e) { log('proactif : notification non partie (' + TXT((e && e.message) || e, 80) + ')'); }
    }
  }

  let enCours = false;
  async function tic() {
    if (enCours || !actif()) return; enCours = true;
    try {
      const t = now(), e = E();
      await nonTraites(t);
      let n = 0; for (const x of file()) { if (n >= 5) break; if (x && x.etat === 'a_traiter' && typeof x.fiche !== 'string') { n++; await fiche(x); } }
      if (t - (e.lu || 0) < periode) return;
      e.lu = t;
      for (const [nom, fn] of [['brouillons', brouillons], ['relances', relances], ['échéances', echeances]]) { try { await fn(t); } catch (err) { log('proactif : ' + nom + ' : ' + TXT((err && err.message) || err, 120)); } }
      save();
    } finally { enCours = false; }
  }

  /* ---------- le bilan de la semaine ---------- */
  function bilan(jours = 7) {
    const t = now(), de = t - jours * JOUR, e = E();
    const f = file().filter((x) => x && (x.recu || 0) >= de), faits = f.filter((x) => x.etat === 'traite' && x.traiteLe), delais = faits.map((x) => (x.traiteLe - x.recu) / 60e3).sort((a, b) => a - b);
    const med = delais.length ? Math.round(delais.length % 2 ? delais[(delais.length - 1) / 2] : (delais[delais.length / 2 - 1] + delais[delais.length / 2]) / 2) : null;
    const br = e.brouillons.filter((b) => b.at >= de && b.par === 'routine'), c = (s) => br.filter((b) => b.etat === s).length;
    const at = e.attentes.filter((a) => a.depuis >= de), os = (ordres() || []).filter((o) => o && o.origine === 'routine' && o.at >= de), ann = os.filter((o) => o.annule).length;
    return ['Sur ' + jours + ' jours, l’Assistant de lui-même :',
      '- Mails : ' + pl(f.length, 'entré') + ' en file, ' + pl(faits.length, 'traité') + (med != null ? ' (délai médian ' + med + ' min)' : '') + ', ' + pl(f.filter((x) => x.relance).length, 'relancé') + ' une fois, ' + pl(f.filter((x) => x.alerte).length, 'signalé') + ' non traité' + (f.filter((x) => x.alerte).length > 1 ? 's' : '') + ', ' + f.filter((x) => x.etat === 'a_traiter').length + ' encore en file.',
      '- Brouillons préparés de lui-même : ' + br.length + ' ; ' + pl(c('tel'), 'envoyé tel quel', 'envoyés tels quels') + ', ' + pl(c('retouche'), 'retouché') + ', ' + pl(c('jete'), 'jeté') + ', ' + c('pret') + ' pas encore parti' + (c('pret') > 1 ? 's' : '') + '.',
      '- Affaires signalées (relances, échéances, brouillons en attente) : ' + at.length + ', dont ' + pl(at.filter((a) => a.etat === 'traite').length, 'traitée') + '.',
      '- Actions faites seul d’après un mail : ' + os.length + ', dont ' + pl(ann, 'annulée') + ' par lui.'].join('\n');
  }
  function etat() {
    const e = E(), b = {}; for (const x of e.brouillons) b[x.etat] = (b[x.etat] || 0) + 1;
    return {lu: e.lu || 0, attentes: e.attentes.slice(-30).map((a) => ({cle: a.cle, genre: a.genre, titre: a.titre, detail: a.detail, depuis: a.depuis, etat: a.etat, resume: a.resume || '', traiteLe: a.traiteLe || 0})), brouillons: b, bilan: bilan()};
  }
  return {fiche, dues, traiter, noterBrouillon, tic, bilan, etat};
}
