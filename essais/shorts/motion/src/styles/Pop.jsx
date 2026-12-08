// Style « aplats vifs » : une couleur pleine par scène, contours noirs épais, ombres dures, gros titres ronds.
// Mascotte : Page, la feuille d'instructions elle-même (elle grossit, puis s'allège). Sujet : le fichier d'instructions.
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { RefreshCw, Check, FileText, Table2, ArrowRight } from 'lucide-react';
import { Arrive, DOUX, LENT, POSE, Mention, Scene, Scenes, Sous, borne, cligne, entre, flotte, reperes, useRessort } from '../commun';

const C = { noir: '#111111', blanc: '#FFFFFF', bleu: '#2B4BFF', jaune: '#FFD60A', rose: '#FF4D8D', vert: '#12D18E', violet: '#7A3CFF', creme: '#FFF6E0' };
const FONDS = { accroche: C.bleu, cest: C.jaune, gros: C.rose, astuce: C.vert, resultat: C.violet, fin: C.bleu };
const TITRE = '"Lilita One"', TEXTE = 'Rubik';
const bord = `7px solid ${C.noir}`, dure = (n = 12) => `${n}px ${n}px 0 ${C.noir}`;
const t = (taille, couleur = C.blanc) => ({ font: `400 ${taille}px/1 ${TITRE}`, color: couleur, WebkitTextStroke: couleur === C.blanc ? `${Math.max(6, taille * 0.09)}px ${C.noir}` : undefined, paintOrder: 'stroke fill', letterSpacing: '.01em' });
const Etiquette = ({ children, couleur = C.jaune, taille = 40, rot = -3, style }) => <div style={{ display: 'inline-block', padding: `${taille * 0.3}px ${taille * 0.6}px`, background: couleur, border: bord, borderRadius: taille * 0.4, boxShadow: dure(8), font: `400 ${taille}px/1 ${TITRE}`, color: C.noir, transform: `rotate(${rot}deg)`, whiteSpace: 'nowrap', ...style }}>{children}</div>;

// Le fond change de couleur par un grand volet lent ; des points de trame dérivent doucement.
const Fond = ({ m }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: FONDS[m.scenes[0].nom] }}>
      {m.scenes.map((s, i) => { const de = Math.round(s.t0 * m.ips), a = entre(f, de - 2, de + 20); return i ? <AbsoluteFill key={i} style={{ background: FONDS[s.nom], clipPath: `circle(${a * 140}% at 50% 62%)` }} /> : null; })}
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(rgba(17,17,17,.13) 5px, transparent 6px)`, backgroundSize: '46px 46px', backgroundPosition: `${f * 0.25}px ${f * 0.18}px`, maskImage: 'linear-gradient(180deg, transparent 35%, #000 100%)', WebkitMaskImage: 'linear-gradient(180deg, transparent 35%, #000 100%)' }} />
    </AbsoluteFill>
  );
};

// Page : la feuille. lignes = nombre de lignes écrites ; visage en haut ; elle respire.
export const Page = ({ x, y, largeur = 420, lignes = 8, pas = 54, visage = true, humeur = 'neutre', regard = [0, 0], surligne = 0, rot = 0, couleur = C.blanc, opacite = 1, balai = -1 }) => {
  const f = useCurrentFrame(), c = cligne(f, 110), tete = visage ? 150 : 40, haut = tete + lignes * pas + 34, [rx, ry] = regard;
  return (
    <div style={{ position: 'absolute', left: x - largeur / 2, top: y, width: largeur, height: haut, background: couleur, border: bord, borderRadius: 26, boxShadow: dure(), transform: `rotate(${rot + flotte(f, 160, 0.6)}deg)`, opacity: opacite, overflow: 'hidden', boxSizing: 'border-box' }}>
      {visage ? (
        <svg width={largeur} height="150" viewBox="0 0 420 150" style={{ position: 'absolute', left: 0, top: 0 }}>
          <ellipse cx={160 + rx * 8} cy={72 + ry * 6} rx="15" ry={19 * c} fill={C.noir} /><ellipse cx={260 + rx * 8} cy={72 + ry * 6} rx="15" ry={19 * c} fill={C.noir} />
          <circle cx={165 + rx * 8} cy={66 + ry * 6} r="5" fill={C.blanc} opacity={c} /><circle cx={265 + rx * 8} cy={66 + ry * 6} r="5" fill={C.blanc} opacity={c} />
          <path d={humeur === 'content' ? 'M180 108 q30 26 60 0' : humeur === 'lourd' ? 'M184 118 q26 -14 52 0' : 'M186 112 q24 10 48 0'} fill="none" stroke={C.noir} strokeWidth="8" strokeLinecap="round" />
          <circle cx="118" cy="100" r="14" fill={C.rose} opacity=".55" /><circle cx="302" cy="100" r="14" fill={C.rose} opacity=".55" />
        </svg>
      ) : null}
      {surligne > 0 ? <div style={{ position: 'absolute', left: 18, right: 18, top: tete - 12, height: (3 * pas + 6) * surligne, background: C.jaune, borderRadius: 14, border: `5px solid ${C.noir}`, boxSizing: 'border-box' }} /> : null}
      {Array.from({ length: Math.ceil(lignes) }, (_, i) => <div key={i} style={{ position: 'absolute', left: 40, top: tete + i * pas + 6, height: 20, borderRadius: 10, background: C.noir, width: `${[70, 58, 64, 48, 66, 54, 60, 44][i % 8]}%`, opacity: Math.min(1, lignes - i) * 0.85 }} />)}
      {balai >= 0 ? <div style={{ position: 'absolute', left: 0, right: 0, top: balai * haut - 30, height: 60, background: 'linear-gradient(180deg, transparent, rgba(43,75,255,.4), transparent)' }} /> : null}
    </div>
  );
};

const Accroche = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), cycle = 44, n = Math.floor(f / cycle) + 1, dans = f % cycle;
  const entier = useRessort(r.p[0] + Math.round((r.q[0] - r.p[0]) * 0.78), DOUX);
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 236, ...t(104) }}>RELU À CHAQUE<br />DÉMARRAGE</div>
      <Page x={400} y={500} largeur={440} lignes={9} pas={56} regard={[0.6, 0.2]} balai={dans / cycle} />
      <div style={{ position: 'absolute', left: 690, top: 560, width: 300, textAlign: 'center' }}>
        <div style={{ width: 200, height: 200, margin: '0 auto', borderRadius: '50%', background: C.jaune, border: bord, boxShadow: dure(10), display: 'flex', alignItems: 'center', justifyContent: 'center' }}><RefreshCw size={110} color={C.noir} strokeWidth={2.6} style={{ transform: `rotate(${f * 2.2}deg)` }} /></div>
        <div style={{ ...t(54), marginTop: 30 }}>DÉMARRAGE</div>
        <div style={{ ...t(150, C.jaune), WebkitTextStroke: `12px ${C.noir}`, marginTop: 4 }}>{n}</div>
      </div>
      <div style={{ position: 'absolute', left: 250, top: 1070, transform: `scale(${entier})` }}><Etiquette taille={62} couleur={C.rose} rot={-4}>EN ENTIER</Etiquette></div>
    </Scene>
  );
};

const Cest = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0];
  const regles = ['Réponds en français', 'Teste avant de dire « fait »', 'Demande avant d’envoyer'];
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 236, ...t(92, C.noir) }}>SON FICHIER<br />D’INSTRUCTIONS</div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 470, background: C.blanc, border: bord, borderRadius: 34, boxShadow: dure(14), padding: '40px 44px 46px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, font: `800 40px ${TEXTE}`, color: C.noir }}><FileText size={54} strokeWidth={2.4} /> Les règles que tu lui donnes</div>
        {regles.map((x, i) => { const a = useRessort(r.p[0] + Math.round(d * (0.3 + i * 0.18)), LENT); return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 30, opacity: Math.min(1, a * 1.5), transform: `translateX(${(1 - a) * 50}px)` }}>
            <div style={{ width: 62, height: 62, borderRadius: 18, background: C.vert, border: `6px solid ${C.noir}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Check size={40} color={C.noir} strokeWidth={4} /></div>
            <div style={{ font: `500 46px/1.1 ${TEXTE}`, color: C.noir }}>{x}</div>
          </div>); })}
      </div>
      <Arrive delai={r.p[0] + Math.round(d * 0.74)} config={DOUX} style={{ position: 'absolute', left: 330, top: 1030 }}><Etiquette taille={54} couleur={C.bleu} rot={3} style={{ color: C.blanc }}>ÉCRITES UNE SEULE FOIS</Etiquette></Arrive>
    </Scene>
  );
};

const Gros = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps);
  const pousse = entre(f, r.p[0] + 4, r.q[0] - 4), bas = entre(f, r.p[1] - 8, r.p[1] + 10), d1 = r.q[1] - r.p[1];
  const coupe = entre(f, r.p[1] + 6, r.p[1] + Math.round(d1 * 0.36)), fois = Math.min(4, 1 + Math.floor(Math.max(0, f - r.p[1] - Math.round(d1 * 0.52)) / 22));
  const nb = (Math.round((6000 + 9000 * pousse) / 100) * 100).toLocaleString('fr-FR').replace(/ | /g, ' ');
  return (
    <Scene fin={r.fin}>
      <div style={{ opacity: 1 - bas, transform: `translateX(${-80 * bas}px)` }}>
        <div style={{ position: 'absolute', left: 60, top: 236, ...t(100) }}>IL A GROSSI</div>
        <Page x={290} y={390} largeur={380} lignes={5 + 8 * pousse} pas={50} humeur={pousse > 0.6 ? 'lourd' : 'neutre'} regard={[0.7, 0.6]} />
        <div style={{ position: 'absolute', left: 520, top: 520, width: 520 }}>
          <div style={{ font: `800 40px ${TEXTE}`, color: C.noir }}>environ</div>
          <div style={{ ...t(128), marginTop: 4, whiteSpace: 'nowrap' }}>{nb}</div>
          <div style={{ ...t(84, C.jaune), WebkitTextStroke: `9px ${C.noir}`, marginTop: 10 }}>JETONS</div>
        </div>
      </div>
      <div style={{ opacity: bas }}>
        <div style={{ position: 'absolute', left: 60, top: 236, ...t(84) }}>UN JETON =<br />UN MORCEAU DE MOT</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 520, display: 'flex', justifyContent: 'center', gap: 8 + 26 * coupe }}>
          {['ins', 'truc', 'tions'].map((x, i) => <div key={i} style={{ padding: '26px 30px 30px', background: [C.jaune, C.blanc, C.vert][i], border: bord, borderRadius: 26, boxShadow: dure(10 * coupe), font: `400 104px/1 ${TITRE}`, color: C.noir, transform: `rotate(${[-3, 2, -2][i] * coupe}deg) translateY(${[0, 14, -6][i] * coupe}px)` }}>{x}</div>)}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 760, textAlign: 'center', font: `500 38px ${TEXTE}`, color: C.noir, opacity: coupe }}>ici : environ 3 jetons (le découpage varie)</div>
        <div style={{ position: 'absolute', left: 60, right: 60, top: 880, display: 'flex', justifyContent: 'center', gap: 22, opacity: entre(f, r.p[1] + Math.round(d1 * 0.46), r.p[1] + Math.round(d1 * 0.46) + 10) }}>
          {[1, 2, 3, 4].map((k) => <div key={k} style={{ width: 200, padding: '22px 0 26px', textAlign: 'center', background: k <= fois ? C.noir : 'rgba(17,17,17,.14)', borderRadius: 26, font: `400 76px/1 ${TITRE}`, color: k <= fois ? C.jaune : 'rgba(17,17,17,.3)' }}>×{k}</div>)}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1070, textAlign: 'center', font: `800 44px ${TEXTE}`, color: C.noir, opacity: entre(f, r.p[1] + Math.round(d1 * 0.5), r.p[1] + Math.round(d1 * 0.5) + 10) }}>relu et compté à chaque démarrage</div>
      </div>
    </Scene>
  );
};

const Astuce = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d0 = r.q[0] - r.p[0], d1 = r.q[1] - r.p[1];
  const sur = entre(f, r.p[0] + Math.round(d0 * 0.4), r.q[0]), part = entre(f, r.p[1] + 4, r.p[1] + Math.round(d1 * 0.42)), table = useRessort(r.p[1] + Math.round(d1 * 0.58), LENT);
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 236 }}><Etiquette taille={84} couleur={C.jaune} rot={-3}>L’ASTUCE</Etiquette></div>
      <Page x={290} y={440} largeur={400} lignes={11 - 8 * part} pas={50} humeur={part > 0.7 ? 'content' : 'neutre'} regard={[0.8, 0.3]} surligne={sur} />
      <div style={{ position: 'absolute', left: 520, top: 470, opacity: sur * (1 - part), transform: `translateX(${(1 - sur) * 40}px)` }}><Etiquette taille={40} couleur={C.blanc} rot={2}>les règles de<br />tous les jours</Etiquette></div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ position: 'absolute', left: 540 + i * 160 - 120 * (1 - part), top: 470 + (1 - part) * (200 + i * 40), width: 136, opacity: entre(part, 0.15, 0.6) }}>
          <div style={{ height: 170, background: [C.creme, C.rose, C.violet][i], border: `6px solid ${C.noir}`, borderRadius: 18, boxShadow: dure(7), padding: '22px 16px', boxSizing: 'border-box', transform: `rotate(${[-4, 3, -2][i]}deg)` }}>{[80, 60, 70].map((w, k) => <div key={k} style={{ height: 12, borderRadius: 6, background: C.noir, width: `${w}%`, marginBottom: 14, opacity: 0.8 }} />)}</div>
        </div>
      ))}
      <div style={{ position: 'absolute', left: 60, right: 60, top: 780, opacity: Math.min(1, table * 1.5), transform: `translateY(${(1 - table) * 50}px)` }}>
        <div style={{ background: C.blanc, border: bord, borderRadius: 28, boxShadow: dure(10), padding: '30px 40px 38px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, font: `400 58px ${TITRE}`, color: C.noir }}><Table2 size={60} strokeWidth={2.6} /> OÙ LIRE QUOI</div>
          {[[C.creme, 'sujet A'], [C.rose, 'sujet B'], [C.violet, 'sujet C']].map(([c, nom], i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 20, font: `500 46px ${TEXTE}`, color: C.noir, whiteSpace: 'nowrap', opacity: entre(f, r.p[1] + Math.round(d1 * 0.66) + i * 9, r.p[1] + Math.round(d1 * 0.66) + i * 9 + 10) }}>{nom}<ArrowRight size={40} strokeWidth={3} /><div style={{ width: 54, height: 54, borderRadius: 12, background: c, border: `5px solid ${C.noir}` }} /><span style={{ opacity: 0.6 }}>son fichier à part</span></div>
          ))}
        </div>
      </div>
    </Scene>
  );
};

const Resultat = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), d = r.q[0] - r.p[0];
  const apres = entre(f, r.p[0] + Math.round(d * 0.12), r.p[0] + Math.round(d * 0.5)), la = useRessort(r.p[0] + Math.round(d * 0.72), DOUX);
  return (
    <Scene fin={r.fin}>
      <div style={{ position: 'absolute', left: 60, top: 236, ...t(92) }}>CHEZ NOUS</div>
      <Page x={200} y={420} largeur={260} lignes={11} pas={46} visage={false} couleur={C.creme} opacite={0.9} />
      <div style={{ position: 'absolute', left: 80, top: 370, font: `800 36px ${TEXTE}`, color: C.blanc }}>avant</div>
      <Page x={490} y={420} largeur={260} lignes={11 - 1.6 * apres} pas={46} humeur="content" regard={[0.5, -0.2]} />
      <div style={{ position: 'absolute', left: 362, top: 370, font: `800 36px ${TEXTE}`, color: C.blanc }}>après</div>
      <div style={{ position: 'absolute', left: 650, top: 520, width: 380, transform: `scale(${0.8 + 0.2 * apres})`, opacity: apres, transformOrigin: 'left center' }}>
        <div style={{ ...t(92, C.jaune), WebkitTextStroke: `10px ${C.noir}`, lineHeight: 1.06, whiteSpace: 'nowrap' }}>−10<br />à −15&nbsp;%</div>
        <div style={{ font: `800 38px/1.15 ${TEXTE}`, color: C.blanc, marginTop: 12 }}>à relire<br />(estimation)</div>
      </div>
      <div style={{ position: 'absolute', left: 120, top: 1070, transform: `scale(${la})` }}><Etiquette taille={46} couleur={C.vert} rot={-2}><Check size={48} strokeWidth={4} style={{ verticalAlign: '-8px', marginRight: 10 }} />LES RÈGLES SONT TOUJOURS LÀ</Etiquette></div>
    </Scene>
  );
};

const Fin = ({ scene }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), r = reperes(scene, fps), part = entre(f, r.p[1] - 4, r.p[1] + 12);
  return (
    <Scene fin={r.fin} sortie={false}>
      <div style={{ opacity: 1 - part }}>
        <Arrive delai={r.p[0]} style={{ position: 'absolute', left: 60, right: 60, top: 250 }}>
          <div style={{ background: C.blanc, border: bord, borderRadius: 36, boxShadow: dure(14), padding: '44px 46px 50px' }}>
            <div style={{ font: `800 36px ${TEXTE}`, color: C.bleu, textTransform: 'uppercase', letterSpacing: '.06em' }}>À garder en tête</div>
            <div style={{ font: `400 88px/1.06 ${TITRE}`, color: C.noir, marginTop: 18 }}>Le gain dépend de ton fichier.</div>
            <div style={{ font: `500 46px/1.2 ${TEXTE}`, color: C.noir, marginTop: 22, opacity: entre(f, r.p[0] + Math.round((r.q[0] - r.p[0]) * 0.55), r.p[0] + Math.round((r.q[0] - r.p[0]) * 0.55) + 12) }}>Parfois plus, parfois moins.</div>
          </div>
        </Arrive>
      </div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 300, opacity: part, ...t(120) }}>ÇA VAUT UN<br />COUP D’ŒIL…</div>
      <Page x={540} y={760} largeur={400} lignes={3} pas={52} humeur="content" regard={[0, -0.6]} />
    </Scene>
  );
};

const SCENES = { accroche: Accroche, cest: Cest, gros: Gros, astuce: Astuce, resultat: Resultat, fin: Fin };

export const Pop = ({ m }) => (
  <AbsoluteFill>
    <Fond m={m} />
    <Scenes m={m} table={SCENES} />
    <Sous m={m} police={TITRE} graisse={400} taille={84} couleur={C.blanc} contour={`12px ${C.noir}`} actif={{ fond: C.jaune, texte: C.noir }} casse="uppercase" rayon={18} haut={1236} />
    <Mention m={m} texte="Mesuré sur notre projet. Chez toi, le résultat peut différer." style={{ font: `500 30px/1.25 ${TEXTE}`, color: C.noir, opacity: 0.8 }} />
  </AbsoluteFill>
);
