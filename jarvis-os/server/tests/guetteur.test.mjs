/* 0.134.0 : le guetteur des mails (une recherche légère toutes les 5 minutes ; un fil nouveau ou modifié réveille le Radar, les commandes, les
   initiatives). Faux Gmail, fausse horloge ; aucun réseau. */
import {createGuetteur} from '../guetteur.mjs';
let ko = 0, n = 0; const ok = (nom, v, d = '') => { n++; if (v) console.log('OK    ' + nom); else { ko++; console.log('ÉCHEC ' + nom + (d ? ' :: ' + d : '')); } };
const monter = ({lie = true} = {}) => {
  const h = {t: 1e12, fils: [{id: 'a', historyId: '1'}], panne: 0, qs: [], lie}, lus = [];
  const gmail = {lie: () => h.lie, chercher: async (q, k) => { h.qs.push([q, k]); if (h.panne > 0) { h.panne--; throw new Error('Quota exceeded'); } return {threads: h.fils.map((x) => ({...x}))}; }};
  const mod = (nom, casse) => ({nom, lire: async () => { lus.push(nom); if (casse) throw new Error('panne de ' + nom); }});
  const G = createGuetteur({gmail, modules: [mod('radar'), mod('commandes', true), mod('initiatives')], now: () => h.t, periode: 300e3});
  const tour = async (pas = 300e3) => { h.t += pas; G.tic(); await G.attendre(); };
  return {G, h, lus, tour};
};
{ const x = monter();
  await x.tour();
  ok('premier tour : une seule recherche légère (identifiants, 30 fils, mails récents sans envoyés, brouillons, spam ni corbeille), puis les trois modules relisent une fois (rattrapage) ; un module en panne n’arrête pas les autres',
    x.h.qs.length === 1 && /newer_than:2d/.test(x.h.qs[0][0]) && /-in:sent/.test(x.h.qs[0][0]) && /-in:spam/.test(x.h.qs[0][0]) && x.h.qs[0][1] === 30 && x.lus.join() === 'radar,commandes,initiatives', JSON.stringify([x.h.qs, x.lus]));
  await x.tour();
  ok('sans mail nouveau : une recherche, aucun module relu', x.h.qs.length === 2 && x.lus.length === 3, JSON.stringify(x.lus));
  x.h.t += 60e3; x.G.tic(); await x.G.attendre();
  ok('moins de 5 minutes après le dernier tour : aucune recherche', x.h.qs.length === 2);
  x.h.fils = [{id: 'b', historyId: '7'}, ...x.h.fils]; await x.tour();
  ok('un fil nouveau : les trois modules relisent', x.lus.length === 6 && x.G.etat().nouveaux === 1 && x.G.etat().reveils === 2, JSON.stringify([x.lus, x.G.etat()]));
  x.h.fils = x.h.fils.map((f) => (f.id === 'a' ? {...f, historyId: '2'} : f)); await x.tour();
  ok('un nouveau message dans un fil déjà vu (historyId qui bouge) : les modules relisent', x.lus.length === 9, JSON.stringify(x.lus));
  x.h.panne = 1; await x.tour();
  ok('Gmail refuse (quota) : pas d’erreur levée, rien relu, l’erreur est gardée pour la santé ; le tour suivant repart', x.lus.length === 9 && /Quota/.test(x.G.etat().erreur), JSON.stringify(x.G.etat()));
  await x.tour();
  ok('après la panne, sans mail nouveau : rien relu, erreur effacée', x.lus.length === 9 && x.G.etat().erreur === '', JSON.stringify(x.G.etat())); }
{ const lus = [], h = {t: 1e12}, mod = (nom) => ({nom, lire: async () => { lus.push(nom); }});
  const G = createGuetteur({gmail: {lie: () => true, chercher: async () => ({threads: [{id: 'a', historyId: '1'}]})}, premiers: [mod('courrier')], modules: [mod('radar'), mod('commandes')], now: () => h.t, periode: 300e3});
  h.t += 300e3; G.tic(); await G.attendre();
  ok('0.182 : les modules « premiers » (le courrier) sont relus avant les autres', lus.join() === 'courrier,radar,commandes', lus.join()); }
{ const x = monter({lie: false}); await x.tour();
  ok('Google pas relié : aucune recherche, aucun module relu', x.h.qs.length === 0 && x.lus.length === 0); }
{ const fs = await import('node:fs'), src = fs.readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  ok('le serveur branche le guetteur sur les trois lecteurs de mails (Radar, commandes, initiatives) et le fait tourner chaque minute (tour toutes les 5 minutes)',
    /createGuetteur\(\{[\s\S]{0,600}RADAR\.lireMaintenant\(\)[\s\S]{0,200}COMMANDES\.lire\(\)[\s\S]{0,200}INITIATIVES\.lire\(\)/.test(src) && /setInterval\(\(\) => \{ try \{ GUETTEUR\.tic\(\);/.test(src)); }
console.log(ko ? ko + ' en échec sur ' + n : 'Tout passe (' + n + ' vérifications).');
process.exit(ko ? 1 : 0);
