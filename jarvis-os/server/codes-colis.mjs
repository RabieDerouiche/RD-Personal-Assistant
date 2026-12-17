/* Codes à présenter. On ne fabrique pas un QR à partir d'un PIN ou d'un numéro
   de suivi : le contenu attendu par le lecteur peut être tout autre. */
import {dimsImage, hoteImageOk} from './images-mail.mjs';

const retrait = /\b(?:retrait|retirer|relais|locker|consigne|casier|pick[- ]?up|collection)\b/i;
const livraison = /\b(?:livraison|livreur|facteur|livrer|remise du colis|delivery|driver)\b/i;
const visuel = /qr[-_ ]?code|\bqr\b|code[-_ ]?[àa]?[-_ ]?barres?|bar[-_ ]?code|datamatrix|pickup[-_ ]?pass|pass[-_ ]?retrait/i;
const etiquette = /\b(?:code(?: pin| secret| personnel| unique| confidentiel)? (?:de |du |pour (?:le |la )?)?(?:retrait|livraison|remise(?: du colis)?|collecte|r[ée]cup[ée]ration|consigne|casier|locker|d['’]ouverture)|(?:pick[- ]?up|collection|delivery|locker) (?:code|pin|password|passcode|otp)|(?:code|mot de passe) (?:[àa] (?:communiquer|donner|montrer|pr[ée]senter|remettre) au (?:livreur|facteur|relais|transporteur)|pour retirer (?:votre|le) colis))\b/gi;
const personnel = /\b(?:code (?:pin|secret|personnel|confidentiel|unique|de s[ée]curit[ée])|mot de passe [àa] usage unique|one[- ]time (?:password|passcode)|otp|pin|votre code|your code|code [àa] \d chiffres|code(?=\s*[:|]))(?![a-zà-ÿ0-9])/gi;
const sensible = /connexion|authentification|r[ée]initialis|v[ée]rification de (?:votre |l['’])?compte|sign[- ]?in|log[- ]?in|3d secure|validation du paiement/i;
const valeur = /^\s*(?:(?:de|pour) (?:votre|le) colis\s*)?(?:(?:pour (?:la livraison|le retrait)|[àa] (?:communiquer|donner|montrer|pr[ée]senter|remettre) au (?:livreur|facteur|relais|transporteur))\s*)?(?:(?:[àa] \d chiffres|\(\d chiffres\))\s*)?(?:(?:(?:est|is)(?: le suivant)?|suivant)\s*)?[:#=|–-]*\s*(\d{3} \d{3}|\d{2}(?: \d{2}){1,3}|\d(?: \d){3,7}|[a-z0-9][a-z0-9-]{2,14}[a-z0-9])(?![a-z0-9-]|[.,]\d|\s*[%€])/i;

export function indicesColis(m) {
  const texte = [m.subject, m.plaintextBody, m.texteHtml].filter(Boolean).join('\n').slice(0, 120000)
    .replace(/https?:\/\/\S+/gi, ' ').replace(/[\s\u200b]+/g, ' ').replace(/\s*\|[\s|]*/g, ' ');
  const contexte = retrait.test(texte) || livraison.test(texte);
  const compte = sensible.test(texte);
  const colis = contexte || /\b(?:colis|parcel|package)\b/i.test(texte);
  const codes = new Set();
  for (const re of [etiquette, ...(colis && !compte ? [personnel] : [])]) {
    for (const x of texte.matchAll(re)) {
      const suite = texte.slice(x.index + x[0].length, x.index + x[0].length + 100);
      const v = suite.match(valeur)?.[1];
      if (v && (/^\d{9,}$/.test(v) || /^(?:6[AC]|8[A-Z]|[A-Z]{2})\d{9,}/i.test(v))) continue;
      if (v && (/\d/.test(v) || (re === etiquette && /^[A-Z]{4,10}$/.test(v) && /[:|]/.test(suite.slice(0, suite.indexOf(v))))) && !/^(?:19|20)\d\d-\d\d-\d\d$/.test(v)) codes.add(v.replace(/ /g, ''));
    }
  }
  if (contexte && !compte) {
    for (const x of texte.matchAll(/\b(?:code\s*:?\s*)?(\d{4,8})\s+[àa] (?:communiquer|donner|montrer|pr[ée]senter|remettre) au (?:livreur|facteur|transporteur|relais)\b/gi)) codes.add(x[1]);
  }
  const images = [], pieces = (m.attachments || []).filter(p => /^image\/(?:png|jpeg|webp)$/i.test(p?.mimeType) && !(p.size > 1e6));
  const pub = /app[-_ ]?store|google[-_ ]?play|t[ée]l[ée]charger|download|application|instagram|facebook|\bappli\b/i;
  const mention = colis && visuel.test(texte) && !compte;
  const promo = /(?:qr[-_ ]?code|flashcode).{0,55}(?:t[ée]l[ée]charger|application|appli\b|download)|(?:t[ée]l[ée]charger|application|appli\b|download).{0,55}qr[-_ ]?code/i.test(texte);
  const ignores = new Set();
  if ((colis && !compte) || codes.size) {
    for (const i of m.images || []) {
      if (!i?.src) continue;
      if (pub.test(i.alt || '') || pub.test(i.src.split('?')[0].slice(0, 200)) ||
          (promo && !/retrait|livraison|relais|pickup|barres?|barcode/i.test(i.alt || ''))) {
        if (i.src.startsWith('cid:')) ignores.add(i.src.slice(4));
        continue;
      }
      if (!imageCode(i) && !(mention && /^data:image\//i.test(i?.src) && (m.images || []).length === 1)) continue;
      const piece = i.src.startsWith('cid:') && pieces.find(p => p.cid === i.src.slice(4));
      images.push(piece || i);
    }
    for (const p of pieces) {
      if (promo || ignores.has(p.cid) || pub.test(p.filename) || images.includes(p)) continue;
      if (visuel.test(p.filename) || visuel.test(p.cid) ||
          (mention && pieces.length === 1 && !/logo|banner|icon/i.test(p.filename))) images.push(p);
    }
  }
  return {codes: [...codes].slice(0, 4), images: images.slice(0, 2), present: !!(codes.size || images.length), mention: mention && !promo};
}

export function imageCode(i) {
  return !!i && typeof i.src === 'string' && (visuel.test(i.alt) || visuel.test(i.src.split('?')[0].slice(0, 300)) ||
    /^https:\/\/(?:www\.)?colissimo\.fr\/notification\/cab\/[^/?#]+/i.test(i.src));
}

// Les mêmes contrôles réseau que les photos, avec les sites des transporteurs uniquement sur demande.
export function hoteCodeOk(u) {
  if (hoteImageOk(u)) return true;
  try {
    const x = new URL(u);
    return x.protocol === 'https:' && !x.username && !x.password && !x.port &&
      /(^|\.)(mondialrelay\.fr|chronopost\.fr|laposte\.fr|colissimo\.fr|relaiscolis\.com|pickup\.fr|dpd\.fr|dhl\.com|ups\.com)$/.test(x.hostname);
  } catch { return false; }
}

export async function chargerCode(i, id, gmail, telecharger) {
  let buf;
  if (i.src && /^https:/i.test(i.src)) {
    if (!telecharger || !hoteCodeOk(i.src)) return null;
    buf = (await telecharger(i.src))?.buf;
  } else {
    const data = i.data || i.src?.match(/^data:image\/(?:png|jpeg|webp);base64,(.+)$/i)?.[1] ||
      (i.attachmentId && gmail.pj && (await gmail.pj(id, i.attachmentId))?.data);
    if (!data || data.length > 1350000) return null;
    buf = Buffer.from(data, 'base64');
  }
  if (!buf || buf.length > 1e6) return null;
  const d = dimsImage(buf);
  if (!d || d.w < 32 || d.h < 24 || d.w > 4096 || d.h > 4096) return null;
  return 'data:image/' + (d.ext === '.jpg' ? 'jpeg' : d.ext.slice(1)) + ';base64,' + buf.toString('base64');
}
