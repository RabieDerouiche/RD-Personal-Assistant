/* 0.191.0 : espace « Hermes » — état des routines hermes-portail (CRA, notes de frais, télétravail),
   état du coffre, état d'Hermes principal, outils et limites déclarés.
   Lecture seule sans LLM ni réseau : s'appuie sur travail, jours, coffre-lien et hermes-admin. */

export const OUTILS_PORTAIL = Object.freeze([
  {nom: 'Navigateur sans tête (Chromium)', role: 'Ouvre les pages du portail et remplit les formulaires en session contrôlée.'},
  {nom: 'Coffre mémoire (jarvis-coffre)', role: 'Garde les identifiants du portail chiffrés en mémoire vive uniquement.'},
  {nom: 'Session de portail', role: 'Réutilise la connexion en cours et s’arrête en cas de session expirée.'},
  {nom: 'Relevé des jours (JARVIS)', role: 'Lit tes présences et congés validés dans JARVIS avant toute saisie.'},
  {nom: 'Factures PDF (Google Drive)', role: 'Récupère les justificatifs demandés pour les notes de frais du mois.'},
  {nom: 'Envoi de pièces / CRA', role: 'Dépose les justificatifs en brouillon sans soumettre à ta place.'}
]);

export const LIMITES_PORTAIL = Object.freeze([
  'Jamais de validation finale sans ton feu vert dans Travail ou sur le portail.',
  'S’arrête si un secret manque au coffre ou si la connexion du portail est expirée.',
  'Ne lit aucun relevé bancaire ni le dossier Papiers privés.',
  'Aucun accès root, aucune modification système, aucune commande hors portail.'
]);

function statutDeRoutine(r, semEtat) {
  const etapes = Array.isArray(r && r.etapes) ? r.etapes : [];
  if (semEtat && semEtat.etat === 'a_la_main') return 'bloque';
  if (etapes.some((e) => e && e[1] === 'bloque')) return 'bloque';
  if (semEtat && semEtat.etat === 'valide') return 'en_cours';
  if (etapes.some((e) => e && e[1] === 'encours')) return 'en_cours';
  if (etapes.length && etapes.every((e) => e && e[1] === 'fait')) return 'ok';
  if (r && r.note && r.note.valide) return 'ok';
  if (r && r.derniere && r.derniere.ok && !etapes.some((e) => e && !e[1])) return 'ok';
  return 'en_attente';
}

function resumeDeRoutine(r, st) {
  if (r && r.derniere && r.derniere.quoi) return String(r.derniere.quoi);
  if (r && r.attend) return String(r.attend);
  if (r && r.signe && r.signe.dit) return String(r.signe.dit);
  if (st === 'bloque') return 'Action requise.';
  if (st === 'en_cours') return 'En cours.';
  if (st === 'ok') return 'À jour.';
  return 'En attente de sa fenêtre.';
}

function notePropre(n) {
  if (!n || typeof n !== 'object') return null;
  return {
    cle: n.cle ? String(n.cle) : '',
    etat: n.etat ? String(n.etat) : '',
    valide: !!n.valide
  };
}

export function createHermesPortailEspace({travail, jours = null, coffre = null, hermesAdmin = null, now = Date.now} = {}) {
  async function etat() {
    const tr = travail && typeof travail.etat === 'function' ? await travail.etat() : {routines: []};
    const cf = coffre && typeof coffre.etat === 'function' ? await coffre.etat() : null;
    const ha = hermesAdmin && typeof hermesAdmin.liste === 'function' ? await hermesAdmin.liste() : null;
    const listeTr = Array.isArray(tr && tr.routines) ? tr.routines : [];

    const routines = listeTr.map((r) => {
      if (!r || typeof r !== 'object') return null;
      if (r.id === 'semaine') {
        const semEtat = jours && typeof jours.etatSemaine === 'function' && r.lundi ? jours.etatSemaine(r.lundi) : null;
        const st = statutDeRoutine(r, semEtat);
        const peutRelancer = Boolean((semEtat && semEtat.etat === 'a_la_main') || /relancer hermes/i.test(String(r.toi || '')));
        return {
          id: 'cra-semaine',
          categorie: 'cra',
          titre: r.titre || 'CRA de la semaine',
          frequence: 'Toutes les 5 min (lun–ven, 8 h – 21 h)',
          lundi: r.lundi || null,
          statut: st,
          resume: resumeDeRoutine(r, st),
          etapes: Array.isArray(r.etapes) ? r.etapes : [],
          derniere: r.derniere || null,
          prochaine: r.prochaine || '',
          toi: r.toi || null,
          peutRelancer,
          lienTravail: 'travail'
        };
      }
      if (r.id === 'mois') {
        const st = statutDeRoutine(r, null);
        return {
          id: 'cra-mois',
          categorie: 'cra',
          titre: r.titre || 'CRA du mois',
          frequence: 'Toutes les 15 min (fin de mois + j1–j5)',
          mois: r.mois || null,
          statut: st,
          resume: resumeDeRoutine(r, st),
          etapes: Array.isArray(r.etapes) ? r.etapes : [],
          derniere: r.derniere || null,
          prochaine: r.prochaine || '',
          attend: r.attend || null,
          rattachable: !!r.rattachable,
          signe: r.signe ? {
            etat: r.signe.etat || '',
            mois: r.signe.mois || '',
            dit: r.signe.dit || '',
            nom: r.signe.nom || null
          } : null,
          toi: r.toi || null,
          lienTravail: 'travail'
        };
      }
      if (r.bloc === 'frais') {
        const tt = r.id === 'teletravail';
        const st = statutDeRoutine(r, null);
        return {
          id: tt ? 'note-teletravail' : 'ndf-' + String(r.id || ''),
          categorie: tt ? 'teletravail' : 'frais',
          titre: r.titre || String(r.id || ''),
          frequence: tt ? 'Fin de mois à 12 h 20 (et rattrapage à 19 h)' : 'Toutes les 5 min (fenêtre du mois)',
          statut: st,
          resume: resumeDeRoutine(r, st),
          etapes: Array.isArray(r.etapes) ? r.etapes : [],
          derniere: r.derniere || null,
          prochaine: r.prochaine || '',
          toi: r.toi || null,
          note: notePropre(r.note),
          lienTravail: 'travail'
        };
      }
      return null;
    }).filter(Boolean);

    const hmListe = ha && ha.disponible && Array.isArray(ha.routines) ? ha.routines : [];
    return {
      ok: true,
      maj: now(),
      coffre: {
        disponible: !!(cf && cf.installe),
        existe: !!(cf && cf.existe),
        ouvert: !!(cf && cf.ouvert),
        depuis: (cf && cf.depuis) || null,
        secrets: cf && Number.isFinite(cf.secrets) ? cf.secrets : 0,
        bloque: cf && Number.isFinite(cf.bloque) ? cf.bloque : 0
      },
      principal: {
        actif: hmListe.length > 0,
        passerelle: (ha && ha.passerelle) || (ha && ha.disponible ? 'active' : 'arrêtée'),
        routines: hmListe.length
      },
      routines,
      outils: OUTILS_PORTAIL,
      limites: LIMITES_PORTAIL
    };
  }

  async function traiter(req, p) {
    if (p === '/api/hermes/portail' && req && req.method === 'GET') {
      return {status: 200, body: await etat()};
    }
    return null;
  }

  return {etat, traiter};
}
