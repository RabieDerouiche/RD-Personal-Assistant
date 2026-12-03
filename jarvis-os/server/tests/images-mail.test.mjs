/* Banc des photos des articles commandés (0.151.0) : node jarvis-os/server/tests/images-mail.test.mjs — HTML et images inventés, faux réseau.
   La photo d'un article est prise DANS le mail de commande (adresse telle quelle, jamais composée), sur un domaine vérifié seulement, et
   téléchargée par le serveur (l'iPhone ne contacte pas le marchand). commandes.mjs n'ouvre rien lui-même : il reçoit `photo` injecté. */
const {imagesDe, choisirPhotos, hoteImageOk, createTelechargeur} = await import('../images-mail.mjs');
const results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info && !cond ? ' :: ' + info : '')); if (!cond) fails++; };
const jpeg = (w, h, n = 3000) => { const b = Buffer.alloc(n); b.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08]); b.writeUInt16BE(h, 7); b.writeUInt16BE(w, 9); return b; };
try {
  const HTML = `<html><body><img src="https://suivi.pixel-exemple.com/o.gif?u=123" width="1" height="1">
    <IMG SRC='https://m.media-amazon.com/images/I/logo-amazon._SL80_.png' alt="Amazon">
    <img alt="Lecteur audio pour enfant" src="https://m.media-amazon.com/images/I/71abcDEF._AC_SL300_.jpg" width="120" height="120">
    <img src="https://m.media-amazon.com/images/I/81xyz._AC_SL300_.jpg?a=1&amp;b=2" alt="Cartes histoires">
    <img src="http://m.media-amazon.com/images/I/clair.jpg" alt="Lecteur audio"><img src="data:image/png;base64,AAAA" alt="x">
    <img src="https://static.fnac-static.com/multimedia/Images/FR/NR/ab/cd/ef/1234/1540-1/tsp20260101.jpg" alt="Casque inventé">
    <img src="https://img.evil-exemple.net/Lecteur-audio-pour-enfant.jpg" alt="Lecteur audio pour enfant"></body></html>`;
  const im = imagesDe(HTML);
  ok('imagesDe : les balises <img> du HTML (guillemets simples ou doubles, majuscules), https seulement, « &amp; » décodé, largeur et hauteur lues ; ni data:, ni http:',
    im.length === 6 && im.every((x) => x.src.startsWith('https://')) && im.some((x) => x.src.endsWith('?a=1&b=2')) && im.find((x) => /71abc/.test(x.src)).w === 120 && im[0].w === 1, JSON.stringify(im));
  ok('imagesDe : un HTML démesuré ou piégé : 40 images au plus, adresses de 2000 caractères au plus, texte alternatif coupé',
    imagesDe('<img src="https://m.media-amazon.com/a.jpg">'.repeat(500)).length === 40 && imagesDe('<img src="https://m.media-amazon.com/' + 'x'.repeat(3000) + '">').length === 0 && imagesDe('<img src="https://m.media-amazon.com/a.jpg" alt="' + 'y'.repeat(900) + '">')[0].alt.length <= 200);
  ok('domaines vérifiés : les serveurs d’images des marchands (Amazon, Fnac…) ; ni un pixel de suivi, ni un domaine qui se fait passer pour eux, ni une adresse IP',
    hoteImageOk('https://m.media-amazon.com/x.jpg') && hoteImageOk('https://static.fnac-static.com/x.jpg') && !hoteImageOk('https://suivi.pixel-exemple.com/o.gif') && !hoteImageOk('https://m.media-amazon.com.evil-exemple.net/x.jpg')
    && !hoteImageOk('https://evilm.media-amazon.com.example/x.jpg') && !hoteImageOk('https://93.184.216.34/x.jpg') && !hoteImageOk('http://m.media-amazon.com/x.jpg') && !hoteImageOk('https://user:pw@m.media-amazon.com/x.jpg'));
  const arts = [{nom: 'Lecteur audio pour enfant', principal: true}, {nom: 'Cartes histoires'}, {nom: 'Casque inventé'}];
  const ch = choisirPhotos(im, arts);
  ok('choisirPhotos : chaque article prend l’image dont le texte alternatif le nomme, sur un domaine vérifié ; le pixel de suivi, le logo et le domaine inconnu sont écartés (même si son texte alternatif nomme l’article)',
    ch[0] === 'https://m.media-amazon.com/images/I/71abcDEF._AC_SL300_.jpg' && ch[1] === 'https://m.media-amazon.com/images/I/81xyz._AC_SL300_.jpg?a=1&b=2' && ch[2] === 'https://static.fnac-static.com/multimedia/Images/FR/NR/ab/cd/ef/1234/1540-1/tsp20260101.jpg', JSON.stringify(ch));
  const seul = choisirPhotos(imagesDe('<img src="https://m.media-amazon.com/images/I/logo.png"><img src="https://m.media-amazon.com/images/I/91prod._AC_SL300_.jpg" alt="">'), [{nom: 'Parfum inventé', principal: true}, {nom: 'Échantillon'}]);
  ok('choisirPhotos : sans texte alternatif, l’article principal prend la première image produit d’un domaine vérifié (pas le logo) ; les autres n’ont rien plutôt qu’une photo au hasard',
    seul[0] === 'https://m.media-amazon.com/images/I/91prod._AC_SL300_.jpg' && !seul[1], JSON.stringify(seul));
  ok('choisirPhotos : aucun domaine vérifié dans le mail : aucune photo', choisirPhotos(imagesDe('<img src="https://cdn.boutique-inconnue.example/p.jpg" alt="Lecteur audio pour enfant">'), arts).every((x) => !x));

  /* le téléchargement : faux réseau */
  const vus = []; let rep = {};
  const faux = async (u, o) => { vus.push({u, redirect: o && o.redirect}); const r = rep[u] || {status: 404}; return {status: r.status || 200, ok: (r.status || 200) < 300, headers: new Map(Object.entries(r.headers || {})), arrayBuffer: async () => (r.buf || Buffer.alloc(0)).buffer.slice((r.buf || Buffer.alloc(0)).byteOffset, (r.buf || Buffer.alloc(0)).byteOffset + (r.buf || Buffer.alloc(0)).length)}; };
  const D = createTelechargeur({fetch: faux, sure: async () => true});
  const A = 'https://m.media-amazon.com/images/I/71abcDEF._AC_SL300_.jpg'; rep[A] = {buf: jpeg(300, 300)};
  const t1 = await D(A);
  ok('téléchargement : une image d’un domaine vérifié, sans suivre de redirection d’office, rend ses octets et son extension', t1 && t1.ext === '.jpg' && t1.buf.length === 3000 && vus[0].redirect === 'manual', JSON.stringify([t1 && t1.ext, vus]));
  const n0 = vus.length, t2 = await D('https://img.evil-exemple.net/a.jpg'), t3 = await D('https://m.media-amazon.com.evil-exemple.net/a.jpg');
  ok('téléchargement : un domaine non vérifié n’est jamais contacté', t2 === null && t3 === null && vus.length === n0);
  const R1 = 'https://m.media-amazon.com/images/I/redir.jpg'; rep[R1] = {status: 302, headers: {location: 'https://img.evil-exemple.net/x.jpg'}};
  const R2 = 'https://m.media-amazon.com/images/I/redir2.jpg', R2b = 'https://images-eu.ssl-images-amazon.com/images/I/b.jpg'; rep[R2] = {status: 301, headers: {location: R2b}}; rep[R2b] = {buf: jpeg(200, 200)};
  const t4 = await D(R1), t5 = await D(R2);
  ok('téléchargement : une redirection vers un domaine non vérifié est refusée (et pas suivie) ; vers un domaine vérifié, suivie', t4 === null && !vus.some((x) => /evil/.test(x.u)) && t5 && t5.ext === '.jpg', JSON.stringify(vus.slice(-3)));
  const P = 'https://m.media-amazon.com/images/I/page.jpg', G = 'https://m.media-amazon.com/images/I/gros.jpg', Pt = 'https://m.media-amazon.com/images/I/petit.jpg';
  rep[P] = {buf: Buffer.from('<html>pas une image</html>'.padEnd(3000, ' '))}; rep[G] = {buf: jpeg(800, 800, 3e6)}; rep[Pt] = {buf: jpeg(40, 40)};
  const t6 = await D(P), t7 = await D(G), t8 = await D(Pt);
  ok('téléchargement : refusé si ce n’est pas une image (lue à ses premiers octets), si elle dépasse 2 Mo, ou si elle fait moins de 60 pixels (pixel, puce)', t6 === null && t7 === null && t8 === null);
  const Ds = createTelechargeur({fetch: faux, sure: async () => false}), t9 = await Ds(A);
  ok('téléchargement : un nom qui pointe vers une adresse privée (DNS) est refusé', t9 === null);
} catch (e) { ok('exception', false, (e && e.stack) || String(e)); }
console.log(results.join('\n'));
console.log((fails ? 'ÉCHECS : ' + fails : 'Tout est bon') + ' (' + results.length + ' vérifications)');
process.exit(fails ? 1 : 0);
