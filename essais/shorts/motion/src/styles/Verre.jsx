// Style « verre » : fond sombre aux lueurs colorées, cartes translucides, jauge circulaire, chiffres ronds.
// Mascottes : les Orbes, de petits agents lumineux (ce sont eux, les personnages du sujet).
// Sujet : plusieurs agents à la fois vident la limite d'usage.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { BookOpen, Clock3 } from 'lucide-react';
import { Arrive, DOUX, LENT, Mention, Scene, Scenes, Sous, cligne, entre, flotte, reperes, useRessort } from '../commun';

const C = { nuit: '#0D0A2A', violet: '#7B5CFF', turquoise: '#19D3C5', rose: '#FF5CA8', jaune: '#FFD166', blanc: '#F4F2FF', gris: '#A9A6CC', rouge: '#FF5470' };
const TITRE = 'Rubik', TEXTE = 'Inter', AGENTS = [C.violet, C.rose, C.jaune, C.turquoise];
const t = (taille, couleur = C.blanc) => ({ font: `800 ${taille}px/1.04 ${TITRE}`, color: couleur, letterSpacing: '-.01em' });
const verre = { background: 'rgba(255,255,255,.08)', border: '2px solid rgba(255,255,255,.2)', borderRadius: 34, boxShadow: 'inset 0 2px 0 rgba(255,255,255,.14), 0 24px 60px rgba(0,0,0,.35)' };
const Pilule = ({ children, couleur = C.turquoise }) => <div style={{ display: 'inline-block', padding: '14px 28px', borderRadius: 999, background: 'rgba(255,255,255,.1)', border: `2px solid ${couleur}`, font: `700 32px ${TEXTE}`, color: C.blanc, letterSpacing: '.08em', textTransform: 'uppercase' }}>{children}</div>;

const Fond = () => {
  const f = useCurrentFrame(), l = (x, y, c, r) => `radial-gradient(${r}px ${r}px at ${x}px ${y}px, ${c}, transparent 70%)`;
  return <AbsoluteFill style={{ background: [l(180 + flotte(f, 520, 120), 380 + flotte(f, 610, 90, 1), 'rgba(123,92,255,.55)', 620), l(900 + flotte(f, 570, 110, 2), 900 + flotte(f, 490, 120), 'rgba(25,211,197,.34)', 640), l(420 + flotte(f, 660, 140, 3), 1500 + flotte(f, 540, 80), 'rgba(255,92,168,.3)', 700), C.nuit].join(', ') }} />;
};

// Un Orbe : un agent. actif 1 = éveillé et lumineux ; 0 = éteint, les yeux fermés.
export const Orbe = ({ x, y, r = 62, couleur = C.violet, actif = 1, regard = [0, 0], phase = 0 }) => {
  const f = useCurrentFrame(), c = cligne(f, 100, phase * 23), [rx, ry] = regard, coul = actif > 0.5 ? couleur : '#5A5878';
  return (
    <svg width={r * 3} height={r * 3} viewBox="-90 -90 180 180" style={{ position: 'absolute', left: x - r * 1.5, top: y - r * 1.5 + flotte(f, 120, 5 * actif, phase), overflow: 'visible', filter: actif > 0.5 ? `drop-shadow(0 0 ${26 * actif}px ${couleur})` : 'none' }}>
      <defs><radialGradient id={'o' + coul.slice(1)} cx="35%" cy="30%"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset=".35" stopColor={coul} /><stop offset="1" stopColor={coul} stopOpacity=".75" /></radialGradient></defs>
      <circle r="60" fill={`url(#o${coul.slice(1)})`} />
      {actif > 0.5 ? (
        <g fill={C.nuit}><ellipse cx={-18 + rx * 8} cy={-2 + ry * 7} rx="8" ry={12 * c} /><ellipse cx={18 + rx * 8} cy={-2 + ry * 7} rx="8" ry={12 * c} /></g>
      ) : (
        <g stroke="#2A2845" strokeWidth="6" strokeLinecap="round"><line x1="-27" y1="2" x2="-10" y2="2" /><line x1="10" y1="2" x2="27" y2="2" /></g>
      )}
    </svg>
  );
};

// La jauge : un anneau qui se vide. Turquoise quand elle est pleine, rouge quand elle est presque vide.
const Jauge = ({ x, y, r = 220, v = 1, nom = 'limite d’usage' }) => {
  const tour = 2 * Math.PI * r, coul = v > 0.5 ? C.turquoise : v > 0.2 ? C.jaune : C.rouge, ep = r * 0.17;
  return (
    <div style={{ position: 'absolute', left: x - r - ep, top: y - r - ep, width: (r + ep) * 2, height: (r + ep) * 2 }}>
      <svg width={(r + ep) * 2} height={(r + ep) * 2} viewBox={`${-r - ep} ${-r - ep} ${(r + ep) * 2} ${(r + ep) * 2}`} style={{ filter: `drop-shadow(0 0 30px ${coul}88)` }}>
        <circle r={r} fill="rgba(13,10,42,.55)" stroke="rgba(255,255,255,.12)" strokeWidth={ep} />
        <circle r={r} fill="none" stroke={coul} strokeWidth={ep} strokeLinecap="round" strokeDasharray={`${tour * Math.max(0.002, v)} ${tour}`} transform="rotate(-90)" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...t(r * 0.5, v > 0.2 ? C.blanc : C.rouge) }}>{Math.round(v * 100)}&nbsp;%</div>
        <div style={{ font: `700 ${Math.max(24, r * 0.13)}px ${TEXTE}`, color: C.gris, textTransform: 'uppercase', letterSpacing: '.08em', marginTop: 6 }}>{nom}</div>
      </div>
    </div>
  );
};

// Un filet de points qui coule de la jauge vers un agent.
const Flux = ({ de, vers, couleur, debit = 1, n = 5 }) => {
  const f = useCurrentFrame();
  return <>{Array.from({ length: n }, (_, i) => { const k = ((f * 0.02 * debit + i / n) % 1), x = de[0] + (vers[0] - de[0]) * k, y = de[1] + (vers[1] - de[1]) * k; return <div key={i} style={{ position: 'absolute', left: x - 9, top: y - 9, width: 18, height: 18, borderRadius: '50%', background: couleur, opacity: debit > 0 ? Math.sin(k * Math.PI) : 0, boxShadow: `0 0 16px ${couleur}` }} />; })}</>;
};
const autour = (cx, cy, rayon, i, f, n = 4) => { const a = (i / n) * Math.PI * 2 - Math.PI / 4 + f * 0.004; return [cx + Math.cos(a) * rayon, cy + Math.sin(a) * rayon * 0.92]; };

const Accroche = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0];
  const v = entre(f, r.p[0] + 12, r.p[0] + Math.round(d * 0.72), 1, 0, (x) => x * x * (3 - 2 * x)), vide = v < 0.02, stop = useRessort(r.p[0] + Math.round(d * 0.74), DOUX);
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 236, textAlign: 'center', whiteSpace: 'nowrap', ...t(70) }}>4 agents <span style={{ color: C.turquoise }}>en même temps</span></div>
      {AGENTS.map((c, i) => { const p = autour(540, 770, 340, i, f); return <Flux key={i} de={[540, 770]} vers={p} couleur={c} debit={vide ? 0 : 1.4} />; })}
      <Jauge x={540} y={770} r={190} v={v} />
      {AGENTS.map((c, i) => { const p = autour(540, 770, 340, i, f); return <Orbe key={i} x={p[0]} y={p[1]} couleur={c} actif={vide ? 0 : 1} phase={i} regard={[(540 - p[0]) / 400, (770 - p[1]) / 400]} />; })}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1150, textAlign: 'center', transform: `scale(${stop})` }}><Pilule couleur={C.rouge}>limite atteinte</Pilule></div>
    </Scene>
  );
};

const JaugeScene = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0], m1 = r.p[0] + Math.round(d * 0.5), m2 = r.p[0] + Math.round(d * 0.66);
  const v = f < m2 ? entre(f, r.p[0] + 10, m1, 1, 0.22) : entre(f, m2, r.q[0] + 6, 0.22, 1), recharge = entre(f, m2 - 6, m2 + 8);
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 236, textAlign: 'center', ...t(84) }}>Ton abonnement IA,<br /><span style={{ color: C.turquoise }}>c’est une jauge</span></div>
      <Jauge x={540} y={760} r={230} v={v} />
      <div style={{ position: 'absolute', left: 60, right: 60, top: 1070, display: 'flex', justifyContent: 'center', opacity: recharge, transform: `translateY(${(1 - recharge) * 24}px)` }}>
        <div style={{ ...verre, padding: '22px 34px', display: 'flex', alignItems: 'center', gap: 18, font: `700 42px ${TEXTE}`, color: C.blanc }}><Clock3 size={52} color={C.turquoise} style={{ transform: `rotate(${f * 4}deg)` }} /> elle se recharge après quelques heures</div>
      </div>
    </Scene>
  );
};

const Soif = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d0 = r.q[0] - r.p[0], d1 = r.q[1] - r.p[1];
  const pas = Math.round((d0 + 20) / 4), n = Math.min(4, 1 + Math.floor(Math.max(0, f - r.p[0]) / pas));
  let v = 1; for (let k = 1; k <= 4; k++) v -= entre(f, r.p[0] + (k - 1) * pas, r.q[1], 0, 0.2 + k * 0.02, (x) => x) * (k <= n ? 1 : 0);
  v = Math.max(0.06, v);
  const Barre = ({ y, nom, cible, couleur, delai, mot }) => { const a = entre(f, delai, delai + 46); return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: y, opacity: entre(f, delai - 8, delai + 4) }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', font: `700 36px ${TEXTE}`, color: C.blanc }}><span>{nom}</span><span style={{ color: couleur }}>{mot}</span></div>
      <div style={{ height: 40, marginTop: 12, borderRadius: 20, background: 'rgba(255,255,255,.12)' }}><div style={{ width: `${cible * a * 100}%`, height: '100%', borderRadius: 20, background: couleur, boxShadow: `0 0 26px ${couleur}99` }} /></div>
    </div>); };
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 236, textAlign: 'center', whiteSpace: 'nowrap', ...t(64) }}>Tous puisent dans <span style={{ color: C.turquoise }}>la même</span></div>
      {AGENTS.map((c, i) => (i < n ? <Flux key={i} de={[540, 530]} vers={[165 + i * 250, 860]} couleur={c} debit={1 + n * 0.25} /> : null))}
      <Jauge x={540} y={530} r={150} v={v} />
      {AGENTS.map((c, i) => { const a = useRessort(r.p[0] + i * pas, LENT); return <div key={i} style={{ opacity: Math.min(1, a * 1.6), transform: `translateY(${(1 - a) * 40}px)` }}><Orbe x={165 + i * 250} y={860} r={56} couleur={c} phase={i} regard={[(540 - 165 - i * 250) / 500, -0.8]} /></div>; })}
      <Barre y={970} nom="Vitesse du travail" cible={0.4} couleur={C.violet} delai={r.p[1] + 4} mot="un peu plus" />
      <Barre y={1080} nom="Descente de la jauge" cible={0.94} couleur={C.rouge} delai={r.p[1] + Math.round(d1 * 0.5)} mot="beaucoup plus" />
    </Scene>
  );
};

const Coupe = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0], m = r.p[0] + Math.round(d * 0.46);
  const arrive = useRessort(m, LENT), eteint = f > m + Math.round(d * 0.26);
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 236, textAlign: 'center', ...t(84) }}>Tout s’est arrêté<br /><span style={{ color: C.rouge }}>d’un coup</span></div>
      <Jauge x={540} y={640} r={150} v={0} />
      {AGENTS.map((c, i) => <Orbe key={i} x={165 + i * 250} y={900} r={56} couleur={c} actif={0} phase={i} />)}
      <div style={{ position: 'absolute', left: 60, right: 60, top: 990, opacity: Math.min(1, arrive * 1.5), transform: `translateX(${(1 - arrive) * 120}px)` }}>
        <div style={{ ...verre, borderColor: eteint ? 'rgba(255,84,112,.6)' : verre.border.split(' ').pop(), height: 170, position: 'relative' }}>
          <div style={{ position: 'absolute', left: 190, top: 34, font: `700 44px/1.15 ${TEXTE}`, color: C.blanc }}>l’assistant du quotidien<br /><span style={{ color: eteint ? C.rouge : C.gris }}>{eteint ? 'coupé lui aussi' : 'il n’avait rien demandé'}</span></div>
        </div>
      </div>
      <div style={{ opacity: Math.min(1, arrive * 1.5), transform: `translateX(${(1 - arrive) * 120}px)` }}><Orbe x={155} y={1075} r={50} couleur="#FFFFFF" actif={eteint ? 0 : 1} regard={[0.6, -0.7]} /></div>
    </Scene>
  );
};

const Regle = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d1 = r.q[1] - r.p[1];
  const petit = useRessort(r.p[1] + 2, LENT), livre = entre(f, r.p[1] + Math.round(d1 * 0.12), r.p[1] + Math.round(d1 * 0.5)), v = entre(f, 0, r.fin, 0.92, 0.78, (x) => x);
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 232, textAlign: 'center' }}><Pilule>Notre règle depuis</Pilule></div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 320, textAlign: 'center', ...t(88) }}>Un seul agent <span style={{ color: C.turquoise }}>à la fois</span></div>
      <Flux de={[300, 660]} vers={[760, 620]} couleur={C.violet} debit={1} />
      <Jauge x={300} y={660} r={150} v={v} />
      <Orbe x={770} y={620} r={78} couleur={C.violet} regard={[-0.8, 0.1]} />
      {[C.rose, C.jaune, C.turquoise].map((c, i) => <div key={i} style={{ opacity: 0.5 }}><Orbe x={690 + i * 96} y={800} r={30} couleur={c} actif={0} phase={i} /></div>)}
      <div style={{ position: 'absolute', left: 600, top: 846, width: 380, textAlign: 'center', font: `700 30px ${TEXTE}`, color: C.gris, textTransform: 'uppercase', letterSpacing: '.08em' }}>les autres attendent</div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 950, opacity: Math.min(1, petit * 1.5), transform: `translateY(${(1 - petit) * 40}px)` }}>
        <div style={{ ...verre, height: 190, position: 'relative' }}>
          <div style={{ position: 'absolute', left: 40 + 110 * livre, top: 50, opacity: 1 - entre(livre, 0.8, 1) }}><BookOpen size={84} color={C.jaune} strokeWidth={2} /></div>
          <div style={{ position: 'absolute', left: 330, top: 38, font: `700 44px/1.15 ${TEXTE}`, color: C.blanc }}>la lecture lourde<br /><span style={{ color: C.turquoise }}>→ un modèle plus petit</span></div>
        </div>
      </div>
      <div style={{ opacity: Math.min(1, petit * 1.5), transform: `translateY(${(1 - petit) * 40}px)` }}><Orbe x={270} y={1045} r={40} couleur={C.turquoise} regard={[-0.6, 0]} /></div>
    </Scene>
  );
};

const Fin = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0], part = entre(f, r.p[1] - 6, r.p[1] + 12), piege = entre(f, r.p[0] + Math.round(d * 0.56), r.p[0] + Math.round(d * 0.56) + 14);
  return (
    <Scene fin={r.fin} sortie={false}>
      <div style={{ opacity: 1 - part }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 232, textAlign: 'center' }}><Pilule>À garder en tête</Pilule></div>
        <Arrive delai={r.p[0]} style={{ position: 'absolute', left: 60, right: 60, top: 340, ...verre, padding: '46px 48px' }}><div style={{ ...t(76) }}>Ta limite dépend de <span style={{ color: C.turquoise }}>ton abonnement.</span></div></Arrive>
        <div style={{ position: 'absolute', left: 60, right: 60, top: 720, ...verre, borderColor: 'rgba(255,209,102,.55)', padding: '46px 48px', opacity: piege, transform: `translateY(${(1 - piege) * 30}px)` }}><div style={{ ...t(76) }}>Le piège, lui, <span style={{ color: C.jaune }}>est le même.</span></div></div>
      </div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 560, textAlign: 'center', opacity: part * (1 - entre(f, r.fin - 16, r.fin - 6)), ...t(110) }}>Il commence<br />toujours pareil…</div>
    </Scene>
  );
};

const SCENES = { accroche: Accroche, jauge: JaugeScene, soif: Soif, coupe: Coupe, regle: Regle, fin: Fin };

export const Verre = ({ m }) => (
  <AbsoluteFill>
    <Fond />
    <Scenes m={m} table={SCENES} />
    <Sous m={m} police={TITRE} graisse={800} taille={78} couleur={C.blanc} ombre="0 4px 24px rgba(13,10,42,.9)" actif={{ fond: C.blanc, texte: C.nuit }} casse="none" rayon={22} haut={1240} />
    <Mention m={m} texte="Vécu sur notre projet. Chez toi, le résultat peut différer." style={{ font: `500 30px/1.25 ${TEXTE}`, color: C.gris, opacity: 0.95 }} />
  </AbsoluteFill>
);
