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
  if (fedex) {
    const n = texte.match(/\bfedex\b[^\n]{0,40}?(?:#|:|–|-)\s*(\d{12}|\d{15})\b/i);
    if (n) return n[1];
  }
  const ids = new Set((source.match(/https:\/\/[^\s\])>"']{1,2048}/gi) || []).slice(0, 60).map(suiviLien).filter(Boolean));
  return ids.size === 1 ? [...ids][0] : '';
}

const exp = /(?:^|[\n|])\s*(?:exp[ée]diteur|envoy[ée] par|exp[ée]di[ée] par|shipper|shipped by|sender|ship from|from)\s*[:|\n]+\s*([^\n|<>]{2,65})/i;
const provenance = /\b(?:colis|envoi|exp[ée]dition|shipment|package|parcel)\s+(?:en provenance de|de la part de|de chez|exp[ée]di[ée] par|from|de)\s+([^\n|<>]{2,55}?)(?=\s+(?:est|sera|a [ée]t[ée]|arrive|is|has|was|will)\b|[.!]?\s*(?:[\n|]|$))/i;
export function expediteurDe(source) {
  const nom = (source.match(exp) || source.match(provenance))?.[1]?.trim();
  return nom && !/@|https?:|\d{5}|\bfedex\b|\b(?:votre|your|suivi|tracking|livraison|delivery)\b/i.test(nom) ? nom : '';
}
export function contenuDe(source) {
  const nom = source.match(/(?:^|[\n|])\s*(?:contenu(?: du colis| de l['’]envoi)?|description (?:du contenu|des marchandises|du colis)|marchandises?|package contents|contents|goods description|commodity description|item description|article|produit)\s*[:|\n]+\s*([^|\n<>]{3,110})/i)?.[1]?.trim();
  return nom && /[a-zà-ÿ]{3}/i.test(nom) && !/@|https?:|\b(?:code|suivi|tracking|livraison|delivery|documents?|non renseign[ée]|inconnu|unknown|colis|parcel|package)\b/i.test(nom) ? nom : '';
}
