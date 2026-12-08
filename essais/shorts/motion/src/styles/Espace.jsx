// Style « espace » : sombre, lumineux, tableau de bord. Le seul des cinq styles qui s'appuie sur une photo
// (l'antenne qui écoute et ne reçoit rien : elle porte le sujet). Mascotte : Écho, une petite sonde.
// Sujet : la panne silencieuse.
import React from 'react';
import { AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Check, Database, MessageCircleQuestion, Minus, TimerOff } from 'lucide-react';
import { Arrive, DOUX, LENT, Mention, Scene, Scenes, Sous, borne, cligne, entre, flotte, reperes, useRessort } from '../commun';

const C = { nuit: '#060A18', cyan: '#5EE6FF', ambre: '#FFB547', rouge: '#FF5468', vert: '#58F0A7', blanc: '#EEF4FF', gris: '#8FA0C4' };
const TITRE = 'Unbounded', TEXTE = '"Space Grotesk"', MONO = '"JetBrains Mono"';
const t = (taille, couleur = C.blanc) => ({ font: `900 ${taille}px/1.02 ${TITRE}`, color: couleur, letterSpacing: '-.01em' });
const mono = (taille = 30, couleur = C.gris) => ({ font: `500 ${taille}px/1.2 ${MONO}`, color: couleur, letterSpacing: '.06em', textTransform: 'uppercase' });
const verre = { background: 'rgba(10,18,40,.72)', border: '2px solid rgba(94,230,255,.28)', borderRadius: 30, boxShadow: '0 20px 60px rgba(0,0,0,.45)' };
const ETOILES = Array.from({ length: 80 }, (_, i) => ({ x: random('x' + i) * 1080, y: random('y' + i) * 1500, r: 1 + random('r' + i) * 2.4, p: random('p' + i) * 6 }));

// Écho : un corps rond, un œil, deux panneaux. L'œil passe à l'ambre quand quelque chose cloche.
export const Echo = ({ x, y, taille = 1, inquiet = 0, regard = [0, 0] }) => {
  const f = useCurrentFrame(), c = cligne(f, 120), [rx, ry] = regard, iris = inquiet > 0.5 ? C.ambre : C.cyan;
  return (
    <svg width={260 * taille} height={170 * taille} viewBox="-130 -85 260 170" style={{ position: 'absolute', left: x - 130 * taille, top: y - 85 * taille + flotte(f, 150, 8), overflow: 'visible', transform: `rotate(${flotte(f, 210, 3, 1)}deg)`, filter: `drop-shadow(0 0 18px ${iris}66)` }}>
      {[-1, 1].map((s) => <g key={s} transform={`translate(${s * 84} 0)`}><rect x="-34" y="-22" width="68" height="44" rx="7" fill="#1B2B55" stroke={C.cyan} strokeWidth="3" /><line x1="-11" y1="-22" x2="-11" y2="22" stroke={C.cyan} strokeWidth="2" opacity=".6" /><line x1="11" y1="-22" x2="11" y2="22" stroke={C.cyan} strokeWidth="2" opacity=".6" /></g>)}
      <line x1="-50" y1="0" x2="50" y2="0" stroke={C.gris} strokeWidth="6" />
      <line x1="0" y1="-40" x2="12" y2="-70" stroke={C.gris} strokeWidth="5" strokeLinecap="round" /><circle cx="13" cy="-73" r="7" fill={iris} />
      <circle r="44" fill={C.blanc} /><circle r="44" fill="none" stroke="#B9C7E6" strokeWidth="5" />
      <ellipse cx={rx * 7} cy={ry * 6} rx="25" ry={25 * c} fill={C.nuit} />
      <circle cx={rx * 10} cy={ry * 8} r={12 * Math.min(1, c * 1.3)} fill={iris} /><circle cx={rx * 10 - 5} cy={ry * 8 - 6} r={4 * c} fill={C.blanc} />
    </svg>
  );
};

// Fond : la photo (montrée à l'ouverture, pendant le constat et à la fin), sinon un ciel d'étoiles qui scintille.
const Fond = ({ m }) => {
  const f = useCurrentFrame(), s = (nom) => m.scenes.find((x) => x.nom === nom), img = (x) => Math.round(x * m.ips);
  const fin = s('fin'), retour = img(fin.phrases[1].t0) - 6;
  const photo = interpolate(f, [0, img(s('silence').t0), img(s('silence').t0) + 20, img(s('cause').t0) - 4, img(s('cause').t0) + 18, retour, retour + 20], [1, 1, 0.5, 0.5, 0, 0, 1], borne);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 20%, #101B3F, ${C.nuit} 70%)` }}>
      {ETOILES.map((e, i) => <div key={i} style={{ position: 'absolute', left: e.x, top: e.y, width: e.r * 2, height: e.r * 2, borderRadius: '50%', background: C.blanc, opacity: 0.35 + 0.4 * Math.sin(f / 22 + e.p) }} />)}
      <AbsoluteFill style={{ opacity: photo }}>
        <Img src={staticFile('images/antenne-etoiles.jpg')} style={{ position: 'absolute', left: 0, top: 40, width: 1080, height: 1655, transform: `scale(${1 + 0.05 * (f / m.images)})`, transformOrigin: '50% 50%' }} />
        <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(6,10,24,.7) 0%, rgba(6,10,24,.35) 24%, rgba(6,10,24,0) 40%, rgba(6,10,24,.15) 58%, rgba(6,10,24,.8) 70%, ${C.nuit} 84%)` }} />
        <div style={{ position: 'absolute', left: 60, top: 1536, ...mono(22, C.gris), opacity: 0.8 }}>Image : NASA/JPL-Caltech</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Ondes = ({ x, y, couleur = C.cyan, max = 620, tous = 46, n = 4 }) => {
  const f = useCurrentFrame();
  return (
    <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
      {Array.from({ length: n }, (_, i) => { const k = ((f + i * tous) % (n * tous)) / (n * tous); return <circle key={i} cx={x} cy={y} r={40 + k * max} fill="none" stroke={couleur} strokeWidth={5 - 3 * k} opacity={(1 - k) * 0.75} />; })}
    </svg>
  );
};

const Accroche = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0];
  const ligne2 = entre(f, r.p[0] + Math.round(d * 0.56), r.p[0] + Math.round(d * 0.56) + 14);
  return (
    <Scene fin={r.fin}>
      <Ondes x={540} y={830} />
      <div style={{ position: 'absolute', left: 60, top: 236, ...mono(30, C.cyan) }}>● Mémoire de l’assistant</div>
      <div style={{ position: 'absolute', left: 60, top: 300, ...t(98) }}>PANNE<br /><span style={{ color: C.cyan }}>SILENCIEUSE</span></div>
      <div style={{ position: 'absolute', left: 60, top: 560, ...verre, padding: '22px 30px', ...mono(34, C.blanc) }}>signal reçu : <span style={{ color: C.ambre, opacity: 0.55 + 0.45 * Math.sin(f / 9) }}>aucun</span></div>
      <div style={{ position: 'absolute', left: 60, top: 660, ...verre, padding: '22px 30px', ...mono(34, C.blanc), opacity: ligne2, transform: `translateY(${(1 - ligne2) * 20}px)` }}>alertes : <span style={{ color: C.vert }}>0</span></div>
      <Echo x={860} y={610} taille={0.9} inquiet={1} regard={[-0.7, 0.6]} />
    </Scene>
  );
};

const Silence = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d0 = r.q[0] - r.p[0], d1 = r.q[1] - r.p[1];
  const lignes = [['Erreurs', '0', r.p[0] + 2, C.vert], ['Alertes', '0', r.p[0] + Math.round(d0 * 0.54), C.vert], ['Réponses', 'normales', r.p[1] + 2, C.vert], ['Souvenirs', 'aucun', r.p[1] + Math.round(d1 * 0.5), C.ambre]];
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 236, ...mono(30, C.cyan) }}>● Tableau de bord</div>
      <div style={{ position: 'absolute', left: 60, top: 296, ...t(84) }}>TOUT SEMBLE<br />NORMAL</div>
      {lignes.map(([nom, val, de, coul], i) => { const a = useRessort(de, LENT), alerte = coul === C.ambre; return (
        <div key={i} style={{ position: 'absolute', left: 60, right: 60, top: 520 + i * 150, height: 124, ...verre, borderColor: alerte ? `rgba(255,181,71,${0.5 + 0.4 * Math.sin(f / 8)})` : verre.border.split(' ').pop(), display: 'flex', alignItems: 'center', padding: '0 34px', gap: 24, opacity: Math.min(1, a * 1.5), transform: `translateX(${(1 - a) * 60}px)`, boxSizing: 'border-box' }}>
          <div style={{ width: 66, height: 66, borderRadius: '50%', background: alerte ? 'rgba(255,181,71,.18)' : 'rgba(88,240,167,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>{alerte ? <Minus size={42} color={C.ambre} strokeWidth={3.4} /> : <Check size={42} color={C.vert} strokeWidth={3.4} />}</div>
          <div style={{ font: `700 50px ${TEXTE}`, color: C.blanc, flex: 1 }}>{nom}</div>
          <div style={{ ...mono(42, coul) }}>{val}</div>
        </div>); })}
    </Scene>
  );
};

const Cause = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const a = entre(f, r.p[0] + 10, r.q[0] + 4, 0, 1, (x) => x), b = entre(f, r.p[1], r.p[1] + Math.round((r.q[1] - r.p[1]) * 0.45), 0, 0.5, (x) => x), stop = useRessort(r.p[1] + Math.round((r.q[1] - r.p[1]) * 0.48), DOUX);
  const L = 880, Piste = ({ y, nom, v, couleur, valeur, visible = 1, children }) => (
    <div style={{ position: 'absolute', left: 60, top: y, width: 960, opacity: visible }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><div style={{ font: `700 46px ${TEXTE}`, color: C.blanc }}>{nom}</div><div style={{ ...t(84, couleur) }}>{valeur}</div></div>
      <div style={{ position: 'relative', height: 62, marginTop: 18, borderRadius: 31, background: 'rgba(255,255,255,.1)', width: L + 80 }}>
        <div style={{ width: `${v * 100}%`, height: '100%', borderRadius: 31, background: couleur, boxShadow: `0 0 34px ${couleur}88` }} />{children}
      </div>
    </div>
  );
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 236, ...mono(30, C.cyan) }}>● La cause</div>
      <Piste y={320} nom="La mémoire répond en" v={a} couleur={C.cyan} valeur={`≈ ${Math.max(1, Math.round(a * 8))} s`} />
      <Piste y={610} nom="L’assistant attend" v={b} couleur={C.ambre} valeur="4 s" visible={entre(f, r.p[1] - 8, r.p[1] + 6)}>
        <div style={{ position: 'absolute', left: '50%', top: -22, width: 8, height: 106, marginLeft: -4, borderRadius: 4, background: C.rouge, transform: `scaleY(${stop})` }} />
      </Piste>
      <div style={{ position: 'absolute', left: 60, top: 800, width: 960, display: 'flex', justifyContent: 'space-between', ...mono(30) }}>{[0, 2, 4, 6, 8].map((s) => <span key={s} style={{ color: s === 4 ? C.rouge : C.gris }}>{s} s</span>)}</div>
      <div style={{ position: 'absolute', left: 60, top: 900, transform: `scale(${stop})`, transformOrigin: 'left top' }}>
        <div style={{ ...verre, borderColor: C.rouge, padding: '24px 38px', display: 'flex', alignItems: 'center', gap: 20, font: `700 50px ${TEXTE}`, color: C.blanc, whiteSpace: 'nowrap' }}><TimerOff size={58} color={C.rouge} /> il abandonne ici</div>
      </div>
      <Echo x={850} y={1090} taille={0.75} inquiet={stop} regard={[-0.8, -0.6]} />
    </Scene>
  );
};

const Terme = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0];
  const vide = entre(f, r.p[0] + Math.round(d * 0.3), r.p[0] + Math.round(d * 0.66), 1, 0, (x) => x), sans = entre(f, r.p[0] + Math.round(d * 0.7), r.p[0] + Math.round(d * 0.7) + 14), R = 150, tour = 2 * Math.PI * R;
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 236, ...mono(30, C.cyan) }}>● Le mot du jour</div>
      <div style={{ position: 'absolute', left: 60, top: 300, ...t(96) }}>DÉLAI<br /><span style={{ color: C.cyan }}>D’ATTENTE</span></div>
      <div style={{ position: 'absolute', left: 64, top: 540, font: `500 40px ${TEXTE}`, color: C.gris }}>« timeout », en anglais</div>
      <svg width="360" height="360" viewBox="-180 -180 360 360" style={{ position: 'absolute', left: 80, top: 660 }}>
        <circle r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="26" />
        <circle r={R} fill="none" stroke={vide > 0.02 ? C.cyan : C.rouge} strokeWidth="26" strokeLinecap="round" strokeDasharray={`${tour * Math.max(0.001, vide)} ${tour}`} transform="rotate(-90)" />
        <text y="26" textAnchor="middle" style={{ font: `900 84px ${TITRE}`, fill: vide > 0.02 ? C.blanc : C.rouge }}>{Math.ceil(vide * 4)} s</text>
      </svg>
      <div style={{ position: 'absolute', left: 480, top: 700, width: 540 }}>
        <div style={{ font: `700 54px/1.15 ${TEXTE}`, color: C.blanc, opacity: 0.4 + 0.6 * (1 - vide) }}>Passé ce temps,<br />il abandonne…</div>
        <div style={{ font: `700 54px/1.15 ${TEXTE}`, color: C.ambre, marginTop: 34, opacity: sans, transform: `translateY(${(1 - sans) * 24}px)` }}>…et il continue <span style={{ borderBottom: `6px solid ${C.ambre}` }}>sans.</span></div>
      </div>
    </Scene>
  );
};

const Astuce = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d0 = r.q[0] - r.p[0], d1 = r.q[1] - r.p[1];
  const aller = entre(f, r.p[0] + Math.round(d0 * 0.5), r.q[0] + 6), essai = Math.min(3, Math.floor(Math.max(0, f - r.p[1]) / Math.max(1, Math.round(d1 * 0.2))) + 1), dansP1 = f >= r.p[1];
  const panne = useRessort(r.p[1] + Math.round(d1 * 0.74), DOUX), Y = 720;
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 236, ...mono(30, C.cyan) }}>● L’astuce</div>
      <div style={{ position: 'absolute', left: 60, top: 296, ...t(74) }}>UNE QUESTION<br /><span style={{ color: C.cyan }}>DONT TU CONNAIS</span><br />LA RÉPONSE</div>
      <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
        <line x1="250" y1={Y - 30} x2="830" y2={Y - 30} stroke={C.cyan} strokeWidth="5" strokeDasharray="4 16" strokeLinecap="round" opacity=".7" />
        <line x1="250" y1={Y + 40} x2="830" y2={Y + 40} stroke={dansP1 ? C.rouge : C.gris} strokeWidth="5" strokeDasharray="4 16" strokeLinecap="round" opacity=".45" />
        <circle cx={250 + 580 * aller} cy={Y - 30} r="16" fill={C.cyan} opacity={aller > 0 && aller < 1 ? 1 : 0} />
      </svg>
      <div style={{ position: 'absolute', left: 60, top: Y - 100, width: 200, height: 200, borderRadius: '50%', ...verre, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MessageCircleQuestion size={104} color={C.cyan} strokeWidth={2} /></div>
      <div style={{ position: 'absolute', left: 820, top: Y - 100, width: 200, height: 200, borderRadius: '50%', ...verre, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Database size={100} color={C.blanc} strokeWidth={1.8} /></div>
      <div style={{ position: 'absolute', left: 60, top: Y + 120, width: 200, textAlign: 'center', ...mono(28) }}>toi</div>
      <div style={{ position: 'absolute', left: 820, top: Y + 120, width: 200, textAlign: 'center', ...mono(28) }}>sa mémoire</div>
      <div style={{ position: 'absolute', left: 280, top: Y + 64, width: 520, textAlign: 'center', ...mono(30, dansP1 ? C.ambre : C.gris), opacity: entre(f, r.q[0] - 6, r.q[0] + 8) }}>retour : {dansP1 ? `rien (essai ${essai})` : '…'}</div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 940, display: 'flex', gap: 26, justifyContent: 'center', opacity: entre(f, r.p[1] + Math.round(d1 * 0.5), r.p[1] + Math.round(d1 * 0.5) + 12) }}>
        <div style={{ ...verre, padding: '26px 36px', font: `700 52px ${TEXTE}`, color: C.gris, position: 'relative' }}>du calme<div style={{ position: 'absolute', left: 20, right: 20, top: '52%', height: 7, background: C.rouge, borderRadius: 4, transform: `scaleX(${panne})`, transformOrigin: 'left' }} /></div>
        <div style={{ ...verre, borderColor: C.rouge, background: 'rgba(255,84,104,.2)', padding: '26px 36px', font: `700 52px ${TEXTE}`, color: C.blanc, transform: `scale(${panne})` }}>une panne</div>
      </div>
    </Scene>
  );
};

const Fin = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0], part = entre(f, r.p[1] - 6, r.p[1] + 12), toi = entre(f, r.p[0] + Math.round(d * 0.52), r.p[0] + Math.round(d * 0.52) + 14);
  return (
    <Scene fin={r.fin} sortie={false}>
      <div style={{ opacity: 1 - part }}>
        <div style={{ position: 'absolute', left: 60, top: 236, ...mono(30, C.cyan) }}>● À garder en tête</div>
        <Arrive delai={r.p[0]} style={{ position: 'absolute', left: 60, right: 60, top: 310, ...verre, padding: '44px 46px' }}><div style={{ font: `700 66px/1.12 ${TEXTE}`, color: C.blanc }}>Ces durées sont celles de <span style={{ color: C.cyan }}>notre installation.</span></div></Arrive>
        <div style={{ position: 'absolute', left: 60, right: 60, top: 680, ...verre, borderColor: 'rgba(255,181,71,.5)', padding: '44px 46px', opacity: toi, transform: `translateY(${(1 - toi) * 30}px)` }}><div style={{ font: `700 66px/1.12 ${TEXTE}`, color: C.blanc }}>Chez toi, le piège sera peut-être <span style={{ color: C.ambre }}>ailleurs.</span></div></div>
        <Echo x={860} y={1080} taille={0.75} regard={[-0.7, -0.6]} />
      </div>
    </Scene>
  );
};

const SCENES = { accroche: Accroche, silence: Silence, cause: Cause, terme: Terme, astuce: Astuce, fin: Fin };

export const Espace = ({ m }) => (
  <AbsoluteFill>
    <Fond m={m} />
    <Scenes m={m} table={SCENES} />
    <Sous m={m} police={TEXTE} taille={80} couleur={C.blanc} ombre="0 4px 0 rgba(0,0,0,.6), 0 0 30px rgba(0,0,0,.9)" actif={{ fond: C.cyan, texte: C.nuit }} casse="uppercase" rayon={14} haut={1236} />
    <Mention m={m} texte="Mesuré chez nous. Chez toi, le résultat peut différer." style={{ font: `500 30px/1.25 ${TEXTE}`, color: C.gris, opacity: 0.9 }} />
  </AbsoluteFill>
);
