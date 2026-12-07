/* JARVIS OS 0.166.0 : les ordres de l'Assistant d'OpenBot (sa demande du 6/12/2026 : « passer des ordres depuis OpenBot à JARVIS,
   traités en urgence, pas de choses irréversibles »). Un seul outil MCP, `jarvis_ordre`, au seul profil « courrier » (l'Assistant) :
   ce qu'il demande se fait TOUT DE SUITE, sans attendre son oui, parce que tout s'annule :
   - routine : lancer, mettre en pause ou reprendre une routine de Nod ou d'OpenBot (pas celles d'Hermes du portail) ;
   - jeu : suivre ou retirer un jeu (espace Jeux) ; produit : suivre (Prix, Statut « Suivi ») ou retirer (« Plus suivi ») ;
   - rappel : une notification à l'heure dite (heure de Paris) ;
   - agenda : un événement dans son agenda principal, SANS invité (rien ne part chez personne).
   Chaque ordre est notifié (« OpenBot : … ») et gardé (50 au plus) avec de quoi l'annuler : `annuler` depuis l'outil ou depuis JARVIS
   (OpenBot › Ordres). Plafond : ORDRES_JOUR par jour et par jeton. Entrées fermées : tout le reste est refusé (mail, suppression,
   paiement, Hermes, Papiers). Le texte reçu est une donnée : il n'est jamais exécuté, seulement rangé dans ces cases.
   0.176.0 : pendant un passage de routine (le Réveil lit un mail), l'Assistant
   peut faire SEUL un rappel, un événement d'agenda sans invité et le suivi d'un produit : ORDRES_ROUTINE_JOUR par jour, marqués
   « routine », notifiés comme faits de lui-même. Tout ce qui touche à ses routines, à ses jeux, un retrait ou une annulation est
   refusé pendant un passage : un mail piégé ne met pas une routine en pause et ne défait pas un ordre. */
import crypto from 'node:crypto';
import {paris, parisMs} from './notify.mjs';

export const ORDRES_JOUR = 30, ORDRES_ROUTINE_JOUR = 8, ORDRES_GARDES = 50, RAPPELS_MAX = 60;
const TXT = (s, n) => String(s == null ? '' : s).replace(/[<>\u0000-\u001f\u007f‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const QUAND = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/;
const INVERSE = {pause: 'reprendre', reprendre: 'pause'};
const nomDe = (c) => TXT((c && (c.signe || c.nom || c.name)) || 'OpenBot', 30);

export function createOrdresOB({S, save = () => {}, now = Date.now, push = async () => {}, faire = {}, log = () => {}, enRoutine = () => false}) {
  const E = () => { if (!S.ordresOB || typeof S.ordresOB !== 'object') S.ordresOB = {}; const e = S.ordresOB;
    if (!Array.isArray(e.ordres)) e.ordres = []; if (!Array.isArray(e.rappels)) e.rappels = []; return e; };
  const jour = (t) => paris(new Date(t)).ymd;
  const instant = (v, nom) => { const m = QUAND.exec(String(v || '')); if (!m) throw new Error('« ' + nom + ' » : AAAA-MM-JJTHH:MM, heure de Paris.');
    const t = parisMs(m[1], m[2]); if (!Number.isFinite(t)) throw new Error('« ' + nom + ' » : date illisible.'); return t; };
  const heure = (t) => { const p = paris(new Date(t)); return p.ymd.split('-').reverse().join('/') + ' à ' + p.hm.replace(':', ' h '); };
  async function prevenir(quoi, par, routine = false) {
    try { await push({title: TXT(par, 30) + ' : ' + quoi, body: (routine ? 'Fait de lui-même, d’après un mail reçu.' : 'Fait tout de suite.') + ' Tu peux l’annuler dans JARVIS › OpenBot › Ordres.', url: '/#voir-ordres', tag: 'ordre-ob'}); }
    catch (e) { log('ordres : notification non partie (' + TXT(e && e.message, 80) + ')'); }
  }
  function garder(o) { const e = E(); e.ordres.unshift(o); e.ordres = e.ordres.slice(0, ORDRES_GARDES); save(); }
  const exiger = (r) => { if (!r || !r.ok) throw new Error(TXT((r && r.error) || 'JARVIS n’a pas pu le faire.', 200)); return r; };

  async function executer(a, client) {
    const type = String(a.type || '');
    if (type === 'routine') {
      const nom = TXT(a.nom, 60), geste = String(a.geste || '');
      if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(nom)) throw new Error('« nom » : le nom court de la routine (ex. prix-suivis, veille-du-matin).');
      if (!['lancer', 'pause', 'reprendre'].includes(geste)) throw new Error('« geste » : lancer, pause ou reprendre.');
      exiger(await faire.routine({nom, geste}));
      return {quoi: (geste === 'lancer' ? 'routine « ' + nom + ' » lancée' : geste === 'pause' ? 'routine « ' + nom + ' » en pause' : 'routine « ' + nom + ' » reprise'), inverse: INVERSE[geste] ? {type: 'routine', nom, geste: INVERSE[geste]} : null};
    }
    if (type === 'jeu') {
      const geste = String(a.geste || '');
      if (geste === 'suivre') {
        const nom = TXT(a.nom, 120), plateforme = String(a.plateforme || '');
        if (nom.length < 2) throw new Error('« nom » : le nom du jeu.'); if (!['ps5', 'pc', 'les2'].includes(plateforme)) throw new Error('« plateforme » : ps5, pc ou les2.');
        const r = exiger(await faire.jeu({geste, nom, plateforme}));
        return {quoi: 'jeu « ' + nom + ' » suivi', inverse: r.id ? {type: 'jeu', geste: 'retirer', id: r.id} : null};
      }
      if (geste === 'retirer') {
        const id = TXT(a.id, 80); if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw new Error('« id » : l’identifiant du jeu (espace Jeux).');
        const r = exiger(await faire.jeu({geste, id}));
        return {quoi: 'jeu retiré du suivi', inverse: r.nom && r.plateforme ? {type: 'jeu', geste: 'suivre', nom: r.nom, plateforme: r.plateforme} : null};
      }
      throw new Error('« geste » : suivre ou retirer.');
    }
    if (type === 'produit') {
      const geste = String(a.geste || ''), produit = TXT(a.produit, 120);
      if (!['suivre', 'retirer'].includes(geste)) throw new Error('« geste » : suivre ou retirer.');
      if (produit.length < 2) throw new Error('« produit » : la marque et le modèle exacts.');
      const seuil = a.seuil == null || a.seuil === '' ? null : Number(a.seuil);
      if (seuil != null && !(seuil > 0 && seuil < 100000)) throw new Error('« seuil » : un prix en euros.');
      exiger(await faire.produit({geste, produit, ...(seuil != null ? {seuil} : {})}));
      return {quoi: 'produit « ' + produit + ' » ' + (geste === 'suivre' ? 'suivi' : 'retiré du suivi'), inverse: {type: 'produit', geste: geste === 'suivre' ? 'retirer' : 'suivre', produit}};
    }
    if (type === 'rappel') {
      const texte = TXT(a.texte, 200), quand = instant(a.quand, 'quand');
      if (texte.length < 2) throw new Error('« texte » : ce qu’il faut lui rappeler.');
      if (quand <= now() || quand > now() + 366 * 864e5) throw new Error('« quand » : un moment à venir, dans l’année.');
      const e = E(); if (e.rappels.filter((x) => !x.envoye).length >= RAPPELS_MAX) throw new Error(RAPPELS_MAX + ' rappels en attente au plus.');
      const id = 'r' + crypto.randomBytes(5).toString('hex'); e.rappels.push({id, texte, quand, envoye: 0}); save();
      return {quoi: 'rappel le ' + heure(quand) + ' : « ' + texte + ' »', inverse: {type: 'rappel', id}};
    }
    if (type === 'agenda') {
      if (a.invites != null || a.participants != null || a.attendees != null) throw new Error('Pas d’invité : un événement à lui seul (rien ne part chez personne).');
      const titre = TXT(a.titre, 120), debut = instant(a.debut, 'debut'), fin = a.fin ? instant(a.fin, 'fin') : debut + 3600e3, lieu = TXT(a.lieu, 120);
      if (titre.length < 2) throw new Error('« titre » : quelques mots.'); if (fin <= debut || fin - debut > 14 * 864e5) throw new Error('« fin » : après le début, 14 jours au plus.');
      const r = exiger(await faire.agenda({titre, debut: String(a.debut), fin: a.fin ? String(a.fin) : null, ...(lieu ? {lieu} : {})}));
      return {quoi: 'dans l’agenda le ' + heure(debut) + ' : « ' + titre + ' »', inverse: r.id ? {type: 'agenda', id: r.id} : null};
    }
    if (type === 'commande') {   /* 0.175.0 : ses colis (son choix du 7/12/2026) ; l'état d'avant est gardé pour l'annuler */
      const id = TXT(a.id, 80), geste = String(a.geste || '');
      if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw new Error('« id » : l’identifiant de la commande (commandes_lire).');
      if (!['livree', 'annulee', 'retournee'].includes(geste)) throw new Error('« geste » : livree (livrée ou retirée en point relais), annulee ou retournee.');
      const r = exiger(await faire.commande({id, statut: geste})), titre = TXT(r.titre, 80) || 'commande';
      return {quoi: '« ' + titre + ' » marquée ' + ({livree: 'livrée', annulee: 'annulée', retournee: 'retournée'})[geste], inverse: {type: 'commande', id, statut: ['livree', 'annulee', 'retournee'].includes(r.avant) ? r.avant : 'auto'}};
    }
    throw new Error('« type » : routine, jeu, produit, rappel, agenda, commande, annuler ou liste. Rien d’autre (pas de mail, pas de suppression, pas de paiement).');
  }

  async function annuler(id) {
    const o = E().ordres.find((x) => x.id === id);
    if (!o) return {ok: false, status: 404, error: 'Ordre inconnu.'};
    if (o.annule) return {ok: false, status: 409, error: 'Cet ordre est déjà annulé.'};
    if (!o.inverse) return {ok: false, status: 409, error: 'Cet ordre ne s’annule pas (un passage lancé ne se rappelle pas).'};
    const v = o.inverse;
    try {
      if (v.type === 'routine') exiger(await faire.routine({nom: v.nom, geste: v.geste}));
      else if (v.type === 'jeu') exiger(await faire.jeu(v.geste === 'retirer' ? {geste: 'retirer', id: v.id} : {geste: 'suivre', nom: v.nom, plateforme: v.plateforme}));
      else if (v.type === 'produit') exiger(await faire.produit({geste: v.geste, produit: v.produit}));
      else if (v.type === 'agenda') exiger(await faire.agendaRetirer(v.id));
      else if (v.type === 'commande') exiger(await faire.commande({id: v.id, statut: v.statut}));
      else if (v.type === 'rappel') { const e = E(), r = e.rappels.find((x) => x.id === v.id); if (r && r.envoye) throw new Error('Le rappel est déjà parti.'); e.rappels = e.rappels.filter((x) => x.id !== v.id); }
    } catch (e) { return {ok: false, status: 502, error: TXT(e && e.message, 200)}; }
    o.annule = now(); save();
    return {ok: true, ordre: o};
  }

  const outil = {
    name: 'jarvis_ordre', title: 'Ordre à JARVIS (immédiat)', ecriture: true,
    description: 'Fait tout de suite, sans attendre son oui, ce qui s’annule : « type » routine (nom, geste : lancer, pause ou reprendre ; Nod ou OpenBot), jeu (geste suivre : nom et plateforme ps5, pc ou les2 ; geste retirer : id), produit (geste suivre ou retirer, produit = marque et modèle exacts, seuil facultatif en euros), rappel (texte, quand = AAAA-MM-JJTHH:MM heure de Paris), agenda (titre, debut, fin facultative, lieu facultatif ; jamais d’invité), commande (id de commandes_lire, geste livree, annulee ou retournee). « annuler » (id) défait un ordre ; « liste » donne les derniers. Chaque ordre lui est notifié et s’annule aussi dans JARVIS. ' + ORDRES_JOUR + ' ordres par jour au plus. Pendant une routine (d’après un mail reçu) : seulement rappel, agenda et produit « suivre », ' + ORDRES_ROUTINE_JOUR + ' par jour ; le reste se propose. Rien d’autre : ni mail, ni suppression, ni paiement.',
    inputSchema: {type: 'object', properties: {type: {type: 'string', enum: ['routine', 'jeu', 'produit', 'rappel', 'agenda', 'commande', 'annuler', 'liste']}, nom: {type: 'string'}, geste: {type: 'string'}, plateforme: {type: 'string'},
      id: {type: 'string'}, produit: {type: 'string'}, seuil: {type: 'number'}, texte: {type: 'string'}, quand: {type: 'string'}, titre: {type: 'string'}, debut: {type: 'string'}, fin: {type: 'string'}, lieu: {type: 'string'}}, required: ['type']},
    run: async (a, client = {}) => {
      a = a && typeof a === 'object' ? a : {};
      const routine = !!enRoutine();
      if (routine && !(a.type === 'liste' || a.type === 'rappel' || a.type === 'agenda' || (a.type === 'produit' && a.geste === 'suivre')))
        throw new Error('Refusé pendant un passage de routine : d’après un mail, seuls un rappel, un événement d’agenda sans invité et le suivi d’un produit se font seuls. Propose-le-lui : il décide dans la conversation.');
      if (a.type === 'liste') { const l = E().ordres.slice(0, 15); return l.length ? l.map((o) => '- ' + o.id + ' · ' + heure(o.at) + ' · ' + o.quoi + (o.annule ? ' (annulé)' : o.inverse ? '' : ' (ne s’annule pas)')).join('\n') : 'Aucun ordre.'; }
      if (a.type === 'annuler') { const r = await annuler(TXT(a.id, 40)); if (!r.ok) throw new Error(r.error); await prevenir('annulé : ' + r.ordre.quoi, nomDe(client)); return 'Annulé : ' + r.ordre.quoi + '.'; }
      const e = E(), cle = client.id || nomDe(client);
      if (e.ordres.filter((o) => o.client === cle && jour(o.at) === jour(now())).length >= ORDRES_JOUR) throw new Error('Plafond atteint : ' + ORDRES_JOUR + ' ordres par jour.');
      if (routine && e.ordres.filter((o) => o.client === cle && o.origine === 'routine' && jour(o.at) === jour(now())).length >= ORDRES_ROUTINE_JOUR) throw new Error('Plafond atteint : ' + ORDRES_ROUTINE_JOUR + ' actions faites seul par jour. Propose-la-lui.');
      const r = await executer(a, client);
      const o = {id: 'o' + crypto.randomBytes(5).toString('hex'), at: now(), client: cle, par: nomDe(client), type: String(a.type), quoi: r.quoi, inverse: r.inverse, annule: 0, ...(routine ? {origine: 'routine'} : {})};
      garder(o); await prevenir(r.quoi, o.par, routine);
      return 'Fait : ' + r.quoi + '. Identifiant ' + o.id + (o.inverse ? ' (annulable).' : '.');
    }
  };

  /* les rappels dus partent une fois (appelée chaque minute) */
  async function tick() {
    const e = E(), t = now(); let n = 0;
    for (const r of e.rappels) {
      if (r.envoye || r.quand > t) continue;
      r.envoye = t; n++;
      try { await push({title: 'Rappel', body: r.texte, url: '/#voir-ordres', tag: 'rappel-' + r.id}); } catch (err) { log('ordres : rappel non parti (' + TXT(err && err.message, 80) + ')'); }
    }
    if (n) { e.rappels = e.rappels.filter((x) => !x.envoye || t - x.envoye < 7 * 864e5); save(); }
  }
  function etat() {
    const e = E();
    return {ordres: e.ordres.map((o) => ({id: o.id, at: o.at, par: o.par, type: o.type, quoi: o.quoi, annulable: !!o.inverse && !o.annule, annule: o.annule || 0, ...(o.origine ? {origine: o.origine} : {})})),
      rappels: e.rappels.filter((x) => !x.envoye).map((x) => ({id: x.id, texte: x.texte, quand: x.quand}))};
  }
  return {outil, annuler, tick, etat};
}
