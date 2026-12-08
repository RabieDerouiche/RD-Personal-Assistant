#!/usr/bin/env node
// Monte un Short pour HyperFrames (HTML rendu en vidéo, image par image).
//   SORTIE=<dossier> node monter.mjs <id> [--boucle]
// Entrées : films/<id>.html (le plateau, écrit à la main ; ses expressions entre doubles accolades sont résolues ici) et
// $SORTIE/<id>/assets/minutage.json + voix.wav (écrits par ../motion/voix.mjs avec DEST=$SORTIE/<id>/assets).
// Sortie : un projet HyperFrames complet dans $SORTIE/<id>/ (index.html, compositions/, assets/), que
// `hyperframes check`, `snapshot` et `render` lisent tel quel. Rien n'est créé par script dans le navigateur :
// tout le HTML est écrit ici, une fois, donc chaque rendu est identique.
// --boucle : ajoute l'image de la première image (assets/boucle.png) en fondu sur les 0,4 dernière seconde.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const [id, ...options] = process.argv.slice(2);
if (!id) { console.error('usage : SORTIE=<dossier> node monter.mjs <id> [--boucle]'); process.exit(1); }
const SORTIE = path.resolve(process.env.SORTIE || path.join(ICI, 'sortie'), id);
const MODULES = path.join(ICI, 'node_modules');
const m = JSON.parse(fs.readFileSync(path.join(SORTIE, 'assets', 'minutage.json'), 'utf8'));
const L = 1080, H = 1920, a3 = (x) => Math.round(x * 1000) / 1000;
// Le script dit aussi le plan (1 : les cinq premiers films ; 2 : tout en plus grand, la mascotte a sa place en bas, un décor
// remplit le bas de l'image), la forme de la mascotte et le décor.
const fichierScript = path.join(ICI, 'scripts', id + '.json');
const sc = fs.existsSync(fichierScript) ? JSON.parse(fs.readFileSync(fichierScript, 'utf8')) : {};
const PLAN = sc.plan || 1, FORME = sc.mascotte || 'orbe', TAILLE = PLAN === 2 ? 230 : 150;

// --- Les styles. La mascotte est la même dans tous les films d'une série ; seule sa matière change avec le fond.
// Les polices sont des fichiers locaux, sous un nom à nous, pour qu'aucune ne soit cherchée sur le réseau.
const VIOLET = '#7B5CFF';
const STYLES = {
  verre: {
    polices: [['Rubik', 'rubik', 500], ['Rubik', 'rubik', 800], ['RD Texte', 'inter', 500], ['RD Texte', 'inter', 700], ['RD Mono', 'jetbrains-mono', 500], ['RD Mono', 'jetbrains-mono', 700]],
    vars: '--encre:#F4F2FF;--doux:#A9A6CC;--a1:#19D3C5;--a2:#FFD166;--a3:#FF5CA8;--carte:rgba(255,255,255,.07);--trait:rgba(255,255,255,.17);--titre:"Rubik";--texte:"RD Texte";--graisse:800',
    sol: '#0D0A2A', fond: 'linear-gradient(180deg,#120E38 0%,#0D0A2A 55%,#090720 100%)',
    lueurs: ['rgba(123,92,255,.42)', 'rgba(25,211,197,.26)', 'rgba(255,92,168,.22)'],
    sous: { police: 'Rubik', graisse: 800, couleur: '#F4F2FF', actif: '#FFD166', ombre: '0 4px 18px rgba(5,3,25,.85),0 0 2px rgba(5,3,25,.9)' },
    orbe: 'lumiere', encre: '#0D0A2A',
  },
  papier: {
    polices: [['Fraunces', 'fraunces', 600], ['Fraunces', 'fraunces', 900], ['RD Texte', 'dm-sans', 500], ['RD Texte', 'dm-sans', 700], ['RD Mono', 'jetbrains-mono', 500], ['RD Mono', 'jetbrains-mono', 700]],
    vars: '--encre:#22304F;--doux:#7C7763;--a1:#D9531F;--a2:#7DB89B;--a3:#F4C14A;--carte:#FFFBF2;--trait:rgba(34,48,79,.14);--titre:"Fraunces";--texte:"RD Texte";--graisse:900',
    sol: '#F4EBD8', fond: '#F4EBD8',
    lueurs: ['rgba(125,184,155,.34)', 'rgba(244,193,74,.30)', 'rgba(242,164,155,.34)'],
    sous: { police: 'Fraunces', graisse: 900, couleur: '#22304F', actif: '#D9531F', ombre: '0 2px 0 rgba(255,251,242,.9)' },
    orbe: 'papier', encre: '#22304F',
  },
  editorial: {
    polices: [['RD Serif', 'playfair-display', 700], ['RD Serif', 'playfair-display', 900], ['RD Texte', 'inter', 500], ['RD Texte', 'inter', 700], ['RD Mono', 'jetbrains-mono', 500], ['RD Mono', 'jetbrains-mono', 700]],
    vars: '--encre:#141414;--doux:#8B877E;--a1:#FF3B1F;--a2:#141414;--a3:#D9D4C8;--carte:#FFFFFF;--trait:#D9D4C8;--titre:"RD Serif";--texte:"RD Texte";--graisse:900',
    sol: '#F6F3EC', fond: '#F6F3EC', lueurs: [],
    sous: { police: 'RD Serif', graisse: 900, couleur: '#141414', actif: '#FF3B1F', ombre: 'none' },
    orbe: 'aplat', encre: '#141414',
  },
};
const ST = STYLES[m.style] || STYLES.verre;
const polices = () => ST.polices.map(([nom, paquet, g]) => `@font-face{font-family:'${nom}';font-weight:${g};font-style:normal;src:url('assets/fonts/${paquet}-${g}.woff2') format('woff2')}`).join('\n');
// La base d'un plateau : zone utile de 120 à 888 px de large et de 288 à 1248 px de haut (Shorts, Reels, TikTok).
const base = () => `${polices()}
#root{position:absolute;inset:0;${ST.vars};color:var(--encre);font-family:var(--texte),sans-serif}
#plateau{position:absolute;inset:0}
.mention{position:absolute;left:120px;top:292px;font-size:28px;font-weight:500;color:var(--doux);white-space:nowrap}
.mention i{display:inline-block;width:11px;height:11px;border-radius:50%;background:var(--a1);margin-right:12px;vertical-align:2px}
.titre{position:absolute;left:120px;top:348px;width:768px;font-family:var(--titre);font-weight:var(--graisse);font-size:68px;line-height:1.08;letter-spacing:-.01em;white-space:nowrap}
.titre em{font-style:normal;color:var(--a1)}
.orbe{position:absolute;width:${TAILLE}px;height:${TAILLE}px}
.mono{font-family:'RD Mono';font-weight:700}
.tape .c{display:inline-block;opacity:0}${PLAN === 2 ? PLAN2 : ''}`;
// Plan 2 : titre et pièces plus grands ; les cartes vont de 96 à 984 px, leur texte reste entre 120 et 888.
const PLAN2 = `
.mention{font-size:30px}
.titre{top:346px;font-size:82px;line-height:1.06}
.verre{position:absolute;border-radius:40px;background:rgba(255,255,255,.075);border:2px solid rgba(255,255,255,.18);box-shadow:0 30px 80px rgba(5,3,25,.5),inset 0 2px 0 rgba(255,255,255,.12)}
.plein{left:96px;width:888px}
.t{position:absolute;white-space:nowrap}
.h{font-family:'Rubik';font-weight:800}
.etq{font-size:30px;font-weight:700;color:var(--doux);letter-spacing:.07em;text-transform:uppercase}
.puce{position:absolute;height:76px;padding:0 32px;border-radius:38px;font-size:38px;font-weight:700;line-height:72px;white-space:nowrap;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.22)}
.puce.j{background:#FFD166;color:#0D0A2A;border-color:#FFD166}
.puce.r{background:#FF5CA8;color:#0D0A2A;border-color:#FF5CA8}
.puce.v{background:#19D3C5;color:#0D0A2A;border-color:#19D3C5}
.code{font-family:'RD Mono';font-weight:700;font-size:40px;line-height:64px;white-space:nowrap}
.barre{position:absolute;left:0;top:0;width:100%;height:70px;border-bottom:2px solid rgba(255,255,255,.1)}
.barre i{position:absolute;top:26px;width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.26)}
.barre b{position:absolute;left:120px;top:16px;font-size:30px;font-weight:700;color:var(--doux);white-space:nowrap}`;

// --- Les repères de temps, lus dans le minutage de la voix.
const P = [], Q = [], S = {}, F = {};
m.scenes.forEach((s) => { S[s.nom] = s.t0; F[s.nom] = s.t1; s.phrases.forEach((p) => { P.push(p.t0); Q.push(p.t1); }); });
const D = a3(m.duree), MOTS = m.groupes.flatMap((g) => g.mots);
// MOTS=1 dans l'environnement : chaque repère demandé est écrit avec le mot trouvé, pour voir un repère pris sur le mauvais mot
// (« si » trouvé dans « assistant »).
const trouve = (texte, n) => { const t = MOTS.filter((x) => x.m.toLowerCase().includes(texte.toLowerCase()))[n]; if (!t) throw new Error(`mot introuvable dans les sous-titres : « ${texte} » (n° ${n})`); if (process.env.MOTS) console.log(`  ${texte} [${n}] → « ${t.m} » à ${t.t0.toFixed(2)} s`); return t; };
const mot = (texte, n = 0) => trouve(texte, n).t0;      // l'instant où ce mot est dit
const apres = (texte, n = 0) => trouve(texte, n).t1;    // l'instant où il finit

// --- Les sons : déclarés par le film, posés sur la piste des effets de index.html.
// Où le son commence vraiment dans son fichier, et combien il en reste (mesuré par `hyperframes audio <fichier> --json`).
const ATTAQUE = { typing: [0.44, 1.05], pop: [0.1, 0.5] };
const sons = [];
const son = (nom, t, duree, volume = 0.3) => { const [depuis, reste] = ATTAQUE[nom] || [0, duree]; sons.push({ nom, t: a3(t), duree: a3(Math.min(duree, reste)), volume, depuis }); return ''; };

// --- Les morceaux de HTML que le film demande.
const tape = (ident, texte) => `<span id="${ident}" class="tape">${[...texte].map((c) => `<span class="c">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</span>`;
const grille = (n, prefixe = 'c') => Array.from({ length: n }, (_, i) => `<i id="${prefixe}${i}" class="case"></i>`).join('');
// La mascotte : l'Orbe. Des groupes emboîtés, un par geste, pour que deux gestes ne se disputent jamais une propriété :
// -f le flottement, -c le corps (écrasement, saut), -r le regard, -y l'humeur des yeux, -b le clignement, -j les yeux contents.
const orbe = (ident = 'orbe', style = '', forme = FORME) => {
  const v = ST.orbe, e = ST.encre, c = VIOLET, T = TAILLE, vieux = forme === 'orbe';
  const filtre = v === 'lumiere' ? `filter:drop-shadow(0 0 ${vieux ? 22 : 30}px ${c})` : v === 'papier' ? 'filter:drop-shadow(0 7px 0 rgba(34,48,79,.16)) drop-shadow(0 16px 18px rgba(34,48,79,.18))' : '';
  const defs = v === 'lumiere' ? `<defs><radialGradient id="${ident}-d" cx="35%" cy="30%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".75"/></radialGradient><linearGradient id="${ident}-g" x1="0" y1="1" x2="0.3" y2="0"><stop offset="0" stop-color="#6645FF"/><stop offset=".55" stop-color="#9270FF"/><stop offset="1" stop-color="#FF7AC8"/></linearGradient></defs>` : '';
  const plein = v !== 'lumiere' ? c : vieux ? `url(#${ident}-d)` : `url(#${ident}-g)`;
  const dessus = v === 'papier' ? '<path d="M-40 -28 A 50 50 0 0 1 -8 -50" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5"/>' : '';
  const sol = v === 'aplat' ? '<ellipse cx="0" cy="72" rx="38" ry="5" fill="#141414" opacity=".13"/>' : '';
  // Les formes. « follet » : une goutte de lumière à la pointe penchée, suivie de deux braises ; « puce » : un carré arrondi à
  // antenne et petits pieds ; « lutin » : une boule à deux oreilles. Mêmes yeux, mêmes groupes, donc mêmes gestes.
  const CORPS = {
    orbe: `<circle r="60" fill="${plein}"/>`,
    follet: `<g id="${ident}-e"><circle cx="46" cy="-62" r="7.5" fill="#FFD166"/><circle cx="63" cy="-85" r="4.5" fill="#FFD166" opacity=".8"/></g><path d="M12 -86 C26 -54 60 -36 60 10 A60 60 0 1 1 -60 10 C-60 -24 -12 -46 12 -86 Z" fill="${plein}"/><path d="M-14 -38 C-31 -25 -41 -8 -41 10" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/>`,
    puce: `<path d="M0 -50 V-72" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><g id="${ident}-e"><circle cx="0" cy="-80" r="9.5" fill="#FFD166"/></g><rect x="-40" y="52" width="24" height="20" rx="9" fill="${c}"/><rect x="16" y="52" width="24" height="20" rx="9" fill="${c}"/><rect x="-58" y="-52" width="116" height="114" rx="36" fill="${plein}"/><path d="M-40 -14 C-40 -28 -32 -36 -18 -36" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/>`,
    lutin: `<path d="M-50 -20 L-45 -74 L-12 -44 Z M50 -20 L45 -74 L12 -44 Z" fill="${c}" stroke="${c}" stroke-width="12" stroke-linejoin="round"/><circle cy="10" r="58" fill="${plein}"/><path d="M-38 -8 C-36 -22 -28 -30 -16 -34" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/>`,
  };
  const [ex, ey, rx, ry] = vieux ? [18, -2, 8, 12] : [19, 9, 8.5, 12.5];
  return `<div id="${ident}" class="orbe" style="${style}"><div id="${ident}-f"><svg width="${T}" height="${T}" viewBox="-90 -90 180 180" style="overflow:visible;display:block;${filtre}">${defs}${sol}
<g id="${ident}-s"><g id="${ident}-c">${CORPS[forme] || CORPS.orbe}${dessus}<g id="${ident}-r">
<g id="${ident}-y" fill="${e}"><g id="${ident}-b"><ellipse cx="${-ex}" cy="${ey}" rx="${rx}" ry="${ry}"/><ellipse cx="${ex}" cy="${ey}" rx="${rx}" ry="${ry}"/></g></g>
<g id="${ident}-j" fill="none" stroke="${e}" stroke-width="7" stroke-linecap="round" style="opacity:0"><path d="M${-ex - 11} ${ey + 4} q11 -15 22 0"/><path d="M${ex - 11} ${ey + 4} q11 -15 22 0"/></g>
</g></g></g></svg></div></div>`;
};
// Les gestes communs à tous les films : entrer, sortir, taper, et le jeu de la mascotte (id « orbe »).
const gestes = () => `const tl = gsap.timeline({ paused: true }), E = 'expo.out';
  const entre = (s, t, d = 0.55) => tl.fromTo(s, { opacity: 0, y: 16, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: d, ease: E }, t);
  const sort = (s, t, d = 0.22) => tl.to(s, { opacity: 0, y: -10, duration: d, ease: 'power2.in' }, t - d);
  const montre = (s, t, d = 0.35) => tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: d, ease: 'power2.out' }, t);
  const cache = (s, t, d = 0.2) => tl.to(s, { opacity: 0, duration: d, ease: 'power2.in' }, t - d);
  const pose = (s, t, d = 0.6) => tl.fromTo(s, { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1, duration: d, ease: 'back.out(1.8)' }, t);
  const ecrire = (s, t, pas = 0.075) => { const n = document.querySelectorAll(s + ' .c').length; tl.fromTo(s + ' .c', { opacity: 0 }, { opacity: 1, duration: 0.02, stagger: pas, ease: 'none' }, t); return t + n * pas; };
  const O = {
    vie: (duree, clins) => { tl.fromTo('#orbe-f', { y: -5 }, { y: 5, duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: Math.max(0, Math.floor(duree / 1.7) - 1) }, 0);
      if (document.querySelector('#orbe-e')) { tl.fromTo('#orbe-s', { rotation: -3, svgOrigin: '0 70' }, { rotation: 3, duration: 2.3, ease: 'sine.inOut', yoyo: true, repeat: Math.max(0, Math.floor(duree / 2.3) - 1) }, 0); tl.fromTo('#orbe-e', { y: 5, opacity: 0.45 }, { y: -9, opacity: 1, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: Math.max(0, Math.floor(duree / 1.1) - 1) }, 0); }
      clins.forEach((t) => tl.to('#orbe-b', { scaleY: 0.1, duration: 0.07, ease: 'power1.inOut', yoyo: true, repeat: 1, transformOrigin: '50% 50%' }, t)); },
    regard: (x, y, t, d = 0.35) => tl.to('#orbe-r', { x, y, duration: d, ease: 'power2.inOut' }, t),
    yeux: (k, t, d = 0.35, ease = 'power2.inOut') => tl.to('#orbe-y', { scaleX: k, scaleY: k, duration: d, ease, transformOrigin: '50% 50%' }, t),
    surpris: (t) => { tl.to('#orbe-y', { scaleX: 1.32, scaleY: 1.32, duration: 0.3, ease: 'back.out(3)', transformOrigin: '50% 50%' }, t + 0.04); tl.to('#orbe-c', { y: -14, duration: 0.16, ease: 'power2.out', yoyo: true, repeat: 1 }, t); },
    content: (a, b) => { tl.to('#orbe-y', { opacity: 0, duration: 0.1 }, a); tl.to('#orbe-j', { opacity: 1, duration: 0.12 }, a + 0.04); tl.to('#orbe-c', { y: -16, duration: 0.2, ease: 'power2.out', yoyo: true, repeat: 1 }, a); tl.to('#orbe-j', { opacity: 0, duration: 0.1 }, b); tl.to('#orbe-y', { opacity: 1, duration: 0.12 }, b + 0.04); },
    va: (x, y, k, t, d = 0.95) => { tl.to('#orbe-c', { scaleY: 0.86, scaleX: 1.1, duration: 0.18, ease: 'power2.out', transformOrigin: '50% 100%' }, t - 0.18); tl.to('#orbe', { x, y, scale: k, duration: d, ease: 'power3.inOut' }, t); tl.to('#orbe-c', { scaleY: 1.08, scaleX: 0.94, duration: 0.3, ease: 'power1.inOut' }, t); tl.to('#orbe-c', { scaleY: 1, scaleX: 1, duration: 0.6, ease: 'elastic.out(1,0.45)' }, t + d - 0.1); },
  };`;

const portee = { P, Q, S, F, D, mot, apres, son, tape, grille, orbe, polices, base, gestes, L, H, VIOLET };
const resoudre = (texte) => texte.replace(/\{\{([\s\S]+?)\}\}/g, (_, e) => { const v = new Function(...Object.keys(portee), `return (${e});`)(...Object.values(portee)); return typeof v === 'number' ? String(a3(v)) : String(v); });

// --- Le film.
const film = resoudre(fs.readFileSync(path.join(ICI, 'films', id + '.html'), 'utf8'));

// --- Les sous-titres : un groupe visible à la fois, le mot dit passe en couleur. Le champ `sousTitres: false` du script les retire (planche).
const echappe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const groupes = (sc.sousTitres === false ? [] : m.groupes).map((g, i) => { const suivant = m.groupes[i + 1], debut = Math.max(0.12, g.t0 - 0.04), fin = Math.min(suivant ? suivant.t0 - 0.04 : D - 0.45, g.t1 + 0.3); return { ...g, i, debut: a3(debut), duree: a3(Math.max(0.2, fin - debut)) }; });
const sous = `<template>
<style>
${polices()}
#root{position:absolute;inset:0}
.sg{position:absolute;left:0;top:${PLAN === 2 ? 1150 : 1156}px;width:${L}px;height:${PLAN === 2 ? 86 : 76}px;text-align:center;white-space:nowrap;overflow:visible;font-family:'${ST.sous.police}';font-weight:${ST.sous.graisse};font-size:${PLAN === 2 ? 66 : 56}px;line-height:${PLAN === 2 ? 86 : 76}px;color:${ST.sous.couleur};text-shadow:${ST.sous.ombre}}
.sg span{display:inline-block;padding:0 7px}
</style>
<div id="root" data-composition-id="sous" data-width="${L}" data-height="${H}">
${groupes.map((g) => `<div id="sg${g.i}" class="clip sg" data-start="${g.debut}" data-duration="${g.duree}" data-track-index="0"><div id="sg${g.i}-in">${g.mots.map((w, j) => `<span id="sg${g.i}-${j}">${echappe(w.m.replace(/^(\/[a-z-]+)[.,]$/, '$1'))}</span>`).join('')}</div></div>`).join('\n')}
</div>
<script>
(() => {
  const tl = gsap.timeline({ paused: true });
  const G = ${JSON.stringify(groupes.map((g) => ({ i: g.i, a: g.debut, b: a3(g.debut + g.duree), w: g.mots.map((w) => [a3(w.t0), a3(w.t1)]) })))};
  G.forEach((g) => {
    tl.fromTo('#sg' + g.i + '-in', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.14, ease: 'power3.out' }, g.a);
    g.w.forEach(([t0, t1], j) => { tl.to('#sg' + g.i + '-' + j, { color: '${ST.sous.actif}', duration: 0.06, ease: 'none' }, Math.max(g.a, t0)); if (j < g.w.length - 1) tl.to('#sg' + g.i + '-' + j, { color: '${ST.sous.couleur}', duration: 0.1, ease: 'none' }, t1); });
    tl.to('#sg' + g.i + '-in', { opacity: 0, duration: 0.1, ease: 'power2.in' }, g.b - 0.1);
  });
  window.__timelines['sous'] = tl;
})();
</script>
</template>
`;

// --- La racine : le fond, les deux compositions, la voix, les effets, l'image de boucle.
const boucle = options.includes('--boucle');
const PLACES = ['left:-260px;top:120px;width:900px;height:900px', 'left:420px;top:980px;width:980px;height:980px', 'left:-200px;top:1320px;width:760px;height:760px'];
const DERIVES = [[90, 140], [-160, -120], [120, -90]];
// Le décor : il remplit le bas de l'image (sous les sous-titres, là où aucun texte ne doit aller), un motif par film.
const tours = (d) => Math.max(0, Math.floor(D / d) - 1), blanc = (o) => `rgba(255,255,255,${o})`;
const DECORS = {
  barres: () => ({ svg: Array.from({ length: 14 }, (_, i) => { const h = Math.round(150 + 330 * Math.abs(Math.sin(i * 1.7 + 0.6))); return `<rect id="dk${i}" x="${48 + i * 72}" y="${660 - h}" width="46" height="${h}" rx="23" fill="${i % 4 === 1 ? 'rgba(25,211,197,.13)' : blanc(0.055)}"/>`; }).join(''),
    js: Array.from({ length: 14 }, (_, i) => { const d = 2.2 + (i % 4) * 0.55; return `tl.fromTo('#dk${i}', { scaleY: ${i % 2 ? 0.62 : 1}, svgOrigin: '${71 + i * 72} 660' }, { scaleY: ${i % 2 ? 1 : 0.62}, duration: ${d}, ease: 'sine.inOut', yoyo: true, repeat: ${tours(d)} }, 0);`; }).join('\n') }),
  vagues: () => ({ svg: [150, 320, 490].map((y, k) => `<path id="dk${k}" d="M-400 ${y} ${Array.from({ length: 16 }, (_, i) => `q60 ${i % 2 ? 70 : -70} 120 0`).join(' ')}" fill="none" stroke="${k === 1 ? 'rgba(25,211,197,.2)' : blanc(0.09)}" stroke-width="${5 - k}" stroke-linecap="round"/>`).join(''),
    js: [0, 1, 2].map((k) => `tl.fromTo('#dk${k}', { x: ${k % 2 ? -240 : 0} }, { x: ${k % 2 ? 0 : -240}, duration: ${D}, ease: 'none' }, 0);`).join('\n') }),
  points: () => { const pts = Array.from({ length: 18 }, (_, i) => [Math.round(70 + ((i * 197) % 940)), Math.round(70 + ((i * 131) % 520))]);
    return { svg: `<path d="M${pts.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="${blanc(0.06)}" stroke-width="2"/>` + pts.map(([x, y], i) => `<circle id="dk${i}" cx="${x}" cy="${y}" r="${i % 5 === 0 ? 13 : 7}" fill="${i % 5 === 0 ? 'rgba(255,92,168,.35)' : blanc(0.16)}"/>`).join(''),
      js: pts.map((_, i) => { const d = 2.6 + (i % 3) * 0.7; return `tl.fromTo('#dk${i}', { opacity: ${i % 2 ? 0.35 : 1} }, { opacity: ${i % 2 ? 1 : 0.35}, duration: ${d}, ease: 'sine.inOut', yoyo: true, repeat: ${tours(d)} }, 0);`; }).join('\n') }; },
  anneaux: () => ({ svg: [110, 200, 290, 380, 470].map((r, k) => `<circle id="dk${k}" cx="760" cy="430" r="${r}" fill="none" stroke="${k === 1 ? 'rgba(255,209,102,.2)' : blanc(0.08)}" stroke-width="${k === 1 ? 5 : 3}"/>`).join(''),
    js: [0, 1, 2, 3, 4].map((k) => { const d = 3 + k * 0.4; return `tl.fromTo('#dk${k}', { scale: 0.94, svgOrigin: '760 430' }, { scale: 1.05, duration: ${d}, ease: 'sine.inOut', yoyo: true, repeat: ${tours(d)} }, 0);`; }).join('\n') }),
  grille: () => ({ svg: `<g id="dk0" fill="none" stroke="${blanc(0.09)}" stroke-width="2.5">${Array.from({ length: 13 }, (_, i) => `<path d="M${540 + (i - 6) * 56} 30 L${540 + (i - 6) * 250} 660"/>`).join('')}${Array.from({ length: 7 }, (_, j) => `<path d="M-200 ${Math.round(30 + 630 * ((j + 1) / 7) ** 2)} H1280"/>`).join('')}</g><path d="M-200 30 H1280" stroke="rgba(25,211,197,.3)" stroke-width="3"/>`,
    js: `tl.fromTo('#dk0', { opacity: 0.6 }, { opacity: 1, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: ${tours(3.2)} }, 0);` }),
};
const decor = DECORS[sc.decor] ? DECORS[sc.decor]() : null;
const index = `<!doctype html>
<html lang="fr" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=${L}, height=${H}" />
<script src="assets/gsap.min.js"></script>
<style>
${polices()}
*{margin:0;padding:0;box-sizing:border-box}
html,body{margin:0;width:${L}px;height:${H}px;overflow:hidden;background:${ST.sol}}
#root{position:relative;width:${L}px;height:${H}px;overflow:hidden}
#fond{position:absolute;inset:0;background:${ST.fond}}
.lueur{position:absolute;border-radius:50%}
${ST.lueurs.map((c, i) => `#l${i}{${PLACES[i]};background:radial-gradient(circle,${c} 0%,${c.replace(/[\d.]+\)$/, '0)')} 68%)}`).join('\n')}
#boucle{position:absolute;left:0;top:0;width:${L}px;height:${H}px;object-fit:contain;z-index:9}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="${L}" data-height="${H}">
<div id="fond" data-layout-ignore>${ST.lueurs.map((_, i) => `<div id="l${i}" class="lueur"></div>`).join('')}${decor ? `<svg id="decor" width="${L}" height="660" viewBox="0 0 ${L} 660" style="position:absolute;left:0;top:1260px;overflow:hidden">${decor.svg}</svg>` : ''}</div>
<div id="film" data-composition-id="film" data-composition-src="compositions/film.html" data-start="0" data-duration="${D}" data-track-index="1" data-track-kind="graphics" data-width="${L}" data-height="${H}"></div>
<div id="sous" data-composition-id="sous" data-composition-src="compositions/sous.html" data-start="0" data-duration="${D}" data-track-index="2" data-track-kind="captions" data-width="${L}" data-height="${H}"></div>
<audio id="voix" class="clip" src="assets/voix.wav" data-start="0" data-duration="${D}" data-track-index="3" data-volume="1"></audio>
${sons.map((s, i) => `<audio id="effet${i}" class="clip" src="assets/sfx/${s.nom}.mp3" data-start="${s.t}" data-duration="${s.duree}" data-track-index="4" data-media-start="${s.depuis}" data-volume="${s.volume}" data-fade-out="0.08"></audio>`).join('\n')}
${boucle ? `<img id="boucle" class="clip" src="assets/boucle.png" data-start="${a3(D - 0.4)}" data-duration="0.4" data-track-index="5" />` : ''}
</div>
<script>
const tl = gsap.timeline({ paused: true });
${ST.lueurs.map((_, i) => `tl.fromTo('#l${i}', { x: 0, y: 0 }, { x: ${DERIVES[i][0]}, y: ${DERIVES[i][1]}, duration: ${D}, ease: 'sine.inOut' }, 0);`).join('\n')}
${decor ? decor.js : ''}
${boucle ? `tl.fromTo('#boucle', { opacity: 0 }, { opacity: 1, duration: 0.34, ease: 'power1.inOut' }, ${a3(D - 0.4)});` : ''}
window.__timelines['main'] = tl;
tl.seek(0);
</script>
</body>
</html>
`;

// --- Écriture, et les fichiers que le projet embarque.
fs.mkdirSync(path.join(SORTIE, 'compositions'), { recursive: true });
fs.mkdirSync(path.join(SORTIE, 'assets', 'fonts'), { recursive: true });
fs.mkdirSync(path.join(SORTIE, 'assets', 'sfx'), { recursive: true });
fs.writeFileSync(path.join(SORTIE, 'index.html'), index);
fs.writeFileSync(path.join(SORTIE, 'compositions', 'film.html'), film);
fs.writeFileSync(path.join(SORTIE, 'compositions', 'sous.html'), sous);
fs.writeFileSync(path.join(SORTIE, 'hyperframes.json'), JSON.stringify({ paths: { blocks: 'compositions', components: 'compositions/components', assets: 'assets' }, media: { autoProxy: true } }, null, 2));
fs.writeFileSync(path.join(SORTIE, 'meta.json'), JSON.stringify({ id, name: m.titre || id }, null, 2));
fs.copyFileSync(path.join(MODULES, 'gsap', 'dist', 'gsap.min.js'), path.join(SORTIE, 'assets', 'gsap.min.js'));
for (const [, paquet, g] of ST.polices) fs.copyFileSync(path.join(MODULES, '@fontsource', paquet, 'files', `${paquet}-latin-${g}-normal.woff2`), path.join(SORTIE, 'assets', 'fonts', `${paquet}-${g}.woff2`));
// Les effets sonores viennent du paquet hyperframes (licence Pixabay : libres dans une vidéo, pas à redistribuer seuls : jamais dans le dépôt).
for (const nom of new Set(sons.map((s) => s.nom))) fs.copyFileSync(path.join(MODULES, 'hyperframes', 'dist', 'skills', 'media-use', 'audio', 'assets', 'sfx', nom + '.mp3'), path.join(SORTIE, 'assets', 'sfx', nom + '.mp3'));
console.log(`${id} (${m.style}) : ${D} s, ${groupes.length} groupes de sous-titres, ${sons.length} effets${boucle ? ', boucle' : ''} → ${SORTIE}`);
