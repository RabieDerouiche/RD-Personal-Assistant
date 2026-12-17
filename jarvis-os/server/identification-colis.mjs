/* Indices explicitement écrits dans les avis de transport. Les liens ne sont
   jamais ouverts et seul le numéro est extrait des attributs HTML. */
const numeroValide = s => /^[A-Z0-9]{8,30}$/i.test(s) && (s.match(/\d/g) || []).length >= 8;
const champsSuivi = /^(?:trknbr|trknbrs|trackingnumbers?|tracking_?id|tracking_?no|tracking_?num|tracknums?|tracknumbers?|numeroColis|numeroSuivi|parcelnumber|awb|numsuivi|shipmentnumber)$/i;
export function suiviLien(lien) {
  try {
    const u = new URL(lien);
    if (u.protocol !== 'https:') return '';
    for (const [k,v] of u.searchParams) if (champsSuivi.test(k) && numeroValide(v)) return v.toUpperCase();
    const chemin = u.pathname.match(/\/(?:track|tracking|suivi|colis|parcel)\/([a-z0-9]{8,30})(?:\/|$)/i);
    if (chemin && numeroValide(chemin[1])) return chemin[1].toUpperCase();
  } catch { /* adresse incomplète */ }
  return '';
}

export function suiviHtml(html) {
  const ids = new Set();
  for (const m of String(html || '').slice(0, 500000).matchAll(/\bhref\s*=\s*["'](https:\/\/[^"'<>\s]{1,2048})["']/gi)) {
    const id = suiviLien(m[1].replace(/&amp;/gi, '&'));
    if (id) ids.add(id);
    if (ids.size > 1) return '';
  }
  return [...ids][0] || '';
}

export function suiviDe(source, fedex) {
  const texte = source.replace(/https?:\/\/\S+/gi, ' ').replace(/[  ]/g, ' ');
  const etiquette = /\b(?:suivi|tracking|colis|parcel|awb|waybill|num[ée]ro d['’]exp[ée]dition|shipment (?:id|number))\b[\s|:]*(?:fedex\s*)?(?:n[°º]|no\.?|num[ée]ro|number|id|#)?[\s|:#–-]*/gi;
  for (const m of texte.matchAll(etiquette)) {
    const suite = texte.slice(m.index + m[0].length, m.index + m[0].length + 60);
    const v = suite.match(/^(?:\d{4}[ -]\d{4}[ -]\d{4}|\d{3}[ -]\d{3}[ -]\d{3}[ -]\d{3}|[a-z0-9]{8,30})\b/i)?.[0]?.replace(/[ -]/g, '');
    if (v && numeroValide(v)) return v.toUpperCase();
  }
  // Un reçu peut simplement répéter le numéro Colissimo sans libellé.
  const colissimo = new Set((texte.match(/\b(?:6[AC]|8[A-Z])\d{11}\b/gi) || []).map(x => x.toUpperCase()));
  if (colissimo.size === 1) return [...colissimo][0];
  if (fedex) {
    const n = texte.match(/\bfedex\b[^\n]{0,40}?(?:#|:|–|-)\s*(\d{12}|\d{15})\b/i);
    if (n) return n[1];
  }
  const ids = new Set((source.match(/https:\/\/[^\s\])>"']{1,2048}/gi) || []).slice(0, 60).map(suiviLien).filter(Boolean));
  return ids.size === 1 ? [...ids][0] : '';
}

const exp = /(?:^|[\n|])\s*(?:exp[ée]diteur(?: du colis)?|envoy[ée] par|exp[ée]di[ée] par|shipper|shipped by|sender|ship from|from)\s*[:|\n]+\s*([^\n|<>]{2,65})/gi;
const avis = /\b[Vv]otre colis\s+(?:n[°º]\s*[A-Z0-9]{8,30}\s+)?([A-ZÀ-Ý0-9][^.|\n!]{1,50}?)(?=\s+(?:est|sera|a été|arrive|vous attend|va (?:vous )?être)(?![\wÀ-ÿ])|\s*[.!|])/g;
const provenance = /\b(?:colis|envoi|exp[ée]dition|shipment|package|parcel)\s+(?:en provenance de|de la part de|de chez|exp[ée]di[ée] par|from|de)\s+([^\n|<>]{2,55}?)(?=\s+(?:est|sera|a [ée]t[ée]|arrive|is|has|was|will)\b|[.!]?\s*(?:[\n|]|$))/gi;
export function expediteurValide(nom) {
  return /[a-zà-ÿ]/i.test(nom) && !/@|https?:|\d{5}|\b(?:fedex|colissimo|chronopost|la poste|votre|your|suivi|tracking|livraison|delivery|colis|retrait)\b/i.test(nom) &&
    !/^(?:(?:de )?vue|est|sera|arrive|disponible|en transit|vous attend|n[°º]|exp[ée]diteur|inconnu|non renseign[ée])(?:\b|$)/i.test(nom);
}
export function expediteurDe(source) {
  // « Ne perdez pas votre colis de vue » est un pied de page, même placé avant l'avis.
  const texte = source.replace(/[\u00a0\u202f]/g, ' ').replace(/[\u200b\ufeff]/g, '');
  for (const re of [exp, avis, provenance]) {
    for (const m of texte.matchAll(re)) {
      const nom = m[1].trim().replace(/[.!]+$/, '').trim();
      if (expediteurValide(nom)) return nom;
    }
  }
  return '';
}
export function contenuDe(source) {
  const nom = source.match(/(?:^|[\n|])\s*(?:contenu(?: du colis| de l['’]envoi)?|description (?:du contenu|des marchandises|du colis)|marchandises?|package contents|contents|goods description|commodity description|item description|article|produit)\s*[:|\n]+\s*([^|\n<>]{3,110})/i)?.[1]?.trim();
  return nom && /[a-zà-ÿ]{3}/i.test(nom) && !/@|https?:|\b(?:code|suivi|tracking|livraison|delivery|documents?|non renseign[ée]|inconnu|unknown|colis|parcel|package)\b/i.test(nom) ? nom : '';
}

// L'expéditeur commercial figure parfois dans le nom affiché, ex. « Atelier via FedEx ».
export function enseigneAffichee(nom, transporteur) {
  if (!nom || !transporteur) return '';
  const position = nom.toLowerCase().indexOf(transporteur.toLowerCase());
  if (position < 0) return '';
  const avant = nom.slice(0, position).match(/^(.{3,60}?)\s+(?:via|par|with|[-–|])\s*$/i);
  const apres = nom.slice(position + transporteur.length).match(/^\s+(?:pour|for|on behalf of|de la part de)\s+(.{3,60})$/i);
  const x = (avant || apres)?.[1]?.trim();
  return x && !/colis|livraison|notification|tracking|delivery|service|https?:|@|\d{5}/i.test(x) ? x : '';
}

// « Commande <enseigne> <référence> », y compris dans un tableau HTML.
// Ne jamais retenir un montant, une date ou deux références dans un même titre.
export function referenceAchat(texte) {
  const refs = new Map();
  for (const ligne of String(texte || '').split('\n')) {
    const debut = ligne.match(/\b(?:commande|order)\b\s*[:|#-]?\s*(.{1,95})/i);
    if (!debut) continue;
    const suite = debut[1].replace(/[|\u00a0\u202f]/g, ' ');
    const ids = [...suite.matchAll(/\b[A-Z0-9][A-Z0-9-]{6,28}[A-Z0-9]\b/gi)].filter(m =>
      /\d/.test(m[0]) && !/^(?:\d{4}-\d\d-\d\d|\d\d-\d\d-\d{4})$/.test(m[0]));
    if (ids.length > 1) return null;
    if (!ids.length) continue;
    const prefixe = suite.slice(0, ids[0].index).replace(/(?:n[°º]|no\.?|num[ée]ro|number|#|:|\s)+$/i, '').trim();
    if (prefixe && (!/^[\p{L}][\p{L}.'’&-]*(?:\s+[\p{L}][\p{L}.'’&-]*){0,2}$/u.test(prefixe) ||
        /\b(?:suivi|tracking|colis|exp[ée]di[ée]e?|livraison|livr[ée]e?|est|du|code|client|article|facture)\b/i.test(prefixe))) continue;
    const numero = ids[0][0].toUpperCase();
    refs.set(numero, {numero, vendeur: prefixe.replace(/^chez\s+/i, '')});
  }
  return refs.size === 1 ? [...refs.values()][0] : null;
}

export function referenceEnvoi(texte) {
  const match = texte.match(/\b(?:r[ée]f[ée]rence (?:de l['’]|de votre |de la |du )?(?:exp[ée]diteur|client|envoi|commande)|(?:customer|shipper['’]?s?|sender['’]?s?) ref(?:erence)?|purchase order(?: number)?)\s*[:|#-]+\s*#?([a-z0-9][a-z0-9-]{4,29})\b/i);
  return match && /\d/.test(match[1]) ? match[1].toUpperCase() : '';
}

// Ne garder que l'enseigne du domaine, jamais la boîte ni les domaines mutualisés.
export function enseigneDomaine(domaine) {
  const base = domaine.replace(/\.(?:co\.uk|com\.au|com\.br|[a-z]{2,})$/i, '').split('.').pop();
  return base && !/^(?:gmail|hotmail|outlook|yahoo|icloud|orange|protonmail|sendgrid|mailchimp|myshopify|shopify|klaviyo|brevo|amazonses|mailjet|mandrillapp|example)$/i.test(base) ? base : '';
}

// Une requête par envoi incomplet, composée uniquement de mots et références vérifiés.
export function rechercheAchat(c) {
  const refs = [c.colis.numero, c.numero, c._reference].filter(s => /^[a-z0-9-]{5,30}$/i.test(s));
  const nom = (c.expediteur || (!c.transportSeul && c.marchand) || '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/)
    .filter(x => x.length >= 3 && !/^(?:sas|sarl|ltd|gmbh|inc|llc|bv|france|europe|service|logistics|logistique|shipping|pour|the|com|www|colis|expediteur)$/.test(x)).slice(0, 4);
  const termes = refs.map(x => '"' + x + '"');
  if (nom.length) termes.push('"' + nom.join(' ') + '"', 'from:' + nom.join(''));
  if (!termes.length) return '';
  return '{' + [...new Set(termes)].join(' ') + '} newer_than:60d -in:spam -in:trash -in:sent -category:promotions';
}
