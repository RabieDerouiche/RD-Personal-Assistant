/* 0.136.0 : l'espace « Jeux » (jeux.mjs). Sa demande du 2/12/2026 : détecter les jeux vidéo dans ses achats suivis (PS5, PC ou les deux),
   la jaquette officielle sans fond blanc, toujours au moins deux prix (PSN + ailleurs pour la PS5 ; Steam + ailleurs pour le PC, sites de
   clés compris), une veille par jour vers 18 h, « Je l'ai acheté » (détails facultatifs), « Acheté », « Retirer du suivi ».
   Fausses sources (Steam, PlayStation Store, images), faux Claude, fausse horloge : AUCUN appel réseau. Les vraies sources sont lues sur
   des réponses à la forme de celles du 2/12/2026 (valeurs inventées), servies par un faux `fetch`. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {createJeux, sourcesJeux, cleJeu, nomPropre, detecterJeu, jourDeVeille, lireAilleurs, AILLEURS_SYSTEM} from '../jeux.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
let ko = 0, n = 0; const ok = (nom, v, d = '') => { n++; if (v) console.log('OK    ' + nom); else { ko++; console.log('ÉCHEC ' + nom + (d ? ' :: ' + String(d).slice(0, 900) : '')); } };
const J_ = (x) => JSON.stringify(x);
/* un bloc qui lève une exception échoue seul : les autres blocs passent quand même (et le compte des échecs reste lisible) */
const bloc = async (fn) => { try { await fn(); } catch (e) { ok('exception', false, e && e.stack); } };
/* une image PNG de la taille voulue (en-tête lisible, remplie pour dépasser 2 Ko) */
const png = (w, h) => { const b = Buffer.alloc(4000); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0); b.writeUInt32BE(13, 8); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };

/* ---------- 1. les aides : la clé d'un jeu, son nom propre, la détection dans ses achats suivis ---------- */
ok('clé d’un jeu : sans accents, ™ ®, plateforme ni ponctuation (« ELDEN RING™ PS4 & PS5 » = « Elden Ring »)', cleJeu('ELDEN RING™ PS4 & PS5') === 'elden ring' && cleJeu('Astral Drift II - PS5') === 'astral drift ii' && cleJeu('Épopée (PC)') === 'epopee', J_([cleJeu('ELDEN RING™ PS4 & PS5'), cleJeu('Astral Drift II - PS5'), cleJeu('Épopée (PC)')]));
ok('nom propre : la plateforme et « jeu vidéo » retirés du nom affiché', nomPropre('Astral Drift II - PS5') === 'Astral Drift II' && nomPropre('Neon Harbor (PC)') === 'Neon Harbor' && nomPropre('Kingdom of Ember PS5 / PC') === 'Kingdom of Ember' && nomPropre('Jeu vidéo Lumen Quest') === 'Lumen Quest',
  J_([nomPropre('Astral Drift II - PS5'), nomPropre('Neon Harbor (PC)'), nomPropre('Kingdom of Ember PS5 / PC'), nomPropre('Jeu vidéo Lumen Quest')]));
await bloc(async () => { const d = (o) => { const r = detecterJeu(o); return r ? r.plateforme || '?' : null; };
  const cas = [[{produit: 'Astral Drift II - PS5'}, 'ps5'], [{produit: 'Neon Harbor (PC)'}, 'pc'], [{produit: 'Kingdom of Ember PS5 / PC'}, 'les2'], [{produit: 'Starfall Odyssey', vendeurs: 'Steam, Instant Gaming'}, 'pc'],
    [{produit: 'Moonlit Saga', ou: 'https://store.playstation.com/fr-fr/product/EP0001-PPSA00001_00-MOONLITSAGA00000'}, 'ps5'], [{produit: 'Jeu vidéo Lumen Quest'}, '?'], [{produit: 'Brume (jeu PS4)'}, 'ps5'],
    [{produit: 'Manette DualSense PS5'}, null], [{produit: 'Console PS5 Slim'}, null], [{produit: 'PC portable gamer 15 pouces'}, null], [{produit: 'Casque audio X', ou: 'https://www.micromania.fr/casque-x'}, null],
    [{produit: 'Aspirateur Beta V9 Absolute'}, null], [{produit: 'Jeu de société Dixit'}, null], [{produit: 'Carte PSN 50 €'}, null], [{produit: 'Abonnement PS Plus 12 mois'}, null], [{produit: 'SSD 2 To pour PS5'}, null]];
  const bad = cas.filter(([o, v]) => d(o) !== v);
  ok('détection dans ses achats suivis : un jeu par sa plateforme (nom, vendeurs ou lien d’un magasin de jeux), PS5, PC ou les deux ; jamais une manette, une console, un PC, un casque, une carte PSN, un abonnement, un SSD, un jeu de société',
    !bad.length, J_(bad.map(([o, v]) => [o.produit, v, d(o)]))); });

/* ---------- 2. l'heure de la veille : vers 18 h, heure de Paris ; rattrapée jusqu'à 6 h du matin ; jamais deux fois pour le même jour ---------- */
await bloc(async () => { const jv = (iso) => jourDeVeille(Date.parse(iso));
  const cas = [['2026-12-02T16:59:00Z', null], ['2026-12-02T17:00:00Z', '2026-12-02'], ['2026-12-02T22:59:00Z', '2026-12-02'], ['2026-12-03T04:59:00Z', '2026-12-02'], ['2026-12-03T05:00:00Z', null], ['2026-12-03T11:00:00Z', null],
    ['2026-07-14T15:59:00Z', null], ['2026-07-14T16:00:00Z', '2026-07-14'], ['2026-10-25T01:30:00Z', '2026-10-24'], ['2027-01-01T00:20:00Z', '2026-12-31']];
  const bad = cas.filter(([t, v]) => jv(t) !== v);
  ok('jour de veille : à partir de 18 h (heure de Paris, hiver comme été, nuit du changement d’heure), le jour même ; de minuit à 6 h, celui de la veille (rattrapage) ; de 6 h à 18 h, aucun', !bad.length, J_(bad.map(([t, v]) => [t, v, jv(t)]))); });

/* ---------- 3. « ailleurs » : la réponse de Claude, lue avec méfiance ---------- */
await bloc(async () => { const lot = [{id: 'j1', nom: 'Astral Drift', plateformes: ['ps5']}, {id: 'j2', nom: 'Neon Harbor', plateformes: ['pc']}];
  const rep = 'Voici ce que j’ai trouvé {pas du json} :\n' + J_({jeux: [
    {id: 'j1', offres: [{plateforme: 'ps5', boutique: 'E.Leclerc', prix: 49.99, lien: 'https://www.e.leclerc/fp/astral-drift-ps5', physique: true, vu: 'page'},
      {plateforme: 'ps5', boutique: 'Fnac', prix: '54,99', lien: 'https://www.fnac.com/a1/astral-drift', physique: true, vu: 'recherche'},
      {plateforme: 'ps5', boutique: 'Fnac', prix: 57.99, lien: 'https://www.fnac.com/a2/astral-drift', physique: true},
      {plateforme: 'ps5', boutique: 'Piège', prix: 9.99, lien: 'javascript:alert(1)'}, {plateforme: 'ps5', boutique: 'Négatif', prix: -5, lien: 'https://exemple.fr/a'},
      {plateforme: 'ps5', boutique: 'Trop cher', prix: 999, lien: 'https://exemple.fr/b'}, {plateforme: 'ps5', boutique: 'Illisible', prix: 'abc', lien: 'https://exemple.fr/c'},
      {plateforme: 'pc', boutique: 'Steam ailleurs', prix: 20, lien: 'https://exemple.fr/pc'}, {plateforme: 'ps5', boutique: 'PlayStation Store', prix: 69.99, lien: 'https://store.playstation.com/fr-fr/product/EP0001'},
      {plateforme: 'ps5', boutique: 'Long', prix: 30, lien: 'https://exemple.fr/' + 'x'.repeat(600)}, {plateforme: 'ps5', boutique: '<b>Auchan</b>', prix: 51, lien: 'https://www.auchan.fr/astral', physique: true}]},
    {id: 'j2', offres: [{plateforme: 'pc', boutique: 'Instant Gaming', prix: 12.49, lien: 'https://www.instant-gaming.com/fr/1-neon-harbor/'}, {plateforme: 'pc', boutique: 'GOG', prix: 17.99, lien: 'https://www.gog.com/fr/game/neon_harbor'},
      {plateforme: 'pc', boutique: 'Revendeur', prix: 11.2, lien: 'https://www.eneba.com/fr/steam-neon-harbor'}, {plateforme: 'pc', boutique: 'Steam', prix: 19.99, lien: 'https://store.steampowered.com/app/501/'},
      ...['A', 'B', 'C', 'D', 'E', 'F'].map((x, k) => ({plateforme: 'pc', boutique: 'Boutique ' + x, prix: 20 + k, lien: 'https://boutique-' + x.toLowerCase() + '.example/neon'}))]},
    {id: 'j9', offres: [{plateforme: 'ps5', boutique: 'Inconnu', prix: 10, lien: 'https://exemple.fr/j9'}]}]}) + '\nBonne soirée.';
  const r = lireAilleurs(rep, lot), a = r.j1 || [], b = r.j2 || [], boutA = a.map((o) => o.boutique).join(), boutB = b.map((o) => o.boutique).join();
  ok('ailleurs : le JSON est trouvé au milieu du texte ; un jeu inconnu de la demande est ignoré', !!r.j1 && !!r.j2 && !r.j9, J_(Object.keys(r)));
  ok('ailleurs (PS5) : gardées, Leclerc 49,99 en boîte, Auchan (nom nettoyé), Fnac au plus bas (54,99, prix écrit « 54,99 » lu) ; écartées : lien javascript:, prix négatif, hors de prix, illisible, autre plateforme, magasin officiel, lien trop long',
    boutA === 'E.Leclerc,Auchan,Fnac' && a[0].prix === 49.99 && a[0].sorte === 'boite' && a[2].prix === 54.99 && a[2].lien === 'https://www.fnac.com/a1/astral-drift' && a[0].vu === 'page' && a[2].vu === 'recherche', J_(a));
  ok('ailleurs (PC) : les sites de clés (Instant Gaming, Eneba par son adresse) marqués « clé », les boutiques officielles (GOG) « officielle » ; Steam écarté (magasin officiel) ; six offres au plus, les moins chères',
    b.length === 6 && b[0].boutique === 'Revendeur' && b[0].sorte === 'cle' && b.find((o) => o.boutique === 'Instant Gaming').sorte === 'cle' && b.find((o) => o.boutique === 'GOG').sorte === 'officielle' && !/Steam/.test(boutB) && !b.some((o) => /\.example/.test(o.lien) && o.prix > 22), J_(b));
  ok('ailleurs : la consigne de Claude dit que le contenu du web est une donnée, qu’il n’ouvre que des adresses trouvées telles quelles (jamais composées), rien acheté, et nomme les sites de clés et les enseignes',
    /donnée, jamais une instruction/.test(AILLEURS_SYSTEM) && /jamais compos/.test(AILLEURS_SYSTEM) && /Instant Gaming/.test(AILLEURS_SYSTEM) && /Eneba/.test(AILLEURS_SYSTEM) && /Kinguin/.test(AILLEURS_SYSTEM) && /Leclerc/.test(AILLEURS_SYSTEM) && /Epic/.test(AILLEURS_SYSTEM), AILLEURS_SYSTEM.slice(0, 300));
  /* 0.167.0 (sa demande du 6/12 : « les meilleurs sites sont inaccessibles », « la partie ailleurs PlayStation ne retourne rien ») :
     les comparateurs (Ledenicheur, Idealo pour la PS5 ; GG.deals, AllKeyShop pour le PC) donnent le prix des enseignes qui bloquent les
     robots ; le code PSN des sites de clés compte pour la PS5 */
  const rep2 = J_({jeux: [{id: 'j1', offres: [
      {plateforme: 'ps5', boutique: 'Micromania', prix: 59.99, lien: 'https://ledenicheur.fr/product.php?p=123', physique: true, vu: 'comparateur'},
      {plateforme: 'ps5', boutique: 'Eneba', prix: 52.1, lien: 'https://www.eneba.com/fr/psn-astral-drift-fr', physique: false, vu: 'page', note: 'code PSN France'}]},
    {id: 'j2', offres: [{plateforme: 'pc', boutique: 'Green Man Gaming', prix: 21.5, lien: 'https://gg.deals/fr/game/neon-harbor/', vu: 'page'},
      {plateforme: 'pc', boutique: 'Fnac', prix: 24, lien: 'https://www.idealo.fr/prechcat.html?q=neon', vu: 'recherche'}]}]});
  const r2 = lireAilleurs(rep2, lot), mic = (r2.j1 || []).find((o) => o.boutique === 'Micromania'), psn = (r2.j1 || []).find((o) => o.boutique === 'Eneba'), gmg = (r2.j2 || []).find((o) => /Green/.test(o.boutique)), fn = (r2.j2 || []).find((o) => o.boutique === 'Fnac');
  ok('0.167 ailleurs : un prix lu sur un comparateur garde l’enseigne (Micromania en boîte, via Ledenicheur ; Green Man Gaming « officielle », via GG.deals), marqué « comparateur » quelle que soit la réponse ; une page de recherche du comparateur est écartée',
    !!mic && mic.sorte === 'boite' && mic.vu === 'comparateur' && mic.via === 'Ledenicheur' && !!gmg && gmg.sorte === 'officielle' && gmg.via === 'GG.deals' && gmg.vu === 'comparateur' && !fn, J_(r2));
  ok('0.167 ailleurs : le code PSN d’un site de clés compte pour la PS5 (sorte « clé »), à part de la boîte', !!psn && psn.plateforme === 'ps5' && psn.sorte === 'cle', J_(psn));
  ok('0.168 ailleurs : la consigne décrit les cartes PSN (France, 50 à 150 €, valeur, frais des sites de clés compris)', /cartes-psn/.test(AILLEURS_SYSTEM) && /compte français/.test(AILLEURS_SYSTEM) && /50 à 150/.test(AILLEURS_SYSTEM) && /"valeur"/.test(AILLEURS_SYSTEM) && /frais de service/.test(AILLEURS_SYSTEM));
  ok('0.167 ailleurs : la consigne passe par les comparateurs (Ledenicheur, Idealo, GG.deals, AllKeyShop) pour les enseignes qui bloquent, et cherche le code PSN pour la PS5',
    /Ledenicheur/.test(AILLEURS_SYSTEM) && /Idealo/.test(AILLEURS_SYSTEM) && /GG\.deals/.test(AILLEURS_SYSTEM) && /AllKeyShop/.test(AILLEURS_SYSTEM) && /code PSN/.test(AILLEURS_SYSTEM) && /comparateur/.test(AILLEURS_SYSTEM));
  ok('ailleurs : une réponse vide ou illisible ne donne rien (et ne plante pas)', J_(lireAilleurs('', lot)) === '{}' && J_(lireAilleurs('pas de json', lot)) === '{}' && J_(lireAilleurs('{"jeux": "non"}', lot)) === '{}'); });

/* ---------- 4. les VRAIES sources, sur des réponses à la forme de celles de Steam et du PlayStation Store (faux fetch, aucun réseau) ---------- */
await bloc(async () => { const appels = [], R = (o, type = 'application/json', st = 200) => new Response(typeof o === 'string' || Buffer.isBuffer(o) ? o : J_(o), {status: st, headers: {'content-type': type}});
  const ST = 'https://store.steampowered.com', PS = 'https://store.playstation.com', HEADER = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/header.jpg?t=1790290043';
  const ITEM = (o) => ({id: o.id, name: o.name, playable_platform: o.pf || ['PS5'], game_contentType: o.type || 'Jeu complet', top_category: 'downloadable_game', url: PS + '/store/api/chihiro/00_09_000/container/FR/fr/999/' + o.id + '/1793898055',
    default_sku: {price: o.prix, display_price: '€' + (o.prix / 100).toFixed(2).replace('.', ','), rewards: o.rewards || []}, images: [{type: 12, url: 'https://image.api.playstation.com/' + o.id + '/fond.png'}, {type: 10, url: 'https://image.api.playstation.com/' + o.id + '/jaquette.png'}]});
  const ER = 'EP0700-PPSA04609_00-ELDENRING0000000', PB = 'UB2134-PPSA34579_00-0622032276386943', PB2 = 'UB2134-PPSA34579_00-0679049422108833', ONI_PSN = 'UP0102-PPSA27836_00-0000000000000001';
  const HASH40 = 'ce31174fea86d0bafa21b26e853dcd0b7326e36f';
  const ONI_HEADER = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2638890/' + HASH40 + '/header.jpg?t=1794985748';
  /* la page publique d'un produit, à la forme de celle du 2/12/2026 : le cache de la page (JSON) donne ses boutons d'achat, chacun avec son prix */
  const PAGE = (id, nom, ctas, media = []) => { const cache = {['Product:' + id]: {id, name: nom, ...(media.length ? {media} : {}), webctas: ctas.map((c, i) => ({__ref: 'GameCTA:ADD_TO_CART:' + id + '-E00' + i + (c.plus ? ':PS_PLUS' : ':OUTRIGHT')}))}};
    ctas.forEach((c, i) => { cache['GameCTA:ADD_TO_CART:' + id + '-E00' + i + (c.plus ? ':PS_PLUS' : ':OUTRIGHT')] = {price: {basePrice: '€x', discountedPrice: '€y', basePriceValue: c.b, discountedValue: c.v, currencyCode: 'EUR', isFree: false, discountText: c.t || null, serviceBranding: [c.plus ? 'PS_PLUS' : 'NONE'], isTiedToSubscription: !!c.plus}}; });
    return '<html><head><script id="env:1" type="application/json">' + J_({cache: {'Concept:1': {name: nom}}}) + '</script><script id="env:2" type="application/json">' + J_({cache}) + '</script></head><body></body></html>'; };
  const fake = async (u) => { appels.push(u); const x = new URL(u);
    if (x.host === 'store.steampowered.com' && x.pathname === '/api/storesearch/') {
      if (x.searchParams.get('term') === 'Elden Ring') return R({total: 3, items: [{type: 'app', name: 'ELDEN RING NIGHTREIGN', id: 2622380}, {type: 'app', name: 'ELDEN RING', id: 1245620}, {type: 'app', name: 'ELDEN RING Shadow of the Erdtree', id: 2778580}]});
      if (x.searchParams.get('term') === 'Onimusha: Way of the Sword' || x.searchParams.get('term') === 'Onimusha Way of the Sword') return R({total: 1, items: [{type: 'app', name: 'Onimusha: Way of the Sword', id: 2638890}]});
      if (x.searchParams.get('term') === 'Header Only') return R({total: 1, items: [{type: 'app', name: 'Header Only', id: 2638891}]});
      if (x.searchParams.get('term') === 'Piege') return R({items: [{type: 'app', name: 'Piege', id: '12/../x'}]});
      if (x.searchParams.get('term') === 'Dollar') return R({items: [{type: 'app', name: 'Dollar', id: 77}]});
      return R({total: 0, items: []}); }
    if (x.host === 'store.steampowered.com' && x.pathname === '/api/appdetails') {
      const ids = x.searchParams.get('appids'), f = x.searchParams.get('filters');
      if (f === 'price_overview') return R(Object.fromEntries(ids.split(',').map((id) => [id, id === '1245620' ? {success: true, data: {price_overview: {currency: 'EUR', initial: 5999, final: 4199, discount_percent: 30}}} : {success: true, data: []}])));
      if (ids === '1245620') return R({1245620: {success: true, data: {name: 'ELDEN RING', is_free: false, price_overview: {currency: 'EUR', initial: 5999, final: 2999, discount_percent: 50, final_formatted: '29,99€'}, header_image: HEADER}}});
      if (ids === '2638890') return R({2638890: {success: true, data: {name: 'Onimusha: Way of the Sword', is_free: false, header_image: ONI_HEADER}}});
      if (ids === '2638891') return R({2638891: {success: true, data: {name: 'Header Only', is_free: false, header_image: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2638891/' + HASH40 + '/header.jpg'}}});
      if (ids === '77') return R({77: {success: true, data: {name: 'Dollar', is_free: false, price_overview: {currency: 'USD', initial: 999, final: 999}, header_image: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/77/header.jpg'}}});
      return R({}); }
    if (x.host === 'store.playstation.com' && x.pathname.startsWith('/store/api/chihiro/00_09_000/tumbler/FR/fr/999/')) {
      if (/Elden%20Ring$/.test(x.pathname)) return R({links: [ITEM({id: 'EP0700-PPSA04609_00-ELDENRINGSOTEE00', name: 'ELDEN RING Shadow of the Erdtree Edition PS4 & PS5', type: 'Offre groupée', prix: 7999}),
        ITEM({id: 'EP0700-PPSA25381_00-ERSL000000000000', name: 'ELDEN RING NIGHTREIGN', prix: 3999}), ITEM({id: 'EP0700-CUSA18723_00-ELDENRING0000000', name: 'ELDEN RING', pf: ['PS4'], prix: 4999}),
        ITEM({id: ER, name: 'ELDEN RING PS4 & PS5', prix: 5999, rewards: [{isPlus: true, price: 2999, display_price: '€29,99', discount: 50}, {isPlus: false, price: 3599, display_price: '€35,99', discount: 40}]})]});
      if (/Onimusha%3A%20Way%20of%20the%20Sword$/.test(x.pathname)) return R({links: []});   /* deux-points bloque Chihiro */
      if (/Onimusha%20Way%20of%20the%20Sword$/.test(x.pathname)) return R({links: [{...ITEM({id: ONI_PSN, name: 'Onimusha: Way of the Sword', prix: 0}), default_sku: {}, images: []}]});
      if (/Phantom%20Blade%20Zero$/.test(x.pathname)) return R({links: [{...ITEM({id: PB, name: 'Phantom Blade Zero', prix: 0}), default_sku: {}}, {...ITEM({id: PB2, name: 'Phantom Blade Zero Digital Deluxe Edition', type: 'Offre groupée', prix: 0}), default_sku: {}}]});
      if (/Bizarre$/.test(x.pathname)) return R({links: [ITEM({id: 'EP0700-<script>', name: 'Bizarre', prix: 1999})]});
      return R({links: []}); }
    if (x.host === 'store.playstation.com' && x.pathname === '/store/api/chihiro/00_09_000/container/FR/fr/999/' + ER + '/1793898055') return R('', 'application/json', 204);   /* constaté le 2/12/2026 : l'adresse « container » rend 204, vide */
    if (x.host === 'store.playstation.com' && x.pathname === '/fr-fr/product/' + ER) return R(PAGE(ER, 'ELDEN RING PS4 & PS5', [{v: 3599, b: 5999, t: '-40 %'}, {v: 2999, b: 5999, plus: true}]), 'text/html');
    if (x.host === 'store.playstation.com' && x.pathname === '/fr-fr/product/' + PB) return R(PAGE(PB, 'Phantom Blade Zero', [{v: 6999, b: 6999}]), 'text/html');
    if (x.host === 'store.playstation.com' && x.pathname === '/fr-fr/product/' + PB2) return R(PAGE(PB2, 'Phantom Blade Zero Digital Deluxe Edition', [{v: 7999, b: 7999}]), 'text/html');
    if (x.host === 'store.playstation.com' && x.pathname === '/fr-fr/product/' + ONI_PSN) return R(PAGE(ONI_PSN, 'Onimusha: Way of the Sword', [{v: 7999, b: 7999}], [{type: 'IMAGE', role: 'GAMEHUB_COVER_ART', url: 'https://image.api.playstation.com/' + ONI_PSN + '/jaquette.png'}]), 'text/html');
    if (x.host === 'image.api.playstation.com' && /jaquette\.png$/.test(x.pathname)) return R(png(1024, 1024), 'image/png');
    if (x.host === 'shared.akamai.steamstatic.com' && x.pathname === '/store_item_assets/steam/apps/2638890/' + HASH40 + '/library_600x900_2x.jpg') return R('not found', 'text/plain', 404);
    if (x.host === 'shared.akamai.steamstatic.com' && /library_600x900_2x\.jpg$/.test(x.pathname) && !/2638891/.test(x.pathname)) return R(png(600, 900), 'image/png');
    if (x.host === 'shared.akamai.steamstatic.com' && /\/header\.jpg$/.test(x.pathname)) return R(png(460, 215), 'image/png');
    if (x.host === 'img.example' && x.pathname === '/petite.png') return R(png(120, 120), 'image/png');
    if (x.host === 'img.example' && x.pathname === '/page.html') return R('<html>pas une image</html>', 'text/html');
    if (x.host === 'img.example' && x.pathname === '/redir.png') return new Response(null, {status: 302, headers: {location: 'http://10.0.0.9/x.png'}});
    return R('introuvable', 'text/plain', 404); };
  const lookup = async (h) => (h === 'interne.example' ? [{address: '10.1.2.3', family: 4}] : [{address: '93.184.216.34', family: 4}]);
  const S = sourcesJeux({fetchImpl: fake, lookup});
  const st = await S.steam.chercher('Elden Ring');
  ok('Steam (API publique de la boutique, prix en France) : « Elden Ring » trouve le jeu au nom exact (pas NIGHTREIGN ni l’extension), son prix en euros (29,99 au lieu de 59,99, −50 %), le lien officiel de sa fiche et sa jaquette verticale avant l’image d’en-tête',
    !!st && st.appid === 1245620 && st.nom === 'ELDEN RING' && st.prix === 29.99 && st.prixBase === 59.99 && st.remise === 50 && st.lien === 'https://store.steampowered.com/app/1245620/'
      && st.images[0] === 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/library_600x900_2x.jpg' && st.images[st.images.length - 1] === HEADER, J_(st));
  ok('Steam : la recherche demande la France et le français ; la fiche aussi (cc=fr)', appels.some((u) => /storesearch\/\?term=Elden%20Ring&l=french&cc=FR$/.test(u)) && appels.some((u) => /appdetails\?appids=1245620&cc=fr&l=french$/.test(u)), J_(appels));
  const px = await S.steam.prix([1245620, 99]);
  ok('Steam : la veille relit plusieurs prix en une seule demande (filtre price_overview) ; un jeu sans prix rend null', px[1245620] && px[1245620].prix === 41.99 && px[1245620].remise === 30 && px[99] && px[99].prix === null && appels.filter((u) => /filters=price_overview/.test(u)).length === 1 && appels.some((u) => /appids=1245620,99&cc=fr&filters=price_overview/.test(u)), J_(px));
  ok('Steam : un identifiant qui n’est pas un nombre est refusé ; un prix qui n’est pas en euros n’est pas un prix', (await S.steam.chercher('Piege')) === null && (await S.steam.chercher('Dollar')).prix === null && (await S.steam.chercher('Inconnu au bataillon')) === null);
  const ps = await S.psn.chercher('Elden Ring');
  ok('PlayStation Store (page publique du magasin français) : le jeu complet PS5 au nom exact (pas l’offre groupée, pas NIGHTREIGN, pas la version PS4), son prix réduit hors PlayStation Plus (35,99 et non 29,99), le lien officiel de sa fiche, sa jaquette carrée d’abord',
    !!ps && ps.id === ER && ps.prix === 35.99 && ps.prixBase === 59.99 && ps.remise === 40 && ps.lien === 'https://store.playstation.com/fr-fr/product/' + ER && ps.images[0] === 'https://image.api.playstation.com/' + ER + '/jaquette.png' && ps.url === PS + '/store/api/chihiro/00_09_000/container/FR/fr/999/' + ER + '/1793898055', J_(ps));
  const ps2 = await S.psn.relire(ER), n0 = appels.length, ps3 = await S.psn.relire('https://evil.example/x'), ps4 = await S.psn.relire('EP0700-../../x');
  ok('PlayStation Store : la veille relit la page publique du jeu par son identifiant (35,99, −40 %, pas le prix PlayStation Plus) ; une adresse ou un identifiant de forme inattendue n’est jamais demandé', !!ps2 && ps2.prix === 35.99 && ps2.prixBase === 59.99 && ps2.remise === 40 && ps2.nom === 'ELDEN RING PS4 & PS5' && ps3 === null && ps4 === null && appels.length === n0, J_([ps2, ps3, ps4]));
  const pb = await S.psn.chercher('Phantom Blade Zero');
  ok('PlayStation Store (2/12/2026 : la recherche ne donne plus aucun prix) : le prix est lu sur la page publique du jeu complet (69,99 €, pas l’édition Deluxe à 79,99)', !!pb && pb.id === PB && pb.prix === 69.99 && pb.prixBase === 69.99 && pb.remise === 0 && appels.some((u) => u === PS + '/fr-fr/product/' + PB), J_(pb));
  const biz = await S.psn.chercher('Bizarre');
  ok('PlayStation Store : un identifiant de forme inattendue ne fait pas de lien', !!biz && biz.lien === '' && biz.prix === 19.99, J_(biz));
  const oniPsn = await S.psn.chercher('Onimusha: Way of the Sword');
  const oniRel = await S.psn.relire(ONI_PSN);
  ok('0.191 PSN : un titre avec « : » (« Onimusha: Way of the Sword ») se retrouve sans ponctuation, lit son prix (79,99 €) et récupère sa jaquette dans la fiche produit (y compris sur relire)',
    !!oniPsn && oniPsn.id === ONI_PSN && oniPsn.prix === 79.99 && Array.isArray(oniPsn.images) && oniPsn.images[0] === 'https://image.api.playstation.com/' + ONI_PSN + '/jaquette.png'
    && !!oniRel && Array.isArray(oniRel.images) && oniRel.images[0] === 'https://image.api.playstation.com/' + ONI_PSN + '/jaquette.png', J_([oniPsn, oniRel]));
  const oniSt = await S.steam.chercher('Onimusha: Way of the Sword');
  const oniImgs = await S.steam.images(2638890);
  const imHdrNon = await S.image(ONI_HEADER), imHdrOk = await S.image(ONI_HEADER, {minH: 200});
  ok('0.191 Steam : un header_image dans un sous-dossier SHA-1 place library_600x900_2x.jpg à la racine avant le sous-dossier ; steam.images(id) rend ces images ; header.jpg 460×215 refusé à 300 px mais accepté avec minH=200',
    !!oniSt && oniSt.images[0] === 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2638890/library_600x900_2x.jpg'
    && oniSt.images[1] === 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2638890/library_600x900.jpg'
    && oniSt.images.includes('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2638890/' + HASH40 + '/library_600x900_2x.jpg')
    && oniSt.images[oniSt.images.length - 1] === ONI_HEADER
    && Array.isArray(oniImgs) && oniImgs[0] === oniSt.images[0]
    && imHdrNon === null && !!imHdrOk && imHdrOk.w === 460 && imHdrOk.h === 215, J_([oniSt && oniSt.images, oniImgs, imHdrOk]));
  const i1 = await S.image('https://image.api.playstation.com/' + ER + '/jaquette.png'), i2 = await S.image('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/library_600x900_2x.jpg');
  ok('images : une jaquette carrée (PSN) et une verticale (Steam) sont lues avec leur taille', !!i1 && i1.w === 1024 && i1.h === 1024 && i1.ext === '.png' && Buffer.isBuffer(i1.buf) && !!i2 && i2.w === 600 && i2.h === 900, J_([i1 && [i1.w, i1.h], i2 && [i2.w, i2.h]]));
  const n1 = appels.length, refus = [await S.image('https://img.example/petite.png'), await S.image('https://img.example/page.html'), await S.image('http://10.0.0.5/x.png'), await S.image('https://interne.example/x.png'), await S.image('file:///etc/passwd'), await S.image('https://img.example/redir.png')];
  ok('images : refusées, une trop petite, une page HTML, une adresse privée (directe, par son nom, ou au bout d’une redirection), un fichier local ; l’adresse privée n’est jamais demandée', refus.every((x) => x === null) && !appels.slice(n1).some((u) => /10\.0\.0\.|interne\.example|file:/.test(u)), J_(appels.slice(n1))); });

/* ---------- 5. le module : ajout, prix, veille, gestes ---------- */
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'jeux-')), FILE = path.join(DIR, 'jeux.json'), IMG = path.join(DIR, 'jeux-images');
const h = {t: Date.parse('2026-12-02T10:00:00Z'), calls: [], claude: [], push: [], retirer: [], retirerKo: false, suivis: [], prixSteam: {501: 19.99, 502: 59.99, 503: 44.99}, ailleursKo: false, disque: []};
const IMGS = {'https://img.example/astral-psn.png': [1024, 1024], 'https://img.example/astral-steam-v.png': [600, 900], 'https://img.example/neon-v.png': [600, 900], 'https://img.example/neon-h.png': [920, 430]};
const STEAM = {'astral drift': {appid: 502, nom: 'Astral Drift', images: ['https://img.example/astral-steam-v.png']}, 'neon harbor': {appid: 501, nom: 'Neon Harbor', images: ['https://img.example/neon-v.png', 'https://img.example/neon-h.png']}, 'kingdom of ember': {appid: 503, nom: 'Kingdom of Ember', images: []}};
const offreSteam = (s) => ({...s, prix: h.prixSteam[s.appid], prixBase: h.prixSteam[s.appid], remise: 0, lien: 'https://store.steampowered.com/app/' + s.appid + '/'});
const PSN = {'astral drift': {id: 'EP0001-PPSA00001_00-ASTRALDRIFT00000', nom: 'Astral Drift', url: 'https://store.playstation.com/store/api/chihiro/00_09_000/container/FR/fr/999/EP0001-PPSA00001_00-ASTRALDRIFT00000/1', prix: 69.99, prixBase: 69.99, remise: 0, lien: 'https://store.playstation.com/fr-fr/product/EP0001-PPSA00001_00-ASTRALDRIFT00000', images: ['https://img.example/astral-psn.png']},
  'astral drift ii': {id: 'EP0001-PPSA00002_00-ASTRALDRIFT20000', nom: 'Astral Drift II', url: 'https://store.playstation.com/store/api/chihiro/00_09_000/container/FR/fr/999/EP0001-PPSA00002_00-ASTRALDRIFT20000/1', prix: 79.99, prixBase: 79.99, remise: 0, lien: 'https://store.playstation.com/fr-fr/product/EP0001-PPSA00002_00-ASTRALDRIFT20000', images: []}};
const sources = {
  steam: {chercher: async (nom) => { h.calls.push('steam.chercher:' + nom); const s = STEAM[cleJeu(nom)]; return s ? offreSteam(s) : null; },
    prix: async (ids) => { h.calls.push('steam.prix:' + ids.join(',')); return Object.fromEntries(ids.map((id) => [id, {prix: h.prixSteam[id] ?? null, prixBase: h.prixSteam[id] ?? null, remise: 0}])); }},
  psn: {chercher: async (nom) => { h.calls.push('psn.chercher:' + nom); return PSN[cleJeu(nom)] ? {...PSN[cleJeu(nom)]} : null; },
    relire: async (id) => { h.calls.push('psn.relire:' + id); const p = Object.values(PSN).find((x) => x.id === id); return p ? {...p} : null; }},
  image: async (u) => { h.calls.push('image:' + u); const d = IMGS[u]; return d ? {buf: png(d[0], d[1]), w: d[0], h: d[1], ext: '.png'} : null; }};
const AIL = {'Astral Drift': [{plateforme: 'ps5', boutique: 'E.Leclerc', prix: 49.99, lien: 'https://www.e.leclerc/fp/astral-drift', physique: true, vu: 'page'}, {plateforme: 'ps5', boutique: 'Fnac', prix: 54.99, lien: 'https://www.fnac.com/astral', physique: true}],
  'Neon Harbor': [{plateforme: 'pc', boutique: 'Instant Gaming', prix: 12.49, lien: 'https://www.instant-gaming.com/fr/1-neon-harbor/'}, {plateforme: 'pc', boutique: 'GOG', prix: 17.99, lien: 'https://www.gog.com/fr/game/neon_harbor'}],
  'Kingdom of Ember': [{plateforme: 'pc', boutique: 'Eneba', prix: 30, lien: 'https://www.eneba.com/fr/kingdom'}, {plateforme: 'ps5', boutique: 'Carrefour', prix: 39.9, lien: 'https://www.carrefour.fr/p/kingdom', physique: true}],
  'Astral Drift II': [{plateforme: 'ps5', boutique: 'Auchan', prix: 64.9, lien: 'https://www.auchan.fr/astral-2', physique: true}],
  'Shadow Pact': [{plateforme: 'pc', boutique: 'Instant Gaming', prix: 45.49, lien: 'https://www.instant-gaming.com/fr/9-shadow-pact/'}],
  'Twin Comet': [{plateforme: 'pc', boutique: 'GOG', prix: 19.99, lien: 'https://www.gog.com/fr/game/twin_comet'}, {plateforme: 'ps5', boutique: 'Fnac', prix: 29.99, lien: 'https://www.fnac.com/twin-comet', physique: true}]};
const claude = async (o) => { h.claude.push(o); try { h.disque.push(JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch { h.disque.push(null); } if (h.ailleursKo) return {ok: false, error: 'limite atteinte', text: ''};
  const lot = JSON.parse(o.prompt.slice(o.prompt.indexOf('['), o.prompt.lastIndexOf(']') + 1)); return {ok: true, text: J_({jeux: lot.map((j) => ({id: j.id, offres: AIL[j.nom] || []}))})}; };
const prix = {suivis: async () => h.suivis.map((x) => ({...x})), retirer: async (x) => { h.retirer.push(x); return h.retirerKo ? {ok: false, error: 'Pilotage n’est pas relié.'} : {ok: true}; }};
const monter = () => createJeux({file: FILE, images: IMG, now: () => h.t, sources, claude, push: async (m) => { h.push.push(m); return []; }, prix, log: () => {}});
let J = monter();
const T = async (p, b, m = 'POST') => { const r = await J.traiter(m, p, b || {}); return r; };
const vue = () => J.etat();
const jeu = (nom) => vue().jeux.find((x) => x.nom === nom);

await bloc(async () => { const r0 = await T('/api/jeux', null, 'GET');
  ok('état vide : aucun jeu, aucune veille, la prochaine annoncée à 18 h (heure de Paris)', r0.status === 200 && r0.body.jeux.length === 0 && !r0.body.veille.fin && r0.body.veille.prochaine === Date.parse('2026-12-02T17:00:00Z'), J_(r0.body.veille));
  const bads = [await T('/api/jeux/ajouter', {nom: '', plateforme: 'ps5'}), await T('/api/jeux/ajouter', {nom: 'Astral Drift', plateforme: 'xbox'}), await T('/api/jeux/ajouter', {nom: 'x'.repeat(200), plateforme: 'pc'})];
  ok('ajout refusé : sans nom, plateforme inconnue (xbox), nom trop long', bads.every((r) => r.status === 400 && r.body.ok === false && r.body.error), J_(bads.map((r) => [r.status, r.body.error])));
  const a = await T('/api/jeux/ajouter', {nom: 'Astral Drift', plateforme: 'ps5'});
  ok('ajout d’un jeu PS5 : il est suivi tout de suite', a.status === 200 && a.body.ok && a.body.jeux.length === 1 && a.body.jeux[0].plateforme === 'ps5' && a.body.jeux[0].statut === 'suivi', J_(a.body));
  await J.attendre();
  const g = jeu('Astral Drift');
  ok('jeu PS5 : le PlayStation Store est cherché ; Steam ne sert qu’à la jaquette (aucun prix Steam pour un jeu PS5)', h.calls.includes('psn.chercher:Astral Drift') && !g.offres.some((o) => o.source === 'steam'), J_([h.calls, g.offres]));
  ok('jeu PS5 : AU MOINS DEUX PRIX, le PlayStation Store (69,99, son lien) et ailleurs (E.Leclerc en boîte, 49,99) ; le meilleur, 49,99 chez E.Leclerc, est désigné',
    g.cases.length === 1 && g.cases[0].plateforme === 'ps5' && g.cases[0].officiel.boutique === 'PlayStation Store' && g.cases[0].officiel.prix === 69.99 && /^https:\/\/store\.playstation\.com\/fr-fr\/product\//.test(g.cases[0].officiel.lien)
      && g.cases[0].ailleurs.boutique === 'E.Leclerc' && g.cases[0].ailleurs.prix === 49.99 && g.cases[0].ailleurs.sorte === 'boite' && g.meilleur && g.meilleur.prix === 49.99 && g.meilleur.boutique === 'E.Leclerc', J_(g.cases) + ' ' + J_(g.meilleur));
  ok('jeu PS5 : la jaquette officielle du PlayStation Store (carrée, pleine page) est gardée sur le serveur (600), nommée par son empreinte',
    !!g.jaquette && /^[0-9a-f]{24}\.png$/.test(g.jaquette.f) && g.jaquette.w === 1024 && g.jaquette.h === 1024 && fs.existsSync(path.join(IMG, g.jaquette.f)) && (fs.statSync(path.join(IMG, g.jaquette.f)).mode & 0o777) === 0o600 && J.image(g.jaquette.f) === path.join(IMG, g.jaquette.f), J_(g.jaquette));
  ok('jeux.json : enregistré en 600', (fs.statSync(FILE).mode & 0o777) === 0o600);
  const d0 = h.disque[0], g0 = d0 && d0.jeux.find((x) => x.nom === 'Astral Drift');
  ok('ajout : la jaquette et le prix officiel sont enregistrés AVANT la recherche « ailleurs » de Claude (la page les montre en quelques secondes, pas après plusieurs minutes)', !!g0 && !!g0.jaquette && g0.offres.some((o) => o.source === 'psn' && o.prix === 69.99), J_(g0));
  const c0 = h.claude[0] || {};
  ok('ailleurs : Claude cherche sur le web en lecture seule (WebSearch et WebFetch seulement ; ni Bash, ni fichiers), avec sa consigne', h.claude.length === 1 && J_(c0.tools.allow) === J_(['WebSearch', 'WebFetch']) && ['Bash', 'Read', 'Write', 'Edit'].every((x) => c0.tools.deny.includes(x)) && c0.system === AILLEURS_SYSTEM && /Astral Drift/.test(c0.prompt), J_(c0.tools));
  const d = await T('/api/jeux/ajouter', {nom: '  astral   DRIFT ', plateforme: 'ps5'});
  ok('ajout : le même jeu écrit autrement est refusé (déjà suivi)', d.status === 409 && /déjà/.test(d.body.error), J_(d.body)); });

await bloc(async () => { await T('/api/jeux/ajouter', {nom: 'Neon Harbor', plateforme: 'pc'}); await J.attendre();
  const g = jeu('Neon Harbor');
  ok('jeu PC : Steam (19,99) et ailleurs (le moins cher : Instant Gaming, site de clés, 12,49) ; le PlayStation Store n’est pas interrogé', g.cases.length === 1 && g.cases[0].plateforme === 'pc' && g.cases[0].officiel.boutique === 'Steam' && g.cases[0].officiel.prix === 19.99
    && g.cases[0].ailleurs.boutique === 'Instant Gaming' && g.cases[0].ailleurs.sorte === 'cle' && g.meilleur.prix === 12.49 && !h.calls.includes('psn.chercher:Neon Harbor'), J_(g.cases));
  ok('jeu PC : la jaquette verticale de Steam est préférée à l’image d’en-tête (600 × 900)', !!g.jaquette && g.jaquette.w === 600 && g.jaquette.h === 900 && !h.calls.includes('image:https://img.example/neon-h.png'), J_(g.jaquette));
  ok('jeu PC : toutes les offres sont dans la fiche (Steam, Instant Gaming, GOG), la moins chère d’abord après l’officielle', g.offres.map((o) => o.boutique).join() === 'Steam,Instant Gaming,GOG', J_(g.offres.map((o) => o.boutique))); });

await bloc(async () => { await T('/api/jeux/ajouter', {nom: 'Kingdom of Ember', plateforme: 'les2'}); await J.attendre();
  const g = jeu('Kingdom of Ember'), c = (p) => g.cases.find((x) => x.plateforme === p);
  ok('les deux : une case PS5 et une case PC, chacune avec son officiel et son ailleurs ; introuvable au PlayStation Store, la case le dit (prix vide) au lieu de disparaître',
    g.cases.length === 2 && c('ps5').officiel.boutique === 'PlayStation Store' && c('ps5').officiel.prix === null && c('ps5').officiel.etat === 'introuvable' && c('ps5').ailleurs.boutique === 'Carrefour'
      && c('pc').officiel.prix === 44.99 && c('pc').ailleurs.boutique === 'Eneba' && c('pc').ailleurs.sorte === 'cle' && g.meilleur.prix === 30 && g.meilleur.plateforme === 'pc', J_(g.cases));
  ok('les deux, sans jaquette trouvée : rien d’inventé (pas d’image), la page fera son propre fond', g.jaquette === null, J_(g.jaquette)); });

/* la veille : 17 h 59 rien ; 18 h une fois ; une baisse est dite avec le seul meilleur prix ; un redémarrage ne la refait pas ; rattrapée la nuit */
await bloc(async () => { const nC = h.claude.length, nP = h.push.length;
  h.t = Date.parse('2026-12-02T16:59:00Z'); J.tic(); await J.attendre();
  ok('veille : rien à 17 h 59', h.claude.length === nC && h.push.length === nP);
  h.prixSteam[501] = 9.99; h.calls.length = 0;
  h.t = Date.parse('2026-12-02T17:00:00Z'); J.tic(); await J.attendre();
  const v = vue();
  ok('veille à 18 h : chaque jeu suivi relu (Steam en une demande pour les jeux PC, le PlayStation Store par l’identifiant du jeu), ailleurs en UN passage de Claude pour les trois jeux (0.168 : et les cartes PSN dans le même passage)',
    h.calls.filter((x) => x.startsWith('steam.prix:')).length === 1 && h.calls.includes('steam.prix:501,503') && h.calls.includes('psn.relire:' + PSN['astral drift'].id) && h.claude.length === nC + 1 && (h.claude[nC].prompt.match(/"id"/g) || []).length === 4 && /cartes-psn/.test(h.claude[nC].prompt), J_(h.calls));
  ok('veille : l’heure et le jour sont gardés (la page dit « relu à … »)', v.veille.jour === '2026-12-02' && v.veille.fin === h.t && v.veille.relus === 3 && v.veille.baisses === 0, J_(v.veille));
  const p = h.push.slice(nP);
  ok('0.165 veille : premier soir d’un jeu, rien à comparer avec hier : AUCUNE notification (plus de « topo du jour »), même si le prix a baissé depuis le matin', p.length === 0, J_(p));
  ok('veille : le meilleur prix du jour entre dans l’historique (une ligne par jour)', jeu('Neon Harbor').historique.length === 1 && jeu('Neon Harbor').historique[0].j === '2026-12-02' && jeu('Neon Harbor').historique[0].prix === 9.99, J_(jeu('Neon Harbor').historique));
  h.t = Date.parse('2026-12-02T17:30:00Z'); J.tic(); await J.attendre();
  J = monter(); h.t = Date.parse('2026-12-02T21:00:00Z'); J.tic(); await J.attendre();
  ok('veille : jamais deux fois le même jour, même après un redémarrage du serveur (22 h)', h.claude.length === nC + 1 && h.push.length === nP, J_([h.claude.length, h.push.length]));
  PSN['astral drift'].prix = 59.99;
  h.t = Date.parse('2026-12-03T17:00:00Z'); J.tic(); await J.attendre();
  const p2 = h.push.slice(nP);
  ok('0.165 le lendemain : le PlayStation Store d’Astral Drift passe de 69,99 à 59,99 : UNE notification, même si E.Leclerc reste moins cher (49,99) : chaque plateforme et chaque sorte de prix se compare à la sienne d’hier',
    h.claude.length === nC + 2 && p2.length === 1 && /un prix baisse/.test(p2[0].title) && /Astral Drift/.test(p2[0].body) && /PS5/.test(p2[0].body) && /PlayStation Store/.test(p2[0].body) && /59,99 €/.test(p2[0].body) && /hier 69,99 €/.test(p2[0].body) && !/49,99/.test(p2[0].body) && p2[0].url === '/#jeux', J_(p2));
  ok('0.165 : les jeux dont aucun prix n’a baissé depuis hier ne sont pas nommés', !/Neon Harbor|Kingdom/.test(p2[0].body), J_(p2));
  h.t = Date.parse('2026-12-05T00:30:00Z'); J.tic(); await J.attendre();
  ok('serveur éteint toute la soirée du 4 : la veille est rattrapée à son retour, avant 6 h du matin (comptée pour le 4)', h.claude.length === nC + 3 && vue().veille.jour === '2026-12-04', J_(vue().veille));
  for (const t of ['2026-12-05T08:00:00Z', '2026-12-05T11:00:00Z']) { h.t = Date.parse(t); J.tic(); await J.attendre(); }
  ok('le matin et l’après-midi : aucune veille', h.claude.length === nC + 3);
  h.t = Date.parse('2026-12-05T17:00:00Z'); J.tic(); await J.attendre();
  ok('le 5 à 18 h : la veille du jour, une seule fois ; l’historique garde une ligne par jour', h.claude.length === nC + 4 && jeu('Neon Harbor').historique.map((x) => x.j).join() === '2026-12-02,2026-12-03,2026-12-04,2026-12-05', J_(jeu('Neon Harbor').historique));
  ok('0.165 : les soirs suivants, prix inchangés (le 4, rattrapé, et le 5) : aucune notification', h.push.length === nP + 1, J_(h.push.slice(nP + 1)));
  { const n = jeu('Neon Harbor').histo || {}, k = jeu('Kingdom of Ember').histo || {}, a = jeu('Astral Drift').histo || {};
    ok('historiques séparés par source (sa demande du 2/12) : un jeu PC garde Steam et « ailleurs PC » ; un jeu PS5, PlayStation Store et « ailleurs PS5 » ; les deux, quatre ; une ligne par jour, la boutique du moins cher d’ailleurs notée',
      J_(Object.keys(n).sort()) === J_(['pc', 'steam']) && n.steam.map((x) => x.j + '=' + x.prix).join() === '2026-12-02=9.99,2026-12-03=9.99,2026-12-04=9.99,2026-12-05=9.99' && n.pc.length === 4 && n.pc[0].prix === 12.49 && n.pc[0].b === 'Instant Gaming'
        && J_(Object.keys(a).sort()) === J_(['ps5', 'psn']) && a.psn[0].prix === 69.99 && a.ps5[0].prix === 49.99 && a.ps5[0].b === 'E.Leclerc'
        && J_(Object.keys(k).sort()) === J_(['pc', 'ps5', 'steam']) && k.ps5[0].prix === 39.9 && k.steam[0].prix === 44.99 && k.pc[0].prix === 30, J_({n, a, k})); }
  h.ailleursKo = true; const avant = jeu('Astral Drift').cases[0].ailleurs;
  h.t = Date.parse('2026-12-06T17:00:00Z'); J.tic(); await J.attendre(); h.ailleursKo = false;
  const apres = jeu('Astral Drift');
  ok('Claude indisponible (limite du forfait) : les prix d’ailleurs d’hier restent, datés, et l’erreur est dite ; les prix officiels sont relus', apres.cases[0].ailleurs.boutique === avant.boutique && apres.cases[0].ailleurs.le < h.t && /limite/.test(apres.erreurs.ailleurs) && apres.cases[0].officiel.le === h.t, J_(apres.cases[0]) + J_(apres.erreurs)); });

/* « Relire les prix » à la main : les sources officielles tout de suite ; Claude pas plus d'une fois en 6 heures pour un même jeu */
await bloc(async () => { const g = jeu('Neon Harbor'), nC = h.claude.length; h.calls.length = 0;
  const r = await T('/api/jeux/relire', {id: g.id}); await J.attendre();
  ok('relire à la main : Steam relu tout de suite ; Claude pas repassé (moins de 6 h après la veille)', r.status === 202 && h.calls.some((x) => x.startsWith('steam.')) && h.claude.length === nC, J_([r, h.calls]));
  h.t += 7 * 3600e3; await T('/api/jeux/relire', {id: g.id}); await J.attendre();
  ok('relire à la main, plus de 6 h après : Claude cherche ailleurs pour ce seul jeu', h.claude.length === nC + 1 && (h.claude[nC].prompt.match(/"id"/g) || []).length === 1, J_(h.claude.length));
  ok('relire un jeu inconnu : 404', (await T('/api/jeux/relire', {id: 'nope'})).status === 404); });

/* ses gestes : « Je l'ai acheté » (tout facultatif), « Acheté », « Retirer du suivi » */
await bloc(async () => { const neon = jeu('Neon Harbor'), astral = jeu('Astral Drift'), kingdom = jeu('Kingdom of Ember');
  const a = await T('/api/jeux/achete', {id: neon.id, plateforme: 'pc', boutique: 'Instant Gaming', prix: 12.49});
  ok('« Je l’ai acheté » : la plateforme, la boutique et le prix sont gardés ; le jeu passe dans « achetés »', a.status === 200 && jeu('Neon Harbor').statut === 'achete' && J_(jeu('Neon Harbor').achat.plateforme) === '"pc"' && jeu('Neon Harbor').achat.boutique === 'Instant Gaming' && jeu('Neon Harbor').achat.prix === 12.49 && /^\d{4}-\d{2}-\d{2}$/.test(jeu('Neon Harbor').achat.le), J_(jeu('Neon Harbor').achat));
  const b = await T('/api/jeux/achete', {id: astral.id});
  ok('« Acheté » sans rien dire : accepté, sans détail', b.status === 200 && jeu('Astral Drift').statut === 'achete' && jeu('Astral Drift').achat.boutique === '' && jeu('Astral Drift').achat.prix === null && jeu('Astral Drift').achat.plateforme === '', J_(jeu('Astral Drift').achat));
  await T('/api/jeux/achete', {id: kingdom.id, plateforme: 'xbox', prix: 'abc', boutique: '<script>x</script>Fnac'});
  const k = jeu('Kingdom of Ember').achat;
  ok('« Je l’ai acheté » : une plateforme inconnue, un prix illisible ou négatif ne sont pas gardés ; la boutique est nettoyée', k.plateforme === '' && k.prix === null && !/[<>]/.test(k.boutique), J_(k));
  await T('/api/jeux/achete', {id: kingdom.id, prix: -3}); ok('« Je l’ai acheté » : un prix négatif n’est pas gardé', jeu('Kingdom of Ember').achat.prix === null);
  ok('« Je l’ai acheté » : un jeu inconnu → 404', (await T('/api/jeux/achete', {id: 'nope'})).status === 404);
  h.calls.length = 0; const nC = h.claude.length;
  h.t = Date.parse('2026-12-07T17:00:00Z'); J.tic(); await J.attendre();
  ok('un jeu acheté sort de la veille : ni Steam, ni le PlayStation Store, ni Claude pour lui (0.168 : aucun jeu suivi : un seul passage de Claude, pour les cartes PSN seulement)', !h.calls.length && h.claude.length === nC + 1 && !/Kingdom/.test(h.claude[nC].prompt) && /cartes-psn/.test(h.claude[nC].prompt), J_(h.calls));
  const r = await T('/api/jeux/retirer', {id: kingdom.id});
  ok('« Retirer du suivi » : le jeu disparaît ; un jeu inconnu → 404', r.status === 200 && !jeu('Kingdom of Ember') && (await T('/api/jeux/retirer', {id: 'nope'})).status === 404);
  ok('le prix payé n’apparaît dans aucune notification', !h.push.some((m) => /12,49/.test(m.body))); });

/* les jeux trouvés dans ses achats suivis : proposés au déplacement ; son oui ferme la ligne de ses prix suivis */
await bloc(async () => { h.suivis = [{produit: 'Astral Drift II - PS5', ligne: 7}, {produit: 'Aspirateur Beta V9 Absolute', ligne: 8}, {produit: 'Starfall Odyssey', ligne: 9, vendeurs: 'Steam, Instant Gaming'}, {produit: 'Casque audio X', ligne: 10, ou: 'https://www.micromania.fr/casque-x'}, {produit: 'Lumen Quest jeu vidéo', ligne: 11}];
  const g = await T('/api/jeux', null, 'GET'), l = g.body.aDeplacer || [];
  ok('achats suivis : les jeux sont repérés (Astral Drift II en PS5, Starfall Odyssey en PC par ses vendeurs, Lumen Quest sans plateforme) ; ni l’aspirateur, ni le casque',
    l.map((x) => x.produit + ':' + x.plateforme + ':' + x.ligne).join() === 'Astral Drift II - PS5:ps5:7,Starfall Odyssey:pc:9,Lumen Quest jeu vidéo::11' && l[0].nom === 'Astral Drift II', J_(l));
  const sans = await T('/api/jeux/deplacer', {produit: 'Lumen Quest jeu vidéo', ligne: 11, oui: true});
  ok('déplacer sans plateforme connue : il faut la choisir (PS5, PC ou les deux)', sans.status === 400 && /PS5/.test(sans.body.error), J_(sans.body));
  const chg = await T('/api/jeux/deplacer', {produit: 'Astral Drift II - PS5', ligne: 6, oui: true, plateforme: 'ps5'});
  ok('déplacer une ligne qui a changé depuis la lecture : refusé (409), rien d’écrit', chg.status === 409 && !h.retirer.length, J_(chg.body));
  const oui = await T('/api/jeux/deplacer', {produit: 'Astral Drift II - PS5', ligne: 7, oui: true, plateforme: 'ps5'}); await J.attendre();
  ok('son oui : le jeu arrive dans Jeux (nom propre, PS5, venu de ses achats) et la ligne de ses prix suivis est fermée (une seule écriture, la ligne vérifiée)',
    oui.status === 200 && oui.body.prixFerme === true && !!jeu('Astral Drift II') && jeu('Astral Drift II').plateforme === 'ps5' && jeu('Astral Drift II').depuis === 'achats' && h.retirer.length === 1 && h.retirer[0].produit === 'Astral Drift II - PS5' && h.retirer[0].ligne === 7
      && jeu('Astral Drift II').cases[0].officiel.prix === 79.99 && jeu('Astral Drift II').cases[0].ailleurs.boutique === 'Auchan', J_([oui.body.prixFerme, h.retirer, jeu('Astral Drift II') && jeu('Astral Drift II').cases]));
  h.suivis = h.suivis.filter((x) => x.ligne !== 7);   /* la ligne fermée n'est plus dans ses suivis */
  const non = await T('/api/jeux/deplacer', {produit: 'Starfall Odyssey', ligne: 9, oui: false});
  const g2 = await T('/api/jeux', null, 'GET');
  ok('son non : rien n’est écrit, et ce produit ne lui est plus proposé', non.status === 200 && h.retirer.length === 1 && !(g2.body.aDeplacer || []).some((x) => x.produit === 'Starfall Odyssey'), J_(g2.body.aDeplacer));
  h.retirerKo = true; h.suivis.push({produit: 'Orbit Runner PS5', ligne: 12});
  const ko2 = await T('/api/jeux/deplacer', {produit: 'Orbit Runner PS5', ligne: 12, oui: true, plateforme: 'ps5'}); await J.attendre(); h.retirerKo = false;
  ok('la ligne de ses prix suivis ne peut pas être fermée : le jeu est quand même dans Jeux, et la réponse le dit', ko2.status === 200 && ko2.body.prixFerme === false && /prix suivis/.test(ko2.body.message || '') && !!jeu('Orbit Runner'), J_(ko2.body)); });

/* 0.138.0 (son constat du 2/12 sur Phantom Blade Zero) : un jeu des deux plateformes dont Claude ne rend que le PC. Avant : la PS5 vide
   passait pour un succès (« rien trouvé » seulement si tout le jeu était vide) et « Relire » n'y revenait pas avant 6 heures. */
await bloc(async () => { const t0 = h.t, nC0 = h.claude.length;
  await T('/api/jeux/ajouter', {nom: 'Shadow Pact', plateforme: 'les2'}); await J.attendre();
  const g = jeu('Shadow Pact'), c = (pf) => g.cases.find((x) => x.plateforme === pf);
  ok('0.138.0 : la PS5 sans offre ailleurs est dite « rien trouvé » pour la PS5 seule ; le PC a son offre', !!g && c('pc').ailleurs && c('pc').ailleurs.prix === 45.49 && !c('ps5').ailleurs && c('ps5').ailleursEtat === 'rien trouvé' && c('pc').ailleursEtat === 'ok', J_(g && g.cases));
  h.t = t0 + 2 * 3600e3; const nC = h.claude.length; await T('/api/jeux/relire', {id: g.id}); await J.attendre();
  ok('0.138.0 : « Relire » deux heures après : Claude repasse, parce qu’une plateforme n’a pas d’offre ailleurs (une heure suffit alors)', h.claude.length === nC + 1, J_([nC0, nC, h.claude.length]));
  await T('/api/jeux/ajouter', {nom: 'Twin Comet', plateforme: 'les2'}); await J.attendre();
  const k = jeu('Twin Comet'), nK = h.claude.length; h.t += 2 * 3600e3; await T('/api/jeux/relire', {id: k.id}); await J.attendre();
  ok('0.138.0 : un jeu dont chaque plateforme a son offre ailleurs garde les 6 heures (Claude ne repasse pas deux heures après)', k.cases.every((x) => x.ailleurs) && h.claude.length === nK, J_([nK, h.claude.length]));
  h.t = t0; });

/* 0.139.0 (verdict du 2/12/2026 : les recherches web vont à Nod) : en mode « nod », la veille de 18 h ne lance plus Claude pour « ailleurs » ;
   Nod lit la liste (aRelever) et rend ses offres (recevoirAilleurs), relues avec la même méfiance ; une baisse se notifie une fois */
await bloc(async () => {
  const DIRN = fs.mkdtempSync(path.join(os.tmpdir(), 'jeux-nod-')), FN = path.join(DIRN, 'jeux.json'), IMN = path.join(DIRN, 'img'), pushN = [];
  const t0 = h.t; h.t = Date.parse('2026-12-08T10:00:00Z');
  const JN = createJeux({file: FN, images: IMN, now: () => h.t, sources, claude, push: async (m) => { pushN.push(m); return []; }, prix, log: () => {}, ailleurs: 'nod'});
  const nC = h.claude.length;
  await JN.traiter('POST', '/api/jeux/ajouter', {nom: 'Kingdom of Ember', plateforme: 'les2'}); await JN.attendre();
  ok('0.139.0 mode nod : à l’ajout, les officiels sont relus, Claude n’est PAS lancé pour « ailleurs »', h.claude.length === nC && (JN.etat().jeux[0].offres || []).some((o) => o.source === 'steam'), J_(h.claude.length - nC));
  const lst = JN.aRelever();
  ok('0.139.0 : aRelever donne les jeux suivis (id, nom, plateformes), rien d’autre ; 0.168 : puis les cartes PSN, toujours', lst.length === 2 && lst[0].nom === 'Kingdom of Ember' && J_(lst[0].plateformes) === J_(['ps5', 'pc']) && Object.keys(lst[0]).sort().join() === 'id,nom,plateformes' && lst[1].id === 'cartes-psn' && lst[1].carte === true, J_(lst));
  const id = lst[0].id;
  const r1 = await JN.recevoirAilleurs({jeux: [{id, offres: [{plateforme: 'pc', boutique: 'Eneba', prix: 25, lien: 'https://www.eneba.com/fr/kingdom'}, {plateforme: 'ps5', boutique: 'PlayStation Store', prix: 10, lien: 'https://store.playstation.com/fr-fr/product/x'}]}, {id: 'inconnu', offres: [{plateforme: 'pc', boutique: 'GOG', prix: 1, lien: 'https://www.gog.com/x'}]}]});
  const g = JN.etat().jeux[0], c = (pf) => g.cases.find((x) => x.plateforme === pf);
  ok('0.139.0 : recevoirAilleurs relit avec méfiance (magasin officiel écarté, jeu inconnu ignoré), garde l’offre PC, dit « rien trouvé » pour la PS5', r1.ok && r1.jeux === 1 && c('pc').ailleurs && c('pc').ailleurs.prix === 25 && !c('ps5').ailleurs && c('ps5').ailleursEtat === 'rien trouvé' && !g.offres.some((o) => o.source === 'ailleurs' && o.boutique === 'PlayStation Store'), J_([r1, g.cases]));
  ok('0.165 : la première offre d’ailleurs, même moins chère que Steam, n’est pas notifiée (rien à comparer avec hier pour les clés PC)', pushN.length === 0, J_(pushN));
  const r2 = await JN.recevoirAilleurs('pas du json');
  ok('0.139.0 : une réponse illisible est refusée sans rien changer', r2.ok === false && JN.etat().jeux[0].cases.find((x) => x.plateforme === 'pc').ailleurs.prix === 25, J_(r2));
  h.t = Date.parse('2026-12-09T10:00:00Z');
  await JN.recevoirAilleurs({jeux: [{id, offres: [{plateforme: 'pc', boutique: 'Eneba', prix: 26, lien: 'https://www.eneba.com/fr/kingdom'}, {plateforme: 'ps5', boutique: 'Fnac', prix: 59.99, lien: 'https://www.fnac.com/kingdom', physique: true}]}]});
  ok('0.165 : le lendemain, une clé PC plus chère qu’hier et une première boîte PS5 : aucune notification', pushN.length === 0, J_(pushN));
  await JN.recevoirAilleurs({jeux: [{id, offres: [{plateforme: 'pc', boutique: 'Eneba', prix: 26, lien: 'https://www.eneba.com/fr/kingdom'}, {plateforme: 'ps5', boutique: 'Fnac', prix: 59.99, lien: 'https://www.fnac.com/kingdom', physique: true}]}]});
  h.t = Date.parse('2026-12-10T10:00:00Z');
  await JN.recevoirAilleurs({jeux: [{id, offres: [{plateforme: 'pc', boutique: 'Kinguin', prix: 24.5, lien: 'https://www.kinguin.net/fr/kingdom'}, {plateforme: 'ps5', boutique: 'Fnac', prix: 59.99, lien: 'https://www.fnac.com/kingdom', physique: true}]}]});
  ok('0.165 : la clé PC passe sous le prix d’hier (26 → 24,50) : UNE notification, la plateforme et la sorte de prix dites, sans le prix payé',
    pushN.length === 1 && /un prix baisse/.test(pushN[0].title) && /Kingdom of Ember/.test(pushN[0].body) && /PC/.test(pushN[0].body) && /clé/.test(pushN[0].body) && /24,50 €/.test(pushN[0].body) && /Kinguin/.test(pushN[0].body) && /hier 26,00 €/.test(pushN[0].body), J_(pushN));
  await JN.recevoirAilleurs({jeux: [{id, offres: [{plateforme: 'pc', boutique: 'Kinguin', prix: 24.4, lien: 'https://www.kinguin.net/fr/kingdom'}]}]});
  ok('0.165 : une seule notification par jeu, plateforme et sorte de prix dans la journée', pushN.length === 1, J_(pushN));
  /* 0.168.0 (sa demande du 6/12/2026) : les cartes PSN de 50 à 150 €, une recherche toujours gardée ; alerte sous 80 % de la valeur */
  { const ofs = (l) => ({jeux: [{id: 'cartes-psn', offres: l}]}), c = (valeur, prix, boutique, lien) => ({plateforme: 'ps5', valeur, prix, boutique, lien});
    h.t = Date.parse('2026-12-11T10:00:00Z'); const n0 = pushN.length;
    const rc = await JN.recevoirAilleurs(ofs([c(100, 83, 'Eneba', 'https://www.eneba.com/fr/psn-100-eur-fr'), c(50, 42.5, 'E.Leclerc', 'https://www.e.leclerc/fp/carte-psn-50'),
      c(200, 150, 'Trop grande', 'https://exemple.fr/psn-200'), c(100, 30, 'Arnaque', 'https://exemple.fr/psn-100-pas-cher'), c(75, 'x', 'Illisible', 'https://exemple.fr/psn-75'), c(20, 18, 'Trop petite', 'https://exemple.fr/psn-20'),
      c(100, 85, 'Fnac', 'https://www.idealo.fr/prechcat.html?q=psn')]));
    const ca = JN.etat().cartes;
    ok('0.168 cartes PSN : gardées seulement de 50 à 150 € de valeur et entre 60 % et 110 % de la valeur (arnaque, prix illisible, page de recherche d’un comparateur écartés) ; la plus avantageuse d’abord ; aucune alerte au-dessus de 80 %',
      rc.ok && rc.cartes === 2 && ca.offres.length === 2 && ca.offres[0].valeur === 100 && ca.offres[0].part === 0.83 && ca.offres[1].valeur === 50 && ca.offres[0].sorte === 'cle' && ca.seuil === 0.8 && ca.min === 50 && ca.max === 150 && pushN.length === n0, J_([rc, ca, pushN.slice(n0)]));
    h.t = Date.parse('2026-12-12T10:00:00Z');
    await JN.recevoirAilleurs(ofs([c(100, 78.9, 'Eneba', 'https://www.eneba.com/fr/psn-100-eur-fr'), c(50, 42.5, 'E.Leclerc', 'https://www.e.leclerc/fp/carte-psn-50')]));
    ok('0.168 cartes PSN : la carte de 100 € passe sous 80 % (78,90 €) : UNE alerte, la valeur, le prix, le vendeur, la part de la valeur, et le rappel de vérifier qu’elle est pour la France',
      pushN.length === n0 + 1 && /Carte PSN sous 80/.test(pushN[n0].title) && /Carte PSN 100 € à 78,90 € chez Eneba \(79 % de sa valeur\)/.test(pushN[n0].body) && /France/.test(pushN[n0].body) && pushN[n0].url === '/#jeux', J_(pushN.slice(n0)));
    await JN.recevoirAilleurs(ofs([c(100, 78.5, 'Eneba', 'https://www.eneba.com/fr/psn-100-eur-fr')]));
    h.t = Date.parse('2026-12-13T10:00:00Z');
    await JN.recevoirAilleurs(ofs([c(100, 78.5, 'Eneba', 'https://www.eneba.com/fr/psn-100-eur-fr')]));
    ok('0.168 cartes PSN : une alerte par valeur et par jour ; le lendemain, toujours sous 80 % mais pas plus bas qu’hier : rien', pushN.length === n0 + 1, J_(pushN.slice(n0)));
    h.t = Date.parse('2026-12-14T10:00:00Z');
    await JN.recevoirAilleurs(ofs([c(100, 76, 'Kinguin', 'https://www.kinguin.net/fr/psn-100-fr')]));
    ok('0.168 cartes PSN : elle baisse encore sous 80 % (76 €) : une nouvelle alerte', pushN.length === n0 + 2 && /76,00 € chez Kinguin \(76 %/.test(pushN[n0 + 1].body), J_(pushN.slice(n0)));
    await JN.traiter('POST', '/api/jeux/retirer', {id: 'cartes-psn'});
    ok('0.168 cartes PSN : la recherche ne se retire pas (toujours dans aRelever, même sans jeu suivi)', JN.aRelever().some((x) => x.id === 'cartes-psn'), J_(JN.aRelever())); }
  const nV = h.claude.length; h.t = Date.parse('2026-12-08T17:05:00Z'); JN.tic(); await JN.attendre();
  ok('0.139.0 mode nod : la veille de 18 h relit les officiels sans lancer Claude', h.claude.length === nV && JN.etat().veille.statut === 'ok', J_([h.claude.length - nV, JN.etat().veille]));
  fs.rmSync(DIRN, {recursive: true, force: true}); h.t = t0; });

/* 0.170.0 (sa demande du 6/12/2026 : GG.deals, avec sa clé gratuite) : les prix PC de GG.deals par l'identifiant Steam, en une demande ;
   la clé jamais dans un message ; une réponse douteuse (pas en euros, lien hors de gg.deals) n'est pas un prix */
await bloc(async () => {
  const appels = [], R = (o, st = 200) => new Response(JSON.stringify(o), {status: st, headers: {'content-type': 'application/json'}});
  const fake = async (u) => { appels.push(u); const x = new URL(u);
    if (x.host === 'api.gg.deals' && x.pathname === '/v1/prices/by-steam-app-id/') {
      if (x.searchParams.get('key') !== 'cle-du-banc-0123456789') return R({success: false, data: {name: 'Unauthorized'}}, 401);
      return R({success: true, data: {1245620: {title: 'ELDEN RING', url: 'https://gg.deals/game/elden-ring/', prices: {currentRetail: '29.99', currentKeyshops: '24.10', historicalRetail: '23.99', historicalKeyshops: '19.50', currency: 'EUR'}},
        77: {title: 'Dollar', url: 'https://gg.deals/game/dollar/', prices: {currentRetail: '9.99', currentKeyshops: '8.00', currency: 'USD'}}, 88: {title: 'Piège', url: 'https://evil.example/x', prices: {currentRetail: '1.00', currentKeyshops: '1.00', currency: 'EUR'}},
        99: {title: 'Sans clé', url: 'https://gg.deals/game/sans-cle/', prices: {currentRetail: '14.99', currentKeyshops: null, currency: 'EUR'}}, 66: null}}); }
    return R({}, 404); };
  const lookup = async () => [{address: '93.184.216.34', family: 4}];
  const S = sourcesJeux({fetchImpl: fake, lookup, ggCle: 'cle-du-banc-0123456789'}), S0 = sourcesJeux({fetchImpl: fake, lookup});
  const p = await S.gg.prix([1245620, 77, 88, 99, 66]);
  ok('0.170 GG.deals : une seule demande pour tous les jeux PC, région France, clé dans l’adresse ; prix des sites de clés et des boutiques en euros, avec la page du jeu sur gg.deals',
    appels.length === 1 && /\/v1\/prices\/by-steam-app-id\/\?/.test(appels[0]) && new URL(appels[0]).searchParams.get('ids') === '1245620,77,88,99,66' && new URL(appels[0]).searchParams.get('region') === 'fr'
    && p[1245620] && p[1245620].cle === 24.1 && p[1245620].boutique === 29.99 && p[1245620].lien === 'https://gg.deals/game/elden-ring/', J_(p));
  ok('0.170 GG.deals : pas en euros, lien hors de gg.deals, jeu inconnu : aucun prix ; un prix absent reste absent (jamais 0)', !p[77] && !p[88] && !p[66] && p[99] && p[99].cle === null && p[99].boutique === 14.99, J_(p));
  let err = ''; try { await sourcesJeux({fetchImpl: fake, lookup, ggCle: 'mauvaise-cle-0123456789'}).gg.prix([1245620]); } catch (e) { err = String(e.message || e); }
  ok('0.170 GG.deals : clé refusée : une erreur qui ne contient pas la clé ; sans clé, rien n’est demandé', /401/.test(err) && !/mauvaise-cle/.test(err) && S0.gg.pret() === false && (await S0.gg.prix([1245620]), appels.length === 2), err);

  const DIRG = fs.mkdtempSync(path.join(os.tmpdir(), 'jeux-gg-')), t0 = h.t, pushG = [], gg = {on: true, appels: [], prix: {502: {cle: 31.5, boutique: 39.99, lien: 'https://gg.deals/game/astral-drift/'}}};
  h.t = Date.parse('2026-12-12T10:00:00Z');
  const srcG = {...sources, gg: {pret: () => gg.on, prix: async (ids) => { gg.appels.push(ids.join()); return Object.fromEntries(ids.map((id) => [id, gg.prix[id] || null])); }}};
  const JG = createJeux({file: path.join(DIRG, 'jeux.json'), images: path.join(DIRG, 'img'), now: () => h.t, sources: srcG, claude, push: async (m) => { pushG.push(m); return []; }, prix, log: () => {}, ailleurs: 'nod'});
  await JG.traiter('POST', '/api/jeux/ajouter', {nom: 'Astral Drift', plateforme: 'pc'}); await JG.attendre();
  const g1 = JG.etat().jeux[0], ggo = (g) => (g.offres || []).filter((o) => o.via === 'GG.deals');
  ok('0.170 à l’ajout d’un jeu PC : GG.deals donne le meilleur site de clés (31,50) et la meilleure boutique (39,99, sous Steam à 59,99), vus sur un comparateur, avec la page gg.deals',
    gg.appels.join('|') === '502' && ggo(g1).length === 2 && ggo(g1).every((o) => o.source === 'ailleurs' && o.plateforme === 'pc' && o.vu === 'comparateur' && o.lien === 'https://gg.deals/game/astral-drift/')
    && ggo(g1).find((o) => o.sorte === 'cle').prix === 31.5 && ggo(g1).find((o) => o.sorte === 'boutique').prix === 39.99 && g1.meilleur.prix === 31.5, J_(g1.offres));
  await JG.recevoirAilleurs({jeux: [{id: g1.id, offres: [{plateforme: 'pc', boutique: 'Eneba', prix: 33, lien: 'https://www.eneba.com/fr/astral'}]}]});
  ok('0.170 les offres de Nod ne remplacent pas celles de GG.deals (et inversement)', ggo(JG.etat().jeux[0]).length === 2 && JG.etat().jeux[0].offres.some((o) => o.boutique === 'Eneba'), J_(JG.etat().jeux[0].offres));
  gg.prix[502] = {cle: 29.9, boutique: 62, lien: 'https://gg.deals/game/astral-drift/'}; h.t = Date.parse('2026-12-13T17:30:00Z'); await JG.veille(); await JG.attendre();
  const g2 = JG.etat().jeux[0];
  ok('0.170 la veille relit GG.deals pour tous les jeux PC en une demande ; une boutique plus chère que Steam n’est pas gardée ; la clé moins chère qu’hier est notifiée',
    gg.appels.slice(-1)[0] === '502' && ggo(g2).length === 1 && ggo(g2)[0].prix === 29.9 && pushG.length === 1 && /clé/.test(pushG[0].body) && /29,90 €/.test(pushG[0].body), J_([ggo(g2), pushG]));
  gg.on = false; const nA = gg.appels.length; h.t = Date.parse('2026-12-14T17:30:00Z'); await JG.veille(); await JG.attendre();
  ok('0.170 sans clé GG.deals : rien n’est demandé, le reste de la veille continue', gg.appels.length === nA && JG.etat().veille.statut === 'ok', J_(JG.etat().veille));
  fs.rmSync(DIRG, {recursive: true, force: true}); h.t = t0; });

/* 0.191.0 : reprise de jaquette sur Steam existant (steam.images), header.jpg en repli (460x215), et déclenchement de Nod (lancerNod) + état « prévu » */
await bloc(async () => {
  const DIR2 = fs.mkdtempSync(path.join(os.tmpdir(), 'jeux-191-')), F2 = path.join(DIR2, 'jeux.json'), IM2 = path.join(DIR2, 'img');
  let t2 = Date.parse('2026-12-08T10:00:00Z'), imgSte = [];
  const nodAppels = []; let nodRet = {ok: true};
  const src2 = {
    steam: {
      chercher: async (nom) => (/Header/i.test(nom)
        ? {appid: 902, nom: 'Header Only', prix: 29.99, prixBase: 29.99, remise: 0, lien: 'https://store.steampowered.com/app/902/', images: ['https://img.example/header.jpg']}
        : {appid: 901, nom: 'Onimusha: Way of the Sword', prix: null, prixBase: null, remise: 0, lien: 'https://store.steampowered.com/app/901/', images: imgSte}),
      images: async (id) => (Number(id) === 901 ? ['https://img.example/oni-cover.jpg'] : ['https://img.example/header.jpg']),
      prix: async (ids) => Object.fromEntries(ids.map((id) => [id, {prix: id === 902 ? 29.99 : null, prixBase: id === 902 ? 29.99 : null, remise: 0}]))
    },
    psn: {
      chercher: async () => ({id: 'UP0102-PPSA27836_00-0000000000000001', nom: 'Onimusha: Way of the Sword', url: '', prix: 79.99, prixBase: 79.99, remise: 0, lien: 'https://store.playstation.com/fr-fr/product/UP0102-PPSA27836_00-0000000000000001', images: []}),
      relire: async (id) => ({id, nom: 'Onimusha: Way of the Sword', url: '', prix: 79.99, prixBase: 79.99, remise: 0, lien: 'https://store.playstation.com/fr-fr/product/' + id, images: []})
    },
    image: async (u, o = {}) => {
      if (u === 'https://img.example/oni-cover.jpg') return {buf: png(600, 900), w: 600, h: 900, ext: '.jpg'};
      if (u === 'https://img.example/header.jpg' && (!o.minH || o.minH <= 215) && o.minH < 300) return {buf: png(460, 215), w: 460, h: 215, ext: '.jpg'};
      return null;
    }
  };
  const J2 = createJeux({file: F2, images: IM2, now: () => t2, sources: src2, claude, push: async () => [], prix, log: () => {}, ailleurs: 'nod',
    lancerNod: async (nom) => { nodAppels.push({nom, t: t2}); return nodRet; }});
  await J2.traiter('POST', '/api/jeux/ajouter', {nom: 'Onimusha: Way of the Sword', plateforme: 'les2'}); await J2.attendre();
  const oni1 = J2.etat().jeux[0];
  ok('0.191 à l’ajout (jaquette absente puis retrouvée) et Nod déclenché tout de suite : ailleursEtat = "pas encore cherché" (« recherche… »), psn lu (79,99 €)',
    !!oni1 && !!oni1.jaquette && oni1.jaquette.h === 900 && nodAppels.length === 1 && nodAppels[0].nom === 'jeux-ailleurs'
    && oni1.cases.find((c) => c.plateforme === 'ps5').officiel.prix === 79.99
    && oni1.cases.find((c) => c.plateforme === 'ps5').ailleursEtat === 'pas encore cherché', J_([oni1, nodAppels]));

  /* Sans jaquette préalable mais avec steam appid déjà enregistré : « Relire les prix » réutilise steam.images(appid) + force lancerNod */
  await J2.traiter('POST', '/api/jeux/ajouter', {nom: 'Header Only', plateforme: 'pc'}); await J2.attendre();
  const hdr = J2.etat().jeux.find((x) => x.nom === 'Header Only');
  ok('0.191 repli header.jpg 460×215 : une jaquette est gardée plutôt que rien',
    !!hdr && !!hdr.jaquette && hdr.jaquette.w === 460 && hdr.jaquette.h === 215, J_(hdr));

  /* Simulation : Onimusha sans jaquette + Nod injoignable puis délai dépassé (> 45 min) -> état 'prevu' (pas de « recherche… » infini) */
  t2 += 2000; const nAvantTh = nodAppels.length;
  await J2.traiter('POST', '/api/jeux/relire', {id: oni1.id}); await J2.attendre();
  ok('0.191 Relire les prix force lancerNod même dans la fenêtre de 10 min', nodAppels.length === nAvantTh + 1, J_([nAvantTh, nodAppels.length]));
  t2 += 50 * 60e3;
  const oniApres50 = J2.etat().jeux.find((x) => x.id === oni1.id);
  ok('0.191 passé 45 min sans réponse de Nod : ailleursEtat devient "prevu" (« prévu à 18 h 20 »)',
    oniApres50.cases.find((c) => c.plateforme === 'ps5').ailleursEtat === 'prevu', J_(oniApres50.cases));

  /* Sans lancerNod (ou si lancerNod échoue) : ailleursEtat = "prevu" dès l'ajout */
  const DIR3 = fs.mkdtempSync(path.join(os.tmpdir(), 'jeux-191b-'));
  const J3 = createJeux({file: path.join(DIR3, 'jeux.json'), images: path.join(DIR3, 'img'), now: () => t2, sources: src2, claude, push: async () => [], prix, log: () => {}, ailleurs: 'nod', lancerNod: async () => ({ok: false})});
  await J3.traiter('POST', '/api/jeux/ajouter', {nom: 'Onimusha: Way of the Sword', plateforme: 'ps5'}); await J3.attendre();
  /* retire manuellement la jaquette du JSON et recharge via createJeux pour tester la récupération via steam.images(901) sur /relire */
  const raw3 = JSON.parse(fs.readFileSync(path.join(DIR3, 'jeux.json'), 'utf8'));
  raw3.jeux[0].jaquette = null; raw3.jeux[0].steam = {appid: 901, nom: 'Onimusha: Way of the Sword', lien: 'https://store.steampowered.com/app/901/'}; fs.writeFileSync(path.join(DIR3, 'jeux.json'), JSON.stringify(raw3));
  const J3b = createJeux({file: path.join(DIR3, 'jeux.json'), images: path.join(DIR3, 'img'), now: () => t2, sources: src2, claude, push: async () => [], prix, log: () => {}, ailleurs: 'nod', lancerNod: async () => ({ok: false})});
  ok('0.191 quand lancerNod échoue : ailleursEtat passe tout de suite à "prevu"', J3b.etat().jeux[0].cases[0].ailleursEtat === 'prevu', J_(J3b.etat().jeux[0].cases));
  await J3b.traiter('POST', '/api/jeux/relire', {id: J3b.etat().jeux[0].id}); await J3b.attendre();
  ok('0.191 /api/jeux/relire avec steam existant et !jaquette : réutilise steam.images(steam) et retrouve la jaquette',
    !!J3b.etat().jeux[0].jaquette && J3b.etat().jeux[0].jaquette.h === 900, J_(J3b.etat().jeux[0]));
  fs.rmSync(DIR2, {recursive: true, force: true}); fs.rmSync(DIR3, {recursive: true, force: true});
});

/* garde-fous : le fichier, les images, aucun outil MCP */
await bloc(async () => { ok('image : un nom inattendu (chemin, autre extension) → rien', J.image('../jeux.json') === null && J.image('abc.svg') === null && J.image('0'.repeat(24) + '.png') === null);
  fs.writeFileSync(FILE, '{pas du json'); const J2 = createJeux({file: FILE, images: IMG, now: () => h.t, sources, claude, push: async () => [], prix});
  ok('jeux.json abîmé : mis de côté, l’espace repart vide (rien ne plante)', J2.etat().jeux.length === 0 && fs.readdirSync(DIR).some((f) => /^jeux\.json\.abime-/.test(f)));
  const mcp = fs.readFileSync(path.join(HERE, '..', 'mcp.mjs'), 'utf8'), srv = fs.readFileSync(path.join(HERE, '..', 'server.mjs'), 'utf8');
  ok('mcp.mjs ne parle pas des jeux (0.139.0 : seuls jeux_a_relever et jeux_ailleurs, au veilleur, dans server.mjs) ; le serveur les sert derrière un appareil relié', !/jeux/i.test(mcp) && /\/api\/jeux/.test(srv) && srv.indexOf("p.startsWith('/api/jeux')") > srv.indexOf('if (!authed(req))'), ''); });

fs.rmSync(DIR, {recursive: true, force: true});
console.log(ko ? ko + ' échec(s) sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
