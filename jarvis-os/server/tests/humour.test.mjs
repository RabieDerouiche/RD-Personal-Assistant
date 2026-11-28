/* Banc de la personnalité à l'oral : node tests/humour.test.mjs (aucun Claude, aucun coût). */
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {pique, PERSO_ORAL, PERSO_ECRIT, piqueEcrit} from '../humour.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), results = []; let fails = 0;
const ok = (name, cond, info) => { results.push((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name + (info ? ' :: ' + info : '')); if (!cond) fails++; };
try {
  const a = pique('heure', 'Il est 14 h 05.', '14:05', () => 0);
  ok('Humour : la pique vient APRÈS l’information, qui reste intacte au début', a.startsWith('Il est 14 h 05. ') && a.length > 'Il est 14 h 05. '.length, a);
  ok('Humour : la pique dépend du moment (nuit, matin, soir)', /dorment|font semblant de dormir|choix de vie/.test(pique('heure', 'Il est 2 h 10.', '02:10', () => 0)) && /café|Debout|émerger/.test(pique('heure', 'Il est 7 h.', '07:00', () => 0))
    && /téléphone|remettre à demain|productif/.test(pique('heure', 'Il est 22 h 30.', '22:30', () => 0)));
  ok('Humour : météo de pluie → pique de pluie', /parapluie|au sec|tester/.test(pique('meteo', 'Demain : pluie à 80 %, entre 7 et 11 degrés.', '18:00', () => 0)));
  ok('Humour : jamais sur un sujet sérieux (médecin, découvert, crèche, enfants, relance)', ['Aujourd’hui, encore : 10 h, rendez-vous médecin.', '2 choses pour toi : Découvert ; Assurance.', 'Aujourd’hui, encore : 8 h 30, crèche.', 'Dernière demande à Iris : « Relance syndic ». Pas encore traitée.'].every((r) => pique(r.startsWith('2') ? 'pourmoi' : r.startsWith('Dern') ? 'bot' : 'agenda', r, '09:00', () => 0) === r));
  const b1 = pique('date', 'Nous sommes le samedi 21 novembre.', '10:00', () => 0), b2 = pique('date', 'Nous sommes le samedi 21 novembre.', '10:00', () => 0);
  ok('Humour : pas deux fois la même pique de suite', b1 !== b2, b1 + ' / ' + b2);
  process.env.JARVIS_HUMOUR = '0'; const c = pique('heure', 'Il est 14 h 05.', '14:05'); delete process.env.JARVIS_HUMOUR;
  ok('Humour : JARVIS_HUMOUR=0 le coupe', c === 'Il est 14 h 05.');
  ok('Humour : la consigne orale garde les garde-fous (l’info d’abord, rien sur la santé, l’argent difficile, un deuil, la famille)', /L'information d'abord/.test(PERSO_ORAL) && /santé/.test(PERSO_ORAL) && /argent difficile/.test(PERSO_ORAL) && /deuil/.test(PERSO_ORAL) && /sa famille/.test(PERSO_ORAL) && /sarcastique assumé/.test(PERSO_ORAL));
  const page = fs.readFileSync(path.join(HERE, '..', '..', '..', 'essais', 'jarvis-os-maquette', 'index.html'), 'utf8'), srv = fs.readFileSync(path.join(HERE, '..', 'server.mjs'), 'utf8');
  ok('Humour : la page (discussion lue à voix haute) porte exactement la même consigne que le serveur', page.includes('const VOIX_PERSO = "' + PERSO_ORAL + '";'));
  ok('Humour : Siri et l’ancienne voix la reçoivent aussi ; les réponses instantanées des mains libres reçoivent leur pique', (srv.match(/\$\{PERSO_ORAL\}/g) || []).length === 2 && (srv.match(/reply = pique\(q\.kind, reply/g) || []).length === 2);
  /* 0.111.0 (son choix au QCM du 28/11/2026 : le sarcasme aussi à l'écrit, pour JARVIS et pour Hermes ; il inverse « la voix seulement » du 21/11) */
  ok('Humour à l’écrit : la consigne garde les garde-fous de l’oral (l’info d’abord, rien sur la santé, l’argent difficile, un deuil, la famille) et en ajoute : aucune pique dans une demande de confirmation, un message d’erreur, un refus, un montant à payer',
    /L'information d'abord/.test(PERSO_ECRIT) && /santé/.test(PERSO_ECRIT) && /argent difficile/.test(PERSO_ECRIT) && /deuil/.test(PERSO_ECRIT) && /sa famille/.test(PERSO_ECRIT) && /sarcastique/.test(PERSO_ECRIT) && /demande de confirmation/.test(PERSO_ECRIT) && /message d'erreur/.test(PERSO_ECRIT) && /refus/.test(PERSO_ECRIT) && /montant à payer/.test(PERSO_ECRIT) && !/"/.test(PERSO_ECRIT));
  ok('Humour à l’écrit : la page porte exactement la même consigne, et la donne à la discussion écrite (l’orale garde la sienne)', page.includes('const ECRIT_PERSO = "' + PERSO_ECRIT + '";') && page.includes('(oral ? VOIX_PERSO : ECRIT_PERSO)'));
  const e1 = piqueEcrit('brief', 'Bonjour. Rien dans ton agenda.', () => 0), e2 = piqueEcrit('brief', 'Bonjour. 10 h, rendez-vous médecin.', () => 0), e3 = piqueEcrit('brief', 'Bonjour. Échéances : demain, impôts.', () => 0), e4 = piqueEcrit('inconnu', 'Bonjour.', () => 0);
  process.env.JARVIS_HUMOUR = '0'; const e5 = piqueEcrit('brief', 'Bonjour. Rien dans ton agenda.', () => 0); delete process.env.JARVIS_HUMOUR;
  ok('Humour à l’écrit : le brief du matin finit par une pique écrite d’avance, après l’information ; jamais quand il parle d’un sujet sérieux (médecin, impôts) ; genre inconnu ou JARVIS_HUMOUR=0 : rien',
    e1.startsWith('Bonjour. Rien dans ton agenda. ') && e1.length > 40 && e2 === 'Bonjour. 10 h, rendez-vous médecin.' && e3 === 'Bonjour. Échéances : demain, impôts.' && e4 === 'Bonjour.' && e5 === 'Bonjour. Rien dans ton agenda.', JSON.stringify([e1, e2, e4, e5]));
  ok('Humour à l’écrit : le serveur l’applique au brief du matin', /piqueEcrit\('brief'/.test(srv));
  const soul = fs.readFileSync(path.join(HERE, '..', '..', 'hermes', 'SOUL.md'), 'utf8');
  ok('Humour à l’écrit : la consigne d’Hermes porte le même ton et les mêmes interdits (jamais dans une demande de oui, une erreur, l’argent, la santé, la famille ; l’information d’abord ; les lignes lues par un script restent telles quelles)',
    /pince-sans-rire/.test(soul) && /sarcastique/.test(soul) && /L'information d'abord/.test(soul) && /demande de oui/.test(soul) && /erreur/.test(soul) && /santé/.test(soul) && /famille/.test(soul) && /Résultat :/.test(soul));
} catch (e) { ok('exception', false, e.stack); }
console.log(results.join('\n')); console.log(fails ? fails + ' échec(s)' : 'Tout passe (' + results.length + ' vérifications).');
process.exit(fails ? 1 : 0);
