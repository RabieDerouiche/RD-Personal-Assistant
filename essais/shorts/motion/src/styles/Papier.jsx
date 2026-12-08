// Style « papier découpé » : fond clair, formes posées avec leur ombre, ton chaleureux. Mascotte : Bip, un petit robot.
// Sujet de la maquette : dix outils testés, zéro installé.
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Wrench, Plug, Boxes, Network, Search, Shield, Bot, Globe, FileCode, Settings, Check, Scale, Coins, MessageCircleQuestion, FolderOpen, ArrowLeftRight, Info } from 'lucide-react';
import { Arrive, DOUX, LENT, POSE, Mention, Scene, Scenes, Sous, cligne, entre, flotte, reperes, useRessort } from '../commun';

const C = { fond: '#F4EBD8', encre: '#22304F', orange: '#EE6B3B', sauge: '#7DB89B', jaune: '#F4C14A', rose: '#F2A49B', blanc: '#FFFBF2', gris: '#8C8672', bleu: '#5B8DEF' };
const TITRE = 'Fraunces', TEXTE = '"DM Sans"';
const ombre = '0 9px 0 rgba(34,48,79,.10), 0 22px 38px rgba(34,48,79,.16)';
const OUTILS = [[Wrench, C.orange], [Plug, C.sauge], [Boxes, C.jaune], [Network, C.rose], [Search, C.bleu], [Shield, C.sauge], [Bot, C.orange], [Globe, C.bleu], [FileCode, C.rose], [Settings, C.jaune]];

const Fond = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.fond }}>
      <div style={{ position: 'absolute', left: -220 + flotte(f, 420, 30), top: 120 + flotte(f, 360, 24, 1), width: 760, height: 760, borderRadius: '46% 54% 60% 40%', background: C.sauge, opacity: 0.16 }} />
      <div style={{ position: 'absolute', right: -260 + flotte(f, 480, 26, 2), top: 900 + flotte(f, 400, 30), width: 820, height: 820, borderRadius: '58% 42% 45% 55%', background: C.rose, opacity: 0.2 }} />
      <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0, opacity: 0.2, mixBlendMode: 'multiply' }}>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .5 0" /></filter>
        <rect width="1080" height="1920" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

// Bip : tête ronde, antenne, deux yeux. Il regarde, s'étonne, sourit ; il guide, il ne fait pas le clown.
export const Bip = ({ x, y, taille = 1, humeur = 'neutre', regard = [0, 0], bras = 'bas', couleur = C.orange }) => {
  const f = useCurrentFrame(), c = cligne(f), dy = flotte(f, 120, 5), [rx, ry] = regard;
  const main = { bas: [[30, 200], [170, 200]], salut: [[30, 200], [186, 120]], pointe: [[6, 150], [170, 200]], hausse: [[14, 150], [186, 150]] }[bras];
  const rayon = humeur === 'surpris' ? 13 : 11;
  return (
    <svg width={200 * taille} height={250 * taille} viewBox="0 0 200 250" style={{ position: 'absolute', left: x - 100 * taille, top: y - 250 * taille + dy, overflow: 'visible', filter: 'drop-shadow(0 10px 0 rgba(34,48,79,.12))' }}>
      <line x1="100" y1="32" x2={100 + flotte(f, 90, 4)} y2="10" stroke={C.encre} strokeWidth="6" strokeLinecap="round" />
      <circle cx={100 + flotte(f, 90, 4)} cy="9" r="9" fill={C.jaune} />
      <line x1="58" y1="172" x2={main[0][0]} y2={main[0][1]} stroke={C.encre} strokeWidth="11" strokeLinecap="round" />
      <line x1="142" y1="172" x2={main[1][0]} y2={main[1][1]} stroke={C.encre} strokeWidth="11" strokeLinecap="round" />
      <rect x="60" y="212" width="30" height="20" rx="9" fill={C.encre} /><rect x="110" y="212" width="30" height="20" rx="9" fill={C.encre} />
      <rect x="54" y="146" width="92" height="72" rx="24" fill={C.sauge} /><circle cx="100" cy="182" r="13" fill={C.blanc} opacity=".9" /><circle cx="100" cy="182" r="6" fill={C.jaune} />
      <rect x="28" y="30" width="144" height="112" rx="38" fill={couleur} />
      <rect x="44" y="48" width="112" height="74" rx="26" fill={C.blanc} />
      {humeur === 'content' ? (
        <g fill="none" stroke={C.encre} strokeWidth="6" strokeLinecap="round"><path d="M66 84 q12 -14 24 0" /><path d="M110 84 q12 -14 24 0" /></g>
      ) : (
        <g fill={C.encre}><ellipse cx={78 + rx * 5} cy={80 + ry * 4} rx={rayon} ry={rayon * c} /><ellipse cx={122 + rx * 5} cy={80 + ry * 4} rx={rayon} ry={rayon * c} /><circle cx={82 + rx * 5} cy={76 + ry * 4} r="3" fill={C.blanc} opacity={c} /><circle cx={126 + rx * 5} cy={76 + ry * 4} r="3" fill={C.blanc} opacity={c} /></g>
      )}
      <circle cx="60" cy="100" r="8" fill={C.rose} opacity=".7" /><circle cx="140" cy="100" r="8" fill={C.rose} opacity=".7" />
      {humeur === 'surpris' ? <ellipse cx="100" cy="104" rx="7" ry="8" fill={C.encre} /> : <path d={humeur === 'content' ? 'M84 100 q16 16 32 0' : humeur === 'doute' ? 'M88 106 q12 -6 24 0' : 'M88 102 q12 8 24 0'} fill="none" stroke={C.encre} strokeWidth="5" strokeLinecap="round" />}
    </svg>
  );
};

const Tuile = ({ x, y, i, taille = 170, etat = 0, coche = 0, rot = 0, echelle = 1, opacite = 1 }) => {
  const [Icone, couleur] = OUTILS[i % 10];
  // etat 0 → 1 : la tuile pâlit (non retenue). coche 0 → 1 : le petit « testé » se pose dans le coin.
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: taille, height: taille, borderRadius: taille * 0.2, background: couleur, boxShadow: ombre, transform: `rotate(${rot}deg) scale(${echelle})`, opacity: opacite, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: `saturate(${1 - 0.85 * etat})` }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: taille * 0.2, background: C.fond, opacity: 0.55 * etat }} />
      <Icone size={taille * 0.48} color={C.encre} strokeWidth={2.2} style={{ opacity: 1 - 0.45 * etat, position: 'relative' }} />
      <div style={{ position: 'absolute', right: -taille * 0.08, top: -taille * 0.08, width: taille * 0.34, height: taille * 0.34, borderRadius: '50%', background: C.encre, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${coche})`, boxShadow: '0 4px 0 rgba(34,48,79,.2)' }}><Check size={taille * 0.22} color={C.blanc} strokeWidth={3.4} /></div>
    </div>
  );
};

const Pastille = ({ children, couleur = C.encre, texte = C.blanc, taille = 34, style }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, padding: `${taille * 0.36}px ${taille * 0.8}px`, borderRadius: 999, background: couleur, color: texte, font: `700 ${taille}px/1 ${TEXTE}`, letterSpacing: '.04em', textTransform: 'uppercase', boxShadow: ombre, whiteSpace: 'nowrap', ...style }}>{children}</div>
);
const Carte = ({ style, children, rot = 0 }) => <div style={{ position: 'absolute', background: C.blanc, borderRadius: 32, boxShadow: ombre, transform: `rotate(${rot}deg)`, ...style }}>{children}</div>;
const titre = (taille, couleur = C.encre) => ({ font: `900 ${taille}px/1 ${TITRE}`, color: couleur, letterSpacing: '-.02em' });

const GX = 71, GY = 326, PAS = 192;
const Accroche = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const moitie = r.p[0] + Math.round((r.q[0] - r.p[0]) * 0.56); // « Zéro installé » commence un peu après la moitié de la phrase
  const zero = useRessort(moitie + 6, DOUX), bip = useRessort(r.p[1] - 4, LENT);
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 226, textAlign: 'center' }}><Pastille couleur={C.encre}>On a testé pour toi</Pastille></div>
      {OUTILS.map((_, i) => {
        const coche = entre(f, r.p[0] + 4 + i * 4, r.p[0] + 16 + i * 4), pale = entre(f, moitie + i * 3, moitie + 18 + i * 3);
        return <Tuile key={i} i={i} x={GX + (i % 5) * PAS} y={GY + Math.floor(i / 5) * PAS} coche={coche} etat={pale} rot={[-3, 2, -1, 3, -2, 2, -3, 1, -2, 3][i] * (1 - pale * 0.6)} />;
      })}
      <Carte style={{ left: 70, top: 735, width: 450, height: 280, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }} rot={-2}>
        <div style={titre(170)}>10</div><div style={{ font: `700 44px ${TEXTE}`, color: C.gris, marginTop: 6 }}>testés</div>
      </Carte>
      <Carte style={{ left: 560, top: 735, width: 450, height: 280, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: interpolate(zero, [0, 1], [0, 1]) > 0.5 ? C.orange : C.blanc }} rot={2 + (1 - zero) * 2}>
        <div style={{ ...titre(170, zero > 0.5 ? C.blanc : C.encre), transform: `scale(${0.9 + 0.1 * zero})` }}>0</div><div style={{ font: `700 44px ${TEXTE}`, color: zero > 0.5 ? C.blanc : C.gris, marginTop: 6 }}>installé</div>
      </Carte>
      <Bip x={175} y={1250 + (1 - bip) * 40} taille={0.9} humeur={f > r.p[1] ? 'content' : 'neutre'} bras={f > r.p[1] + 8 ? 'salut' : 'bas'} />
    </Scene>
  );
};

const Contexte = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const duree = r.q[0] - r.p[0], promesses = ['plus rapide', 'moins cher', 'plus malin'];
  const dossier = useRessort(r.p[1] - 6, LENT), n = Math.round(entre(f, r.p[1] + 8, r.q[1] - 4, 0, 10, (t) => t));
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 70, right: 70, top: 236, ...titre(96), textAlign: 'center', lineHeight: 1.05 }}>Chaque semaine,<br /><span style={{ color: C.orange, fontStyle: 'italic' }}>un nouvel outil</span></div>
      {promesses.map((p, i) => {
        const d = r.p[0] + 14 + Math.round(i * duree * 0.26), a = useRessort(d, POSE), part = entre(f, r.p[1] + i * 5, r.p[1] + 26 + i * 5);
        const x0 = 60 + i * 340, x = x0 + part * (400 - x0), y = 500 + (1 - a) * 110 + part * 330, e = 1 - part * 0.6;
        return (
          <React.Fragment key={i}>
            <div style={{ position: 'absolute', left: x, top: y, width: 280, height: 280, opacity: Math.min(1, a * 1.6) * (1 - entre(f, r.p[1] + 14 + i * 5, r.p[1] + 26 + i * 5)), transform: `scale(${e})` }}>
              <Tuile i={[6, 2, 4][i]} x={0} y={0} taille={280} rot={[-3, 2, -2][i] + flotte(f, 200, 1.2, i)} />
            </div>
            <div style={{ position: 'absolute', left: x0 - 20, width: 320, top: 830, textAlign: 'center', opacity: entre(f, d + 14, d + 26) * (1 - entre(f, r.p[1] - 4, r.p[1] + 8)) }}><Pastille couleur={C.blanc} texte={C.encre} taille={32}>« {p} »</Pastille></div>
          </React.Fragment>
        );
      })}
      <div style={{ position: 'absolute', left: 150, top: 700 + (1 - dossier) * 160, width: 780, opacity: Math.min(1, dossier * 1.5) }}>
        <div style={{ height: 340, borderRadius: 34, background: C.jaune, boxShadow: ombre, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, font: `700 50px ${TEXTE}`, color: C.encre }}><FolderOpen size={62} color={C.encre} /> notre vrai projet</div>
          <div style={{ display: 'flex', gap: 12 }}>{Array.from({ length: 10 }, (_, i) => <div key={i} style={{ width: 50, height: 50, borderRadius: 15, background: i < n ? C.encre : 'rgba(34,48,79,.16)' }} />)}</div>
          <div style={{ font: `900 72px ${TITRE}`, color: C.encre }}>{n} essayé{n > 1 ? 's' : ''}</div>
        </div>
      </div>
      <Bip x={175} y={1250} taille={0.9} regard={[0.8, -0.8]} />
    </Scene>
  );
};

const Mesure = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const h = (d) => entre(f, d, d + 40), a = h(r.p[1] + 4), b = h(r.p[1] + 26), plus = useRessort(r.p[1] + 62, DOUX);
  const Barre = ({ x, haut, couleur, nom, t }) => (
    <div style={{ position: 'absolute', left: x, top: 420, width: 260, height: 580 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, height: haut * t, borderRadius: '26px 26px 8px 8px', background: couleur, boxShadow: ombre }} />
      <div style={{ position: 'absolute', left: -30, right: -30, bottom: 0, textAlign: 'center', font: `700 40px ${TEXTE}`, color: C.encre }}>{nom}</div>
    </div>
  );
  return (
    <Scene fin={r.fin}>
      <Arrive delai={r.p[0]} style={{ position: 'absolute', left: 70, right: 70, top: 240, display: 'flex', alignItems: 'center', gap: 26 }}>
        <div style={{ position: 'relative', width: 150, height: 150, flex: 'none' }}><Tuile i={6} x={0} y={0} taille={150} rot={-3} /></div>
        <div><div style={{ font: `700 36px ${TEXTE}`, color: C.gris, textTransform: 'uppercase', letterSpacing: '.06em' }}>La promesse</div><div style={{ ...titre(78), lineHeight: 1.05 }}>une facture<br />plus légère</div></div>
      </Arrive>
      <div style={{ position: 'absolute', left: 70, right: 330, top: 930, height: 6, borderRadius: 3, background: C.encre, opacity: entre(f, r.p[1] - 6, r.p[1] + 6) * 0.25 }} />
      <Barre x={100} haut={380} couleur={C.sauge} nom="sans l’outil" t={a} />
      <Barre x={430} haut={426} couleur={C.orange} nom="avec l’outil" t={b} />
      <div style={{ position: 'absolute', left: 735, top: 540, transform: `scale(${plus}) rotate(${6 - 6 * plus}deg)`, transformOrigin: 'left center' }}>
        <div style={{ ...titre(100, C.orange), whiteSpace: 'nowrap' }}>+10&nbsp;%</div>
        <div style={{ font: `700 38px/1.2 ${TEXTE}`, color: C.encre, marginTop: 8, width: 290 }}>environ,<br />chez nous</div>
      </div>
      <Arrive delai={r.p[1] + 30} style={{ position: 'absolute', left: 300, right: 0, top: 1110, textAlign: 'center' }}><Pastille couleur={C.blanc} texte={C.encre} taille={34}><MessageCircleQuestion size={38} /> 3 questions, avec et sans</Pastille></Arrive>
      <Bip x={160} y={1250} taille={0.78} humeur={f > r.p[1] + 60 ? 'surpris' : 'neutre'} regard={[0.9, -0.7]} />
    </Scene>
  );
};

const Astuce = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const deux = entre(f, r.p[0] + Math.round((r.q[0] - r.p[0]) * 0.55), r.q[0] + 4), d1 = (r.q[1] - r.p[1]);
  const Question = ({ x, o = 1 }) => (
    <Carte style={{ left: x - 215, top: 350, width: 430, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, opacity: o }}>
      <MessageCircleQuestion size={92} color={C.orange} strokeWidth={2.2} /><div style={{ font: `700 42px/1.1 ${TEXTE}`, color: C.encre }}>la même<br />question</div>
    </Carte>
  );
  const Colonne = ({ x, nom, couleur, cout, delai }) => (
    <div style={{ position: 'absolute', left: x - 225, top: 580, width: 450 }}>
      <Arrive delai={delai} style={{ textAlign: 'center' }}><Pastille couleur={couleur} texte={C.encre} taille={36}>{nom}</Pastille></Arrive>
      <Arrive delai={r.p[1] + Math.round(d1 * 0.52)} style={{ marginTop: 26 }}>
        <div style={{ background: C.blanc, borderRadius: 26, boxShadow: ombre, padding: '28px 30px', display: 'flex', alignItems: 'center', gap: 16, font: `700 40px ${TEXTE}`, color: C.encre, whiteSpace: 'nowrap' }}><Coins size={52} color={C.jaune} strokeWidth={2.4} /> le coût <div style={{ flex: 1, height: 18, borderRadius: 9, background: 'rgba(34,48,79,.12)' }}><div style={{ width: `${cout * entre(f, r.p[1] + Math.round(d1 * 0.56), r.p[1] + Math.round(d1 * 0.56) + 30)}%`, height: '100%', borderRadius: 9, background: couleur }} /></div></div>
      </Arrive>
      <Arrive delai={r.p[1] + Math.round(d1 * 0.78)} style={{ marginTop: 22 }}>
        <div style={{ background: C.blanc, borderRadius: 26, boxShadow: ombre, padding: '28px 30px', font: `700 40px ${TEXTE}`, color: C.encre }}>la réponse{[92, 78, 60].map((w, i) => <div key={i} style={{ height: 18, borderRadius: 9, background: 'rgba(34,48,79,.14)', width: `${w}%`, marginTop: 18 }} />)}</div>
      </Arrive>
    </div>
  );
  return (
    <Scene fin={r.fin}>
      <Arrive delai={r.p[0] - 2} style={{ position: 'absolute', left: 0, right: 0, top: 226, textAlign: 'center' }}><Pastille couleur={C.jaune} texte={C.encre} taille={46}>L’astuce</Pastille></Arrive>
      <Arrive delai={r.p[0] + 12} style={{ position: 'absolute', inset: 0 }}>
        <Question x={540 - 250 * deux} /><Question x={540 + 250 * deux} o={deux > 0.02 ? 1 : 0} />
      </Arrive>
      <Colonne x={285} nom="avec l’outil" couleur={C.orange} cout={78} delai={r.p[1] + 2} />
      <Colonne x={795} nom="sans" couleur={C.sauge} cout={70} delai={r.p[1] + Math.round(d1 * 0.24)} />
      <Arrive delai={r.p[1] + Math.round(d1 * 0.5)} config={DOUX} style={{ position: 'absolute', left: 492, top: 566, width: 96, height: 96, borderRadius: '50%', background: C.encre, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: ombre }}><Scale size={54} color={C.blanc} /></Arrive>
      <Bip x={540} y={1250} taille={0.72} humeur="content" bras="hausse" />
    </Scene>
  );
};

const Fin = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const d0 = r.q[0] - r.p[0], chezToi = r.p[0] + Math.round(d0 * 0.66), part = entre(f, r.p[1] - 4, r.p[1] + 14);
  return (
    <Scene fin={r.fin} sortie={false}>
      <div style={{ opacity: 1 - part, transform: `translateY(${-40 * part}px)` }}>
        <Arrive delai={r.p[0]} style={{ position: 'absolute', left: 70, right: 70, top: 260 }}>
          <div style={{ background: C.blanc, borderRadius: 40, boxShadow: ombre, padding: '54px 56px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, font: `700 32px ${TEXTE}`, color: C.gris, textTransform: 'uppercase', letterSpacing: '.06em' }}><Info size={36} /> À garder en tête</div>
            <div style={{ ...titre(108), lineHeight: 1.08, marginTop: 22 }}>Notre projet.<br />Notre mesure.</div>
          </div>
        </Arrive>
        <Arrive delai={chezToi} style={{ position: 'absolute', left: 70, right: 70, top: 730 }}>
          <div style={{ background: C.encre, borderRadius: 40, boxShadow: ombre, padding: '46px 56px', display: 'flex', alignItems: 'center', gap: 30 }}>
            <ArrowLeftRight size={96} color={C.jaune} strokeWidth={2.2} style={{ flex: 'none' }} />
            <div style={{ font: `900 72px/1.08 ${TITRE}`, color: C.blanc }}>Chez toi, ça peut être <span style={{ color: C.jaune, fontStyle: 'italic' }}>l’inverse.</span></div>
          </div>
        </Arrive>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', opacity: part, ...titre(150), transform: `scale(${0.92 + 0.08 * part})` }}>Le score<br /><span style={{ color: C.orange, fontStyle: 'italic' }}>reste…</span></div>
      <Bip x={175} y={1250} taille={0.9} bras={f < r.p[1] ? 'hausse' : 'bas'} humeur={f < r.p[1] ? 'doute' : 'neutre'} regard={[0.8, -0.7]} />
    </Scene>
  );
};

const SCENES = { accroche: Accroche, contexte: Contexte, mesure: Mesure, astuce: Astuce, fin: Fin };

export const Papier = ({ m }) => (
  <AbsoluteFill>
    <Fond />
    <Scenes m={m} table={SCENES} />
    <Sous m={m} police={TEXTE} taille={74} couleur={C.encre} actif={{ fond: C.encre, texte: C.blanc }} casse="none" rayon={18} />
    <Mention m={m} style={{ font: `500 30px/1.25 ${TEXTE}`, color: C.encre, opacity: undefined }} texte="Mesuré sur notre projet. Chez toi, le résultat peut différer." />
  </AbsoluteFill>
);
