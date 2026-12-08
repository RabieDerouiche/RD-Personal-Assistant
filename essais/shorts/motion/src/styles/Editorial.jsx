// Style « éditorial » : fond clair, grande typographie de magazine, filets fins, une seule couleur vive, schémas tracés.
// Mascotte : Point, un rond rouge avec deux yeux, qui suit les courbes. Sujet : la conversation trop longue.
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { evolvePath, getPointAtLength, getLength } from '@remotion/paths';
import { Arrive, DOUX, LENT, Mention, Scene, Scenes, Sous, borne, cligne, entre, flotte, reperes, useRessort } from '../commun';

const C = { fond: '#F6F3EC', noir: '#141414', rouge: '#FF3B1F', gris: '#8B877E', filet: '#D9D4C8', blanc: '#FFFFFF' };
const TITRE = '"Playfair Display"', TEXTE = 'Inter';
const t = (taille, couleur = C.noir, ital = false) => ({ font: `${ital ? 'italic 700' : '900'} ${taille}px/1 ${TITRE}`, color: couleur, letterSpacing: '-.02em' });
const petit = (taille = 30, couleur = C.gris) => ({ font: `700 ${taille}px/1.2 ${TEXTE}`, color: couleur, letterSpacing: '.12em', textTransform: 'uppercase' });

// Point : le personnage. Un rond, deux yeux ; il regarde ce qu'on montre.
export const Point = ({ x, y, r = 46, regard = [0, 0], couleur = C.rouge, yeux = 1 }) => {
  const f = useCurrentFrame(), c = cligne(f, 96) * yeux, [rx, ry] = regard;
  return (
    <svg width={r * 2.4} height={r * 2.4} viewBox="-60 -60 120 120" style={{ position: 'absolute', left: x - r * 1.2, top: y - r * 1.2 + flotte(f, 110, 3), overflow: 'visible' }}>
      <ellipse cx="0" cy="56" rx="34" ry="5" fill={C.noir} opacity=".12" />
      <circle r="50" fill={couleur} />
      <ellipse cx={-16 + rx * 8} cy={-6 + ry * 7} rx="8" ry={11 * c} fill={C.blanc} /><ellipse cx={16 + rx * 8} cy={-6 + ry * 7} rx="8" ry={11 * c} fill={C.blanc} />
      <circle cx={-14 + rx * 11} cy={-5 + ry * 9} r={4.5 * Math.min(1, c * 1.4)} fill={C.noir} /><circle cx={18 + rx * 11} cy={-5 + ry * 9} r={4.5 * Math.min(1, c * 1.4)} fill={C.noir} />
    </svg>
  );
};

const Fond = ({ m }) => {
  const f = useCurrentFrame(), n = m.scenes.findIndex((s) => f / m.ips < s.t1);
  const noms = ['Le signal', 'La cause', 'L’unité', 'La mesure', 'L’astuce', 'À retenir'];
  return (
    <AbsoluteFill style={{ background: C.fond }}>
      {[180, 540, 900].map((x) => <div key={x} style={{ position: 'absolute', left: x, top: 0, bottom: 0, width: 1.5, background: C.filet, opacity: 0.6 }} />)}
      <div style={{ position: 'absolute', left: 60, right: 60, top: 196, height: 4, background: C.noir }} />
      <div style={{ position: 'absolute', left: 60, top: 150, ...petit(26, C.noir) }}>Astuce du jour</div>
      <div style={{ position: 'absolute', right: 60, top: 150, ...petit(26, C.rouge) }}>{String(Math.max(0, n) + 1).padStart(2, '0')} — {noms[Math.max(0, n)]}</div>
      <div style={{ position: 'absolute', left: 60, top: 196, height: 4, width: (960 * f) / m.images, background: C.rouge }} />
    </AbsoluteFill>
  );
};

// La courbe de l'accroche : la vitesse de réponse baisse au fil des heures.
const COURBE = 'M 0 40 C 180 44, 300 70, 430 150 S 700 330, 860 372';
const Accroche = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const part = entre(f, r.p[0] + 4, r.q[0] - 30, 0.16, 1), barre = entre(f, r.p[0] + Math.round((r.q[0] - r.p[0]) * 0.74), r.q[0] - 6);
  const long = getLength(COURBE), pt = getPointAtLength(COURBE, long * part), trace = evolvePath(part, COURBE);
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 250, ...t(150) }}>Il ralentit&nbsp;?</div>
      <div style={{ position: 'absolute', left: 64, top: 420, font: `500 44px/1.2 ${TEXTE}`, color: C.gris }}>Ton agent IA, au bout de quelques heures</div>
      <svg width="960" height="560" viewBox="-50 -30 960 560" style={{ position: 'absolute', left: 60, top: 540, overflow: 'visible' }}>
        <line x1="0" y1="0" x2="0" y2="440" stroke={C.noir} strokeWidth="4" /><line x1="0" y1="440" x2="870" y2="440" stroke={C.noir} strokeWidth="4" />
        {[0, 1, 2, 3].map((h) => <g key={h}><line x1={h * 280 + 10} y1="440" x2={h * 280 + 10} y2="456" stroke={C.noir} strokeWidth="4" /><text x={h * 280 + 10} y="500" textAnchor="middle" style={{ font: `700 34px ${TEXTE}`, fill: C.gris }}>{h} h</text></g>)}
        <text x="14" y="-6" style={{ font: `700 26px ${TEXTE}`, fill: C.gris, letterSpacing: '.1em' }}>VITESSE DE RÉPONSE</text>
        <path d={COURBE} fill="none" stroke={C.filet} strokeWidth="8" strokeDasharray="4 18" strokeLinecap="round" />
        <path d={COURBE} fill="none" stroke={C.rouge} strokeWidth="12" strokeLinecap="round" strokeDasharray={trace.strokeDasharray} strokeDashoffset={trace.strokeDashoffset} />
      </svg>
      <Point x={110 + pt.x} y={570 + pt.y} r={44} regard={[0.8, 0.6]} />
      <div style={{ position: 'absolute', left: 470, top: 640, opacity: entre(f, r.p[0] + Math.round((r.q[0] - r.p[0]) * 0.6), r.p[0] + Math.round((r.q[0] - r.p[0]) * 0.6) + 12) }}>
        <div style={{ position: 'relative', display: 'inline-block', ...t(84, C.noir, true) }}>la fatigue<div style={{ position: 'absolute', left: -10, top: '52%', height: 9, width: `calc(${barre * 100}% + ${20 * barre}px)`, background: C.rouge, borderRadius: 4 }} /></div>
      </div>
    </Scene>
  );
};

// La pile des messages : à chaque nouveau message, la lecture repart du haut.
const Relit = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const N = 6, cycle = Math.floor((r.q[0] - r.p[0] + 20) / N), k = Math.max(0, Math.min(N - 1, Math.floor((f - r.p[0]) / cycle))), dans = f - r.p[0] - k * cycle;
  const H = 96, P = 114, lus = k, tete = entre(dans, 12, cycle - 6, 0, (k + 1) * P - 18, (x) => x);
  const types = ['q', 'r', 'f', 'q', 'r', 'r'], legende = entre(f, r.p[1] - 4, r.p[1] + 8), d1 = r.q[1] - r.p[1];
  const style = (ty, i) => ({ q: { background: C.blanc, border: `5px solid ${C.noir}` }, r: { background: C.noir }, f: { background: `repeating-linear-gradient(135deg, ${C.noir} 0 6px, ${C.fond} 6px 16px)`, border: `5px solid ${C.noir}` } }[ty]);
  const actif = (ty) => { const i = ['q', 'r', 'f'].indexOf(ty), a = r.p[1] + Math.round(d1 * [0, 0.36, 0.66][i]); return legende > 0 ? entre(f, a, a + 8) : 0; };
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 240, ...t(92), lineHeight: 1.02 }}>Il relit <span style={{ ...t(92, C.rouge, true) }}>tout.</span></div>
      <div style={{ position: 'absolute', left: 60, top: 420, width: 470, height: N * P }}>
        {types.map((ty, i) => { const a = useRessort(r.p[0] + i * cycle, LENT); return i <= k ? <div key={i} style={{ position: 'absolute', left: ty === 'q' ? 0 : 70, width: 400, top: i * P, height: H, borderRadius: 20, boxSizing: 'border-box', ...style(ty), opacity: Math.min(1, a * 1.5), transform: `translateY(${(1 - a) * 30}px)` }} /> : null; })}
        <div style={{ position: 'absolute', left: -22, width: 520, top: tete, height: 10, borderRadius: 5, background: C.rouge, opacity: f < r.p[1] - 4 && dans > 10 ? 1 : 0, boxShadow: `0 0 0 6px rgba(255,59,31,.18)` }} />
        <div style={{ position: 'absolute', left: -22, width: 10, top: 0, height: tete + 10, background: C.rouge, opacity: f < r.p[1] - 4 && dans > 10 ? 0.9 : 0, borderRadius: 5 }} />
      </div>
      <div style={{ position: 'absolute', left: 590, top: 430, width: 430 }}>
        <div style={{ ...petit(28) }}>Message n°</div>
        <div style={{ ...t(180), marginTop: 6 }}>{k + 1}</div>
        <div style={{ ...petit(28), marginTop: 34 }}>Relus avant de répondre</div>
        <div style={{ ...t(110, C.rouge), marginTop: 6 }}>{lus + 1}</div>
      </div>
      <div style={{ position: 'absolute', left: 590, top: 920, width: 430, opacity: legende }}>
        {[['q', 'tes questions'], ['r', 'ses réponses'], ['f', 'les fichiers ouverts']].map(([ty, nom]) => (
          <div key={ty} style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 22, opacity: 0.25 + 0.75 * actif(ty) }}>
            <div style={{ width: 70, height: 50, borderRadius: 12, boxSizing: 'border-box', ...style(ty), flex: 'none' }} /><div style={{ font: `700 36px ${TEXTE}`, color: C.noir }}>{nom}</div>
          </div>
        ))}
      </div>
      <Point x={660} y={296} r={34} regard={[-0.8, 0.9]} />
    </Scene>
  );
};

const Jetons = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const coupe = entre(f, r.p[0] + Math.round((r.q[0] - r.p[0]) * 0.5), r.q[0] - 4), bas = entre(f, r.p[1] - 6, r.p[1] + 10), d1 = r.q[1] - r.p[1];
  const morceaux = ['con', 'vers', 'ation'], n = Math.round(entre(f, r.p[1], r.q[1], 1, 40, (x) => x * x));
  const Jauge = ({ nom, delai, y }) => { const v = entre(f, delai, r.q[1] + 6, 0.06, 0.92); return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: y, opacity: entre(f, delai - 6, delai + 6) }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', ...petit(30, C.noir) }}><span>{nom}</span></div>
      <div style={{ height: 44, marginTop: 14, borderRadius: 8, background: C.filet }}><div style={{ width: `${v * 100}%`, height: '100%', borderRadius: 8, background: C.rouge }} /></div>
    </div>); };
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 240, ...petit(32) }}>Un jeton = un morceau de mot</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', justifyContent: 'center', gap: 34 * coupe, transform: `scale(${1 - 0.18 * bas})`, transformOrigin: 'center top' }}>
        {morceaux.map((x, i) => <div key={i} style={{ ...t(132), padding: `${22 * coupe}px ${18 * coupe}px ${30 * coupe}px`, borderRadius: 18, background: `rgba(255,255,255,${coupe})`, boxShadow: `0 0 0 ${5 * coupe}px ${C.noir}`, color: i === 1 && coupe > 0.5 ? C.rouge : C.noir }}>{x}</div>)}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', font: `500 38px ${TEXTE}`, color: C.gris, opacity: coupe * (1 - bas) }}>ici : environ 3 jetons (le découpage varie)</div>
      <div style={{ position: 'absolute', left: 60, top: 590, opacity: bas, display: 'flex', alignItems: 'baseline', gap: 22 }}><div style={{ ...t(150, C.noir) }}>×{n}</div><div style={{ font: `700 40px ${TEXTE}`, color: C.gris }}>à relire</div></div>
      <Jauge nom="Temps de réponse" delai={r.p[1] + Math.round(d1 * 0.36)} y={800} />
      <Jauge nom="Coût" delai={r.p[1] + Math.round(d1 * 0.7)} y={960} />
      <Point x={960} y={690} r={36} regard={[-0.9, 0.5]} />
    </Scene>
  );
};

const Mesure = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0];
  const a = r.p[0] + Math.round(d * 0.34), b = r.p[0] + Math.round(d * 0.56), v1 = entre(f, a, a + 26), v2 = entre(f, b, b + 26);
  const x = (v) => 60 + (v / 600) * 960, bande = entre(f, b + 6, b + 34), etape = entre(f, r.p[0] + Math.round(d * 0.84), r.p[0] + Math.round(d * 0.84) + 12);
  const nb = (v) => (Math.round(v / 1000) * 1000).toLocaleString('fr-FR').replace(/ | /g, ' ');
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 240, ...petit(32) }}>Chez nous, sur de longues conversations</div>
      <div style={{ position: 'absolute', left: 60, top: 320, ...t(190), opacity: Math.min(1, v1 * 3) }}>{nb(350000 * v1)}</div>
      <div style={{ position: 'absolute', left: 60, top: 520, opacity: Math.min(1, v2 * 3), display: 'flex', alignItems: 'baseline', gap: 24 }}><span style={{ ...t(96, C.gris, true) }}>à</span><span style={{ ...t(190, C.rouge) }}>{nb(350000 + 150000 * v2)}</span></div>
      <div style={{ position: 'absolute', left: 60, top: 716, font: `700 48px ${TEXTE}`, color: C.noir }}>jetons relus <span style={{ color: C.rouge, opacity: 0.3 + 0.7 * etape }}>à chaque étape</span></div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 930, height: 5, background: C.noir }} />
      {[0, 100, 200, 300, 400, 500, 600].map((v) => <div key={v} style={{ position: 'absolute', left: x(v) - 60, width: 120, top: 930, textAlign: 'center' }}><div style={{ margin: '0 auto', width: 5, height: 22, background: C.noir }} /><div style={{ font: `700 26px ${TEXTE}`, color: C.gris, marginTop: 10 }}>{v ? v + ' k' : '0'}</div></div>)}
      <div style={{ position: 'absolute', left: x(350), width: (x(500) - x(350)) * bande, top: 868, height: 58, background: C.rouge, borderRadius: 8 }} />
      <div style={{ position: 'absolute', left: 60, top: 1060, font: `500 34px ${TEXTE}`, color: C.gris, opacity: bande }}>Ordre de grandeur, pas une règle.</div>
      <Point x={x(350) + (x(500) - x(350)) * bande} y={822} r={32} regard={[-0.6, 0.9]} />
    </Scene>
  );
};

const Astuce = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d0 = r.q[0] - r.p[0];
  const presse = entre(f, r.p[0] + Math.round(d0 * 0.26), r.p[0] + Math.round(d0 * 0.58)), neuve = useRessort(r.p[0] + Math.round(d0 * 0.66), LENT), glisse = entre(f, r.p[0] + Math.round(d0 * 0.74), r.q[0] + 8), leger = entre(f, r.p[1], r.q[1]);
  const N = 7, P = 92 - 74 * presse, H = 78 - 62 * presse;
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 240, ...t(96) }}>L’astuce</div>
      <div style={{ position: 'absolute', left: 60, top: 400, ...petit(28) }}>Conversation longue</div>
      <div style={{ position: 'absolute', left: 60, top: 460, width: 400, opacity: 1 - 0.75 * glisse }}>
        {Array.from({ length: N }, (_, i) => <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * P, height: H, borderRadius: 16 - 10 * presse, background: i % 2 ? C.noir : C.blanc, border: `${5 - 3 * presse}px solid ${C.noir}`, boxSizing: 'border-box' }} />)}
      </div>
      <div style={{ position: 'absolute', left: 60 + 500 * glisse, top: 460 + (N * P + 30) * (1 - glisse) + 70 * glisse, width: 400, opacity: entre(presse, 0.5, 1), transform: `scale(${0.96 + 0.04 * presse})` }}>
        <div style={{ background: C.rouge, borderRadius: 18, padding: '26px 30px 30px' }}>
          <div style={{ ...petit(28, C.blanc) }}>Résumé court</div>
          {[88, 70, 80].map((w, i) => <div key={i} style={{ height: 12, borderRadius: 6, background: 'rgba(255,255,255,.75)', width: `${w}%`, marginTop: 16 }} />)}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 560, top: 400, opacity: neuve, ...petit(28, C.noir) }}>Conversation neuve</div>
      <div style={{ position: 'absolute', left: 540, top: 440, width: 440, height: 560, border: `5px dashed ${C.noir}`, borderRadius: 26, opacity: neuve * 0.9, boxSizing: 'border-box' }} />
      <div style={{ position: 'absolute', left: 60, right: 60, top: 1040, opacity: entre(f, r.p[1] - 4, r.p[1] + 8) }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', ...petit(28, C.noir) }}><span>À relire à chaque message</span><span style={{ color: C.rouge }}>l’essentiel</span></div>
        <div style={{ height: 36, marginTop: 12, borderRadius: 8, background: C.filet }}><div style={{ width: `${92 - 80 * leger}%`, height: '100%', borderRadius: 8, background: C.rouge }} /></div>
      </div>
      <Point x={760} y={860} r={46} regard={[-0.5, -0.8]} couleur={C.noir} yeux={neuve > 0.5 ? 1 : 0} />
    </Scene>
  );
};

const Fin = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), part = entre(f, r.p[1] - 4, r.p[1] + 12);
  return (
    <Scene fin={r.fin} sortie={false}>
      <div style={{ opacity: 1 - part }}>
        <Arrive delai={r.p[0]} style={{ position: 'absolute', left: 60, right: 60, top: 250 }}>
          <div style={{ ...petit(32, C.rouge) }}>À garder en tête</div>
          <div style={{ ...t(112), lineHeight: 1.04, marginTop: 26 }}>Ces chiffres dépendent de <span style={{ ...t(112, C.rouge, true) }}>ton outil</span> et de <span style={{ ...t(112, C.rouge, true) }}>ton projet.</span></div>
        </Arrive>
      </div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 420, opacity: part, ...t(130), lineHeight: 1.04 }}>Le signal<br />d’alerte&nbsp;:</div>
      <Point x={900} y={1080} r={50} regard={[-0.8, -0.7]} />
    </Scene>
  );
};

const SCENES = { accroche: Accroche, relit: Relit, jetons: Jetons, mesure: Mesure, astuce: Astuce, fin: Fin };

export const Editorial = ({ m }) => (
  <AbsoluteFill>
    <Fond m={m} />
    <Scenes m={m} table={SCENES} />
    <Sous m={m} police={TEXTE} taille={72} couleur={C.noir} actif={{ fond: C.rouge, texte: C.blanc }} casse="none" rayon={8} haut={1250} />
    <Mention m={m} texte="Mesuré sur notre projet. Chez toi, le résultat peut différer." style={{ font: `500 30px/1.25 ${TEXTE}`, color: C.noir, opacity: 0.6 }} />
  </AbsoluteFill>
);
