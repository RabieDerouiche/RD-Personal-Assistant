/* JARVIS OS — la photo des articles commandés, prise DANS le mail de commande (0.151.0, 3/12/2026 ; sa liste du 30/11 : « la photo de
   l'article d'une commande » ; plan « Nod + outils » du 3/12 : « avec une liste de domaines vérifiés »).
   Pourquoi pas Nod : il faudrait lui ouvrir la liste de ses achats (commandes.mjs n'a aucun outil MCP, exprès), et il consommerait le forfait.
   Ici, sans IA : le mail de commande contient déjà l'image de l'article ; JARVIS la prend telle quelle (jamais une adresse composée).
   Les garde-fous, tous ici :
   - DOMAINES VÉRIFIÉS seulement : des serveurs qui ne servent que des images de produits (pas le domaine principal d'un marchand, où
     vivent aussi les pixels de suivi des mails) ; https, sans identifiants, pas d'adresse IP ; un hôte refusé est compté (sans le chemin)
     pour compléter la liste à partir de ses vrais mails ;
   - le choix : l'image dont le texte alternatif nomme l'article ; sinon, pour l'article principal seulement, la première image produit ;
     ni logo, ni pixel, ni bouton ;
   - le téléchargement : par le SERVEUR (l'iPhone ne contacte pas le marchand) ; aucune redirection suivie d'office (chaque étape revérifie
     le domaine, 3 au plus) ; nom résolu vers une adresse publique seulement (adresseSure) ; 2 Mo au plus ; une image reconnue à ses premiers
     octets (JPEG, PNG, WebP), 60 pixels au moins de chaque côté ; 10 secondes au plus. */
import {adresseSure, lireCorps} from './comparatif.mjs';

/* domaines d'images de produits (et leurs sous-domaines) ; puis des hôtes exacts (le reste de leur domaine n'est pas permis) */
export const DOMAINES_IMAGES = ['media-amazon.com', 'ssl-images-amazon.com', 'fnac-static.com', 'mediadecathlon.com', 'ztat.net', 'alicdn.com', 'aliexpress-media.com',
  'kwcdn.com', 'ltwebstatic.com', 'vinted.net'];
export const HOTES_IMAGES = ['image.api.playstation.com', 'store.storeimages.cdn-apple.com', 'media.adeo.com', 'boulanger.scene7.com', 'cdn.laredoute.com', 'static.zara.net',
  'image.hm.com', 'static.nike.com', 'assets.adidas.com', 'image.uniqlo.com', 'image.darty.com', 'www.cdiscount.com', 'www.ikea.com', 'fr.shopping.rakuten.com'];

const IP = /^(\d{1,3}\.){3}\d{1,3}$|^\[?[0-9a-f:]+\]?$/i;
export function hoteImageOk(u) {
  let x; try { x = new URL(String(u || '')); } catch { return false; }
  if (x.protocol !== 'https:' || x.username || x.password || (x.port && x.port !== '443')) return false;
  const h = x.hostname.toLowerCase().replace(/\.$/, '');
  if (!h || IP.test(h)) return false;
  return HOTES_IMAGES.includes(h) || DOMAINES_IMAGES.some((d) => h === d || h.endsWith('.' + d));
}
export const hoteDe = (u) => { try { return new URL(u).hostname.toLowerCase().slice(0, 80); } catch { return ''; } };

/* les balises <img> d'un HTML de mail : https seulement, « &amp; » décodé, 40 au plus */
const ENT = {amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', '#39': "'", '#x27': "'", '#47': '/', '#x2f': '/'};
const decode = (s) => String(s || '').replace(/&(amp|quot|apos|lt|gt|#39|#x27|#47|#x2f);/gi, (m, k) => ENT[k.toLowerCase()] || m);
const attr = (tag, nom) => { const m = new RegExp('\\s' + nom + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag); return m ? decode(m[2] ?? m[3] ?? m[4] ?? '') : ''; };
export function imagesDe(html, internes = false) {
  const out = [], s = String(html || '').slice(0, 2e6);
  // Réduire les longues images intégrées avant d’analyser les attributs bornés.
  const donnees = [];
  const balises = internes ? s.replace(/data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+/gi, u => 'interne:' + (donnees.push(u) - 1)) : s;
  for (const m of balises.matchAll(/<img\b[^>]{0,4000}>/gi)) {
    if (out.length >= 40) break;
    let src = attr(m[0], 'src').trim();
    if (internes && /^interne:\d+$/.test(src) && donnees[+src.slice(8)]) src = donnees[+src.slice(8)];
    else if (internes && /^cid:.{1,200}$/.test(src)) { /* pièce jointe */ }
    else if (!/^https:\/\//i.test(src) || src.length > 2000) continue;
    const w = parseInt(attr(m[0], 'width'), 10), h = parseInt(attr(m[0], 'height'), 10);
    out.push({src, alt: attr(m[0], 'alt').replace(/\s+/g, ' ').trim().slice(0, 200), ...(Number.isFinite(w) ? {w} : {}), ...(Number.isFinite(h) ? {h} : {})});
  }
  return out;
}

/* le choix : une adresse par article (ou '') */
const plat = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const VIDES = new Set(['pour', 'avec', 'sans', 'des', 'les', 'une', 'aux', 'par', 'sur', 'dans', 'the', 'and', 'for', 'with', 'de', 'du', 'la', 'le', 'et', 'en']);
const mots = (s) => [...new Set(plat(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !VIDES.has(w)))];
const DECOR = /logo|icon|picto|pixel|spacer|sprite|banner|bandeau|header|footer|social|facebook|instagram|twitter|tiktok|youtube|btn|button|bouton|star|etoile|rating|arrow|fleche|badge|app-?store|google-?play|transparent|blank/i;
const produit = (i) => hoteImageOk(i.src) && !(Number.isFinite(i.w) && i.w < 60) && !(Number.isFinite(i.h) && i.h < 60) && !DECOR.test(i.src.split('?')[0]) && !DECOR.test(i.alt || '');
export function choisirPhotos(images, articles) {
  const cand = (Array.isArray(images) ? images : []).filter((i) => i && typeof i.src === 'string' && produit(i)), pris = new Set();
  const res = (Array.isArray(articles) ? articles : []).map((a) => {
    const ma = mots(a && a.nom); if (!ma.length) return '';
    let best = null, sc = 0;
    for (const i of cand) { if (pris.has(i.src)) continue; const mi = new Set(mots(i.alt)); const n = ma.filter((w) => mi.has(w)).length;
      if (n > sc && (n >= 2 || n >= Math.ceil(ma.length / 2))) { best = i; sc = n; } }
    if (best) pris.add(best.src); return best ? best.src : '';
  });
  const ip = (articles || []).findIndex((a) => a && a.principal), k = ip >= 0 ? ip : 0;
  if (res.length && !res[k]) { const i = cand.find((x) => !pris.has(x.src) && !(x.alt && mots(x.alt).length >= 2)); if (i) res[k] = i.src; }
  return res;
}

/* le téléchargement, par le serveur */
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
export function dimsImage(b) {
  try {
    if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return {w: b.readUInt32BE(16), h: b.readUInt32BE(20), ext: '.png'};
    if (b[0] === 0xff && b[1] === 0xd8) { let i = 2; while (i + 9 < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1], len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return {h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), ext: '.jpg'}; i += 2 + len; } return null; }
    if (b.length > 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') { const t = b.toString('ascii', 12, 16);
      if (t === 'VP8X') return {w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), ext: '.webp'};
      if (t === 'VP8 ') return {w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, ext: '.webp'};
      if (t === 'VP8L') { const v = b.readUInt32LE(21); return {w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, ext: '.webp'}; } }
  } catch { /* image illisible */ }
  return null;
}
export function createTelechargeur({fetch: f = globalThis.fetch, sure = (u) => adresseSure(u), max = 2e6, min = 60, delai = 10000, autorise = hoteImageOk} = {}) {
  return async function telecharger(u0) {
    let u = String(u0 || '');
    try {
      for (let saut = 0; saut < 4; saut++) {
        if (!autorise(u) || !(await sure(u))) return null;
        const r = await f(u, {redirect: 'manual', headers: {accept: 'image/avif,image/webp,image/png,image/jpeg,*/*;q=0.5', 'user-agent': UA}, signal: AbortSignal.timeout(delai)});
        if (r.status >= 300 && r.status < 400) { const l = r.headers.get('location'); if (!l) return null; u = new URL(l, u).href; continue; }
        if (!r.ok) return null;
        if (+(r.headers.get('content-length') || 0) > max) return null;
        const b = r.body ? await lireCorps(r, max) : Buffer.from(await r.arrayBuffer());
        if (!b || b.length > max || b.length < 100) return null;
        const d = dimsImage(b); if (!d || d.w < min || d.h < min) return null;
        return {buf: b, ext: d.ext, w: d.w, h: d.h};
      }
      return null;
    } catch { return null; }
  };
}
