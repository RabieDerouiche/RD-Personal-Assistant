/* JARVIS OS — ses commandes, lues dans ses mails (0.120.0).
   Sa demande du 30/11/2026 : « il faut un suivi des achats effectués, en cours de livraison, un suivi de statut ; pas besoin d'aller pinguer le
   vendeur, mais à chaque mail reçu (en préparation, en cours de livraison, livrée) une petite mise à jour ; pour chaque achat : de quoi il
   s'agit, la date prévue de livraison ; me donner la main pour dire livré, annulé, retourné ; jusqu'à quelle date je peux retourner » ; et :
   « j'ai pas donné l'accès à ma boîte mail pour faire moi-même le travail : il a lu que j'ai acheté ce que je suivais, qu'il me propose de
   fermer le suivi ».
   SANS IA : des règles, comme le Radar. Toutes les 15 minutes (les 3 derniers jours ; 60 jours la première fois), JARVIS cherche les mails de
   commande, d'expédition, de livraison, d'annulation, de retour ; chaque mail compris devient un relevé ; les commandes sont RECONSTRUITES à
   chaque lecture à partir de tous les relevés rangés par date : l'ordre dans lequel les mails ont été lus ne change donc jamais le résultat
   (la leçon du Radar, le même jour). Rien n'est écrit ailleurs sans son oui : la proposition de fermer un suivi de prix attend dans « Pour
   moi ». Sur son serveur seulement (commandes.json, 600) : aucun outil MCP, rien dans la mémoire, aucun montant dans une notification.
   Une adresse de suivi n'est jamais composée : c'est celle du mail, telle quelle, ou rien. Pas de photo : Gmail ne donne ici que le texte. */
import fs from 'node:fs'; import crypto from 'node:crypto';
/* Rien n'est importé du Radar (son banc l'interdit : aucun module ne doit pouvoir lire ses montants) : les deux petites aides sont recopiées ici. */
const INTERMEDIAIRES = /^(paypal\.(fr|com)|stripe\.com|link\.com|wise\.com|lydia-app\.com|sumup\.com|paddle\.com|klarna\.com|alma\.eu|oney\.fr|cofidis\.fr|floa\.fr|floabank\.fr|younited-credit\.com|scalapay\.com)$/;
const montantDe = (v) => { let t = String(v == null ? '' : v).replace(/[\s\u00a0\u202f]/g, ''); if (!/^\d[\d.,]*$/.test(t)) return null;
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''); else if (/,\d{1,2}$/.test(t)) t = t.replace(',', '.'); else t = t.replace(/,/g, '');
  const n = Math.round(parseFloat(t) * 100) / 100; return Number.isFinite(n) ? n : null; };

const plat = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘ʼ´`]/g, "'").replace(/&nbsp;|[  ]/g, ' ').toLowerCase();
const TXT = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const hash = (s) => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 12);
const estQuota = (e) => /quota|rate ?limit|\b429\b|too many requests|userRateLimitExceeded|resource has been exhausted/i.test(String((e && e.message) || e));
const ymdParis = (ms) => new Intl.DateTimeFormat('fr-CA', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(ms));
const plusJours = (ymd, n) => { const [y, m, j] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, j + n)).toISOString().slice(0, 10); };
const domaineDe = (a) => (String(a || '').toLowerCase().match(/@([a-z0-9.-]+)/) || [])[1] || '';

/* ---------- les dates écrites dans un mail (français, anglais, chiffres) ---------- */
const MOIS = {janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12, janv: 1, fevr: 2, avr: 4, juil: 7};
const NOMS_MOIS = Object.keys(MOIS).sort((a, b) => b.length - a.length).join('|');
const RE_DATES = new RegExp('\\b(\\d{1,2})(?:er|st|nd|rd|th)? (' + NOMS_MOIS + ')\\.?(?: (\\d{4}))?\\b|\\b(' + NOMS_MOIS + ')\\.? (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?\\b|\\b(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?\\b', 'g');
/* toutes les dates d'un texte (déjà mis à plat), rendues « AAAA-MM-JJ » ; sans année : celle du mail, l'an suivant si le jour est passé de plus de 60 jours */
export function datesDans(s, ref) {
  const r = new Date(ref), out = [];
  for (const m of String(s).matchAll(RE_DATES)) {
    const j = +(m[1] || m[5] || m[7]), mo = m[2] ? MOIS[m[2]] : m[4] ? MOIS[m[4]] : +m[8]; let a = +(m[3] || m[6] || m[9] || 0);
    if (!(j >= 1 && j <= 31 && mo >= 1 && mo <= 12)) continue;
    if (a && a < 100) a += 2000;
    if (!a) { a = r.getUTCFullYear(); if (Date.UTC(a, mo - 1, j) < r.getTime() - 60 * 864e5) a++; }
    const d = new Date(Date.UTC(a, mo - 1, j)); if (d.getUTCMonth() !== mo - 1) continue;
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

/* ---------- ce qu'un mail dit ---------- */
const PUB = /\bpanier\b|commandez|black friday|cyber monday|\bsoldes\b|code promo|\bpromo(tion)?s?\b|-\s?\d{1,2} ?%|\boffres?\b|nouveautes?|newsletter|derniere chance|ventes? privees?|livre(e|es|s)? gratuit|livraison gratuite|parrain/;
const GENRES = [['remboursement', /\brembours|\brefund/], ['annulation', /\bannulee?s?\b|cancell?ed|annulation de (votre |ta )?commande/],
  ['retour', /votre retour\b|\bretour (a bien ete |bien )?(enregistre|recu|accepte|pris en compte)|etiquette de retour|return (label|received|confirmed)/],
  ['echec', /n'avons pas pu|n'a pas pu etre (livre|remis)|avis de passage|tentative de livraison|delivery attempt|could not be delivered|missed delivery/],
  ['livree', /\b(a ete|est|bien) livree?s?\b|colis livre|livraison effectuee|(has|have) been delivered|was delivered|\bdelivered\b/],
  ['retrait', /point (de )?retrait|point relais|\ba retirer\b|disponible en (point|magasin|relais)|ready for (pickup|collection)|mis a disposition/],
  ['livraison', /en cours de livraison|arrive aujourd|colis arrive|out for delivery|sera livree? aujourd|livraison (prevue )?aujourd/],
  ['expedition', /expedi|\bremise? (a|au|aux) |pris en charge|\bshipped\b|on its way|\ben route\b|en cours d'acheminement|a quitte/],
  ['preparation', /en (cours de )?preparation|being prepared|preparons|is being processed/],
  ['commande', /confirmation de (votre |ta )?commande|commande .{0,24}(confirmee|recue|enregistree|validee)|merci pour (votre|ta) commande|order .{0,30}(confirm|received)|order confirmation|\byour order\b/],
  ['info', /\bcommande\b|\border\b|\bcolis\b|\bparcel\b|\bpackage\b/]];
const TRANSPORTEURS = [['Colissimo', /colissimo/], ['Chronopost', /chronopost/], ['Mondial Relay', /mondial ?-?relay/], ['Relais Colis', /relais ?colis/], ['DHL', /\bdhl\b/], ['UPS', /\bups\b/], ['DPD', /\bdpd\b/], ['GLS', /\bgls\b/], ['FedEx', /fedex/], ['Amazon Logistics', /amazon logistics/], ['La Poste', /la ?poste|lettre suivie/]];
/* l'expéditeur n'est pas le marchand : boutique hébergée, service de suivi de colis, transporteur */
const PLATEFORME = /shopify|shipup|sendcloud|aftership|parcellab|colissimo|laposte|chronopost|mondial-?relay|relaiscolis|\bdhl\b|\bups\b|\bdpd\b|\bgls\b|fedex|plateforme|suivi|notif|tracking/;
const nomPropre = (s) => TXT(String(s || '').replace(/[|<>"]/g, ' '), 40);
function marchandDe(m, o) {
  const dom = domaineDe(m.sender), nom = nomPropre(m.nom), objet = String(m.objet || '');
  let x = (objet.match(/\bfrom ([^!|]{2,40}?)(?: is | has | was | have |\s*!|\s*$)/i) || [])[1] || (objet.match(/\bcolis ((?:[A-ZÀ-Ý][\wÀ-ÿ.&'’-]*\s?){1,5}?)\s+(?:va |est |a été |sera |arrive)/) || [])[1]
    || (String(m.texte || '').match(/\b(?:chez|from) ((?:[A-ZÀ-Ý][\wÀ-ÿ.&'’-]*\s?){1,5}?)\s+(?:est |a été |was |is |has )/) || [])[1] || '';
  x = nomPropre(x).replace(/[.\s]+$/, (f) => (/^[A-Za-z](\.[A-Za-z])+\.?$/.test(nomPropre(x)) ? f.replace(/\s+$/, '') : '')).trim();
  if (x && !TRANSPORTEURS.some(([, re]) => re.test(plat(x)))) return x;
  if (nom && !TRANSPORTEURS.some(([, re]) => re.test(plat(nom))) && !PLATEFORME.test(plat(nom)) && !/^(no-?reply|service client|customer service|info|contact|bonjour|hello)$/i.test(nom)) return nom;
  if (PLATEFORME.test(dom) || TRANSPORTEURS.some(([, re]) => re.test(dom))) {   /* « les-bonnes-couches@service-de-suivi » : le marchand est avant l'arobase */
    const loc = String(m.sender || '').split('@')[0].toLowerCase();
    return /^[a-z0-9]+(-[a-z0-9]+)+$/.test(loc) && !/reply|notif|service|info/.test(loc) ? loc.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') : '';
  }
  const base = dom.split('.').slice(-2, -1)[0] || '';
  return nom || (base ? base.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '');
}
const urlSure = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && u.length <= 300 && !/^\d+(\.\d+){3}$/.test(x.hostname) && x.hostname.includes('.') && !x.username; } catch { return false; } };
export function lireCommande(m) {
  const objet = TXT(m.objet, 200), texte = String(m.texte || '').slice(0, 60000), o = plat(objet), t = plat(texte), tout = o + ' \n ' + t, date = m.date && !isNaN(Date.parse(m.date)) ? new Date(m.date).toISOString() : new Date(0).toISOString();
  const base = {id: String(m.id || ''), fil: String(m.fil || ''), le: date, objet: TXT(objet, 120)};
  if (INTERMEDIAIRES.test(domaineDe(m.sender)) || PUB.test(o)) return {...base, genre: 'autre'};
  /* le genre se lit dans l'objet ; le début du texte ne précise que si l'objet parle déjà d'une commande ou d'un colis (une lettre commerciale qui écrit « expédié sous 24 h » n'est pas une expédition) */
  const go = (GENRES.find(([, re]) => re.test(o)) || [])[0] || 'autre', genre = go === 'info' ? (GENRES.slice(0, 9).find(([, re]) => re.test(t.slice(0, 400))) || [])[0] || 'info' : go;
  if (genre === 'autre') return {...base, genre};
  const marchand = marchandDe({...m, objet, texte: texte.slice(0, 3000)}, o), cle = plat(marchand).replace(/[^a-z0-9]/g, '');
  /* le numéro de commande : il porte au moins un chiffre */
  let numero = '';
  for (const src of [objet, texte.slice(0, 6000)]) { for (const x of src.matchAll(/(?:commande|order|cde)\s*(?:n°|nº|no\.?|numéro|numero|number|num\.?)?\s*:?\s*#?\s*([A-Z0-9][A-Z0-9-]{3,19})\b|#\s?([A-Z0-9][A-Z0-9-]{3,19})\b/gi)) { const v = (x[1] || x[2] || '').toUpperCase(); if (/\d/.test(v) && !/^\d{1,3}$/.test(v)) { numero = v; break; } } if (numero) break; }
  const sv = (objet + ' ' + texte.slice(0, 8000)).match(/(?:suivi|tracking|colis|parcel)\s*(?:n°|nº|no\.?|numéro|numero|number)?\s*:?\s*#?\s*([A-Z0-9]{10,30})\b/i), suivi = sv && (sv[1].match(/\d/g) || []).length >= 8 ? sv[1].toUpperCase() : '';
  const articles = [];
  for (const brut of texte.slice(0, 20000).split(/\n|\|/)) { const l = brut.replace(/\s+/g, ' ').trim(); if (l.length < 5 || l.length > 400 || /total|livraison|tva|remise/i.test(l)) continue;
    const a = l.match(/^(.{3,300}?)\s*[×x]\s*(\d{1,2})$/) || l.match(/^(.{3,300}?)\s*(?:quantité|quantity|qté|qty)\s*:?\s*(\d{1,2})$/i), b = !a && l.match(/^(\d{1,2})\s*[×x]\s+(.{3,300})$/);
    if (a || b) { articles.push({nom: TXT(a ? a[1] : b[2], 80), quantite: Math.max(1, Math.min(99, +(a ? a[2] : b[1])))}); if (articles.length >= 8) break; } }
  const tots = [...texte.slice(0, 20000).matchAll(/total(?: ttc| de la commande| payé| à payer)?[^\d€\n]{0,24}?(\d[\d   .,]*)\s*€/gi)], total = tots.length ? montantDe(tots[tots.length - 1][1]) : null;
  /* la date prévue : dans les 110 signes qui suivent « livraison prévue », « estimated delivery »… ; deux dates après « entre » : un intervalle */
  let prevue = null, prevueFin = null; const pk = tout.match(/livraison (prevue|estimee)|date de livraison|sera livree?|estimated delivery|expected delivery|delivery date|arrivera/);
  if (pk) { const seg = tout.slice(pk.index, pk.index + 130), ds = datesDans(seg, date); if (ds.length) { prevue = ds[0]; prevueFin = ds.length > 1 && /entre|between| et le | and | - |au /.test(seg) && ds[1] > ds[0] ? ds[1] : ds[0]; } }
  const rk = tout.match(/(retour|retourner|return)[^.|\n]{0,80}?(jusqu'au|avant le|until|before|by) /), retourJusqua = rk ? datesDans(tout.slice(rk.index, rk.index + 160), date)[0] || null : null;
  const transporteur = (TRANSPORTEURS.find(([, re]) => re.test(o)) || TRANSPORTEURS.find(([, re]) => re.test(t.slice(0, 4000))) || TRANSPORTEURS.find(([, re]) => re.test(plat(m.nom) + ' ' + domaineDe(m.sender))) || [])[0] || '';
  const urls = (texte.match(/https:\/\/[^\s\])>"']+/g) || []).filter(urlSure), suiviUrl = urls.find((u) => /suivi|track|colis|parcel|shipment|livraison/i.test(u)) || '';
  return {...base, genre, marchand, cle, numero, suivi, articles, total: typeof total === 'number' && total > 0 && total < 1e6 ? total : null, prevue, prevueFin, retourJusqua, transporteur, suiviUrl};
}

/* ---------- les commandes ---------- */
const STATUT = {commande: 'commandee', preparation: 'preparee', expedition: 'expediee', livraison: 'en_livraison', retrait: 'a_retirer', echec: 'non_remise', livree: 'livree', annulation: 'annulee', retour: 'retournee', remboursement: 'remboursee'};
const RANG = {commandee: 1, preparee: 2, expediee: 3, en_livraison: 4, a_retirer: 4, non_remise: 4, livree: 5, retournee: 6, remboursee: 7, annulee: 8};
const DIT = {commandee: 'Commande confirmée', preparee: 'En préparation', expediee: 'Expédiée', en_livraison: 'En cours de livraison', a_retirer: 'Disponible en point de retrait', non_remise: 'Non remise : avis du transporteur', livree: 'Livrée', annulee: 'Commande annulée', retournee: 'Retour enregistré', remboursee: 'Remboursée'};
const ANNONCE = {expediee: 'expédiée', en_livraison: 'en cours de livraison', a_retirer: 'à retirer en point de retrait', non_remise: 'non remise', livree: 'livrée', annulee: 'annulée', remboursee: 'remboursée'};
const VIDES = new Set(['les', 'des', 'pour', 'avec', 'sans', 'sur', 'the', 'and', 'for', 'with', 'generation', 'gen', 'edition', 'version', 'modele', 'model', 'nouveau', 'nouvelle', 'new', 'pack', 'lot']);
const mots = (s) => [...new Set(plat(s).replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 3 && !VIDES.has(w)))];
const REQUETE = '{subject:commande subject:order subject:expédié subject:expédiée subject:expédition subject:shipped subject:livraison subject:livré subject:livrée subject:delivered subject:colis subject:"point de retrait" subject:retour subject:remboursement subject:refund subject:annulée subject:cancelled} -in:spam -in:trash -in:sent -category:promotions';

export function createCommandes({file, gmail, push = async () => [], now = Date.now, log = () => {}, prix = {suivis: async () => [], acheter: async () => ({ok: false, error: 'Pilotage absent.'})}, periode = 15 * 60000, pauseQuota = 60000}) {
  const VIDE = () => ({v: 1, recs: [], vus: [], fils: {}, main: {}, retirees: [], props: [], refus: [], examinees: [], alertes: [], depart: false, statuts: {}, lu: 0});
  let C = VIDE();
  try { if (fs.existsSync(file)) { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (!j || typeof j !== 'object' || !Array.isArray(j.recs)) throw new Error('forme'); C = {...VIDE(), ...j}; } }
  catch (e) { try { fs.renameSync(file, file + '.abime-' + now()); } catch { /* rien */ } log('commandes : commandes.json illisible, mis de côté'); C = VIDE(); }
  const sauver = () => { try { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(C), {mode: 0o600}); fs.renameSync(tmp, file); } catch (e) { log('commandes : commandes.json non enregistré (' + TXT((e && e.message) || e, 120) + ')'); } };
  let occupe = null, erreur = '', dernierTic = 0;
  const attente = (ms) => new Promise((r) => setTimeout(r, ms));
  async function gm(fn) { for (let k = 0; ; k++) { try { return await fn(); } catch (e) { if (!estQuota(e) || k >= 3) throw e; log('commandes : limite de Gmail atteinte, reprise après une pause'); await attente(pauseQuota); } } }

  /* reconstruire toutes les commandes à partir des relevés, du plus ancien au plus récent : l'ordre de lecture n'y change rien */
  function construire() {
    const cmds = [], proche = (x, r, j) => Math.abs(Date.parse(r.le) - Date.parse(x.recs[x.recs.length - 1].le)) <= j * 864e5;
    for (const r of C.recs.slice().sort((a, b) => (a.le < b.le ? -1 : a.le > b.le ? 1 : a.id < b.id ? -1 : 1))) {
      let c = null;
      if (r.numero) c = cmds.find((x) => x.numero === r.numero && (!r.cle || !x.cle || x.cle === r.cle)) || (r.cle ? cmds.find((x) => x.cle === r.cle && !x.numero && !x.clos && proche(x, r, 30)) : null);
      if (!c && r.suivi) c = cmds.find((x) => x.suivis.has(r.suivi));
      if (!c && r.cle && !r.numero) c = cmds.slice().reverse().find((x) => x.cle === r.cle && !x.clos && proche(x, r, 45));
      if (!c) { if (['info', 'retour', 'remboursement'].includes(r.genre) || (!r.cle && !r.transporteur)) continue;   /* rien à quoi le rattacher : pas une commande à lui seul */
        c = {recs: [], cle: r.cle, marchand: r.marchand, numero: '', suivis: new Set(), clos: false}; cmds.push(c); }
      if (r.suivi && r.cle) { const col = cmds.find((x) => x !== c && !x.cle && x.suivis.has(r.suivi)); if (col) { c.recs.push(...col.recs); cmds.splice(cmds.indexOf(col), 1); } }   /* le colis d'un transporteur rejoint sa commande */
      c.recs.push(r); if (r.numero && !c.numero) c.numero = r.numero; if (r.cle && !c.cle) { c.cle = r.cle; c.marchand = r.marchand; } if (r.suivi) c.suivis.add(r.suivi);
      if (r.genre === 'annulation') c.clos = true;
    }
    return cmds.map(deriver).filter(Boolean);
  }
  function deriver(c) {
    const recs = c.recs.slice().sort((a, b) => (a.le < b.le ? -1 : 1)), premier = recs[0], id = 'c' + hash(c.numero ? c.cle + '|' + c.numero : premier.id);
    if (C.retirees.includes(id)) return null;
    const pas = recs.filter((r) => STATUT[r.genre]).map((r) => ({le: r.le, statut: STATUT[r.genre]})), a = (s) => pas.some((p) => p.statut === s);
    let statut = a('annulee') ? 'annulee' : a('remboursee') ? 'remboursee' : a('retournee') ? 'retournee' : a('livree') ? 'livree' : (pas.slice().sort((x, y) => (x.le < y.le ? -1 : x.le > y.le ? 1 : RANG[x.statut] - RANG[y.statut])).pop() || {statut: 'commandee'}).statut;
    /* son geste tient tant qu'aucun mail plus récent que lui ne dit plus avancé */
    let main = C.main[id] || null;
    if (main && pas.some((p) => Date.parse(p.le) > main.le && RANG[p.statut] > RANG[main.statut])) { delete C.main[id]; main = null; }
    if (main) statut = main.statut;
    const etapes = []; for (const p of pas) { if (!etapes.length || etapes[etapes.length - 1].statut !== p.statut) etapes.push({le: ymdParis(Date.parse(p.le)), statut: p.statut, texte: DIT[p.statut] + (p.statut === 'expediee' && dernier('transporteur') ? ' par ' + dernier('transporteur') : '')}); }
    function dernier(k) { for (let i = recs.length - 1; i >= 0; i--) if (recs[i][k]) return recs[i][k]; return ''; }
    if (main) etapes.push({le: ymdParis(main.le), statut: main.statut, texte: DIT[main.statut] + ' (dit par toi)'});
    const conf = recs.find((r) => r.genre === 'commande') || premier, arts = recs.slice().sort((x, y) => (y.articles || []).length - (x.articles || []).length || (x.genre === 'commande' ? -1 : 1))[0].articles || [];
    const livreLe = main && main.statut === 'livree' ? ymdParis(main.le) : (pas.find((p) => p.statut === 'livree') ? ymdParis(Date.parse(pas.find((p) => p.statut === 'livree').le)) : ''), rj = dernier('retourJusqua');
    const fin = Date.parse(recs[recs.length - 1].le), finie = ['annulee', 'retournee', 'remboursee'].includes(statut) || (statut === 'livree' && now() - Math.max(fin, main ? main.le : 0) > 30 * 864e5);
    if (finie && now() - Math.max(fin, main ? main.le : 0) > 90 * 864e5) return null;
    const transporteur = dernier('transporteur'), retour = statut === 'annulee' ? null : rj ? {jusqua: rj, estime: false} : statut === 'livree' && livreLe ? {jusqua: plusJours(livreLe, 14), estime: true} : null;
    /* un délai qui expire (0.121.0) : les trois derniers jours d'un retour, un colis qui attend depuis quatre jours en point de retrait */
    const auj = ymdParis(now()), ecart = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5), fr = (d) => d.slice(8) + '/' + d.slice(5, 7); let alerte = null;
    if (statut === 'livree' && retour) { const j = ecart(auj, retour.jusqua);
      if (j >= 0 && j <= 3) alerte = {genre: 'retour', jours: j, texte: (j === 0 ? 'Dernier jour pour un retour' : 'Retour possible encore ' + j + ' jour' + (j > 1 ? 's' : '')) + ' (jusqu’au ' + fr(retour.jusqua) + (retour.estime ? ', date estimée : 14 jours après la livraison' : '') + ').'}; }
    if (statut === 'a_retirer' && !main) { const d = pas.filter((x) => x.statut === 'a_retirer').pop(), j = d ? ecart(ymdParis(Date.parse(d.le)), auj) : 0;
      if (j >= 4) alerte = {genre: 'retrait', jours: j, texte: 'Ton colis t’attend en point de retrait depuis ' + j + ' jours : un point de retrait ne le garde que quelques jours avant de le renvoyer.'}; }
    return {id, marchand: c.marchand || (transporteur ? 'Colis ' + transporteur : 'Colis'), numero: c.numero || '', articles: arts.slice(0, 8).map((x) => ({nom: x.nom, quantite: x.quantite || 1, photo: ''})), total: (recs.find((r) => r.genre === 'commande' && r.total) || recs.find((r) => r.total) || {}).total || null,
      statut, etapes: etapes.slice(-12), commandeLe: ymdParis(Date.parse(conf.le)), prevue: dernier('prevue') || null, prevueFin: dernier('prevueFin') || null, transporteur, suiviUrl: dernier('suiviUrl'),
      retour, alerte,
      mail: {objet: conf.objet || '', url: conf.fil ? 'https://mail.google.com/mail/u/0/#all/' + conf.fil : ''}, main: !!main, finie, _conf: recs.some((r) => r.genre === 'commande'), _clos: c.clos, _cle: c.cle};
  }
  const propre = ({_conf, _clos, _cle, ...c}) => c;
  const rang = (c) => (c.finie ? 9 : ['a_retirer', 'non_remise'].includes(c.statut) ? 0 : 6 - Math.min(5, RANG[c.statut] || 1));
  const etat = () => ({maj: C.lu || 0, lecture: {enCours: !!occupe, erreur}, commandes: construire().sort((a, b) => rang(a) - rang(b) || (a.commandeLe < b.commandeLe ? 1 : -1)).map(propre), propositions: C.props.slice()});

  /* après une lecture : ce qui a bougé (notifications), ce qui ressemble à un produit suivi (propositions) */
  async function suite(depart) {
    const cmds = construire(), avant = C.statuts || {}, bouge = [];
    for (const c of cmds) { if (avant[c.id] && avant[c.id] !== c.statut && ANNONCE[c.statut] && !c.main) bouge.push(c); else if (!avant[c.id] && !depart && ANNONCE[c.statut] && c.statut !== 'livree' && !c.finie && !c._conf) bouge.push(c); }
    C.statuts = Object.fromEntries(cmds.map((c) => [c.id, c.statut]));
    const nom = (c) => (c.articles[0] ? c.articles[0].nom : 'Ta commande') + (c.marchand ? ' (' + c.marchand + ')' : '');
    if (!depart && bouge.length > 3) await push({title: bouge.length + ' commandes ont bougé', body: bouge.slice(0, 5).map((c) => TXT(nom(c), 50) + ' : ' + ANNONCE[c.statut]).join('\n'), url: '/#achats', tag: 'commandes-' + now()}).catch(() => {});
    else if (!depart) for (const c of bouge) await push({title: TXT(nom(c), 60) + ' : ' + ANNONCE[c.statut], body: c.statut === 'livree' ? 'Livrée' + (c.retour ? ' : retour possible jusqu’au ' + c.retour.jusqua.split('-').reverse().join('/') + '.' : '.') : c.statut === 'a_retirer' ? 'Ton colis t’attend en point de retrait.' : c.statut === 'non_remise' ? 'Le colis n’a pas pu t’être remis : regarde l’avis du transporteur.' : c.prevue ? 'Livraison prévue le ' + c.prevue.split('-').reverse().join('/') + '.' : 'Mis à jour d’après ton mail.', url: '/#voir-commande-' + c.id, tag: 'commande-' + c.id}).catch(() => {});
    /* un délai qui expire : prévenu une fois par délai, jamais la nuit (l'alerte attend le matin sur la commande) */
    const h = +new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', hour: '2-digit', hour12: false}).format(new Date(now())).slice(0, 2);
    for (const c of cmds) { if (!c.alerte || c.finie) continue; const k = c.id + '|' + c.alerte.genre; if (C.alertes.includes(k)) continue;
      if (depart) { C.alertes.push(k); continue; } if (h < 8 || h >= 21) continue;
      C.alertes = C.alertes.concat([k]).slice(-400);
      await push({title: c.alerte.genre === 'retour' ? 'Retour : ' + (c.alerte.jours === 0 ? 'dernier jour' : 'plus que ' + c.alerte.jours + ' jour' + (c.alerte.jours > 1 ? 's' : '')) : 'Un colis t’attend en point de retrait', body: TXT(nom(c), 60) + ' : ' + c.alerte.texte, url: '/#voir-commande-' + c.id, tag: 'commande-delai-' + c.id}).catch(() => {}); }
    /* une commande annulée ou remboursée retire sa proposition encore en attente */
    C.props = C.props.filter((p) => { const c = cmds.find((x) => x.id === p.commande); return c && !['annulee', 'remboursee'].includes(c.statut); });
    const neuves = cmds.filter((c) => c._conf && !c._clos && !C.examinees.includes(c.id) && (!depart || now() - Date.parse(c.commandeLe) < 14 * 864e5));
    if (neuves.length) { let suivis = []; try { suivis = (await prix.suivis()) || []; } catch { suivis = []; }
      for (const c of neuves) { C.examinees = C.examinees.concat([c.id]).slice(-400);
        for (const s of suivis) { if (!s || !s.produit) continue; const mp = mots(s.produit); if (!mp.length) continue;
          const art = c.articles.find((x) => { const ma = new Set(mots(x.nom)); return mp.every((w) => ma.has(w)) || (c._cle && mp.includes(c._cle) && mp.some((w) => w !== c._cle && ma.has(w))); }); if (!art) continue;
          const id = 'p' + hash(c.id + '|' + s.ligne + '|' + s.produit); if (C.refus.includes(id) || C.props.some((p) => p.id === id)) continue;
          C.props.push({id, commande: c.id, produit: TXT(s.produit, 120), ligne: +s.ligne || 0, prix: c.articles.length === 1 ? c.total : null, le: c.commandeLe, texte: 'Tu as commandé « ' + TXT(art.nom, 80) + ' »' + (c.marchand ? ' chez ' + c.marchand : '') + ' : je ferme le suivi du prix de « ' + TXT(s.produit, 80) + ' » ?'});
          if (!depart) await push({title: 'À toi : fermer le suivi de « ' + TXT(s.produit, 50) + ' » ?', body: 'Tu viens de le commander' + (c.marchand ? ' chez ' + c.marchand : '') + ' : dis oui dans JARVIS et le suivi du prix s’arrête.', url: '/#voir-commande-prop-' + id, tag: 'commande-prop-' + id}).catch(() => {}); } } }
  }
  function lire() {
    if (occupe) return occupe;
    occupe = (async () => {
      if (!gmail.lie()) return;
      const depart = !C.depart, r = await gm(() => gmail.chercher(REQUETE + (depart ? ' newer_than:60d' : ' newer_than:3d'), 100)), vus = new Set(C.vus), recs = [], marques = {fils: [], vus: []};
      for (const t of (r && r.threads) || []) { const h = t.historyId ? String(t.historyId) : '';
        if (h && C.fils[t.id] === h) continue;
        let x; try { x = await gm(() => gmail.fil(t.id)); } catch (e) { if (estQuota(e)) throw e; log('commandes : fil illisible'); continue; }
        if (h) marques.fils.push([t.id, h]);
        for (const m of (x && x.messages) || []) { if (vus.has(m.id) || (m.labelIds || []).includes('SENT')) continue; vus.add(m.id); marques.vus.push(m.id);
          let lu = null; try { lu = lireCommande({id: m.id, fil: m.threadId || t.id, sender: m.sender, nom: ((m.addressDisplayNames || [])[0] || {}).displayName, objet: m.subject, texte: m.plaintextBody, date: m.date}); } catch { lu = null; }
          if (lu && lu.genre !== 'autre') recs.push(lu); } }
      /* retenus d'abord, marqués « déjà lus » ensuite : une lecture coupée ne perd rien */
      const limite = now() - 150 * 864e5; C.recs = C.recs.concat(recs).filter((x) => Date.parse(x.le) > limite).slice(-600);
      for (const [id, h] of marques.fils) C.fils[id] = h; const cles = Object.keys(C.fils); if (cles.length > 3000) for (const k of cles.slice(0, cles.length - 3000)) delete C.fils[k];
      C.vus = C.vus.concat(marques.vus).slice(-4000);
      await suite(depart); C.depart = true; C.lu = now(); erreur = ''; sauver();
    })().catch((e) => { erreur = estQuota(e) ? 'Google limite la lecture de tes mails : nouvel essai dans un quart d’heure.' : 'Lecture de tes mails de commande interrompue.'; log('commandes : lecture impossible (' + TXT((e && e.message) || e, 160) + ')'); }).finally(() => { occupe = null; });
    return occupe;
  }
  function tic() { if (now() - dernierTic < periode) return; dernierTic = now(); lire().catch(() => {}); }

  /* ---------- ses gestes ---------- */
  function statutMain(id, statut) {
    const c = construire().find((x) => x.id === id); if (!c) return {status: 404, body: {ok: false, error: 'Commande introuvable.'}};
    if (statut === 'auto') delete C.main[id]; else if (['livree', 'annulee', 'retournee'].includes(statut)) C.main[id] = {statut, le: now()}; else return {status: 400, body: {ok: false, error: 'Statut inconnu (livree, annulee, retournee, auto).'}};
    C.statuts[id] = (construire().find((x) => x.id === id) || c).statut; if (statut === 'annulee') C.props = C.props.filter((p) => p.commande !== id);
    sauver(); return {status: 200, body: {ok: true, ...etat()}};
  }
  async function proposition(id, oui) {
    const p = C.props.find((x) => x.id === id); if (!p) return {status: 404, body: {ok: false, error: 'Proposition introuvable.'}};
    if (oui) { let r; try { r = await prix.acheter({produit: p.produit, ligne: p.ligne, montant: p.prix, le: p.le}); } catch (e) { r = {ok: false, error: TXT((e && e.message) || e, 160)}; }
      if (!r || !r.ok) return {status: 502, body: {ok: false, error: (r && r.error) || 'Écriture impossible dans tes prix suivis.'}}; }
    else C.refus = C.refus.concat([id]).slice(-300);
    C.props = C.props.filter((x) => x.id !== id); sauver(); return {status: 200, body: {ok: true, ...etat()}};
  }
  async function traiter(method, p, corps) {
    const b = async () => { try { return (typeof corps === 'function' ? await corps() : corps) || {}; } catch { return {}; } };
    if (p === '/api/commandes' && method === 'GET') return {status: 200, body: etat()};
    if (method !== 'POST') return null;
    if (p === '/api/commandes/statut') { const x = await b(); return statutMain(String(x.id || ''), String(x.statut || '')); }
    if (p === '/api/commandes/retirer') { const x = await b(), id = String(x.id || ''); if (!construire().some((c) => c.id === id)) return {status: 404, body: {ok: false, error: 'Commande introuvable.'}};
      C.retirees = C.retirees.concat([id]).slice(-300); C.props = C.props.filter((q) => q.commande !== id); delete C.main[id]; sauver(); return {status: 200, body: {ok: true, ...etat()}}; }
    if (p === '/api/commandes/proposition') { const x = await b(); return proposition(String(x.id || ''), x.oui === true); }
    if (p === '/api/commandes/lire') { lire().catch(() => {}); return {status: 202, body: {ok: true}}; }
    return null;
  }
  return {etat, lire, tic, traiter, attendre: () => occupe || Promise.resolve()};
}
